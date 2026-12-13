# Partes comuns do modo off-line (preparar.sh e iniciar.sh). Funciona no Linux e no Git Bash do Windows.

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DADOS="$RAIZ/offline/dados"
PG_DADOS="$DADOS/postgres"
CONEXAO="$DADOS/conexao"
PG_LOG="$DADOS/postgres.log"
PG_PORTA="${BINGO_PG_PORTA:-54329}"
PORTA="${PORT:-3500}"
export NEXT_DIST_DIR=".next-offline"

case "$(uname -s)" in
  MINGW* | MSYS* | CYGWIN*) SISTEMA=windows ;;
  Linux*) SISTEMA=linux ;;
  Darwin*) SISTEMA=mac ;;
  *) SISTEMA=outro ;;
esac

titulo() { printf '\n\033[1m%s\033[0m\n' "$*"; }
erro() {
  printf '\n\033[31m%s\033[0m\n' "$*" >&2
  exit 1
}
# Pergunta de sim ou não; sem resposta, é não.
confirma() {
  local r=""
  read -r -p "$1 [s/N] " r || true
  [[ "$r" == [sSyY]* ]]
}
# Como chamar um script daqui. No PowerShell, "bash" sozinho costuma ser o do WSL, que não enxerga o Node nem o banco.
como_rodar() {
  echo "bash offline/$1"
  if [ "$SISTEMA" = windows ]; then echo "     (no Git Bash; no PowerShell: & \"$(cygpath -w /)bin\\bash.exe\" offline/$1)"; fi
}
# Caminho no formato que os programas do Windows entendem (E:/pasta); no Linux não muda nada.
caminho() { if [ "$SISTEMA" = windows ]; then cygpath -m "$1"; else printf '%s' "$1"; fi; }

conferir_node() {
  command -v node >/dev/null 2>&1 || erro "Falta o Node.js (versão 20 ou mais nova).
  Windows: winget install OpenJS.NodeJS.LTS
  Linux:   https://nodejs.org/pt/download
Instale, abra o terminal de novo e rode este script outra vez."
  local v
  v="$(node -p 'process.versions.node.split(".")[0]')"
  [ "$v" -ge 20 ] || erro "O Node.js deste computador é a versão $v. O bingo precisa da 20 ou mais nova."
}

# Acha a pasta dos programas do PostgreSQL (initdb, pg_ctl) e guarda em PG_BIN. Com o banco já criado, precisa ser a
# mesma versão que o criou; senão, a mais nova instalada.
achar_postgres() {
  PG_BIN=""
  local p versao="" pastas=()
  if [ -f "$PG_DADOS/PG_VERSION" ]; then versao="$(tr -d '[:space:]' <"$PG_DADOS/PG_VERSION")"; fi
  if [ -n "${BINGO_PG_BIN:-}" ]; then pastas+=("$BINGO_PG_BIN"); fi
  if command -v initdb >/dev/null 2>&1; then pastas+=("$(dirname "$(command -v initdb)")"); fi
  while IFS= read -r p; do pastas+=("$p"); done < <(
    ls -d "/c/Program Files/PostgreSQL/"*/bin /usr/lib/postgresql/*/bin /usr/pgsql-*/bin /usr/lib/postgresql*/bin \
      /opt/homebrew/opt/postgresql*/bin /usr/local/opt/postgresql*/bin 2>/dev/null | sort -t/ -k5 -rV | uniq
  )
  for p in "${pastas[@]}"; do
    if { [ -x "$p/initdb" ] || [ -x "$p/initdb.exe" ]; } && { [ -x "$p/pg_ctl" ] || [ -x "$p/pg_ctl.exe" ]; }; then
      if [ -n "$versao" ] && ! "$p/initdb" --version | grep -q ") $versao\."; then continue; fi
      PG_BIN="$p"
      return 0
    fi
  done
  return 1
}

pg_ligado() { "$PG_BIN/pg_ctl" -D "$(caminho "$PG_DADOS")" status >/dev/null 2>&1; }

# Ligado não basta: depois de um fechamento à força, ele pode ficar de pé sem aceitar ninguém. Aqui conecta de verdade.
pg_responde() {
  node -e '
    const texto = require("node:fs").readFileSync(process.argv[1], "utf8");
    const url = new URL(/^DB_LOCAL=(.+)$/m.exec(texto)[1].trim());
    url.pathname = "/postgres";
    const { Client } = require("pg");
    (async () => {
      for (let i = 0; i < 6; i++) {
        const c = new Client({ connectionString: url.href, connectionTimeoutMillis: 3000 });
        c.on("error", () => {});
        try { await c.connect(); await c.query("select 1"); process.exit(0); } catch { await new Promise((r) => setTimeout(r, 700)); }
      }
      process.exit(1);
    })();
  ' "$(caminho "$CONEXAO")" 2>/dev/null
}

# Último recurso: encerra pelo número do processo, e só se ele for mesmo o PostgreSQL desta pasta, nunca outro que o
# computador tenha. Não se perde nada: o PostgreSQL se recupera sozinho ao ligar.
pg_encerrar_a_forca() {
  local pid i
  pid="$(head -n 1 "$PG_DADOS/postmaster.pid" 2>/dev/null | tr -d '[:space:]')"
  [ -n "$pid" ] || return 1
  if [ "$SISTEMA" = windows ]; then
    netstat -ano | tr -d '\r' | grep -E "127\.0\.0\.1:$PG_PORTA .*LISTENING +$pid\$" >/dev/null || return 1
    # Com os filhos (/T): um deles sozinho seguraria a porta.
    taskkill //PID "$pid" //T //F >/dev/null 2>&1 || return 1
  else
    ps -p "$pid" -o args= 2>/dev/null | grep -F -- "$PG_DADOS" >/dev/null || return 1
    kill -KILL "$pid" 2>/dev/null || return 1
  fi
  for i in 1 2 3 4 5 6 7 8 9 10; do
    pg_ligado || return 0
    sleep 0.5
  done
  return 1
}

desligar_postgres() {
  pg_ligado || return 0
  "$PG_BIN/pg_ctl" -D "$(caminho "$PG_DADOS")" -m fast -w -t 10 stop >/dev/null 2>&1 || pg_encerrar_a_forca || true
}

ligar_postgres() {
  if pg_ligado; then
    pg_responde && return 0
    echo "O banco do bingo ficou travado desde a última vez. Religando…"
    desligar_postgres
  fi
  # Só escuta neste computador: os celulares falam com o bingo, nunca com o banco.
  if ! "$PG_BIN/pg_ctl" -D "$(caminho "$PG_DADOS")" -l "$(caminho "$PG_LOG")" -w -t 60 \
    -o "-p $PG_PORTA -c listen_addresses=127.0.0.1 -c unix_socket_directories=" start \
    >"$DADOS/pg_ctl.log" 2>&1 </dev/null || ! pg_responde; then
    cat "$DADOS/pg_ctl.log" >&2
    tail -n 15 "$PG_LOG" >&2 2>/dev/null || true
    erro "O PostgreSQL do bingo não ligou. As últimas linhas do registro estão acima ($PG_LOG).
Se continuar, reinicie o computador e tente de novo."
  fi
}

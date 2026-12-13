#!/usr/bin/env bash
# Prepara este computador para rodar o bingo SEM internet. Rode COM internet, de preferência no dia da festa, depois de
# configurar os eventos:
#
#   bash offline/preparar.sh
#
# No Windows, rode pelo Git Bash (vem com o Git). No PowerShell: & "C:\Program Files\Git\bin\bash.exe" offline/preparar.sh
#
# O que ele faz:
#   1. confere o Node.js e instala as dependências do projeto, se faltarem;
#   2. procura o PostgreSQL e, se não houver, pergunta se pode instalar;
#   3. cria um banco só do bingo em offline/dados (não mexe em outros bancos que você tenha);
#   4. copia o banco da internet inteiro para ele e confere tabela por tabela;
#   5. monta a versão do sistema que roda sem internet.
#
# Pode rodar quantas vezes quiser: cada vez traz os dados mais novos, e os que estavam aqui ficam guardados.
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/comum.sh"
cd "$RAIZ"

instalar_postgres() {
  titulo "O PostgreSQL não está instalado neste computador."
  case "$SISTEMA" in
    windows)
      command -v winget >/dev/null 2>&1 || erro "Instale o PostgreSQL por aqui e rode de novo: https://www.postgresql.org/download/windows/"
      confirma "Posso instalar o PostgreSQL 17 pelo winget? O Windows vai pedir permissão." || erro "Sem o PostgreSQL não dá para continuar."
      winget install --id PostgreSQL.PostgreSQL.17 -e --accept-source-agreements --accept-package-agreements || true
      ;;
    linux)
      local comando=""
      if command -v apt-get >/dev/null 2>&1; then comando="sudo apt-get update && sudo apt-get install -y postgresql"
      elif command -v dnf >/dev/null 2>&1; then comando="sudo dnf install -y postgresql-server"
      elif command -v pacman >/dev/null 2>&1; then comando="sudo pacman -S --needed --noconfirm postgresql"
      elif command -v zypper >/dev/null 2>&1; then comando="sudo zypper install -y postgresql-server"
      else erro "Instale o PostgreSQL pelo gerenciador de pacotes do seu Linux e rode de novo."; fi
      echo "  $comando"
      confirma "Posso rodar esse comando? Ele pede a sua senha." || erro "Sem o PostgreSQL não dá para continuar."
      bash -c "$comando"
      ;;
    *) erro "Instale o PostgreSQL (no Mac: brew install postgresql) e rode de novo." ;;
  esac
  achar_postgres || erro "O PostgreSQL foi instalado, mas não achei os programas dele. Abra o terminal de novo e rode outra vez.
Se continuar, diga onde fica a pasta bin: BINGO_PG_BIN=/caminho/bin bash offline/preparar.sh"
}

[ "$(id -u)" != 0 ] || [ "$SISTEMA" = windows ] || erro "Rode sem sudo: o PostgreSQL não aceita ser ligado pelo root."

titulo "1/5  Node.js e dependências"
conferir_node
if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm install --no-audit --no-fund
else
  echo "Já estão instaladas."
fi
[ -f .env ] || [ -n "${DB_POOLER:-}${DB:-}" ] || erro "Falta o arquivo .env com o endereço do banco da internet (DB_POOLER ou DB). Copie o do computador onde o bingo já roda."

titulo "2/5  PostgreSQL"
if ! achar_postgres; then
  [ ! -f "$PG_DADOS/PG_VERSION" ] || erro "O banco local foi criado com o PostgreSQL $(cat "$PG_DADOS/PG_VERSION"), que não está mais instalado.
Instale essa versão, ou renomeie a pasta offline/dados/postgres para começar um banco novo (os dados da internet são copiados de novo)."
  instalar_postgres
fi
echo "Usando $("$PG_BIN/initdb" --version | sed 's/^initdb //') em $PG_BIN"

# Montar o sistema ou trocar o banco com o bingo aberto derrubaria a festa.
if [ -f "$CONEXAO" ] && pg_ligado; then node scripts/copiar-banco.mjs --so-conferir || exit 1; fi

titulo "3/5  Banco do bingo neste computador"
if [ -f "$PG_DADOS/PG_VERSION" ] && [ -f "$CONEXAO" ]; then
  echo "Já existe em offline/dados."
else
  mkdir -p "$DADOS"
  # Uma pasta sem a conexão guardada não abre mais. Fica de lado em vez de ser apagada, pois pode ter dados.
  if [ -e "$PG_DADOS" ]; then mv "$PG_DADOS" "$PG_DADOS-antigo-$(date +%Y%m%d-%H%M%S)"; fi
  chmod 700 "$DADOS"
  senha="$(node -p 'require("node:crypto").randomBytes(24).toString("hex")')"
  (umask 077 && printf '%s' "$senha" >"$DADOS/.senha")
  if ! "$PG_BIN/initdb" -D "$(caminho "$PG_DADOS")" -U bingo --pwfile="$(caminho "$DADOS/.senha")" \
    --auth=scram-sha-256 --encoding=UTF8 --locale=C >"$DADOS/initdb.log" 2>&1; then
    rm -f "$DADOS/.senha"
    tail -n 15 "$DADOS/initdb.log" >&2
    erro "Não deu para criar o banco local."
  fi
  rm -f "$DADOS/.senha"
  (umask 077 && printf 'DB_LOCAL=postgres://bingo:%s@127.0.0.1:%s/bingo\n' "$senha" "$PG_PORTA" >"$CONEXAO")
  echo "Criado em offline/dados."
fi

titulo "4/5  Cópia do banco da internet"
ja_ligado=0
pg_ligado && ja_ligado=1
[ "$ja_ligado" = 1 ] || trap desligar_postgres EXIT
ligar_postgres
node scripts/copiar-banco.mjs

titulo "5/5  Sistema"
echo "Montando a versão que roda sem internet (leva um ou dois minutos)…"
if ! npx next build >"$DADOS/build.log" 2>&1; then
  tail -n 30 "$DADOS/build.log" >&2
  erro "A montagem falhou. O registro completo está em offline/dados/build.log."
fi

titulo "Pronto."
cat <<FIM
Na hora da festa, sem internet:
  1. ligue o roteador do celular (ou o Wi-Fi do local) e conecte este computador nele;
  2. rode:  $(como_rodar iniciar.sh)
Se mudar alguma coisa nos eventos pela internet, rode este preparo de novo.
FIM

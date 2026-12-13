#!/usr/bin/env bash
# Liga o bingo SEM internet neste computador. Antes, rode uma vez com internet: bash offline/preparar.sh
#
#   bash offline/iniciar.sh
#
# Deixe esta janela aberta durante a festa. Ctrl+C desliga tudo; os dados continuam guardados em offline/dados.
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/comum.sh"
cd "$RAIZ"

conferir_node
achar_postgres && [ -f "$CONEXAO" ] && [ -f "$PG_DADOS/PG_VERSION" ] && [ -f "$NEXT_DIST_DIR/BUILD_ID" ] ||
  erro "Este computador ainda não foi preparado. Com internet, rode: bash offline/preparar.sh"

porta_livre() {
  node -e '
    const s = require("node:net").createServer();
    s.once("error", () => process.exit(1));
    s.listen(Number(process.argv[1]), "0.0.0.0", () => s.close());
  ' "$PORTA"
}

# Se a janela for fechada sem Ctrl+C, o bingo pode continuar ligado sem janela nenhuma. Só mexe nele se for mesmo o
# servidor que este script ligou.
PID_BINGO="$DADOS/bingo.pid"
MARCA="$$-$RANDOM$RANDOM"
tomar_posse() { printf '%s' "$MARCA" >"$DADOS/dono"; }
# Só desliga o banco quem o está usando agora: um script antigo que termina atrasado não derruba o novo.
encerrar() { if [ "$(cat "$DADOS/dono" 2>/dev/null)" = "$MARCA" ]; then desligar_postgres; fi; }
fechar_o_que_sobrou() {
  local pid i
  pid="$(tr -d '[:space:]' <"$PID_BINGO" 2>/dev/null)" || return 1
  [ -n "$pid" ] || return 1
  if [ "$SISTEMA" = windows ]; then
    netstat -ano | tr -d '\r' | grep -E ":$PORTA .*LISTENING +$pid\$" >/dev/null || return 1
  else
    ps -p "$pid" -o args= 2>/dev/null | grep -F "server.mjs --producao" >/dev/null || return 1
  fi
  confirma "O bingo já está ligado neste computador. Fechar e ligar de novo? As cartelas e bolas continuam guardadas." || return 1
  tomar_posse
  if [ "$SISTEMA" = windows ]; then taskkill //PID "$pid" //F >/dev/null 2>&1; else kill "$pid"; fi || return 1
  for i in 1 2 3 4 5 6 7 8 9 10; do
    porta_livre && return 0
    sleep 0.5
  done
  return 1
}
porta_livre || fechar_o_que_sobrou ||
  erro "A porta $PORTA está em uso. Se o bingo já estiver aberto em outra janela, use aquela. Para abrir em outra porta: PORT=3600 bash offline/iniciar.sh"

# Os celulares só chegam aqui se o firewall deixar. Nada muda sem você responder que sim.
liberar_porta() {
  local regra="Bingo Zenir off-line (porta $PORTA)"
  if [ "$SISTEMA" = windows ]; then
    netsh advfirewall firewall show rule name="$regra" >/dev/null 2>&1 && return 0
    echo
    echo "O Firewall do Windows pode barrar os celulares. A regra abre só a porta $PORTA, e só para quem está na mesma rede."
    if confirma "Criar essa regra agora? O Windows vai pedir permissão."; then
      powershell.exe -NoProfile -Command "Start-Process netsh -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList 'advfirewall firewall add rule name=\"$regra\" dir=in action=allow protocol=TCP localport=$PORTA remoteip=localsubnet profile=any'" ||
        echo "A regra não foi criada. Se os celulares não abrirem a cartela, rode este script de novo."
    fi
  elif command -v ufw >/dev/null 2>&1 && systemctl is-active --quiet ufw 2>/dev/null; then
    [ -f "$DADOS/.porta-$PORTA" ] && return 0
    if confirma "O firewall (ufw) está ligado. Posso liberar a porta $PORTA? Ele pede a sua senha."; then
      sudo ufw allow "$PORTA/tcp" && touch "$DADOS/.porta-$PORTA"
    fi
  elif command -v firewall-cmd >/dev/null 2>&1 && systemctl is-active --quiet firewalld 2>/dev/null; then
    firewall-cmd --query-port="$PORTA/tcp" >/dev/null 2>&1 && return 0
    if confirma "O firewall está ligado. Posso liberar a porta $PORTA até reiniciar o computador? Ele pede a sua senha."; then
      sudo firewall-cmd --add-port="$PORTA/tcp"
    fi
  fi
}
liberar_porta

tomar_posse
trap encerrar EXIT
ligar_postgres

DB_LOCAL="$(sed -n 's/^DB_LOCAL=//p' "$CONEXAO" | tr -d '\r')"
BINGO_PID="$(caminho "$PID_BINGO")"
export DB_LOCAL BINGO_PID PORT="$PORTA" NODE_ENV=production

titulo "Bingo sem internet"
node offline/enderecos.mjs "$PORTA"

# O trap desliga o banco quando o servidor fecha, por Ctrl+C ou por erro.
node server.mjs --producao || true

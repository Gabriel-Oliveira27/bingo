// Servidor do bingo: o Next por trás de um http simples que troca os cabeçalhos de IP pelo endereço real da conexão.
// Sem isso, qualquer celular na rede poderia mandar um x-forwarded-for inventado a cada pedido e escapar dos limites
// de tentativa (login, cartelas). Atrás de um proxy confiável (nginx, Caddy), rode com CONFIAR_PROXY=1.
import { writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import next from 'next';
import pg from 'pg';

const producao = process.argv.includes('--producao');
const porta = Number(process.env.PORT ?? 3500);
const app = next({ dev: !producao, hostname: '0.0.0.0', port: porta });
const tratar = app.getRequestHandler();
await app.prepare();

// Modo off-line: uma conexão que fica aberta enquanto o servidor estiver ligado. É por ela que o offline/preparar.sh sabe
// que não pode trocar o banco agora (as conexões do aplicativo fecham sozinhas quando ninguém está usando).
if (process.env.DB_LOCAL) {
  const aviso = new pg.Client({ connectionString: process.env.DB_LOCAL, application_name: 'bingo-aberto', keepAlive: true });
  aviso.on('error', () => console.error('A conexão com o banco deste computador caiu. Se as telas pararem, feche e ligue de novo.'));
  try {
    await aviso.connect();
  } catch (e) {
    console.error(`O banco deste computador não respondeu: ${e.message}`);
    process.exit(1);
  }
}

createServer((req, res) => {
  if (process.env.CONFIAR_PROXY !== '1') {
    req.headers['x-forwarded-for'] = (req.socket.remoteAddress ?? 'desconhecido').replace(/^::ffff:/, '');
    delete req.headers['x-real-ip'];
    delete req.headers['x-forwarded-host'];
    delete req.headers['x-forwarded-proto'];
  }
  tratar(req, res);
}).listen(porta, '0.0.0.0', () => {
  // Para o offline/iniciar.sh achar este servidor se a janela dele for fechada sem desligar.
  if (process.env.BINGO_PID) writeFileSync(process.env.BINGO_PID, String(process.pid));
  console.log(`Bingo em http://localhost:${porta} (${producao ? 'produção' : 'desenvolvimento'})`);
});

// Servidor do bingo: o Next por trás de um http simples que troca os cabeçalhos de IP pelo endereço real da conexão.
// Sem isso, qualquer celular na rede poderia mandar um x-forwarded-for inventado a cada pedido e escapar dos limites
// de tentativa (login, cartelas). Atrás de um proxy confiável (nginx, Caddy), rode com CONFIAR_PROXY=1.
import { createServer } from 'node:http';
import next from 'next';

const producao = process.argv.includes('--producao');
const porta = Number(process.env.PORT ?? 3500);
const app = next({ dev: !producao, hostname: '0.0.0.0', port: porta });
const tratar = app.getRequestHandler();
await app.prepare();

createServer((req, res) => {
  if (process.env.CONFIAR_PROXY !== '1') {
    req.headers['x-forwarded-for'] = (req.socket.remoteAddress ?? 'desconhecido').replace(/^::ffff:/, '');
    delete req.headers['x-real-ip'];
    delete req.headers['x-forwarded-host'];
    delete req.headers['x-forwarded-proto'];
  }
  tratar(req, res);
}).listen(porta, '0.0.0.0', () => {
  console.log(`Bingo em http://localhost:${porta} (${producao ? 'produção' : 'desenvolvimento'})`);
});

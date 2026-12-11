# Bingo de Natal Zenir

Bingo sem papel: o sorteio roda no telão, cada pessoa marca a própria cartela no celular e a central mostra quem está
perto de ganhar. Cada setor tem o seu evento, com cartelas, rodadas e placar separados. Next.js 15 + Drizzle + Neon
(Postgres).

## Acesso

A operação (eventos, sorteador, central) pede login. Os jogadores não: entram pelo QR code e a cartela fica presa ao
celular.

```powershell
npm run acesso -- sorteador             # cria (ou zera) o usuário com uma senha provisória
npm run acesso -- sorteador --remover   # apaga o usuário
```

A senha provisória vai para o `.env.local` (`SENHA_PROVISORIA_<USUARIO>`) e nunca aparece no terminal. No primeiro
login o sistema pede uma senha nova; depois disso a provisória não vale mais e a linha pode ser apagada.

## Telas

| Caminho                    | Para quê                                                                                                  |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| `/entrar`                  | Login. Depois de entrar, a tela inicial toca a abertura do jogo.                                          |
| `/`                        | Eventos: criar, renomear, excluir e abrir as três telas de cada um.                                       |
| `/eventos/:slug/cartelas`  | QR code e link para os jogadores (tela cheia para projetar), abrir/fechar a distribuição, remover cartela. |
| `/eventos/:slug/sorteio`   | Telão: abertura, globo com física, bola grande, painel e histórico. Mouse parado esconde os botões.       |
| `/eventos/:slug/central`   | Placar com mini cartelas, conferência de cada cartela (ordem das bolas) e o raio-x da rodada.             |
| `/jogar/:slug`             | O jogador põe o nome, recebe uma cartela única e marca no celular.                                        |

### Controles do sorteador

Quantidade de bolas (50 a 100, antes da primeira cartela), formas de ganhar (linha, coluna, diagonal, quatro cantos,
cartela cheia; só mudam antes da primeira bola da rodada), narração, tempo de giro (2 a 10 s), tempo da bola em
destaque antes do histórico (0,5 a 10 s), sorteio automático a cada 1 ou 2 minutos e sugestão de revisão quando 2 ou
3 pessoas que estão jogando têm números sorteados sem marcar.
Atalhos: espaço sorteia, C abre os controles, R começa ou termina a revisão, Esc fecha.

O sorteio automático espera durante a abertura, o BINGO na tela, a revisão e a sugestão de revisão, e recomeça a
contagem do zero quando volta. Se o sorteio falhar, ele espera alguns segundos antes de tentar de novo.

## Quem decide é o servidor

- Ganhar é calculado pelas bolas sorteadas, não pelas marcações: quem esqueceu de marcar ganha do mesmo jeito.
- Uma bola só conta para jogadores e placar depois de chegar ao histórico; o próximo sorteio espera por isso.
- Marcar só vale para número da própria cartela que já saiu. Três tentativas de marcar número que não saiu, em 30 s,
  pausam a marcação por 10 s. Toques demais seguidos também são recusados.
- Número que acabou de aparecer no telão, mas ainda não foi para o histórico, não conta como erro: o celular mostra a
  célula tracejada e marca sozinho quando a bola chega.
- Cada marcação é um único UPDATE no banco, com versão: toques rápidos não se perdem e uma resposta antiga não
  desfaz uma marcação nova.
- A cartela é presa ao celular por um cookie com token (o banco guarda só o hash). Se a resposta se perder no Wi-Fi e
  a pessoa tocar de novo em "Pegar minha cartela", ela recebe a mesma cartela (não fica cartela fantasma no placar).
- O sorteio só grava a bola se o evento ainda estiver como foi lido (mesma rodada, sem revisão, sem bola a caminho).
- Login: 5 tentativas a cada 5 minutos por aparelho e usuário, e 20 por aparelho no total. Sessão de 12 horas.
- O `server.mjs` troca o `x-forwarded-for` pelo IP real da conexão, então um cabeçalho inventado não escapa dos
  limites. Atrás de um proxy confiável (nginx, Caddy), rode com `CONFIAR_PROXY=1`.
- Pedidos que mudam algo só valem vindos do próprio site (origem conferida no middleware); as telas não abrem em
  iframe de outro site.

## Estrutura

- `src/domain/`: regras puras (cartela, sorteio, formas de ganhar, estatísticas), testadas em `src/domain/__tests__`.
- `src/server/`: banco (`db/schema.ts`), sessões e senhas, limites de tentativa, eventos e jogador.
- `src/app/api/*`: rotas finas sobre `src/server`.
- `src/components/cartela.tsx`: a cartela desenhada igual ao PDF (medidas em `cqw`, escala em qualquer tela).
- `src/components/globo.tsx`: o globo, uma simulação 2D em canvas (gaiola sextavada girando, gravidade, choques e
  atrito); os números das bolas ficam sempre de pé.
- `server.mjs`: o servidor (Next por trás de um http que usa o IP real da conexão).
- `src/components/sons.ts`: sons sintetizados com Web Audio (abertura, giro, bola saindo, BINGO) e narração.

## Rodar

```powershell
npm install
npm run db:push   # cria as tabelas bingo_* no banco do .env (DB / DB_POOLER)
npm run dev       # desenvolvimento, http://localhost:3500
```

**No dia da festa, use o build de produção.** Com 75 celulares consultando ao mesmo tempo, o modo de desenvolvimento
responde em cerca de 1,7 s; o de produção, em cerca de 0,5 s.

```powershell
npm run build
npm start         # produção, http://localhost:3500
```

Celulares na mesma rede Wi-Fi entram pelo QR code (o link usa o IP da máquina na rede). Adaptadores virtuais
(Hyper-V, VPN, Docker) são ignorados. Confira o endereço na tela de cartelas; se a máquina tiver mais de uma rede, fixe
o certo no `.env.local` com `ENDERECO_CELULAR=192.168.0.20:3500`.

`npm test`, `npm run typecheck`, `npm run lint` validam. `npm run bingo:zerar -- --apagar-tudo` apaga todos os
eventos e cartelas (inclusive os de verdade; sem a opção, só avisa).

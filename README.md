# Bingo de Natal Zenir

O sorteio roda no telão, cada pessoa marca a própria cartela no celular (ou numa cartela impressa) e a central mostra
quanto falta para o BINGO. Cada setor tem o seu evento, com cartelas, rodadas e placar separados. Funciona pela internet
ou [sem internet](#sem-internet), na rede do local. Next.js 15 + Drizzle + Postgres (Neon, ou local no modo off-line).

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

| Caminho                     | Para quê                                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------------------------- |
| `/entrar`                   | Login.                                                                                               |
| `/`                         | Jogos disponíveis e eventos: criar, renomear, excluir e abrir as telas de cada um.                   |
| `/eventos/:slug/configurar` | Configuração em quatro passos, com uma demonstração do globo ao vivo.                                 |
| `/eventos/:slug/cartelas`   | QR code e link para os jogadores (tela cheia para projetar), encerrar a distribuição, remover cartela. |
| `/eventos/:slug/sorteio`    | Telão: só o globo, a bola da vez e o histórico. Mouse parado esconde o menu "⋯".                      |
| `/eventos/:slug/central`    | Andamento, quanto falta para o BINGO, chance na próxima bola, cartelas e comandos da rodada.         |
| `/jogar/:slug`              | O jogador põe o nome, recebe uma cartela única e marca no celular.                                   |
| `/jogos/:jogo`              | Jogos de passar o tempo: `campo-minado`, `paciencia` e `casa-cheia`.                                 |

### Caminho de um evento

1. **Criar.** O evento aparece na lista como um presente fechado. Clicar nele abre a caixa e pergunta por onde começar:
   configurar o jogo ou já liberar as cartelas (50 bolas, cartela cheia).
2. **Configurar.** Cartelas e bolas; formas de ganhar; ritmo do globo; narração, revisão e automático; e a revisão final.
3. **Distribuir.** Cada pessoa pega a cartela pelo QR code. Ao encerrar, a tela já leva para o sorteio.
4. **Sortear.** No telão. Quem quiser acompanhar ou comandar de outro computador usa a central.

### O que dá para configurar

| Item                | Opções                                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| Cartelas            | No celular ou impressas. Só muda antes da primeira cartela ou bola.                                       |
| Bolas               | 50 a 100. Só muda antes da primeira cartela ou bola.                                                      |
| Formas de ganhar    | Linha, coluna, diagonal, quatro cantos, cartela cheia. Só mudam antes da primeira bola da rodada.         |
| Globo               | Velocidade (calma, normal, rápida), tempo de giro (2 a 10 s), bola em destaque (0,5 a 10 s).              |
| Narração            | Uma voz fala a letra e o número.                                                                          |
| Volume              | No menu "⋯" do telão ou no ícone de som do topo. Fica guardado em cada aparelho.                          |
| Sugestão de revisão | Aviso no canto do telão quando 2 ou 3 pessoas que estão jogando têm números sorteados sem marcar.         |
| Automático          | Uma bola a cada 1 ou 2 minutos.                                                                           |
| Teclas              | Sortear (espaço) e ligar ou pausar o automático (A). Page Down, dos passadores de slides, sempre sorteia. |

R começa e termina a revisão. Esc fecha menus e avisos.

O sorteio automático espera durante a abertura, o BINGO na tela, a revisão e a sugestão de revisão, e recomeça a
contagem do zero quando volta. Se o sorteio falhar, ele espera alguns segundos antes de tentar de novo.

### Cartelas impressas

O sistema só sorteia: não há QR code nem placar de cartelas. Quando alguém gritar, use "Gritaram BINGO" no telão: o
sorteio para e mostra todas as bolas que saíram, para conferir no olho. Dali, ou é BINGO ou o sorteio continua.

### Nomes

Na central e na lista de cartelas os nomes ficam desligados: aparece "Cartela 12". O botão "Mostrar nomes" liga, só
naquele navegador e até fechar a aba. No BINGO, o telão mostra o nome de quem ganhou.

### Jogos de passar o tempo

Ficam na tela inicial, com o mesmo login. Rodam inteiros no navegador, sem tocar no banco, e funcionam no modo sem
internet. A partida da paciência e a da casa cheia continuam de onde pararam; os recordes ficam guardados em cada aparelho.

- **Campo minado:** enfeites de vidro escondidos na neve. A primeira casa nunca quebra. Botão direito, F ou segurar o dedo
  põe a bandeira. No celular em pé os campos são mais estreitos e têm recorde próprio.
- **Paciência:** compra de uma ou de três. Clicar leva a carta para o melhor lugar; também dá para arrastar. C compra, Z
  desfaz (até um "Novo jogo" sem querer), H dá uma dica, e 1 a 7 levam a carta escolhida para a coluna.
- **Casa cheia:** um 2048 com os produtos da loja, do ventilador até a casa pronta. Setas, WASD ou deslizar o dedo.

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
- `src/domain/jogo.ts`: modos, limites, teclas e etapas de um evento.
- `src/domain/jogos/`: as regras dos jogos de passar o tempo. As telas ficam em `src/app/jogos/`.
- `src/components/titulo.tsx`: os títulos desses jogos na letra do logotipo (Rimouski). A licença gratuita só permite imagens
  prontas: não embuta a fonte no site nem ponha o arquivo dela no repositório.
- `src/server/`: banco (`db/schema.ts`), sessões e senhas, limites de tentativa, eventos e jogador.
- `src/app/api/*`: rotas finas sobre `src/server`.
- `src/components/cartela.tsx`: a cartela desenhada igual ao PDF (medidas em `cqw`, escala em qualquer tela).
- `src/components/globo-fisica.ts`: a física do globo em 3D (gravidade, choques, atrito, bolas que rolam), num passo
  fixo. O globo gira, para com a boca para baixo, a portinhola abre e a bola cai no copinho.
- `src/components/globo.tsx`: o desenho em canvas. `palco-globo.tsx` junta o globo, a bola em destaque e os sons.
- `offline/` e `scripts/copiar-banco.mjs`: o modo sem internet.
- `server.mjs`: o servidor (Next por trás de um http que usa o IP real da conexão).
- `src/components/timbres.ts`: os sons, sintetizados com Web Audio. No giro, cada batida vem de um choque da física.
  `sons.ts` toca na hora certa, narra as bolas e guarda o volume escolhido no aparelho.

## Rodar

```powershell
npm install
npm run db:push   # cria as tabelas bingo_* no banco do .env (DB / DB_POOLER)
npm run dev       # desenvolvimento, http://localhost:3500
```

**No dia da festa, use o build de produção**; o de desenvolvimento é bem mais lento. Medido com o servidor e os
celulares simulados no mesmo computador: 120 celulares pela internet, 95% das consultas em até 0,18 s; 150 celulares no
modo sem internet, em até 0,02 s. O Wi-Fi do local entra por cima disso.

```powershell
npm run build
npm start         # produção, http://localhost:3500
```

Celulares na mesma rede Wi-Fi entram pelo QR code (o link usa o IP da máquina na rede). Adaptadores virtuais
(Hyper-V, VPN, Docker) são ignorados. Confira o endereço na tela de cartelas; se a máquina tiver mais de uma rede, fixe
o certo no `.env.local` com `ENDERECO_CELULAR=192.168.0.20:3500`.

## Sem internet

Um notebook (Windows ou Linux) vira o servidor: o banco é copiado para ele e os celulares entram pela rede do local, sem
internet. Precisa de Node.js 20 ou mais novo, Git, a pasta do projeto e o `.env`.

**Antes, com internet** (de preferência no dia, com os eventos já configurados):

```bash
bash offline/preparar.sh
```

Confere o Node.js, instala o PostgreSQL se faltar (pergunta antes), copia o banco inteiro, confere tabela por tabela e
monta o sistema. Pode repetir quantas vezes quiser: a cópia nova entra no lugar e a anterior fica guardada com a data
(`bingo_antes_AAAAMMDD_HHMMSS`).

**Na festa, sem internet:** ligue o roteador, conecte o notebook nele e rode:

```bash
bash offline/iniciar.sh
```

Ele mostra o endereço para os celulares, e o QR code já sai com esse endereço. Deixe a janela aberta; Ctrl+C desliga.
As telas mostram a etiqueta "Off-line" no topo.

No Windows, use o Git Bash. No PowerShell, `bash` sozinho costuma ser o do WSL; chame o do Git:

```powershell
& "C:\Program Files\Git\bin\bash.exe" offline/iniciar.sh
```

O que saber antes:

- **O que acontece off-line fica no notebook.** Não volta para o banco da internet. O preparo seguinte guarda esses dados,
  mas não os junta.
- **Distribua as cartelas já na rede da festa.** A cartela fica presa ao endereço em que foi pega: quem pegou pela
  internet não a encontra no endereço do notebook.
- **Roteador de celular aceita poucos aparelhos** (varia com o modelo). Para muita gente, use um roteador Wi-Fi, mesmo sem
  internet.
- Peça para desligarem os dados móveis: alguns celulares largam o Wi-Fi que não tem internet.
- O firewall pode barrar os celulares. O script pergunta se pode liberar a porta, só para a rede local.
- O banco local fica em `offline/dados` (fora do git), só atende o próprio notebook e tem senha própria.
- Para mexer no banco local, com o modo ligado: `npm run acesso -- fulano --local`.

## Validar

`npm test`, `npm run typecheck`, `npm run lint` validam. `npm run bingo:zerar -- --apagar-tudo` apaga todos os
eventos e cartelas (inclusive os de verdade; sem a opção, só avisa).

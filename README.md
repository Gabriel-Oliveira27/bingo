# ArcadeZ

O ArcadeZ (antes, Central de Jogos) é um site da Zenir com jogos para a turma: um bingo completo, para muita gente ao mesmo tempo, dominó, Pife, forca e Zás em
[salas ao vivo](#salas-ao-vivo-dominó-pife-forca-e-zás), e jogos de uma pessoa só para passar o tempo. No bingo, o sorteio roda no
telão, cada pessoa marca a própria cartela no celular (ou numa cartela impressa) e o acompanhamento mostra quanto falta para
o BINGO. Funciona pela internet ou [sem internet](#sem-internet), na rede do
local. Next.js 15 + Drizzle + Postgres (Supabase, ou local no modo off-line).

## Acesso

O ArcadeZ pede login. Quem vai jogar um bingo não precisa: entra pelo QR code e a cartela fica presa ao celular. Quem foi
chamado para uma sala de dominó, de Pife, da forca ou do Zás também não: abre o convite e põe um nick.

| Papel         | O que pode                                                                                         |
| ------------- | -------------------------------------------------------------------------------------------------- |
| Convidado     | Sem usuário. Jogar só os jogos que a administração abriu. Não vê os bingos nem o arquivo.          |
| Jogador       | Jogar todos os jogos do ArcadeZ.                                                                   |
| Organizador   | O mesmo, e criar e conduzir os bingos. No [arquivo](#arquivo), só vê os eventos que criou.         |
| Administrador | Tudo, e cuidar dos usuários, do clima do site e dos jogos que aparecem. Vê o arquivo de todo mundo. |

O convidado entra por **Jogar como convidado**, na tela de login. Quais jogos ele pode jogar se escolhe em **Administrar →
Jogos** (no começo, campo minado e paciência); sem nenhum aberto, o botão some. Só um administrador transforma alguém em organizador.

O jeito mais simples de dar acesso é o **convite** (**Administrar → Convites**, `/admin/convites`): só o nome da pessoa e o
papel. Sai um link `/invite/<código>` (na Vercel, `playzenir.vercel.app/invite/…`), pronto para copiar, mandar pelo WhatsApp
ou compartilhar. A pessoa abre, vê o próprio nome, escolhe o usuário e a senha e já entra. O link vale 7 dias e uma vez só; na
lista dá para copiar de novo, cancelar, gerar um link novo (o antigo para de valer) e excluir, e o aceito mostra com qual
usuário a pessoa entrou. O código tem 10 letras e números sem os que se confundem (sem 0, o, 1, l, i). Para os links saírem com
outro endereço, ponha `ENDERECO_CONVITE=https://…` no ambiente; sem ele vale o endereço de quem criou o convite (no computador,
o IP da rede, para abrir no celular).

Usuários também são criados direto em **Administrar → Usuários** (`/admin`). Cada um recebe uma senha provisória, mostrada uma
vez só, e escolhe a própria no primeiro acesso, numa tela com o mesmo visual do login. Ali também dá para mudar o papel, gerar
outra senha, tirar dos aparelhos conectados, desligar o acesso e excluir. Ninguém mexe no próprio papel nem se exclui: assim
sempre sobra um administrador.

A lista mostra quem está **on-line agora** (usou o site nos últimos 5 minutos), quando cada um foi visto por último, o último
login e a última coisa que fez, com filtros (On-line agora, Usaram hoje, Nunca entraram): fica fácil ver quem ainda não entrou
e mandar um convite. O "visto" (`visto_em`) é gravado no máximo uma vez por minuto por pessoa.

Cada pessoa cuida da própria conta em **Meu perfil** (`/perfil`), pelo avatar no canto da barra: escolhe um dos 12 avatares
desenhados para o ArcadeZ (ou fica com as iniciais) e troca a senha. A troca tira a conta dos outros aparelhos.

O primeiro administrador, ou um que perdeu a senha, sai pelo terminal:

```powershell
npm run acesso -- fulano --papel admin   # cria com senha provisória; se já existe, só muda o papel
npm run acesso -- fulano                 # cria, ou zera a senha de quem já existe
npm run acesso -- fulano --remover       # apaga o usuário
```

Por aqui, a senha provisória vai para o `.env.local` (`SENHA_PROVISORIA_<USUARIO>`) e nunca aparece no terminal. Depois do
primeiro login ela não vale mais e a linha pode ser apagada.

## Clima do site

Em **Administrar → Tela inicial**, o site fica no clima **Normal** ou **Natal**. No Natal, a fita do topo vira papel de presente, a
cartela ganha o "de natal", a abertura do telão mostra enfeites pendurados e o BINGO toca Jingle Bells. Os jogos de uma pessoa
só não mudam. A escolha vale para todo mundo, na próxima tela que cada um abrir.

## Telas

| Caminho                     | Para quê                                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------------------------- |
| `/entrar`                   | Login, com o acesso de convidado.                                                                    |
| `/invite/:codigo`           | O convite: a pessoa escolhe o usuário e a senha e entra. Aberta sem login.                           |
| `/`                         | Início, direto, sem abertura: o destaque, o ranking, os novos jogos e o resto. `/jogos` leva para cá. |
| `/ranking`                  | Quem mais ganha, os recordes de cada jogo e as partidas de quem está olhando.                        |
| `/perfil`                   | O avatar e a troca de senha de quem está usando.                                                     |
| `/trocar-senha`             | O primeiro acesso de quem recebeu uma senha provisória. Fora disso, leva ao perfil.                  |
| `/bingo`                    | Eventos do bingo: criar, renomear, excluir e abrir as telas de cada um.                              |
| `/convidado`                | Os jogos abertos a quem não tem usuário.                                                             |
| `/arquivo`                  | Os jogos guardados, rodada por rodada, com o diário e planilhas para baixar.                         |
| `/eventos/:slug/configurar` | Configuração em quatro passos, com uma demonstração do globo ao vivo.                                 |
| `/eventos/:slug/cartelas`   | QR code e link para os jogadores (tela cheia para projetar), encerrar a distribuição, remover cartela. |
| `/eventos/:slug/sorteio`    | Telão: o globo, a bola da vez e o histórico. Mouse parado esconde o menu "⋯".                         |
| `/eventos/:slug/central`    | Andamento, quem ganhou o quê, quanto falta para o próximo prêmio, cartelas e comandos da rodada.     |
| `/jogar/:slug`              | O jogador põe o nome, recebe uma cartela única, vê as instruções e marca no celular.                 |
| `/jogos/:jogo`              | Jogos de uma pessoa só: `jogo-pixel`, `campo-minado`, `paciencia`, `spider` e `casa-cheia`.          |
| `/jogos/domino`, `/pife`, `/forca`, `/zas` | Abrir uma sala, jogar com o computador ou entrar com um código.                                      |
| `/sala/:codigo`             | A sala ao vivo: o convite, a mesa e o resultado. Aberta a quem tem o link.                           |
| `/admin`                    | Usuários: quem está on-line, o último login e a última ação de cada um.                              |
| `/admin/convites`           | Criar convites só com o nome e cuidar dos enviados.                                                  |
| `/admin/jogos`              | O nome e o resumo de cada jogo, quais ficam no ar e quais abrem a convidados.                         |
| `/admin/tela-inicial`       | Em que seção e em que ordem cada jogo aparece e o selo de cada um; o clima.                          |
| `/admin/auditoria`          | O que cada um fez no site, por dia, com filtro por tipo e por pessoa. Ao lado, o Arquivo dos bingos.  |

### Tela inicial

O início abre direto nos jogos e tem quatro seções. **Em destaque** fica no alto, num carrossel baixo com o ranking ao lado:
passa sozinho a cada 7 segundos (o ponto de agora enche até a troca), segura com o mouse em cima e para de vez no botão de
pausa, ao deslizar com o dedo ou ao escolher um ponto; quem pediu menos movimento no aparelho vê só os pontos. No começo:
Bingo 3D, Jogo Pixel ("Novas fases") e Paciência ("Retrô"). Logo abaixo, a fileira dos **Novos jogos** (selo "Novo"; no
começo, dominó, Pife, forca e Spider) começa pelo **Destaque da semana**, o mesmo cartão com o selo amarelo (só o primeiro
aparece; no começo, a Casa cheia). Embaixo, os **Jogos adicionados** (o resto).
Em **Administrar → Tela inicial** cada jogo tem a seção, a posição (↑ ↓), o selo (um recado curto, como "Novas fases", que
aparece no destaque e no lugar do "Novo"). Um jogo desligado aparece ali marcado, com o caminho para religar. Seção vazia não aparece. Um jogo que entra
no catálogo cai sozinho em "Jogos adicionados". A escolha fica em `bingo_ajustes` (chaves `vitrine` e `selos`), sem tabela
nova. O bingo só abre para quem organiza; para os outros o cartão explica que se entra pelo QR code.

### Jogos

Em **Administrar → Jogos** fica cada jogo com o nome, o resumo do cartão, se fica no ar e se abre a convidados (o bingo só tem
o nome). O nome trocado vale em todo canto: cartões, menu, título da página e da aba, sala, convite e ranking. Apagar o campo, ou
escrever o nome de sempre, volta ao de sempre. Os títulos desenhados na fonte da casa não podem ser refeitos aqui (a licença não
deixa embutir a fonte), então um jogo renomeado ganha o título em texto. Tudo fica em `bingo_ajustes` (chaves `nomes`, `resumos`,
`desligados` e `convidados`), sem tabela nova, e cada troca entra na auditoria.

### Caminho de um evento

1. **Criar.** O evento aparece na lista como um presente fechado. Clicar nele abre a caixa e pergunta por onde começar:
   configurar o jogo ou já liberar as cartelas (50 bolas, cartela completa).
2. **Configurar.** Cartelas, bolas e prêmios; ritmo do globo; narração, revisão e automático; e a revisão final.
3. **Distribuir.** Cada pessoa pega a cartela pelo QR code. Ao encerrar, a tela já leva para o sorteio.
4. **Sortear.** No telão. Quem quiser acompanhar ou comandar de outro computador usa a central.

### O que dá para configurar

| Item                | Opções                                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| Cartelas            | No celular ou impressas. Só muda antes da primeira cartela ou bola.                                       |
| Bolas               | 50 a 100. Só muda antes da primeira cartela ou bola.                                                      |
| Centro da cartela   | Símbolo da Zenir, um avatar ou em branco (casa livre); ou um número a sortear, só antes da 1ª cartela.    |
| Prêmios             | Linha, coluna, linha + coluna, diagonais (X), Z, cartela completa. Só muda antes da 1ª bola da rodada.    |
| O que se ganha      | Opcional, um texto por prêmio ("Fogão 4 bocas"). Dá para corrigir no meio da rodada.                      |
| Quem já ganhou      | Pode ganhar de novo, não pode mais, ou só perde o empate. Vale na rodada ou no evento todo.               |
| Globo               | Velocidade (calma, normal, rápida), tempo de giro (2 a 10 s), bola em destaque (0,5 a 10 s).              |
| Narração            | Uma voz fala a letra e o número. Começa desligada.                                                        |
| Sons                | Volume e som do giro (liga ou desliga), no menu "⋯" do telão ou no ícone do topo. Guardados no aparelho.  |
| Sugestão de revisão | Aviso no canto do telão quando 2 ou 3 pessoas que estão jogando têm números sorteados sem marcar.         |
| Automático          | Uma bola a cada 1 ou 2 minutos.                                                                           |
| Teclas              | Sortear (espaço) e ligar ou pausar o automático (A). Page Down, dos passadores de slides, sempre sorteia. |

R começa e termina a revisão. Esc fecha menus e avisos.

Segurar a tecla de sortear (ou o botão) faz o globo girar cada vez mais rápido; a bola só é sorteada ao soltar. Em uns 3 s
ele chega à velocidade máxima; 1,5 s depois começa a soltar fumaça e, se continuar, pega fogo. Se a janela perder o foco ou algo entrar na frente enquanto a tecla está segurada, ninguém sorteia.

O sorteio automático espera durante a abertura, o BINGO na tela, o desempate, a revisão, a sugestão de revisão e enquanto o telão
estiver escondido (outra aba na frente ou janela minimizada), e recomeça a contagem do zero quando volta. Se o sorteio falhar, ele espera alguns segundos antes de tentar de novo.

### Vários prêmios na mesma rodada

Cada prêmio marcado é de uma pessoa só: a primeira que completar. O sorteio continua com as mesmas cartelas até o próximo,
e a rodada acaba quando o último sai (o automático para sozinho). Se a mesma pessoa pode levar mais de um é uma
[escolha do evento](#quem-já-ganhou); se duas ou mais completam na mesma bola, há um [desempate](#desempate).

- **Linha:** qualquer uma das cinco deitadas.
- **Coluna:** qualquer uma das cinco em pé.
- **Linha + coluna:** uma linha e uma coluna completas na mesma cartela, em qualquer lugar.
- **Diagonais (X):** as duas diagonais juntas.
- **Z:** a primeira linha, a última e a diagonal que liga uma à outra.
- **Cartela completa:** todos os números.

Eventos antigos que valiam quatro cantos ou uma diagonal só continuam com esses prêmios; eventos novos não os oferecem.

Em que bola cada prêmio costuma sair, simulando com as regras do sistema, e em quantas rodadas mais de uma pessoa fecha na
mesma bola e vai para o desempate:

| 50 bolas                  | 30 pessoas     | 60 pessoas     | 100 pessoas    |
| ------------------------- | -------------- | -------------- | -------------- |
| Linha                     | 18ª, empate 24% | 17ª, empate 29% | 15ª, empate 34% |
| Coluna                    | 19ª, empate 30% | 18ª, empate 37% | 16ª, empate 44% |
| Linha + coluna            | 25ª, empate 20% | 24ª, empate 23% | 23ª, empate 26% |
| Diagonais (X)             | 34ª, empate 25% | 32ª, empate 27% | 31ª, empate 34% |
| Z                         | 39ª, empate 27% | 38ª, empate 25% | 37ª, empate 29% |
| Cartela completa          | 45ª, empate 31% | 44ª, empate 30% | 44ª, empate 32% |

Linha e coluna têm a mesma dificuldade: em umas quatro de cada dez rodadas a coluna sai antes. Para um segundo prêmio mais
difícil que o primeiro, use linha + coluna: nunca sai antes da linha.

Quando alguém bate, o telão para na festa, com o prêmio, o nome, o que se ganha e o que ainda está valendo. Os outros
celulares recebem um aviso com as mesmas informações.

Quem pega a cartela com o sorteio andando só ganha com uma bola que sair depois disso.

### Quem já ganhou

No segundo passo da configuração, até a primeira bola da rodada:

- **Pode ganhar de novo:** cada prêmio vale para todo mundo. É o padrão.
- **Um prêmio por pessoa:** depois do primeiro prêmio, a cartela sai da disputa. Se a mesma bola fechar dois prêmios, a
  pessoa leva o maior e o outro continua valendo para os demais.
- **Pode, mas perde o empate:** continua disputando, mas, se empatar com quem ainda não ganhou, o prêmio fica com quem não ganhou. Se só
  uma pessoa sobrar, ela leva sem desempate.

"Já ganhou" conta só a rodada ou o evento todo. Com cartelas impressas a regra não aparece: o sistema não sabe de quem é cada
cartela.

### Desempate

Duas ou mais pessoas na mesma bola: o sorteio para e o telão pergunta como desempatar (teclas 1 a 4, ou "Surpresa").

- **Corrida de bolinhas:** 3, 2, 1, e elas caem por pinos e cata-ventos. Leva a que chegar embaixo primeiro.
- **Roleta:** uma pizza com os nomes gira até parar em um.
- **Lista de nomes:** os nomes descem depressa e vão parando até sobrar um.
- **Pote de bolinhas:** cada nome é escrito numa bolinha, o pote chacoalha e sai uma.

Quem sorteia é o servidor, com o gerador de números do sistema (`node:crypto`), e todos têm a mesma chance em qualquer
brincadeira; ela só mostra o resultado. Um empate tem um resultado só: clicar duas vezes ou ter dois telões abertos não
sorteia de novo. A central e os celulares só mostram quem levou depois que a brincadeira termina no telão.

Com cartelas impressas, ponha os nomes de quem fechou junto em "Outra pessoa fechou na mesma bola".

### Revisão

Quem ficou para trás aparece no aviso e na central. Durante a revisão, "Marcar para quem falta" marca de uma vez, em todas as
cartelas, os números que já saíram. Na central também dá para marcar uma cartela só. Não muda quem ganha: isso é sempre pelas
bolas.

### Nova rodada

O telão e a central mostram o que termina (bolas, prêmios que ninguém levou, empate sem decidir) e só começam a rodada
seguinte segurando o botão por um segundo e meio. Um clique sem querer não faz nada.

### Arquivo

Quem organiza chega a ele pelo menu do avatar e pela página do bingo, e vê os eventos que criou. O administrador o encontra em
**Administrar → Arquivo e auditoria**, com os de todo mundo.
Tem tudo de cada rodada: bolas com a hora, prêmios, empates e como foram decididos, todas as
cartelas com o que cada pessoa marcou, e o diário. O diário anota cada bola, marcação, desmarcação, engano, pausa, marcação
automática, cartela entregue ou removida, revisão, prêmio, desempate e mudança de configuração, com a hora e quem fez. Dá para
filtrar e baixar os ganhadores e o diário em planilha, ou tudo em JSON.

Excluir um evento tira ele da lista e fecha o acesso dos celulares, mas os jogos continuam no Arquivo. Das rodadas jogadas antes
de o arquivo existir, só as bolas ficaram guardadas.

### A cartela no celular

Na primeira vez, antes da cartela, aparecem as instruções: como marcar e, depois, o que dá prêmio e o que se ganha. "Eu
entendi" abre a cartela. Elas não voltam a aparecer naquele aparelho; dá para rever no fim da página.

**Marcação automática.** Todo número da cartela que sai já conta como marcado, mesmo com o celular bloqueado. Há dois
jeitos de ligar:

- cinco toques seguidos na casa livre do centro da cartela abrem o menu que liga e desliga (com número no centro, não há casa livre: fica só o outro jeito);
- da segunda revisão da rodada em diante, o aviso de revisão no celular já oferece.

Quem liga continua assim nas rodadas seguintes, até desligar. Ela não muda quem ganha: isso sempre foi pelas bolas.

### Cartelas impressas

O sistema só sorteia: não há QR code nem placar de cartelas. Quando alguém gritar, use "Gritaram BINGO" no telão: o
sorteio para e mostra todas as bolas que saíram, para conferir no olho. Valendo, quem confere diz qual prêmio foi e, se
quiser, o nome de quem ganhou. Os prêmios que já saíram ficam guardados no evento e valem para todas as telas.

### Nomes

Na central e na lista de cartelas os nomes ficam desligados: aparece "Cartela 12". O botão "Mostrar nomes" liga, só
naquele navegador e até fechar a aba. Quando sai um prêmio, o telão mostra "Prêmio Liberado!", o nome de quem ganhou e o
que levou.

### Salas ao vivo: dominó, Pife, forca e Zás

Uma pessoa com usuário abre a sala, escolhe quantos lugares e até quantos pontos, e manda o convite: link, QR code ou o código de
cinco letras. Quem recebe só põe um nick, sem cadastro. Convidado abre sala se o jogo estiver aberto a convidados em
**Administrar → Jogos**; entrar pelo convite é sempre livre.

- **Começa sozinha** quando a mesa enche. Quem abriu pode começar antes, só com quem chegou ou completando com o computador.
- **Anda sozinha:** compra e passa a vez no dominó, joga pelo computador e dá a próxima rodada.
- **Quem demora** (40 s no dominó, na forca e no Zás, 60 s no Pife) fica ausente, e o computador joga por ele até ele tocar em "Voltar a jogar".
  Sozinho com o computador, ninguém tem pressa.
- **Quem sai** dá o lugar ao computador. Quem chega com a partida andando assume o lugar de um computador, com a mão e os pontos
  dele; sem lugar, assiste.
- A sala é apagada um dia depois da última jogada.
- **Reações:** o botão de carinha, na barra da sala, na espera e no resultado, manda uma carinha (festa, rindo, amei, surpresa,
  triste, chorando) ou uma palavra (Boa!, Uau!, Nossa!, Eita!, Ufa!, Vixe!, Aff!, Que pena!). Ela aparece num balão em cima de
  quem mandou, para todos, por uns três segundos. Uma por pessoa a cada segundo; a sala guarda só as últimas doze. O computador
  também reage, às vezes, um instante depois do lance: comemora quando ganha a rodada, lamenta quando perde, se espanta com
  uma batida de dois pontos e, no Zás, reclama quando paga um +4 acumulado, perde a vez no bloqueio ou fica com a mão de outro. Só
  com gente na mesa, e no máximo duas de cada vez.
- **A mesa:** os outros sentam em volta, no sentido do jogo (em duplas, o parceiro fica de frente), com a mão de costas. Cada pedra ou
  carta voa da mão de quem jogou até a mesa, e do monte ou do lixo até a mão de quem comprou. Quem está na vez brilha, com o tempo
  no anel em volta. No fim da rodada todos mostram o que sobrou. Na forca, é a letra que voa de quem disse até a folha. No Pife e
  no Zás as cartas dos outros ficam pequenas, no canto do desenho de cada um (o selo diz quantas são), e abrem no fim da rodada.
  O meio da mesa é das cartas jogadas (o lixo, as da mesa do Zás); o monte fica de lado, à direita da mão na janela larga e ao
  lado do aviso no celular. Tocar nele compra.
- **Mesa grande** (Pife e forca, de sete a dez lugares): ninguém senta do lado; os outros ficam todos lá em cima, numa fila, com a
  mão bem pequena. No celular em pé aparecem só quatro (quem acabou de jogar, quem joga e os dois seguintes) e um botão com
  "+5" e quantos estão na mesa, que mostra todo mundo.

**Dominó** (2 a 4, ou duplas). Sete pedras para cada um; a primeira rodada abre com a maior carroça, as outras com quem ganhou. Sem
pedra que sirva, compra até ter; sem monte, passa. Batida simples vale 1 ponto, de carroça 2, lá e lô (a pedra servia nas duas
pontas) 3, cruzada (carroça nas duas pontas) 4. Com o jogo fechado, a menor mão leva 1; empatada, ninguém leva. Com cinco
carroças na mão de alguém, as pedras são embaralhadas de novo.

**Pife** (2 a 10). Dois baralhos (três com mais de seis pessoas), sem curinga, nove cartas. Trinca: três ou quatro cartas do mesmo número, de naipes diferentes.
Sequência: três ou mais seguidas do mesmo naipe, com o ás antes do 2 ou depois do rei. Bate quem arrumar as nove (1 ponto) ou as
dez (2 pontos). A carta do lixo que fecha o jogo de alguém serve para bater fora da vez, até o próximo comprar. "Arrumar" separa
as cartas em jogos; dá para arrastar para mudar a ordem ou descartar.

**Forca** (2 a 10). A palavra e o boneco são de todos, e cada um risca com a caneta da sua cor: dá para ver quem achou cada letra e quem
desenhou cada parte do boneco. Acertou a letra, joga de novo; errou, o boneco ganha uma das seis partes e a vez passa. Quem completa
leva 1 ponto. Chutar a palavra inteira com três letras diferentes ou mais ainda escondidas vale 2; chute errado custa duas partes.
Boneco pronto, ninguém leva. Acento e cedilha não contam: quem diz A acha também Á e Ã.

- **Quem põe a palavra:** o site, de uma lista com mais de 300, com o assunto como dica; ou a turma, uma pessoa por rodada, que escreve a
  palavra (90 s) enquanto os outros esperam. Se ninguém adivinhar, o ponto é de quem escreveu.
- **Para pôr mais palavras:** `src/domain/jogos/palavras.ts`. É só acrescentar no assunto certo; um teste confere tamanho e repetição.
- O computador não olha a palavra: vai pelas letras mais comuns e, com mais da metade à mostra, procura na lista o que cabe ali.

**Zás** (2 a 4). 108 cartas de quatro cores, do 0 ao 9, com +2, bloqueio e inverte, mais coringa e +4; sete para cada um. Na vez,
joga uma carta da cor que vale ou do mesmo número ou símbolo (+2 em cima de +2, bloqueio em cima de bloqueio). O coringa e o +4 vão
em cima de qualquer uma, e quem joga escolhe a cor. O bloqueio faz o próximo perder a vez; o inverte vira o sentido do jogo (em dois,
bloqueia), e as setas em volta da pilha mostram para onde ele anda. Sem o que jogar, compra uma: se servir, joga ou passa; senão, a vez
passa sozinha. Quem fica sem cartas bate e leva 1 ponto. Se acabarem as cartas para comprar e ninguém tiver o que jogar, o jogo trava e
a menor mão leva 1; empatada, ninguém leva.

- **Configurar regras**, antes de abrir a sala: se o +2 e o +4 acumulam (ligado de início: o próximo responde com outro ou compra
  tudo; desligado, só compra), se o 0 roda as mãos (cada um passa a sua para o próximo, no sentido do jogo) e se o 7 troca de mão com
  quem jogou escolher. Ficam em `opcoes.regras` da sala; as salas de antes, sem elas, seguem as de sempre. O bloqueio e o inverte
  ficaram no fim da numeração das cartas, para uma rodada aberta antes deles seguir igual.
- **Na mesa:** a cor escolhida, o 7 que troca e o 0 que roda aparecem grandes no meio, em 3D. O coringa e o +4 abrem um leque de
  cores para cima, a partir dos botões; o 7 mostra uma seta para cada um, e tocar na seta, no lugar da pessoa ou no botão com o nome
  escolhe. Quem fica com uma carta só ganha o grito do nome do jogo, o mesmo de quem bate: com o nome trocado em Administrar › Jogos, é
  o nome novo.

- **As cartas** (`src/components/carta-zas.tsx`) seguem o molde do baralho da casa, com as costas da Zenir. O número aparece em dois
  cantos, como no baralho, e o 6 e o 9 têm um traço embaixo.
- **Na mesa,** um anel na cor que vale fica em volta da carta de cima, e um selo mostra quanto o da vez compra se não responder. Na
  mão, as cartas ficam em ordem de cor e número; na sua vez, as que servem sobem e as outras apagam. Tocar joga; o coringa e o +4
  pedem a cor antes. Com uma carta só na mão, todos veem "Última carta!".
- O computador guarda o coringa e o +4 para quando nada mais serve, responde ao acumulado com +2 antes de gastar o +4, joga +2 e +4
  quando o próximo está quase batendo e pede a cor de que tem mais.

As regras mudam de mesa para mesa. As daqui estão em `src/domain/jogos/` (`domino.ts`, `pife.ts`, `forca.ts` e `zas.ts`), e aparecem em "Como se joga".

### Jogos de uma pessoa só

Ficam na página inicial (o ícone "Jogos" do topo leva a ela), com o mesmo login. Rodam inteiros no navegador, sem tocar no banco, e funcionam no modo sem
internet. A partida das paciências e a da casa cheia continuam de onde pararam. Para tirar um deles do ar, desligue em
**Administrar → Jogos**.

**Placar de todos.** Cada partida que acaba, de quem entrou com usuário, vai para o banco (`bingo_placar`): o tempo, os
pontos e se ganhou. Vale para os jogos de uma pessoa só (cada modo à parte: o tamanho do campo minado, a compra da paciência,
os naipes do Spider, cada fase do Jogo Pixel) e para as salas ao vivo; o convidado e quem entra numa sala só com o nick ficam
de fora. Em `/ranking`, "Quem mais ganha" soma as vitórias no geral ou por grupo (Cartas, Ao vivo, Ação), cada jogo tem a
tabela com a melhor marca de cada pessoa (menor tempo, mais pontos, ou mais vitórias no dominó, Pife, forca e Zás) e cada um vê as
próprias partidas; com a aba aberta, a página se atualiza a cada 30 segundos. O início mostra os quatro primeiros de "Quem
mais ganha", com o avatar de cada um.

O navegador põe cada partida numa fila (`jogos:u<id>:enviar`) e só a tira de lá quando o servidor confirma
(`POST /api/placar`, até 30 envios a cada 10 minutos por pessoa); sem internet, ela sobe na próxima partida ou página. O
que cada aparelho guardava antes do placar ir para o banco (`jogos:placar`) sobe uma vez, para o usuário de quem jogou. O
banco soma o placar por pessoa, jogo e modo (`src/server/placar.ts`), com as regras de `src/domain/placar.ts`. O resultado
vem do navegador: o servidor confere se ele faz sentido, mas não refaz a partida.

No fim da partida, ganhando ou perdendo, um aviso mostra a pontuação, o recorde e o botão de jogar de novo. Na paciência, perder
é não ter mais jogada que ajude; dali dá para repetir as mesmas cartas ou voltar para a mesa e desfazer.

- **Jogo Pixel:** de Weslle Lacerda ([original](https://github.com/WeslleeeBR/Jogo-pixel)). Resgate de helicóptero no meio
  da tempestade. O código é o dele, em `src/app/jogos/jogo-pixel/motor.js`; o que mudou para caber aqui e para jogar no
  computador está marcado com `central:`. Setas ou WASD pilotam e P pausa; em **Configurar teclas** dá para trocar
  (duas teclas por ação, guardadas no aparelho). O fim de jogo é a tela do próprio jogo.
  - **Abertura:** a espera aparece como uma barra de "carregando" em pixel. Depois, **Jogar**, **Configurar teclas** e
    **Conquistas**. Jogar abre os três modos.
  - **História:** cada fase é um capítulo, com uma cena de diálogo antes e outra depois (a comandante, quem pilota, a
    meteorologista e o mecânico). Os capítulos abrem um a um, numa carta; o primeiro vem depois de um prólogo, e o último
    fecha com um epílogo. O texto fica em `roteiro.ts`.
  - **Campanha:** uma operação de oito missões seguidas, em mapas da história com condições a mais (noite, neblina, vento,
    tornado, contra o relógio, casco frágil). São três helicópteros: perder um não zera a operação, perder os três sim.
    Entre uma missão e outra, a oficina oferece três melhorias e se escolhe uma. Vale no placar pelos resgatados. Regras
    em `campanha.ts`.
  - **Arcade:** começa no mar sem fim, o do jogo original do Weslle. A cada oito resgatados abre um corredor no
    céu; atravessar com a corda vazia fecha a tela, troca de mapa e devolve 40% do casco. Os resgatados somam de um mapa
    para o outro.
  - **Em todos os modos:** caixas de suprimento caem de paraquedas (conserto, escudo e turbo, por alguns segundos), e
    alguns mapas têm estrelas escondidas para achar.
  - **Conquistas:** cada uma tem bronze, prata e ouro (resgatar, pescar com a corda, voar sem perder ninguém...), e seis
    troféus fecham a coleção. Tudo fica no aparelho. A lista fica em `conquistas.ts`; a conta, em `progresso.ts`.
  - **Fases:** mar aberto, cidade alagada, fogo na plataforma, mar de gelo, ilha do vulcão, o último navio, a represa, o
    pantanal e o olho do furacão. Cada uma tem mapa, história e perigo próprios, e até três estrelas: cumprir a meta,
    chegar com o casco acima de 50% e terminar no tempo. Foram feitas aqui, em cima do motor do Weslle.
  - **Criar outra fase:** cada uma é um arquivo em `src/app/jogos/jogo-pixel/fases/`. Copie a mais parecida, acrescente em
    `index.ts` e ela entra na história e no arcade. O capítulo dela vai em `roteiro.ts`. O que dá para usar está
    explicado em `tipos.ts`.
- **Campo minado:** a primeira casa nunca explode. Botão direito, F ou segurar o dedo põe a bandeira. No celular em pé os
  campos são mais estreitos e têm recorde próprio.
- **Paciência:** compra de uma ou de três. Clicar leva a carta para o melhor lugar; também dá para arrastar. C compra, Z
  desfaz (até um "Novo jogo" sem querer), H dá uma dica, e 1 a 7 levam a carta escolhida para a coluna.
- **Paciência Spider:** dois baralhos e dez colunas, com 1, 2 ou 4 naipes (cada um com o seu recorde). A sequência do rei ao ás no
  mesmo naipe sai da mesa; com oito fora, acabou. C usa o monte, que não sai com coluna vazia; Z desfaz, H dá uma dica, e 1 a 9 e 0
  levam a carta escolhida para a coluna.
- **Casa cheia:** um 2048 com as coisas de casa, do ventilador até a casa pronta. Setas, WASD ou deslizar o dedo.

## Quem decide é o servidor

- Ganhar é calculado pelas bolas sorteadas, não pelas marcações: quem esqueceu de marcar ganha do mesmo jeito.
- Uma bola só conta para jogadores e placar depois de chegar ao histórico; o próximo sorteio espera por isso.
- Marcar só vale para número da própria cartela que já saiu. Três tentativas de marcar número que não saiu, em 30 s,
  pausam a marcação por 10 s. Toques demais seguidos também são recusados.
- A marcação automática é do servidor: nenhum toque passa pela rede, então ela não esbarra nesses limites.
- Número que acabou de aparecer no telão, mas ainda não foi para o histórico, não conta como erro: o celular mostra a
  célula tracejada e marca sozinho quando a bola chega.
- Cada marcação é um único UPDATE no banco, com versão: toques rápidos não se perdem e uma resposta antiga não
  desfaz uma marcação nova.
- A cartela é presa ao celular por um cookie com token (o banco guarda só o hash). Se a resposta se perder no Wi-Fi e
  a pessoa tocar de novo em "Pegar minha cartela", ela recebe a mesma cartela (não fica cartela fantasma no placar).
- O sorteio só grava a bola se o evento ainda estiver como foi lido (mesma rodada, sem revisão, sem bola a caminho, sem empate
  por decidir). O pedido do automático só vale com o automático ligado.
- Começar outra rodada guarda a que terminou no mesmo comando: ou as duas coisas acontecem, ou nenhuma. O pedido diz que
  rodada está terminando, então dois cliques não pulam uma.
- Nenhum telão mostra bola sem giro: com dois abertos, o globo do outro gira também e os dois terminam juntos.
- Nas salas, cada aparelho só recebe as próprias cartas e quantas os outros têm; as mãos e o monte ficam no servidor até alguém
  bater. Na forca, a palavra só sai de lá no fim da rodada (quem a escreveu já sabe). O lugar é preso ao aparelho por um cookie com segredo (o banco guarda só o hash).
- Cada lance na sala só grava se ninguém gravou antes (uma versão no banco): dois ao mesmo tempo não se atropelam. Não há processo
  por sala: é a consulta de quem está com ela aberta, a cada segundo, que faz o que já passou da hora.
- Login: 5 tentativas a cada 5 minutos por aparelho e usuário, e 20 por aparelho no total. Sessão de 12 horas.
- O `server.mjs` troca o `x-forwarded-for` pelo IP real da conexão, então um cabeçalho inventado não escapa dos
  limites. Atrás de um proxy confiável (nginx, Caddy), rode com `CONFIAR_PROXY=1`.
- Pedidos que mudam algo só valem vindos do próprio site (origem conferida no middleware); as telas não abrem em
  iframe de outro site.

## Estrutura

- `src/domain/`: regras puras (cartela, sorteio, prêmios, estatísticas), testadas em `src/domain/__tests__`.
- `src/domain/premios.ts`: o que dá prêmio, quem ganhou e o que falta. Fica na coluna `padroes` do evento.
- `src/domain/jogo.ts`: modos, limites, teclas e etapas de um evento.
- `src/domain/catalogo.ts`: os jogos. Para pôr mais um: uma linha aqui, a página em `src/app/jogos/` e a
  capa em `src/app/capas.tsx`.
- `src/domain/jogos/`: as regras desses jogos. As telas ficam em `src/app/jogos/`. As duas paciências usam o mesmo motor de
  cartas, `mesa-de-cartas.tsx` (arrastar, teclado, dar as cartas, sair uma de cada vez). Só a carta que está virando tem dois lados: as
  paradas são uma folha só, para o celular aguentar 104.
- `src/domain/sala.ts`: a sala ao vivo (lugares, computador, prazos, placar, o que cada um vê). `src/server/salas.ts` grava e lê;
  as telas ficam em `src/app/sala/`.
- `src/app/sala/encenacao.ts`: numa consulta podem chegar vários lances; aqui eles voltam a acontecer um de cada vez na tela, e o último
  quadro é sempre a sala do servidor. `voar.ts` anima cada peça a partir de onde ela estava. Quem pediu menos movimento no aparelho
  vê tudo parado.
- `src/domain/papeis.ts` e `site.ts`: o que cada papel pode e os ajustes do site (o clima e a tela inicial). Quem confere é
  `src/server/sessao.ts`.
- `src/domain/convites.ts` e `src/server/convites.ts`: os convites (`bingo_convites`). Aceitar reserva o convite e cria o
  usuário na mesma ida; se o usuário já existir, o convite volta a valer.
- `src/domain/placar.ts` e `src/server/placar.ts`: as partidas, o placar e o ranking (`bingo_placar`). `src/app/jogos/partida.ts`
  manda as partidas e guarda no aparelho as que ainda não subiram.
- `src/domain/auditoria.ts` e `src/server/auditoria.ts`: o registro do que cada um faz (`bingo_auditoria`, guardado por um
  ano) e a presença (on-line, visto hoje). Anotar nunca derruba o que se estava fazendo.
- `src/domain/avatares.ts` e `src/components/avatar.tsx`: os avatares, desenhados em SVG, e as iniciais de quem não escolheu.
- `src/components/moldura-entrada.tsx`: a moldura do login, do convite e do primeiro acesso. A imagem são as capas dos
  próprios jogos (`src/app/capas.tsx`), numa parede inclinada cujas colunas andam devagar (a do meio desce, as outras
  sobem), com o controle (`src/app/entrar/controle.webp`) boiando na frente.
- `src/app/(central)/`: as telas do site (início, ranking, perfil, administração, arquivo, convidado). O layout desenha a
  barra do topo uma vez: na troca de tela ela fica parada e a pílula da tela de agora desliza (`nav-central.tsx`); só o
  conteúdo passa pelo esqueleto (o `loading.tsx` de cada tela, com `src/components/esqueleto.tsx`) e entra subindo. A
  administração tem o próprio layout, com as abas. O grupo não muda os endereços.
- Animações (vindas da Central Z, em `src/app/animacoes.css`): `.entrar-tela` e `.em-sequencia` (a tela e os cartões que
  chegam), o brilho do esqueleto e a faixa do alto nas trocas demoradas (`barra-navegacao.tsx`). `segmentado.tsx` são as abas
  com o destaque que desliza (o ranking), com `use-deslize.ts`. Quem pediu menos movimento vê tudo parado.
- `src/components/cabecalho.tsx`: a barra do topo. Num jogo ela é fina: o jogo de agora abre um menu com os outros, em
  grupos (Bingo, Com a turma, Sozinho), e o botão de tela cheia (`tela-cheia.tsx`) esconde a barra; um botão pequeno no canto
  volta.
- `src/domain/desempate.ts` e `src/components/desempate/`: o desempate. Cada brincadeira é um desenho em canvas que é só uma
  conta sobre o tempo e a semente do servidor; por isso dois telões mostram a mesma cena.
- `src/domain/registros.ts`: os tipos do diário e a frase de cada um. `src/server/registros.ts` grava e lê.
- `src/server/arquivo.ts`: as rodadas guardadas (`bingo_partidas`). `src/server/rodada.ts`: encerrar, nova rodada e
  desempate.
- `src/components/marca.tsx`: o símbolo e o logotipo da Zenir. Ficam na barra, nas costas das cartas e das pedras, na mesa, na
  Casa cheia, no resultado das partidas e no pé do início.
- `src/components/titulo.tsx`: os títulos dos jogos na Rimouski, a letra do logotipo. A licença gratuita só permite imagens
  prontas: não embuta a fonte no site nem ponha o arquivo dela no repositório.
- `src/server/`: banco (`db/schema.ts`), sessões e senhas, limites de tentativa, eventos e jogador.
- `src/app/api/*`: rotas finas sobre `src/server`.
- `src/components/cartela.tsx`: a cartela desenhada igual ao PDF (medidas em `cqw`, escala em qualquer tela).
- `src/components/globo-fisica.ts`: a física do globo em 3D (gravidade, choques, atrito, bolas que rolam), num passo
  fixo. O globo gira, para com a boca para baixo, a portinhola abre e a bola cai no copinho.
- `src/components/globo-fogo.ts`: a fumaça e o fogo do embalo máximo.
- `src/components/globo.tsx`: o desenho em canvas. `palco-globo.tsx` junta o globo, a bola em destaque e os sons.
- Tamanhos de tela: a letra base cresce aos poucos com a largura (`html` em `globals.css`), sem degraus, para o zoom sempre
  aumentar. Em tela baixa e larga (celular deitado, zoom alto), `.moldura` e `.sala` põem o placar ao lado do jogo. O que não cabe
  na barra vai para um menu com nome.
- `offline/` e `scripts/copiar-banco.mjs`: o modo sem internet.
- `server.mjs`: o servidor (Next por trás de um http que usa o IP real da conexão).
- `src/components/timbres.ts`: os sons, sintetizados com Web Audio. Só o giro do globo é uma gravação, que acompanha a
  velocidade da gaiola. `sons.ts` toca na hora certa, narra as bolas e guarda as escolhas de som no aparelho.
- `public/sons/globo-girando.mp3`: trecho de ["Bingo Spinner"](https://freesound.org/s/634197/), de deltaknightone, em CC0
  (uso livre, sem exigir crédito).

## Rodar

```powershell
npm install
npm run db:push   # cria ou atualiza as tabelas bingo_* no banco do .env (PLAY_DB)
npm run dev       # desenvolvimento, http://localhost:3500
```

O banco fica no `.env`, em `PLAY_DB`: o endereço do Supabase com o pooler, porta 6543 (em **Connect**, "Transaction
pooler"). Na Vercel, a mesma variável vai nas configurações do projeto. O site entra por TLS e confere o certificado com a
raiz do Supabase, que está em `src/server/db/conexao.mjs`; o `db:push` usa a porta 5432 do mesmo pooler, que aceita mudar
tabelas. Todas as tabelas têm RLS ligado e nenhuma regra, então a API pública do Supabase não lê nem grava nada: o site
entra como dono delas. Um endereço do Neon em `PLAY_DB` também funciona, pelo driver dele.

Num banco de antes do ArcadeZ, o `db:push` só acrescenta: as tabelas `bingo_ajustes`, `bingo_auditoria`, `bingo_convites`,
`bingo_desempates`, `bingo_partidas`, `bingo_registros` e `bingo_salas`, e as colunas `papel`, `ativo`, `ultimo_acesso`,
`visto_em` e `avatar` (usuários), `excluido_em` (eventos), `rodada_tocada`
(cartelas) e `automatico` (sorteios). Sem ele o login não funciona; sem a `bingo_salas`, não funcionam o dominó, o Pife, a forca e o Zás; sem a `bingo_convites`, os convites. Quem já tinha acesso vira organizador, então escolha também o
primeiro administrador: `npm run acesso -- sorteador --papel admin`. A senha não muda. O clima começa no de todo dia: o Natal se liga em
**Administrar → Tela inicial**.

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
eventos e cartelas, e o Arquivo junto (inclusive os de verdade; sem a opção, só avisa).

# Karaokê em casa

Documento de passagem. Leia inteiro antes de mudar o código.

## A ideia

Karaokê grátis no navegador, publicado em `https://www.thiagoraphael.com.br/apps/karaoke/`, ao lado dos outros apps do site.
A TV (ou um notebook ligado nela) vira palco. Cada convidado lê um QR code e usa o próprio celular para escolher músicas, entrar na fila, dar nota e mandar efeitos. Sem cadastro e sem instalar nada.

Tem um especial de aniversário: nome, idade e foto de quem comemora, bolo com velas, hora do parabéns e selfies de quem canta.

**Referência de funções:** https://karaoque.com/app. Aproveitamos a ideia e as funções. Nome, marca, textos, ilustrações e visual são próprios e devem continuar assim.

**Dono:** Thiago Raphael, desenvolvedor front-end. Prefere respostas curtas e diretas, em português, sem emojis e sem travessões nos textos.

## Estado atual

Base funcional, em HTML, CSS e JavaScript puros, sem etapa de build. Publicado em produção, em `public/apps/karaoke/`, com card na página Apps. Foi usado numa festa de verdade em dezembro de 2026. As melhorias da seção "Rede e aparelhos fracos" vieram do que deu errado nessa festa.

| Função | Situação |
|---|---|
| Sala por QR code ou código de 5 letras | Pronto |
| Fila, pausar, pular e tirar música | Pronto. Pular pede dois toques. Só quem pediu vê o botão de tirar |
| Fila justa: alterna os cantores pelo nome | Pronto (`fairIndex` em `sala.js`) |
| Perfil salvo no celular: nome e foto, da câmera ou da galeria | Pronto |
| Busca no catálogo, com filtro por canal | Pronto, 16.534 músicas de 11 canais em 30/12/2026 (Zoom Karaoke sozinho tem 10.638). Yellow Voice (100), Sing King (103), Karaoke Rock (2) e GNS (30) vieram pequenos porque a maioria dos vídeos não pode tocar fora do YouTube |
| Colar link do YouTube, com verificação antes de entrar na fila | Pronto |
| Colocar música para outra pessoa | Pronto, com as últimas 6 pessoas salvas |
| QR code da sala no celular, para convidar mais gente | Pronto |
| Pedido feito sem conexão espera e vai sozinho quando volta | Pronto |
| Modo leve para TV com pouca memória | Pronto, liga sozinho com até 2 GB |
| Selfie por cantor, com mural na TV | Pronto |
| Sem nota (padrão), nota da plateia ou nota surpresa | Pronto |
| Ranking da festa | Pronto |
| Aniversário e hora do parabéns | Pronto, como opção na preparação da TV (`party.birthday`, desligada por padrão). Sem ela, a espera mostra um microfone e a chamada do cantor usa luzes no lugar das velas |
| Efeitos: confete, corações, fogos, fogo, luzes, aplausos, buzina e recado | Pronto |
| Microfone do celular com a voz saindo na TV | Pronto, **falta medir o atraso em aparelhos reais** |
| Aviso de vez, com vibração | Pronto, só com a página aberta |
| Nota pela afinação da voz | Não feito |

## Arquitetura

O site parece ser estático, então não há servidor. **A página da TV é o servidor da festa.**

```
Celular 1 ──┐
Celular 2 ──┼── WebRTC (PeerJS) ──> Página da TV: estado, fila, votos, selfies
Celular 3 ──┘                       + player do YouTube
```

- A TV guarda todo o estado na classe `Host`. Os celulares usam `Guest`, mandam pedidos e recebem o estado completo a cada mudança.
- O PeerJS Cloud, gratuito e público, só apresenta um aparelho ao outro. Depois disso os dados vão direto. Em redes restritas, podem passar cifrados por um relay TURN.
- Selfies e fila ficam na memória e no `localStorage` da TV. Nada vai para servidor próprio.
- Fechar a aba da TV interrompe a festa. Reabrir no mesmo navegador recupera fila, ranking, selfies e código.

## Arquivos

O app mora no repositório do site (`meu-site`). O build copia `public/` sem alterar nada, então os arquivos do app são servidos exatamente como estão.

```
tools/karaoke/           ferramentas, não vão para o site
  CLAUDE.md              este documento
  canais.json            canais do YouTube que formam o catálogo
  atualizar-catalogo.mjs baixa a lista de músicas (Node 20.6+)
  atualizar-catalogo.bat atalho do script para Windows, pede a chave
  .env                   chave do YouTube, fora do Git
public/apps/karaoke/     o app, servido em /apps/karaoke/
  index.html             celular: entrada, busca, fila, votação e efeitos
  tv/index.html          TV: preparação, espera, player, votação, nota e parabéns
  sala.js                Host (TV), Guest (celular), regras e protocolo
  catalogo.js            busca local, sem acento e com ordem de relevância
  efeitos.js             partículas em canvas e sons sintetizados
  festa.js               bolo, bandeirinhas, molduras e redução da selfie
  base.css               fontes, cores, animações e os dois temas
  tema.js                escolhe o tema (padrão ou gótico) e solta os morcegos
  catalogo.json          gerado pelo script
  fonts/  vendor/        fontes, PeerJS e gerador de QR locais, com licenças
```

No site, o card fica em `content/apps/karaoke.json` e a arte em `src/apps/_thumbs/karaoke.svg`. Como o `href` é relativo, o build trata o app como estático: não gera página para ele, abre na mesma aba e coloca `/apps/karaoke/` no sitemap.

A versão anterior, fora do site, fica em `Documents/karaoke/` (inclusive a primeira, com servidor Node local). Não é mais a fonte do app.

## Protocolo

- Celular para TV: `{ n, action, body }`. Resposta: `{ re: n, data }` ou `{ re: n, error }`.
- TV para celular: `{ state }` e `{ photo: { id, data } }`. As fotos vão antes do estado que as usa.
- Ações: `photo`, `add`, `remove`, `next`, `pause`, `vote`, `cake`, `effect`. Só na TV: `party`, `reset`, `finish`, `title`.
- Fases do estado: `song`, `voting` (20 s), `result` (11 s) e depois a próxima música.
- `device` identifica o aparelho e nunca é enviado aos outros celulares. Ele impede que o cantor vote em si mesmo e libera o microfone só para quem está no palco.
- Ao abrir a conexão, o celular manda `{ hello: [ids das fotos que já tem] }`. A TV responde só com as fotos que faltam e depois o estado.
- Sinal de vida: o celular manda `{ ping }` a cada 5 s e a TV responde `{ pong }`. Sem notícia por 16 s, o celular reconecta; a TV tira da lista quem ficou 32 s calado.
- `device` vazio ou `'tv'` é recusado na conexão: `'tv'` é reservado à própria TV e liberaria `reset` e os outros comandos exclusivos.

## Decisões que devem ser mantidas

- **Perfil no celular.** Nome e foto ficam em `localStorage.profile`, com a imagem inteira, porque o id da foto só vale na TV que a recebeu. Antes de cada música o celular confere se a TV tem a foto e reenvia se for preciso. A foto do perfil vai para a TV só quando a pessoa coloca uma música.
- **Fila justa.** Cada música entra antes da primeira música de uma "rodada" maior que a sua. A rodada é quantas músicas a pessoa já tem na frente, contando a que está cantando. Nomes iguais sem acento e sem maiúscula contam como a mesma pessoa.

1. **Chave do YouTube fora do site.** Ela fica no `.env` e só o script usa. Nunca coloque no HTML nem no Git.
2. **Nada por cima do player do YouTube.** As regras do player embutido não permitem. Por isso, num efeito, o vídeo encolhe e a festa aparece em volta. Também não baixe nem extraia áudio.
3. **Texto de convidado entra por `textContent`**, nunca por `innerHTML`. A TV valida tudo que chega.
4. **Só chamar `playVideo` ou `pauseVideo` quando a pausa mudar.** Chamar a cada atualização reinicia um vídeo que acabou.
5. **`finish` e `next` recebem o id da música**, para dois pedidos juntos não pularem duas.
6. **Nota surpresa é sorteio** e a tela diz isso. Não apresente como avaliação da voz.
7. **Caminhos relativos**, para funcionar em qualquer subpasta.
8. **Não incluir letras de música.** A letra vem no próprio vídeo.

## Rede e aparelhos fracos

- **Conexão em dados móveis, VPN e redes diferentes.** A conexão direta (WebRTC) não passa em várias dessas redes, e o TURN padrão do PeerJS usa a porta 3478, que elas costumam bloquear. `api/turn.js` (função da Vercel, na raiz do site) entrega credenciais de TURN que funcionam também pela porta 443. Provedor recomendado: Open Relay da Metered (conta grátis, sem cartão; se passar do limite mensal, a retransmissão para, sem cobrança), com as variáveis `METERED_APP` e `METERED_API_KEY` na Vercel. A Cloudflare (`CLOUDFLARE_TURN_KEY_ID` e `CLOUDFLARE_TURN_API_TOKEN`) fica como alternativa: 1.000 GB grátis por mês, mas cobra por GB acima disso e pede cartão. O `sala.js` busca as credenciais em `/api/turn/` antes de abrir a conexão. Sem variáveis, a função responde 204 e o app segue só com os servidores padrão.
- **Rede instável.** Sinal de vida a cada 5 s, reconexão automática e pedidos de música guardados no celular (`localStorage.outbox`) quando a TV não responde. O vídeo em si não pode ser guardado: as regras do player do YouTube não deixam baixar, e um segundo player pré-carregando a próxima música pesaria demais num projetor.
- **Projetor com 1 GB.** O modo leve põe o player em 854 × 480 e amplia na tela, então o YouTube manda 480p. Também desliga as partículas dos efeitos (ficam som e legenda) e mostra menos fotos no mural. A TV grava as fotos separadas do estado, no máximo uma vez por segundo, e só redesenha o mural e o rodapé quando eles mudam. Limite de 50 fotos na memória.
- **Link que não toca.** Antes da confirmação, o celular consulta o oEmbed do YouTube (vídeo existe? pode tocar fora do YouTube? título) e testa o vídeo num player invisível e mudo, que pega restrição de idade e de país. Sem resposta em 10 s, deixa entrar; a TV ainda pula vídeos que falharem.

## Visual

**Tema ativo: padrão.** O tema gótico continua disponível: troque `'padrao'` por `'gotico'` na primeira linha de `tema.js`. Todo o resto do tema gótico só vale com `<html data-tema="gotico">`.

O tema gótico troca as variáveis de cor em `base.css` (ameixa, vinho, marfim, violeta), usa Grenze Gotisch nos títulos (o código da sala continua em Figtree, para não confundir na hora de digitar), solta morcegos voando nas telas (nunca por cima do vídeo), pendura morcegos nas bandeirinhas, faz o bolo preto e vinho com calda vermelha, mistura morcegos ao confete e toca o acorde final em menor, com timbre de órgão.

Tema padrão: azul de karaokê com festa infantil brasileira. Bagel Fat One nos títulos e Figtree no texto. Cores em `base.css`: azul `#1f2fd0`, noite `#070b3f`, amarelo `#ffe14a`, rosa `#ff6fae`, menta `#5fe3c0` e vermelho `#ff5145`.
Elementos próprios: moldura ondulada como cobertura de bolo, velas que se apagam na contagem de quem vai cantar e idade em forma de vela. As animações respeitam `prefers-reduced-motion`.

## Como rodar

Na pasta deste arquivo:

```bash
node build.mjs && npx serve dist
```

Ou, só o app: `npx serve public/apps/karaoke`.

Abra `/tv/` numa janela e a raiz com `#CODIGO` em outra. Para testar com um celular de verdade, publique uma prévia em HTTPS, porque `localhost` não abre no celular e o microfone exige HTTPS.

### Gerar o catálogo

1. Crie um projeto em https://console.cloud.google.com.
2. Ative a **YouTube Data API v3**.
3. Crie uma chave de API, restrita a essa API.
4. Rode `atualizar-catalogo.bat` e cole a chave, ou crie o `.env` com `YOUTUBE_API_KEY=...` e rode `node --env-file=.env atualizar-catalogo.mjs`.
5. Confira se nenhum canal falhou e publique o novo `public/apps/karaoke/catalogo.json`.

Os canais ficam em `canais.json`, pelo @ do canal. Para incluir vídeos soltos, crie `videos.json` com uma lista de ids; eles entram no grupo "Pedidos da galera". Prefira o canal inteiro quando o vídeo vier de um canal de karaokê.

Atualize pelo menos a cada 30 dias, porque os termos da API limitam por quanto tempo os dados podem ficar guardados.

## O que foi testado

Em Chromium, com uma TV e dois celulares simulados, ligados por WebRTC de verdade a um servidor PeerJS local: entrada por código, busca, link, selfie, fila, microfone chegando à TV, efeitos e limite de envio, parabéns, votação, nota, recarga da TV com reconexão e limpeza da festa.

**Não foi testado:** vídeo real do YouTube, API real do YouTube (inclusive se os 7 canais são encontrados), PeerJS Cloud, iPhone, Android, navegador de smart TV e o `.bat` no Windows. No teste, player e API eram simulados.

Para repetir: suba o pacote `peer` localmente, defina `window.KARAOKE_PEER = { host, port, path }` antes dos scripts e simule `https://www.youtube.com/iframe_api`.

## Próximos passos

1. Criar a conta na Metered (Open Relay) e as variáveis `METERED_APP` e `METERED_API_KEY` na Vercel (ver "Rede e aparelhos fracos"), e testar com um celular no 4G.
2. Testar o modo leve no projetor de 1 GB.
4. Se um dia o site ganhar Content-Security-Policy, liberar `www.youtube.com`, `i.ytimg.com`, `0.peerjs.com` (HTTPS e WSS), imagens `data:` e `blob:`. Com Permissions-Policy, liberar `microphone` e `screen-wake-lock`. Hoje o site não tem nenhuma das duas.
5. Avaliar um servidor PeerJS próprio se o público instável incomodar.

### Ideias para depois

- Reações ao vivo durante a música, somadas à nota da plateia.
- Listas por clima: sertanejo, pagode, pop, infantil.
- Recordação da festa: imagem com selfies e ranking para baixar.
- Nota por afinação. Sem a melodia original, dá para medir estabilidade e entrada no tempo, não se a pessoa acertou a música.
- Senha do anfitrião. Hoje qualquer convidado pode pausar, pular e tirar músicas.

# thiagoraphael.com.br

Portfólio do Thiago Raphael, direção "C Editorial". HTML, CSS e JavaScript puros, gerados por um build em Node sem dependências.

## Rodar

```bash
node build.mjs          # gera dist/
npx serve dist          # ou qualquer servidor estático
```

Na Vercel, o `vercel.json` já define o build (`node build.mjs`), a pasta de saída (`dist`), os redirecionamentos das URLs antigas e o cache dos assets.

## Onde fica cada coisa

| Pasta | O que tem |
| --- | --- |
| `content/site.json` | Nome, e-mail, menu, redes, links de orçamento, currículo, podcast e vlog |
| `content/paginas/*.json` | Textos de cada página (títulos, chamadas, CTAs) |
| `content/projetos/*.json` | Um arquivo por projeto (ordem, ficha, blocos, galeria, TODOs) |
| `content/posts/*.md` | Um Markdown por post, com front matter |
| `content/retangulos.json` | Posição, tamanho, cor e rotação dos retângulos de cada cena |
| `src/styles/tokens.css` | Tokens do Design System, copiados sem alteração do `:root` oficial |
| `src/components/` | Icon, Button, Tag/TagList, SectionTitle, RotatedRect/Retangulos, Marquee, NavPills, Picture, ProjectCard, BlogPostCard, Header, Footer, Layout |
| `src/pages/` | Uma função por página; cada uma devolve as rotas que gera |
| `public/` | Arquivos copiados como estão (fontes, logos, ícones, imagens otimizadas, OG) |
| `tools/` | Ferramentas de desenvolvimento que não rodam no deploy |

Destaque em Velzyland: escreva `[[palavra]]` no texto do JSON. Uma por bloco.

## Adicionar conteúdo

- **Projeto:** crie `content/projetos/<slug>.json` copiando um existente. A ordem vem do campo `ordem`.
- **Post:** crie `content/posts/<slug>.md` com `slug`, `titulo`, `resumo`, `tags`, `data`, `categoria` e, se tiver, `capa` e `capaAlt`.
- **Imagem:** coloque o PNG/JPG em `tools/source/` e rode `cd tools && npm i && npm run images`. Use o nome do arquivo (sem extensão) no campo `thumb`, `capa` ou `img`.
- **Imagens Open Graph:** depois de mudar títulos, rode `cd tools && npm run og`.

O build falha se uma página não tiver exatamente um `<h1>` ou se alguma `<img>` estiver sem `alt`, e atualiza o `TODO.md` com o conteúdo que ainda falta.

## Site de design (`design/`)

O design.thiagoraphael.com.br mora em `design/` e sai de um build próprio, publicado por um segundo projeto na Vercel com **Root Directory** em `design`. Tokens, fontes, logos, `Layout` e `Picture` são os mesmos daqui: mudar um deles muda os dois sites.

```bash
npm run build:design    # gera design/dist/
npm run dev:design      # build + servidor local
```

Imagens: os originais ficam fora do repositório, nas pastas `cheia`, `dupla`, `quarto` e `mini` (o tamanho em que a imagem aparece). Para gerar:

```bash
cd tools
npm i
npm run images:design -- "C:\caminho\dos\originais"
```

Conteúdo do design, tudo em `design/content/`:

| Arquivo | O que tem |
| --- | --- |
| `cases/<slug>.json` | Um por case: título, ficha, cores, seções e galeria. O nome do arquivo é a URL e `ordem` define a sequência |
| `paginas/*.json` | Textos da home, das Artes Pessoais e do 404 |
| `imagens.json` | Descrição (alt) de cada imagem |
| `site.json` | Menu, links e rodapé |

Mudou um título ou o campo `og` de um case? Gere as capas de compartilhamento de novo: `cd tools && npm run og:design`.

Na `galeria`, cada lista é uma linha e a quantidade de nomes é a quantidade de imagens lado a lado. Destaque em Velzyland: `[[palavra]]`. O build para e avisa se uma imagem não existir ou estiver sem descrição.

Enquanto `design/content/site.json` tiver `"publicado": false`, as páginas saem com `noindex`.

// Imagens de compartilhamento (1200 × 630) do site de design, em design/public/og/.
// Usa os textos de design/content/ e as imagens já otimizadas. Rode depois de mudar um título
// ou o campo "og" de um case (os nomes das imagens que aparecem na capa):
//   cd tools && npm i && npm run og:design
import { readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { esc } from '../src/lib/html.mjs';
import { lerConteudo } from '../design/src/lib/conteudo.mjs';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const url = (p) => pathToFileURL(join(raiz, p)).href;
const tokens = await readFile(join(raiz, 'src/styles/tokens.css'), 'utf8');
const fontes = (await readFile(join(raiz, 'src/styles/fonts.css'), 'utf8')).replace(/url\("\/assets\//g, `url("${url('public/assets/')}`);
const { imagens, paginas, cases } = await lerConteudo(join(raiz, 'design/content'));

const css = `${tokens}${fontes}
html,body{margin:0}
.og{width:1200px;height:630px;display:grid;grid-template-columns:640px 560px;background:var(--tr-escuro);color:var(--tr-claro);overflow:hidden}
.texto{display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;padding:56px 40px 52px 56px;min-width:0}
.rotulo{font:400 21px/1.4 var(--font-mono);letter-spacing:.04em;text-transform:uppercase;color:var(--cor)}
.titulo{font:italic 900 108px/.92 var(--font-display);letter-spacing:-.02em;text-transform:uppercase}
.titulo b{font-weight:inherit;color:var(--cor)}
.junto{white-space:nowrap}
.marca{display:flex;align-items:center;gap:14px;font:400 21px/1 var(--font-mono);text-transform:uppercase;color:#B5B5B5}
.marca img{height:42px}
.fotos{display:grid;height:630px;gap:6px}
.fotos img{width:100%;height:100%;object-fit:cover;min-height:0;min-width:0;display:block}
.n1{grid-template:1fr/1fr}
.n4{grid-template:repeat(2,minmax(0,1fr))/repeat(2,minmax(0,1fr))}`;

const foto = (n) => url(`design/public/assets/img/${n}-${imagens[n].widths.at(-1)}.avif`);
const cor = (t) => esc(t).replace(/(\S*?)\[\[(.+?)\]\](\S*)/g, (_, a, p, d) => (a.endsWith('-') ? `${a}<b>${p}</b>${d}` : `<span class="junto">${a}<b>${p}</b>${d}</span>`));
const modelo = ({ rotulo, titulo, destaque, fotos }) => `<div class="og" style="--cor:${destaque}">
  <div class="texto"><span class="rotulo">${esc(rotulo)}</span><span class="titulo" id="t">${cor(titulo)}</span><span class="marca"><img src="${url('public/assets/logos/horizontal-claro.svg')}" alt="">design</span></div>
  <div class="fotos n${fotos.length}">${fotos.map((n) => `<img src="${foto(n)}" alt="">`).join('')}</div>
</div>`;

const { home, 'artes-pessoais': artes } = paginas;
const capas = {
  home: { rotulo: home.rotulo, titulo: home.og.titulo, destaque: '#D8FB81', fotos: home.og.imagens },
  'artes-pessoais': { rotulo: artes.rotulo, titulo: artes.h1, destaque: artes.cor, fotos: artes.og },
};
for (const c of cases) capas[c.slug] = { rotulo: c.tags.join(' · '), titulo: c.titulo, destaque: c.cor, fotos: c.og || [c.card.img] };

const navegador = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
const tmp = join(raiz, 'tools/.og-tmp.html');
for (const [nome, capa] of Object.entries(capas)) {
  const saida = join(raiz, `design/public/og/${nome}.jpg`);
  await mkdir(dirname(saida), { recursive: true });
  await writeFile(tmp, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${css}</style></head><body>${modelo(capa)}</body></html>`);
  await pagina.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  // Diminui o título até caber na coluna, sem passar de 4 linhas.
  await pagina.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode()));
    const t = document.getElementById('t');
    let s = 108;
    while ((t.scrollWidth > 544 || t.getBoundingClientRect().width > 544 || t.getBoundingClientRect().height > s * 0.92 * 4.1) && s > 48) t.style.fontSize = `${(s -= 4)}px`;
  });
  await pagina.screenshot({ path: saida, type: 'jpeg', quality: 84 });
  console.log(nome);
}
await navegador.close();
await rm(tmp, { force: true });

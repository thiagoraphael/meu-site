// Build do design.thiagoraphael.com.br. Usa os tokens, as fontes, os logos e os
// componentes do site de dev (../src e ../public) e grava em design/dist/.
//   node design/build.mjs
import { readFile, readdir, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { toString } from '../src/lib/html.mjs';
import { validarPagina } from '../src/lib/validar.mjs';
import { useImages, imageUrl } from '../src/components/Picture.mjs';
import { lerConteudo } from './src/lib/conteudo.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const DEV = join(HERE, '..');
const OUT = join(HERE, 'dist');
const list = async (p) => (existsSync(join(HERE, p)) ? (await readdir(join(HERE, p))).sort() : []);

// ---------- Conteúdo ----------
const { site, imagens, alts, paginas, cases } = await lerConteudo(join(HERE, 'content'));
useImages(imagens, { skeleton: false });

// ---------- Assets ----------
await rm(OUT, { recursive: true, force: true });
await mkdir(join(OUT, 'assets/css'), { recursive: true });
for (const p of ['assets/fonts', 'assets/logos', 'assets/icons']) {
  await cp(join(DEV, 'public', p), join(OUT, p), { recursive: true });
}
if (existsSync(join(HERE, 'public'))) await cp(join(HERE, 'public'), OUT, { recursive: true });

const cssFiles = [
  ...['tokens.css', 'fonts.css', 'base.css', 'components/media.css', 'components/marquee.css'].map((f) => join(DEV, 'src/styles', f)),
  ...(await list('src/styles')).map((f) => join(HERE, 'src/styles', f)),
];
let css = '';
for (const f of cssFiles) css += `${await readFile(f, 'utf8')}\n`;
const js = await readFile(join(HERE, 'src/scripts/design.js'), 'utf8');
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 8);
const assets = { css: `/assets/css/design.${hash(css)}.css`, js: `/assets/js/design.${hash(js)}.js` };
await mkdir(join(OUT, 'assets/js'), { recursive: true });
await writeFile(join(OUT, assets.css), css);
await writeFile(join(OUT, assets.js), js);

// ---------- Páginas ----------
const analytics = process.env.VERCEL === '1' ? site.analytics : null;
const videos = new Set((await list('public/assets/video')).map((f) => f.replace('.mp4', '')));
const ctx = { site, paginas, cases, imagens, alts, videos, assets, analytics };
const rotas = [];
for (const f of (await list('src/pages')).filter((x) => x.endsWith('.mjs'))) {
  const mod = await import(pathToFileURL(join(HERE, 'src/pages', f)).href);
  for (const r of await mod.default(ctx)) {
    const file = r.path.endsWith('/') ? join(OUT, r.path, 'index.html') : join(OUT, r.path);
    const out = toString(r.html);
    validarPagina(r.path, out);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, out);
    rotas.push(r);
  }
}

// Todo link interno precisa levar a uma página que existe, e toda âncora a um id.
const paths = new Map(rotas.map((r) => [r.path, toString(r.html)]));
for (const [de, out] of paths) {
  for (const [, href] of out.matchAll(/<a [^>]*href="([/#][^"]*)"/g)) {
    const [caminho, id] = href.split('#');
    const alvo = paths.get(caminho || de);
    if (!alvo) throw new Error(`${de}: link quebrado → ${href}`);
    if (id && !alvo.includes(`id="${id}"`)) throw new Error(`${de}: âncora não existe → ${href}`);
  }
}

// Título e descrição que o Google corta, e capa de compartilhamento que não existe, também derrubam o build.
for (const [de, out] of paths) {
  const [, t] = out.match(/<title>(.*?)<\/title>/);
  const [, d] = out.match(/<meta name="description" content="(.*?)">/);
  const [, og] = out.match(/<meta property="og:image" content="(.*?)">/);
  if (t.length > 62) throw new Error(`${de}: título com ${t.length} caracteres (máximo 62)`);
  if (d.length > 160) throw new Error(`${de}: descrição com ${d.length} caracteres (máximo 160)`);
  if (!existsSync(join(OUT, new URL(og).pathname))) throw new Error(`${de}: falta a capa ${new URL(og).pathname}. Rode: cd tools && npm run og:design`);
}

// ---------- SEO ----------
// Enquanto site.json tiver "publicado": false, nada é indexado.
const abs = (p) => new URL(p, site.url).href;
if (site.publicado) {
  const urls = rotas.filter((r) => !r.noindex && r.path.endsWith('/')).map((r) => {
    const fotos = [...new Set(r.imagens || [])].map((n) => `<image:image><image:loc>${abs(imageUrl(n, 1600, 'avif'))}</image:loc></image:image>`);
    return `  <url><loc>${abs(r.path)}</loc>${fotos.join('')}</url>`;
  });
  await writeFile(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`);
}
await writeFile(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n${site.publicado ? `\nSitemap: ${abs('/sitemap.xml')}\n` : ''}`);

console.log(`ok: ${cases.length} cases, ${rotas.length} páginas em design/dist/${site.publicado ? '' : ' · fora do Google (publicado: false)'}`);

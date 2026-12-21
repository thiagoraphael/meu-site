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
import { useImages } from '../src/components/Picture.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const DEV = join(HERE, '..');
const OUT = join(HERE, 'dist');
const readJson = async (p) => JSON.parse(await readFile(join(HERE, p), 'utf8'));
const list = async (p) => (existsSync(join(HERE, p)) ? (await readdir(join(HERE, p))).sort() : []);

// ---------- Conteúdo ----------
const site = await readJson('content/site.json');
const paginas = {};
for (const f of await list('content/paginas')) {
  if (f.endsWith('.json')) paginas[f.replace('.json', '')] = await readJson(`content/paginas/${f}`);
}
useImages(existsSync(join(HERE, 'content/_images.json')) ? await readJson('content/_images.json') : {});

// ---------- Assets ----------
await rm(OUT, { recursive: true, force: true });
await mkdir(join(OUT, 'assets/css'), { recursive: true });
for (const p of ['assets/fonts', 'assets/logos', 'assets/icons', 'og/default.png']) {
  await cp(join(DEV, 'public', p), join(OUT, p), { recursive: true });
}
if (existsSync(join(HERE, 'public'))) await cp(join(HERE, 'public'), OUT, { recursive: true });

const cssFiles = [
  ...['tokens.css', 'fonts.css', 'base.css', 'components/media.css'].map((f) => join(DEV, 'src/styles', f)),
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
const ctx = { site, paginas, assets, analytics };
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

// ---------- SEO ----------
// Enquanto site.json tiver "publicado": false, nada é indexado.
const abs = (p) => new URL(p, site.url).href;
if (site.publicado) {
  const urls = rotas.filter((r) => !r.noindex && r.path.endsWith('/')).map((r) => `  <url><loc>${abs(r.path)}</loc></url>`);
  await writeFile(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
}
await writeFile(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n${site.publicado ? `\nSitemap: ${abs('/sitemap.xml')}\n` : ''}`);

console.log(`ok: ${rotas.length} páginas em design/dist/${site.publicado ? '' : ' · fora do Google (publicado: false)'}`);

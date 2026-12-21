// Imagens do site de design. Os originais ficam FORA do repositório, separados por tamanho de uso:
//   <pasta>/cheia  largura total da página
//   <pasta>/dupla  2 ou 3 por linha
//   <pasta>/quarto 4 ou 5 por linha
//   <pasta>/mini   6 ou 7 por linha
// Gera AVIF em todas as larguras e um WebP só, de reserva pra navegador antigo, em design/public/assets/img/ e atualiza design/content/_images.json.
// Pode rodar só com as novas: o que já foi gerado continua no manifesto.
//   cd tools && npm i && npm run images:design -- "C:\caminho\dos\originais"
import { readdir, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join, parse } from 'node:path';
import sharp from 'sharp';

const LARGURAS = { cheia: [640, 1080, 1600], dupla: [400, 800, 1200], quarto: [360, 720], mini: [220, 440] };
const origem = process.argv[2];
if (!origem) throw new Error('Diga onde estão os originais: npm run images:design -- <pasta>');

const design = fileURLToPath(new URL('../design/', import.meta.url));
const destino = join(design, 'public/assets/img');
const arqManifesto = join(design, 'content/_images.json');
await mkdir(destino, { recursive: true });
const manifesto = existsSync(arqManifesto) ? JSON.parse(await readFile(arqManifesto, 'utf8')) : {};

const gravar = () => writeFile(arqManifesto, `${JSON.stringify(Object.fromEntries(Object.entries(manifesto).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);

for (const [tamanho, passos] of Object.entries(LARGURAS)) {
  const pasta = join(origem, tamanho);
  if (!existsSync(pasta)) continue;
  for (const file of (await readdir(pasta)).sort()) {
    if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
    const { name } = parse(file);
    const buf = await readFile(join(pasta, file));
    const v = createHash('sha1').update(buf).digest('hex').slice(0, 8);
    const { width, height } = await sharp(buf).metadata();
    // Nunca amplia: original menor que o passo entra com a largura dele.
    const widths = [...new Set(passos.map((w) => Math.min(w, width)))];
    const webp = [widths[Math.min(1, widths.length - 1)]];
    // Original igual ao da última vez: não gera de novo.
    const saidas = [...widths.map((w) => [w, 'avif', { quality: 45, effort: 4 }]), ...webp.map((w) => [w, 'webp', { quality: 70 }])]
      .map(([w, tipo, opcoes]) => ({ w, tipo, opcoes, arq: join(destino, `${name}-${w}.${tipo}`) }));
    if (manifesto[name]?.v === v && saidas.every((x) => existsSync(x.arq))) continue;
    for (const { w, tipo, opcoes, arq } of saidas) await sharp(buf).resize({ width: w }).toFormat(tipo, opcoes).toFile(arq);
    manifesto[name] = { v, width, height, widths, webp };
    await gravar();
    console.log(`${name}: ${widths.join(', ')}`);
  }
}

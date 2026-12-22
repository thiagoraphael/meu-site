// Galeria em linhas: cada lista de nomes é uma linha, e as imagens dividem a largura
// pela proporção de cada uma, então ficam todas com a mesma altura e sem corte.
import { html } from '../../../src/lib/html.mjs';
import { Picture, imageUrl } from '../../../src/components/Picture.mjs';

const CONTEUDO = 1272; // largura útil do container (--grid-max menos as margens)

/** Imagem com a descrição de imagens.json. Se existir vídeo com o mesmo nome, ele entra no lugar. */
export function Imagem(ctx, nome, { sizes, ratio, eager } = {}) {
  const { width, height } = ctx.imagens[nome];
  if (ctx.videos.has(nome)) {
    return html`<div class="d-video" data-video><video src="/assets/video/${nome}.mp4" poster="${imageUrl(nome, 1600, 'avif')}" width="${width}" height="${height}" aria-label="${ctx.alts[nome]}" autoplay muted loop playsinline preload="metadata"></video><button class="d-video__botao" type="button" aria-label="Pausar vídeo" hidden></button></div>`;
  }
  return Picture({ name: nome, alt: ctx.alts[nome], sizes, eager, ratio: ratio || `${width}/${height}` });
}

function Linha(ctx, nomes, { carrossel, eager }) {
  const prop = nomes.map((n) => ctx.imagens[n].width / ctx.imagens[n].height);
  const soma = prop.reduce((a, b) => a + b, 0);
  const qtd = nomes.length;
  return html`<div class="d-linha" data-qtd="${qtd}">${nomes.map((n, i) => {
    const parte = prop[i] / soma;
    const inteira = qtd === 1 || ((qtd === 3 || qtd === 5) && i === 0);
    const celular = carrossel ? 42 : inteira ? 100 : qtd === 6 ? 33 : 50;
    const sizes = `(max-width: 640px) ${celular}vw, (max-width: 1392px) ${Math.ceil(parte * 92)}vw, ${Math.ceil(parte * CONTEUDO)}px`;
    return html`<div style="flex-grow:${prop[i].toFixed(4)}">${Imagem(ctx, n, { sizes, eager })}</div>`;
  })}</div>`;
}

/** carrossel: no celular as linhas viram uma faixa que rola pro lado (listas de 6 ou 7 posts). */
export function Galeria(ctx, linhas, { carrossel = false, rotulo = 'Galeria', eager = false } = {}) {
  const conteudo = linhas.map((l, i) => Linha(ctx, l, { carrossel, eager: eager && i === 0 }));
  return carrossel
    ? html`<div class="d-galeria d-galeria--carrossel" role="group" aria-label="${rotulo}" tabindex="0">${conteudo}</div>`
    : html`<div class="d-galeria">${conteudo}</div>`;
}

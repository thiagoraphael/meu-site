// Topo dos cases e das Artes Pessoais: rótulo, título gigante, texto e ficha.
import { html } from '../../../src/lib/html.mjs';
import { titulo } from '../lib/titulo.mjs';

export function Abertura({ rotulo, h1, texto, ficha }) {
  return html`<header class="d-abertura container">
  <p class="d-rotulo d-rotulo--cor">${rotulo}</p>
  <h1 class="display d-abertura__titulo">${titulo(h1, { accent: 'cor' })}</h1>
  <div class="d-abertura__corpo">
    <div class="d-abertura__texto">${[texto].flat().map((p) => html`<p>${p}</p>`)}</div>
    <dl class="d-ficha">${ficha.map((f) => html`<div><dt>${f.k}</dt><dd>${f.v}</dd></div>`)}</dl>
  </div>
</header>`;
}

/** Bloco colorido no fim da página: próximo case ou volta pra home. */
export function Bloco({ href, rotulo, nome, cor }) {
  return html`<a class="d-bloco on-light" href="${href}" style="--bloco:${cor}"><span class="container"><span class="d-rotulo">${rotulo}</span><span class="display d-bloco__nome">${nome}</span></span></a>`;
}

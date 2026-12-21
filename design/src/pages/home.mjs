import { html, raw, toString } from '../../../src/lib/html.mjs';
import { imageUrl } from '../../../src/components/Picture.mjs';
import { titulo } from '../lib/titulo.mjs';
import { Page } from '../components/Page.mjs';

// "{quero-um-pet}" no h1 vira a pílula com o símbolo da marca. É enfeite: o alt vazio mantém a frase limpa pro leitor de tela.
const comPilulas = (texto, pilulas) => raw(toString(texto).replace(/\{([\w-]+)\}/g, (_, k) =>
  toString(html`<img class="d-pilula" src="${imageUrl(pilulas[k], 720, 'webp')}" alt="" width="120" height="50">`)));

export default function home(ctx) {
  const { site } = ctx;
  const c = ctx.paginas.home;
  return [{
    path: '/',
    html: Page(ctx, { title: c.titulo, description: c.descricao, path: '/' }, html`
<section class="d-hero container">
  <p class="d-rotulo">${c.rotulo}</p>
  <h1 class="display d-hero__titulo">${comPilulas(titulo(c.h1, { accent: 'lima' }), c.pilulas)}</h1>
  <p class="d-hero__texto">${c.texto}</p>
</section>
<section class="d-contato on-light" id="contato" aria-labelledby="contato-titulo">
  <div class="container d-contato__inner">
    <p class="d-rotulo">${c.contato.rotulo}</p>
    <h2 class="display d-contato__titulo" id="contato-titulo">${titulo(c.contato.titulo, { accent: 'roxo' })}</h2>
    <div class="d-contato__acoes">
      <a class="d-btn d-btn--escuro" href="${site.orcamento.href}">${site.orcamento.label} ↗</a>
      <a class="d-btn d-btn--linha" href="${site.instagram.href}">${site.instagram.label}</a>
    </div>
  </div>
</section>`),
  }];
}

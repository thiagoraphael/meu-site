import { html, rich } from '../../../src/lib/html.mjs';
import { Page } from '../components/Page.mjs';

export default function home(ctx) {
  const { site } = ctx;
  const c = ctx.paginas.home;
  return [{
    path: '/',
    html: Page(ctx, { title: c.titulo, description: c.descricao, path: '/' }, html`
<section class="d-hero container">
  <p class="d-rotulo">${c.rotulo}</p>
  <h1 class="display d-hero__titulo">${rich(c.h1, { accent: 'lima' })}</h1>
  <p class="d-hero__texto">${c.texto}</p>
</section>
<section class="d-contato on-light" id="contato" aria-labelledby="contato-titulo">
  <div class="container d-contato__inner">
    <p class="d-rotulo">${c.contato.rotulo}</p>
    <h2 class="display d-contato__titulo" id="contato-titulo">${rich(c.contato.titulo, { accent: 'roxo' })}</h2>
    <div class="d-contato__acoes">
      <a class="d-btn d-btn--escuro" href="${site.orcamento.href}">${site.orcamento.label} ↗</a>
      <a class="d-btn d-btn--linha" href="${site.instagram.href}">${site.instagram.label}</a>
    </div>
  </div>
</section>`),
  }];
}

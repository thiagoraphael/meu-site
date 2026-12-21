import { html } from '../../../src/lib/html.mjs';
import { titulo } from '../lib/titulo.mjs';
import { Page } from '../components/Page.mjs';

export default function notFound(ctx) {
  const c = ctx.paginas['404'];
  return [{
    path: '/404.html',
    noindex: true,
    html: Page(ctx, { title: c.titulo, description: c.descricao, path: '/404.html', noindex: true }, html`
<section class="d-hero container">
  <h1 class="display d-hero__titulo">${titulo(c.h1, { accent: 'lima' })}</h1>
  <p class="d-hero__texto">${c.texto}</p>
  <a class="d-btn d-btn--lima" href="/">${c.voltar}</a>
</section>`),
  }];
}

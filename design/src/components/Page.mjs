// Casca de toda página do site de design: header, conteúdo e footer dentro do Document compartilhado.
import { html } from '../../../src/lib/html.mjs';
import { Document } from '../../../src/components/Layout.mjs';

function Header(site) {
  return html`<header class="d-header container">
  <a class="d-header__logo" href="/" aria-label="Thiago Raphael design, página inicial"><img src="/assets/logos/horizontal-claro.svg" alt="" width="151" height="36"><span>design</span></a>
  <nav class="d-header__nav" aria-label="Principal">${site.nav.map((l) => html`<a href="${l.href}">${l.label}</a>`)}<a href="${site.dev.href}">${site.dev.label} ↗</a></nav>
  <a class="d-btn d-btn--lima" href="${site.contato.href}">${site.contato.label}</a>
</header>`;
}

function Footer(site) {
  return html`<footer class="d-footer container">
  <span class="d-footer__marca"><img src="/assets/logos/th-lima.svg" alt="" width="25" height="24">${site.legal} · ${new URL(site.url).host}</span>
  <span>${site.local}</span>
</footer>`;
}

export function Page(ctx, meta, conteudo) {
  const noindex = meta.noindex || !ctx.site.publicado;
  return Document(ctx, { og: '/og/home.jpg', ...meta, noindex }, html`${Header(ctx.site)}
<main id="conteudo" tabindex="-1">${conteudo}</main>
${Footer(ctx.site)}`);
}

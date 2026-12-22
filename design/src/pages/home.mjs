import { html, raw, toString } from '../../../src/lib/html.mjs';
import { imageUrl } from '../../../src/components/Picture.mjs';
import { Marquee } from '../../../src/components/Marquee.mjs';
import { titulo } from '../lib/titulo.mjs';
import { dadosHome } from '../lib/dados.mjs';
import { Page } from '../components/Page.mjs';
import { Imagem } from '../components/Galeria.mjs';

// "{quero-um-pet}" no h1 vira a pílula com o símbolo da marca. É enfeite: o alt vazio mantém a frase limpa pro leitor de tela.
// Só a primeira imagem vai no HTML. As outras ficam em data-troca e o design.js carrega depois da página.
const comPilulas = (texto, pilulas) => raw(toString(texto).replace(/\{([\w-]+)\}/g, (_, k) => {
  const [primeira, ...outras] = pilulas[k].map((x) => imageUrl(x, 440, 'webp'));
  return toString(html`<span class="d-pilula" data-troca="${outras.join(' ')}"><img src="${primeira}" alt="" width="120" height="50"></span>`);
}));

function Card(ctx, c) {
  const cheia = c.card.formato === 'cheia';
  return html`<li class="${cheia ? 'd-card d-card--cheia' : 'd-card'}"><a href="${c.url}">
  ${Imagem(ctx, c.card.img, {
    ratio: cheia ? '16/8.5' : '1/1',
    sizes: cheia ? '(max-width: 1392px) 92vw, 1272px' : '(max-width: 640px) 92vw, (max-width: 1392px) 46vw, 624px',
  })}
  <div class="d-card__pe"><h3 class="display">${c.nome}</h3><p class="d-card__tags">${c.card.tags}</p></div>
</a></li>`;
}

export default function home(ctx) {
  const { site, cases } = ctx;
  const c = ctx.paginas.home;
  const campanhas = cases.filter((x) => x.tipo === 'campanha').length;
  const n = (x) => `(${String(x).padStart(2, '0')})`;
  const contagem = `${n(cases.length - campanhas)} identidades · ${n(campanhas)} campanhas · ${n(ctx.paginas['artes-pessoais'].galeria.flat().length)} artes`;

  return [{
    path: '/',
    html: Page(ctx, { title: c.titulo, description: c.descricao, path: '/', ogAlt: `${c.titulo}: mosaico com quatro trabalhos`, jsonLd: dadosHome(ctx) }, html`
<section class="d-hero container">
  <p class="d-rotulo">${c.rotulo}</p>
  <h1 class="display d-hero__titulo">${comPilulas(titulo(c.h1, { accent: 'lima' }), c.pilulas)}</h1>
  <div class="d-hero__pe">
    <p class="d-hero__texto">${c.texto}</p>
    <a class="d-link" href="#trabalhos">Ver trabalhos ↓</a>
  </div>
</section>
${Marquee(c.faixa, { variant: 'faixa', label: 'O que eu faço' })}
<section class="d-parte container" id="trabalhos" aria-labelledby="trabalhos-titulo">
  <div class="d-parte__topo">
    <h2 class="display d-parte__titulo" id="trabalhos-titulo">${titulo(c.trabalhos.titulo, { accent: 'lima' })}</h2>
    <p class="d-rotulo d-rotulo--apoio">${contagem}</p>
  </div>
  <ul class="d-cards" role="list">${cases.map((x) => Card(ctx, x))}</ul>
</section>
<section class="d-parte d-parte--arte container" aria-labelledby="arte-titulo">
  <div class="d-parte__topo">
    <h2 class="display d-parte__titulo" id="arte-titulo">${titulo(c.arte.titulo, { accent: 'rosa' })}</h2>
    <p class="d-parte__texto">${c.arte.texto}</p>
  </div>
  <div class="d-artes">${c.arte.galeria.map((x) => Imagem(ctx, x, { ratio: '4/5', sizes: '(max-width: 640px) 46vw, (max-width: 1392px) 23vw, 306px' }))}</div>
  <a class="d-btn d-btn--claro" href="/artes-pessoais/">${c.arte.link} →</a>
</section>
<section class="d-sobre on-light" id="sobre" aria-labelledby="sobre-titulo">
  <div class="container d-sobre__inner">
    <div class="d-sobre__texto">
      <p class="d-rotulo">${c.sobre.rotulo}</p>
      <h2 class="display d-sobre__titulo" id="sobre-titulo">${titulo(c.sobre.titulo, { accent: 'roxo' })}</h2>
      ${c.sobre.texto.map((p) => html`<p>${p}</p>`)}
      <div class="d-acoes">
        <a class="d-btn d-btn--linha" href="${site.instagram.href}">Instagram ↗</a>
        <a class="d-btn d-btn--linha" href="${site.dev.href}">Portfólio dev ↗</a>
        <a class="d-btn d-btn--escuro" href="${site.contato.href}">${site.contato.label}</a>
      </div>
    </div>
    <div class="d-sobre__img">${Imagem(ctx, c.sobre.img, { sizes: '(max-width: 860px) 92vw, 600px' })}</div>
  </div>
</section>
<section class="d-parte container" id="servicos" aria-labelledby="servicos-titulo">
  <h2 class="d-rotulo" id="servicos-titulo">${c.servicos.rotulo}</h2>
  <ol class="d-servicos" role="list">${c.servicos.itens.map((s, i) => html`<li><span class="display">${s}</span><span aria-hidden="true">${String(i + 1).padStart(2, '0')}</span></li>`)}</ol>
</section>
<section class="d-contato on-light" id="contato" aria-labelledby="contato-titulo">
  <div class="container d-contato__inner">
    <p class="d-rotulo">${c.contato.rotulo}</p>
    <h2 class="display d-contato__titulo" id="contato-titulo">${titulo(c.contato.titulo, { accent: 'roxo' })}</h2>
    <div class="d-acoes">
      <a class="d-btn d-btn--escuro" href="${site.orcamento.href}">${site.orcamento.label} ↗</a>
      <a class="d-btn d-btn--linha" href="${site.instagram.href}">${site.instagram.label}</a>
    </div>
    <img class="d-contato__marca" src="/assets/logos/th-escuro.svg" alt="" width="240" height="235" loading="lazy">
  </div>
</section>`),
  }];
}

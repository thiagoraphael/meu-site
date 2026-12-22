// Uma página por arquivo em content/cases/.
import { html, plain } from '../../../src/lib/html.mjs';
import { titulo } from '../lib/titulo.mjs';
import { Page } from '../components/Page.mjs';
import { Abertura, Bloco } from '../components/Abertura.mjs';
import { Galeria } from '../components/Galeria.mjs';

function Secao(ctx, s, primeira) {
  const galeria = s.galeria ? Galeria(ctx, s.galeria, { carrossel: s.carrossel, rotulo: plain(s.titulo), eager: primeira }) : '';
  if (!s.titulo) return html`<section class="d-secao container">${galeria}</section>`;
  return html`<section class="d-secao container${s.rotulo ? ' d-secao--parte' : ''}">
  ${s.rotulo ? html`<p class="d-rotulo d-rotulo--cor">${s.rotulo}</p>` : ''}
  <div class="d-secao__topo"><h2 class="display">${titulo(s.titulo, { accent: 'cor' })}</h2>${s.texto ? html`<p>${s.texto}</p>` : ''}</div>
  ${galeria}
</section>`;
}

export default function cases(ctx) {
  return ctx.cases.map((c) => ({
    path: c.url,
    html: Page(ctx, { title: `${c.nome} · Design por Thiago Raphael`, description: c.descricao, path: c.url }, html`
<article style="--cor:${c.cor};--cor-rotulo:${c.corRotulo || c.cor}">
${Abertura({ rotulo: [`Case ${String(c.ordem).padStart(2, '0')}`, ...c.tags].join(' · '), h1: c.titulo, texto: c.texto, ficha: c.ficha })}
${c.secoes.map((s, i) => Secao(ctx, s, i === 0))}
</article>
${Bloco({ href: c.proximo.url, rotulo: 'Próximo case →', nome: c.proximo.nomeCurto || c.proximo.nome, cor: c.proximo.corBloco || c.proximo.cor })}`),
  }));
}

import { html } from '../../../src/lib/html.mjs';
import { dadosArtes } from '../lib/dados.mjs';
import { Page } from '../components/Page.mjs';
import { Abertura, Bloco } from '../components/Abertura.mjs';
import { Galeria } from '../components/Galeria.mjs';

export default function artesPessoais(ctx) {
  const c = ctx.paginas['artes-pessoais'];
  const url = '/artes-pessoais/';
  const og = '/og/artes-pessoais.jpg';
  return [{
    path: url,
    imagens: c.galeria.flat(),
    html: Page(ctx, { title: c.titulo, description: c.descricao, path: url, og, ogAlt: 'Mosaico com quatro artes: Senna, Lady Gaga, Fernanda Torres e Race Week Miami', jsonLd: dadosArtes(ctx, c, url, og) }, html`
<article style="--cor:${c.cor};--cor-rotulo:${c.cor}">
${Abertura(c)}
<section class="d-secao container">${Galeria(ctx, c.galeria, { eager: true })}</section>
</article>
${Bloco({ href: c.voltar.href, rotulo: '← Voltar', nome: c.voltar.label, cor: 'var(--tr-lima)' })}`),
  }];
}

// Dados estruturados (schema.org). A pessoa é a mesma do site de dev: o "id" liga os dois sites pro Google.
import { plain } from '../../../src/lib/html.mjs';
import { imageUrl } from '../../../src/components/Picture.mjs';
import { breadcrumb } from '../../../src/lib/page.mjs';

const abs = (site, p) => new URL(p, site.url).href;
const pessoa = (site) => ({ '@type': 'Person', '@id': site.autor.id, name: site.autor.nome, url: site.autor.url });

export const dadosHome = ({ site, paginas, cases }) => [
  {
    '@type': 'WebSite', '@id': `${site.url}/#site`, name: site.nome, url: `${site.url}/`, inLanguage: 'pt-BR',
    description: paginas.home.descricao, publisher: { '@id': site.autor.id },
  },
  {
    ...pessoa(site),
    jobTitle: 'Designer de identidade visual e desenvolvedor front-end',
    knowsAbout: paginas.home.servicos.itens,
    address: { '@type': 'PostalAddress', addressLocality: 'Barbacena', addressRegion: 'MG', addressCountry: 'BR' },
    sameAs: [site.instagram.href, site.dev.href, site.behance.href],
  },
  {
    '@type': 'ItemList', name: plain(paginas.home.trabalhos.titulo),
    itemListElement: cases.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.nome, url: abs(site, c.url) })),
  },
];

const obra = (site, { url, nome, descricao, ano, tags, og, nomes, alts }) => ({
  '@type': 'CreativeWork', name: nome, description: descricao, url: abs(site, url), inLanguage: 'pt-BR',
  ...(/^\d{4}$/.test(ano || '') && { dateCreated: ano }),
  keywords: tags.join(', '), creator: pessoa(site),
  image: [abs(site, og), ...nomes.slice(0, 6).map((n) => ({ '@type': 'ImageObject', contentUrl: abs(site, imageUrl(n, 1600, 'avif')), caption: alts[n], creditText: site.autor.nome, creator: { '@id': site.autor.id } }))],
});

export const dadosCase = ({ site, alts }, c, og) => [
  obra(site, {
    url: c.url, nome: c.nome, descricao: c.descricao, ano: c.ficha.find((f) => f.k === 'Ano')?.v,
    tags: c.tags, og, alts, nomes: c.secoes.flatMap((s) => (s.galeria || []).flat()),
  }),
  breadcrumb(site, [[c.nome, c.url]]),
];

export const dadosArtes = ({ site, alts }, c, url, og) => [
  obra(site, { url, nome: 'Artes Pessoais Vol.1', descricao: c.descricao, ano: c.ficha.find((f) => f.k === 'Ano')?.v, tags: ['Direção de arte', 'Manipulação', 'Colagem'], og, alts, nomes: c.galeria.flat() }),
  breadcrumb(site, [['Artes Pessoais', url]]),
];

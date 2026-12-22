// Lê os textos de design/content/ e confere tudo antes de montar as páginas.
// Erro de digitação (imagem que não existe, campo faltando) derruba o build com o nome do arquivo.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const OBRIGATORIOS = ['ordem', 'nome', 'titulo', 'tituloSeo', 'descricao', 'tags', 'cor', 'card', 'texto', 'ficha', 'secoes'];
const COR = /^#[0-9A-F]{6}$/i;

async function lerPasta(pasta) {
  const saida = {};
  for (const f of (await readdir(pasta)).sort()) {
    if (!f.endsWith('.json')) continue;
    try {
      saida[f.replace('.json', '')] = JSON.parse(await readFile(join(pasta, f), 'utf8'));
    } catch (e) {
      throw new Error(`${f}: JSON inválido (${e.message})`);
    }
  }
  return saida;
}

export async function lerConteudo(raiz) {
  const ler = async (f) => JSON.parse(await readFile(join(raiz, f), 'utf8'));
  const [site, imagens, alts, paginas, porSlug] = [
    await ler('site.json'), await ler('_images.json'), await ler('imagens.json'),
    await lerPasta(join(raiz, 'paginas')), await lerPasta(join(raiz, 'cases')),
  ];

  const erros = [];
  const usadas = new Set();
  const conferir = (onde, nomes) => nomes.forEach((n) => {
    usadas.add(n);
    if (!imagens[n]) erros.push(`${onde}: a imagem "${n}" não existe em _images.json`);
    if (typeof alts[n] !== 'string') erros.push(`${onde}: falta a descrição de "${n}" em imagens.json`);
  });
  const conferirCor = (onde, cor) => { if (cor && !COR.test(cor)) erros.push(`${onde}: cor "${cor}" precisa ser tipo #RRGGBB`); };

  const cases = Object.entries(porSlug).map(([slug, c]) => ({ slug, url: `/${slug}/`, ...c }));
  for (const c of cases) {
    const onde = `cases/${c.slug}.json`;
    const faltam = OBRIGATORIOS.filter((k) => c[k] === undefined || c[k] === '');
    if (faltam.length) { erros.push(`${onde}: falta ${faltam.join(', ')}`); continue; }
    [c.cor, c.corRotulo, c.corBloco].forEach((cor) => conferirCor(onde, cor));
    conferir(onde, [c.card.img, ...(c.og || []), ...c.secoes.flatMap((s) => (s.galeria || []).flat())]);
  }
  cases.sort((a, b) => a.ordem - b.ordem);
  cases.forEach((c, i) => {
    if (i && c.ordem === cases[i - 1].ordem) erros.push(`cases/${c.slug}.json: ordem ${c.ordem} repetida (também em ${cases[i - 1].slug})`);
    c.proximo = cases[(i + 1) % cases.length];
  });

  const { home, 'artes-pessoais': artes } = paginas;
  conferir('paginas/home.json', [...Object.values(home.pilulas).flat(), ...home.arte.galeria, ...home.og.imagens, home.sobre.img]);
  conferir('paginas/artes-pessoais.json', [...artes.og, ...artes.galeria.flat()]);
  conferirCor('paginas/artes-pessoais.json', artes.cor);

  if (erros.length) throw new Error(`Conteúdo com problema:\n- ${erros.join('\n- ')}`);
  const sobrando = Object.keys(imagens).filter((n) => !usadas.has(n));
  if (sobrando.length) console.warn(`! imagens sem uso: ${sobrando.join(', ')}`);
  return { site, imagens, alts, paginas, cases };
}

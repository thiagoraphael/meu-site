// Busca no próprio aparelho, sobre o catalogo.json gerado pelo atualizar-catalogo.
let index = [];
export let channels = [];
export const total = () => index.length;

const normalize = (text) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export async function loadCatalog() {
  const res = await fetch(new URL('catalogo.json', import.meta.url));
  if (!res.ok) throw new Error('O catálogo não carregou. Recarregue a página ou use Colar link.');
  const data = await res.json();
  channels = data.channels.map((c) => c.name);
  index = data.channels.flatMap(({ name, songs }) =>
    songs.map(([videoId, title]) => ({ videoId, title, channel: name, key: ` ${normalize(title)}` })));
}

export function searchCatalog(q, channel) {
  const pool = channel ? index.filter((s) => s.channel === channel) : index;
  const words = normalize(q).split(' ').filter(Boolean);
  if (!words.length) {
    const picks = new Set();
    while (picks.size < Math.min(12, pool.length)) picks.add(pool[Math.floor(Math.random() * pool.length)]);
    return { total: pool.length, items: [...picks] };
  }
  const phrase = ` ${words.join(' ')}`;
  const hits = [];
  for (const song of pool) {
    if (!words.every((w) => song.key.includes(w))) continue;
    // Frase exata primeiro, depois palavras inteiras, depois pedaços.
    const starts = words.filter((w) => song.key.includes(` ${w}`)).length;
    hits.push([(song.key.includes(phrase) ? 100 : 0) + starts * 10 - song.key.length / 100, song]);
  }
  hits.sort((a, b) => b[0] - a[0]);
  return { total: hits.length, items: hits.map(([, song]) => song) };
}

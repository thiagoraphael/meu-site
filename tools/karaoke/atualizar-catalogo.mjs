// Baixa a lista de músicas dos canais e grava public/apps/karaoke/catalogo.json.
// A chave é usada só aqui, no computador. Ela nunca vai para o site.
import { readFile, rename, writeFile } from 'node:fs/promises';

const KEY = (process.env.YOUTUBE_API_KEY || '').trim();
const OUT = new URL('../../public/apps/karaoke/catalogo.json', import.meta.url);
const MIN_SECONDS = 75; // descarta Shorts e chamadas do canal

if (!KEY) {
  console.error('Falta a YOUTUBE_API_KEY no arquivo .env. O CLAUDE.md explica como criar.');
  process.exit(1);
}

async function api(resource, params) {
  const query = new URLSearchParams({ ...params, key: KEY });
  const res = await fetch(`https://www.googleapis.com/youtube/v3/${resource}?${query}`, { signal: AbortSignal.timeout(15000) });
  if (res.ok) return res.json();
  const body = await res.json().catch(() => ({}));
  throw new Error(`YouTube respondeu ${res.status} ${body.error?.errors?.[0]?.reason || ''}`.trim());
}

function seconds(iso = '') {
  const [, d = 0, h = 0, m = 0, s = 0] = iso.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || [];
  return d * 86400 + h * 3600 + m * 60 + Number(s);
}

// Detalhes de até 50 vídeos por chamada; devolve só os que tocam fora do YouTube.
async function playable(ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const details = await api('videos', { part: 'snippet,status,contentDetails', id: ids.slice(i, i + 50).join(',') });
    for (const v of details.items) {
      const ok = v.status.embeddable && v.status.privacyStatus === 'public';
      if (ok && seconds(v.contentDetails.duration) >= MIN_SECONDS) out.push([v.id, v.snippet.title]);
      else console.warn(`  ignorado ${v.id}: ${ok ? 'curto demais' : 'não pode tocar fora do YouTube'}`);
    }
  }
  return out;
}

// Vídeos avulsos (videos.json): links soltos que a galera pediu, num grupo próprio.
async function fetchExtras() {
  const ids = JSON.parse(await readFile(new URL('./videos.json', import.meta.url), 'utf8').catch(() => '[]'));
  if (!ids.length) return null;
  return { handle: 'avulsas', name: 'Pedidos da galera', songs: await playable(ids) };
}

async function fetchChannel(handle) {
  const { items } = await api('channels', { part: 'snippet,contentDetails', forHandle: `@${handle}` });
  if (!items?.length) throw new Error('canal não encontrado');
  const playlistId = items[0].contentDetails.relatedPlaylists.uploads;
  const songs = [];
  let pageToken = '';
  do {
    const page = await api('playlistItems', { part: 'contentDetails', playlistId, maxResults: '50', ...(pageToken && { pageToken }) });
    const ids = page.items.map((i) => i.contentDetails.videoId);
    if (ids.length) {
      const details = await api('videos', { part: 'snippet,status,contentDetails', id: ids.join(',') });
      for (const v of details.items) {
        const ok = v.status.embeddable && v.status.privacyStatus === 'public';
        if (ok && seconds(v.contentDetails.duration) >= MIN_SECONDS) songs.push([v.id, v.snippet.title]);
      }
    }
    pageToken = page.nextPageToken || '';
  } while (pageToken);
  return { handle, name: items[0].snippet.title, songs };
}

const handles = JSON.parse(await readFile(new URL('./canais.json', import.meta.url), 'utf8')).map((h) => h.replace(/^@/, ''));
const old = JSON.parse(await readFile(OUT, 'utf8').catch(() => '{"channels":[]}'));
let failures = 0;
const channels = (await Promise.all(handles.map(async (handle) => {
  try {
    const channel = await fetchChannel(handle);
    console.log(`${channel.name}: ${channel.songs.length} músicas`);
    return channel;
  } catch (error) {
    failures += 1;
    console.error(`Falhou @${handle}: ${error.message}`);
    return old.channels.find((c) => c.handle === handle); // mantém a lista anterior
  }
}))).filter(Boolean);
try {
  const extras = await fetchExtras();
  if (extras) {
    console.log(`${extras.name}: ${extras.songs.length} músicas`);
    channels.push(extras);
  }
} catch (error) {
  console.error(`Falhou nos vídeos avulsos: ${error.message}`);
  const previous = old.channels.find((c) => c.handle === 'avulsas');
  if (previous) channels.push(previous);
}

if (failures === handles.length) {
  console.error('Nenhum canal foi baixado. O catálogo não mudou.');
  process.exit(1);
}
const temp = new URL('./catalogo.tmp', import.meta.url);
await writeFile(temp, JSON.stringify({ updatedAt: new Date().toISOString(), channels }));
await rename(temp, OUT);
console.log(`\nPronto: ${channels.reduce((n, c) => n + c.songs.length, 0)} músicas em public/apps/karaoke/catalogo.json`);

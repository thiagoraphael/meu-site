// Credenciais temporárias de TURN para o karaokê (public/apps/karaoke/).
// O TURN retransmite a conexão entre TV e celular quando a rede não deixa ligar direto:
// dados móveis, VPN, Wi-Fi de visitante. A chave do provedor fica só aqui, no servidor.
//
// Configure na Vercel (Settings > Environment Variables) um dos dois provedores:
//
// 1. Metered Open Relay (recomendado: conta grátis, sem cartão, portas 80 e 443)
//    METERED_APP       o nome do app na Metered, o que vem antes de .metered.live
//    METERED_API_KEY   a chave de API desse app
//
// 2. Cloudflare Realtime TURN (1.000 GB grátis por mês, depois cobra por GB)
//    CLOUDFLARE_TURN_KEY_ID, CLOUDFLARE_TURN_API_TOKEN
//
// Sem nenhum dos dois, responde 204 e o app usa só os servidores padrão do PeerJS.

const TTL = 24 * 60 * 60; // uma festa longa cabe em 24 h
const ALLOWED = /(^|\.)thiagoraphael\.com\.br$|\.vercel\.app$|^localhost$|^127\.0\.0\.1$/;

const hostOf = (value) => {
  try { return new URL(value).hostname; } catch { return ''; }
};

async function metered(app, key) {
  const domain = app.includes('.') ? app : `${app}.metered.live`;
  const answer = await fetch(`https://${domain}/api/v1/turn/credentials?apiKey=${encodeURIComponent(key)}`,
    { signal: AbortSignal.timeout(5000) });
  if (!answer.ok) throw new Error(`Metered respondeu ${answer.status}`);
  return answer.json(); // já vem como lista de iceServers
}

async function cloudflare(id, token) {
  const base = `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(id)}/credentials`;
  const call = (path) => fetch(`${base}/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ttl: TTL }),
    signal: AbortSignal.timeout(5000),
  });
  let answer = await call('generate-ice-servers');
  if (answer.status === 404) answer = await call('generate'); // formato antigo da API
  if (!answer.ok) throw new Error(`Cloudflare respondeu ${answer.status}`);
  return (await answer.json()).iceServers;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  // Só páginas do próprio site pedem credenciais, para ninguém usar a cota de fora.
  const from = hostOf(req.headers.origin || req.headers.referer || '');
  if (!ALLOWED.test(from)) return res.status(403).json({ error: 'origem não permitida' });

  const { METERED_APP, METERED_API_KEY, CLOUDFLARE_TURN_KEY_ID, CLOUDFLARE_TURN_API_TOKEN } = process.env;
  try {
    let iceServers;
    if (METERED_APP && METERED_API_KEY) iceServers = await metered(METERED_APP, METERED_API_KEY);
    else if (CLOUDFLARE_TURN_KEY_ID && CLOUDFLARE_TURN_API_TOKEN) iceServers = await cloudflare(CLOUDFLARE_TURN_KEY_ID, CLOUDFLARE_TURN_API_TOKEN);
    else return res.status(204).end();
    // As APIs devolvem uma lista ou, em formatos antigos, um objeto só.
    return res.status(200).json({ iceServers: [].concat(iceServers || []) });
  } catch (error) {
    return res.status(502).json({ error: error.message });
  }
}

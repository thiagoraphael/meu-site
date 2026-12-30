// Credenciais temporárias de TURN para o karaokê (public/apps/karaoke/).
// O TURN retransmite a conexão entre TV e celular quando a rede não deixa ligar direto:
// dados móveis, VPN, Wi-Fi de visitante. Usa o TURN da Cloudflare (1 TB grátis por mês).
//
// Configure na Vercel (Settings > Environment Variables):
//   CLOUDFLARE_TURN_KEY_ID     id da chave TURN criada no painel da Cloudflare (Realtime > TURN Server)
//   CLOUDFLARE_TURN_API_TOKEN  o token dessa chave
// Sem essas variáveis, responde 204 e o app usa só os servidores padrão do PeerJS.

const TTL = 24 * 60 * 60; // uma festa longa cabe em 24 h
const ALLOWED = /(^|\.)thiagoraphael\.com\.br$|\.vercel\.app$|^localhost$|^127\.0\.0\.1$/;

const hostOf = (value) => {
  try { return new URL(value).hostname; } catch { return ''; }
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  // Só páginas do próprio site pedem credenciais, para ninguém usar a cota de fora.
  const from = hostOf(req.headers.origin || req.headers.referer || '');
  if (!ALLOWED.test(from)) return res.status(403).json({ error: 'origem não permitida' });

  const id = process.env.CLOUDFLARE_TURN_KEY_ID;
  const token = process.env.CLOUDFLARE_TURN_API_TOKEN;
  if (!id || !token) return res.status(204).end();

  const base = `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(id)}/credentials`;
  const call = (path) => fetch(`${base}/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ttl: TTL }),
    signal: AbortSignal.timeout(5000),
  });
  try {
    let answer = await call('generate-ice-servers');
    if (answer.status === 404) answer = await call('generate'); // formato antigo da API
    if (!answer.ok) return res.status(502).json({ error: `Cloudflare respondeu ${answer.status}` });
    const { iceServers } = await answer.json();
    // A API devolve uma lista ou, no formato antigo, um objeto só.
    return res.status(200).json({ iceServers: [].concat(iceServers || []) });
  } catch (error) {
    return res.status(502).json({ error: error.message });
  }
}

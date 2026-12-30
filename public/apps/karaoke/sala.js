// Conexão entre TV e celulares. A TV guarda a festa, e os celulares falam direto com ela por WebRTC.
import { photos } from './festa.js';

const PREFIX = 'tr-karaoke-';
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // sem I, L e O, que confundem
const VOTE_MS = 20000;
const RESULT_MS = 11000;
const MAX_QUEUE = 100;
const MAX_PHONES = 60;
const MAX_PHOTOS = 50;
const KEY = 'karaoke-festa';
const PHOTOS_KEY = 'karaoke-fotos';
const PING_MS = 5000;   // sinal de vida entre celular e TV
const SILENCE_MS = 16000; // sem notícia por esse tempo, a conexão é dada como perdida
export const EFFECTS = ['confete', 'coracoes', 'fogos', 'chamas', 'luzes', 'aplausos', 'buzina', 'recado'];

// Servidores para atravessar redes difíceis (dados móveis, VPN, Wi-Fi de visitante).
// STUN descobre o endereço público; TURN retransmite quando a conexão direta não passa.
// O TURN na porta 443 (turns:) passa até por redes que só liberam HTTPS. As credenciais
// vêm de /api/turn, que gera senhas temporárias; sem ela, ficam os servidores padrão do PeerJS.
const DEFAULT_ICE = [
  { urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
];
const iceServers = fetch(new URL('../../api/turn/', import.meta.url), { signal: AbortSignal.timeout(5000) })
  .then((res) => (res.status === 200 ? res.json() : null))
  .then((data) => [...DEFAULT_ICE, ...(data?.iceServers || [])])
  .catch(() => DEFAULT_ICE);

// Para usar um servidor PeerJS próprio, defina window.KARAOKE_PEER antes de carregar a página.
async function newPeer(id) {
  const options = { ...window.KARAOKE_PEER, config: { iceServers: await iceServers } };
  return id ? new Peer(id, options) : new Peer(options);
}

export const randomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
export const cleanCode = (text) => String(text || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);

const text = (value, max) => String(value ?? '').trim().slice(0, max);
// Mesmo nome com ou sem acento e maiúscula conta como a mesma pessoa.
const personOf = (name) => String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Fila justa: cada música recebe a "rodada" do cantor (quantas ele já tem na frente, contando a que está cantando agora)
// e entra antes da primeira música de uma rodada maior. Quem pede dez seguidas não passa na frente de quem pediu uma.
export function fairIndex(queue, current, singer) {
  const rounds = new Map();
  const roundOf = (name) => {
    const key = personOf(name);
    const round = rounds.get(key) ?? (current && personOf(current.singer) === key ? 1 : 0);
    rounds.set(key, round + 1);
    return round;
  };
  const existing = queue.map((song) => roundOf(song.singer));
  const mine = roundOf(singer);
  const at = existing.findIndex((round) => round > mine);
  return at === -1 ? queue.length : at;
}
const oneOf = (value, options) => (options.includes(value) ? value : options[0]);

export function parseVideoId(input) {
  const value = String(input || '').trim();
  if (/^[\w-]{11}$/.test(value)) return value;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^(www|m|music)\./, '');
    let id = null;
    if (host === 'youtu.be') id = url.pathname.slice(1);
    if (host === 'youtube.com') {
      id = url.searchParams.get('v') || url.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1];
    }
    return /^[\w-]{11}$/.test(id || '') ? id : null;
  } catch {
    return null;
  }
}

const emptyState = () => ({
  // birthday liga bolo, nome, idade e a hora do parabéns. Desligado, é um karaokê comum.
  party: { birthday: false, name: '', age: '', photo: null, score: 'sem', mic: 'caixa' },
  current: null, queue: [], paused: false,
  phase: 'song', // song | voting | result
  result: null,
  cake: null, // null | lit | blown
  ranking: [], gallery: [],
});

// ---------- TV ----------

export class Host {
  constructor({ onState, onEffect, onVoice, onStatus }) {
    Object.assign(this, { onState, onEffect, onVoice, onStatus });
    this.phones = new Set();
    this.seen = new Map(); // conexão -> última mensagem recebida
    this.votes = new Map();
    this.lastEffect = new Map();
    this.state = emptyState();
    this.restore();
    this.connect();
    // Conexão que parou de responder sai da lista: a TV não gasta memória mandando estado para ninguém.
    setInterval(() => {
      for (const conn of this.phones) {
        if (Date.now() - (this.seen.get(conn) || 0) > SILENCE_MS * 2) this.drop(conn);
      }
    }, PING_MS * 2);
  }

  // ----- Conexão

  async connect(attempt = 0) {
    const peer = this.peer = await newPeer(PREFIX + this.code);
    peer.on('open', () => this.onStatus(true));
    peer.on('connection', (conn) => this.welcome(conn));
    peer.on('call', (call) => this.voice(call));
    peer.on('disconnected', () => {
      this.onStatus(false);
      setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 3000);
    });
    peer.on('error', (error) => {
      if (error.type !== 'unavailable-id') return console.warn('PeerJS:', error.type);
      // Depois de recarregar, o código antigo demora um pouco para ser liberado.
      peer.destroy();
      if (attempt >= 4) this.newCode();
      setTimeout(() => this.connect(attempt >= 4 ? 0 : attempt + 1), 2000);
    });
  }

  newCode() {
    this.code = Array.from(crypto.getRandomValues(new Uint32Array(5)), (n) => LETTERS[n % LETTERS.length]).join('');
    this.save();
    this.onStatus(false);
  }

  welcome(conn) {
    const device = text(conn.metadata?.device, 40);
    // 'tv' é reservado à própria TV: um celular que se diz TV poderia apagar a festa.
    if (this.phones.size >= MAX_PHONES || !device || device === 'tv') return conn.close();
    conn.on('open', () => {
      this.phones.add(conn);
      this.seen.set(conn, Date.now());
    });
    conn.on('data', async (message) => {
      if (!message || typeof message !== 'object') return;
      this.seen.set(conn, Date.now());
      if (message.ping) return conn.send({ pong: message.ping });
      // O celular diz quais fotos já tem; a TV manda só as que faltam e depois o estado.
      if (Array.isArray(message.hello)) {
        const known = new Set(message.hello.slice(0, 500));
        for (const [id, data] of photos) if (!known.has(id)) conn.send({ photo: { id, data } });
        return conn.send({ state: this.publicState() });
      }
      let reply;
      try {
        reply = { data: this.act(message.action, message.body || {}, device) ?? {} };
      } catch (error) {
        reply = { error: error.message };
      }
      conn.send({ re: message.n, ...reply });
    });
    const leave = () => this.drop(conn);
    conn.on('close', leave);
    conn.on('error', leave);
  }

  drop(conn) {
    this.phones.delete(conn);
    this.seen.delete(conn);
    try { conn.close(); } catch { /* já fechada */ }
  }

  voice(call) {
    const { current, phase, party } = this.state;
    const allowed = party.mic === 'celular' && phase === 'song' && current?.device
      && current.device === text(call.metadata?.device, 40);
    if (!allowed) return call.close();
    this.call?.close();
    this.call = call;
    call.answer();
    call.on('stream', (stream) => {
      if (this.call !== call) return;
      for (const receiver of call.peerConnection?.getReceivers() ?? []) {
        if ('jitterBufferTarget' in receiver) receiver.jitterBufferTarget = 0; // menos atraso
      }
      this.onVoice(stream);
    });
    call.on('close', () => { if (this.call === call) this.hangUp(); });
  }

  hangUp() {
    const { call } = this;
    this.call = null;
    call?.close();
    this.onVoice(null);
  }

  // ----- Estado

  // O aparelho de cada pessoa fica só na TV.
  publicState() {
    const clean = (song) => {
      if (!song) return null;
      const { device, ...rest } = song;
      return rest;
    };
    return { ...this.state, current: clean(this.state.current), queue: this.state.queue.map(clean), votes: this.votes.size };
  }

  changed() {
    const state = this.publicState();
    for (const conn of this.phones) if (conn.open) conn.send({ state });
    this.onState(state);
    this.save();
  }

  // Grava no máximo uma vez por segundo. As fotos, que são pesadas, só quando mudam.
  save({ photosChanged = false } = {}) {
    this.photosDirty ||= photosChanged;
    if (this.saving) return;
    this.saving = setTimeout(() => {
      this.saving = null;
      try {
        localStorage.setItem(KEY, JSON.stringify({ code: this.code, state: this.state }));
        if (this.photosDirty) localStorage.setItem(PHOTOS_KEY, JSON.stringify([...photos]));
        this.photosDirty = false;
      } catch { /* sem espaço ou bloqueado: a festa segue na memória */ }
    }, 1000);
  }

  restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      this.code = cleanCode(saved.code);
      // Versões antigas guardavam as fotos junto com o estado.
      const savedPhotos = saved.photos || JSON.parse(localStorage.getItem(PHOTOS_KEY) || '[]');
      for (const [id, data] of savedPhotos) photos.set(id, data);
      const base = emptyState();
      this.state = {
        ...base, ...saved.state, party: { ...base.party, ...saved.state.party },
        phase: 'song', result: null, cake: null, paused: false,
      };
      if (saved.state.phase !== 'song') this.state.current = this.state.queue.shift() || null;
    } catch { /* festa nova */ }
    if (this.code?.length !== 5) this.newCode();
  }

  advance() {
    clearTimeout(this.timer);
    this.votes.clear();
    if (this.call) this.hangUp();
    Object.assign(this.state, { current: this.state.queue.shift() || null, paused: false, phase: 'song', result: null });
  }

  showResult(score, voters) {
    const { id, singer, photo, title } = this.state.current;
    this.state.phase = 'result';
    this.state.result = { score, voters };
    this.state.ranking = [...this.state.ranking, { id, singer, photo, title, score }]
      .sort((a, b) => b.score - a.score).slice(0, 50);
    this.timer = setTimeout(() => { this.advance(); this.changed(); }, RESULT_MS);
  }

  closeVoting() {
    if (!this.votes.size) this.advance();
    else {
      const sum = [...this.votes.values()].reduce((a, b) => a + b, 0);
      this.showResult(Math.round((sum / this.votes.size) * 10), this.votes.size);
    }
    this.changed();
  }

  act(action, body, device) {
    if (!Object.hasOwn(Host.actions, action)) throw new Error('Pedido desconhecido.');
    if (Host.tvOnly.has(action) && device !== 'tv') throw new Error('Isso só pode ser feito na TV.');
    return Host.actions[action].call(this, body, device);
  }

  static tvOnly = new Set(['party', 'reset', 'finish', 'title']);

  static actions = {
    photo({ image }) {
      if (typeof image !== 'string' || image.length > 90000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image)) {
        throw new Error('Não consegui usar essa foto. Tente outra.');
      }
      const id = randomId();
      photos.set(id, image);
      if (photos.size > MAX_PHOTOS) {
        const { party, current, queue, gallery, ranking } = this.state;
        const used = new Set([id, party.photo, ...[current, ...queue, ...gallery, ...ranking].map((s) => s?.photo)]);
        for (const key of photos.keys()) if (photos.size > MAX_PHOTOS && !used.has(key)) photos.delete(key);
        if (photos.size > MAX_PHOTOS * 2) { photos.delete(id); throw new Error('A festa já tem selfies demais.'); }
      }
      for (const conn of this.phones) if (conn.open) conn.send({ photo: { id, data: image } });
      this.save({ photosChanged: true });
      return { id };
    },

    party(body) {
      this.state.party = {
        birthday: body.birthday === true,
        name: text(body.name, 24),
        age: text(body.age, 3).replace(/\D/g, ''),
        photo: photos.has(body.photo) ? body.photo : null,
        score: oneOf(body.score, ['sem', 'plateia', 'surpresa']),
        mic: oneOf(body.mic, ['caixa', 'celular']),
      };
      if (!this.state.party.birthday) this.state.cake = null; // desligou o aniversário com o bolo na tela
      this.changed();
    },

    reset() {
      clearTimeout(this.timer);
      this.votes.clear();
      if (this.call) this.hangUp();
      photos.clear();
      this.save({ photosChanged: true });
      this.state = emptyState();
      this.changed();
    },

    add(body, device) {
      const singer = text(body.singer, 30);
      const videoId = parseVideoId(body.video);
      if (!singer) throw new Error('Diga quem vai cantar.');
      if (!videoId) throw new Error('Esse link não parece ser de um vídeo do YouTube.');
      const { state } = this;
      if (state.queue.length >= MAX_QUEUE) throw new Error('A fila está cheia.');
      const photo = photos.has(body.photo) ? body.photo : null;
      const song = { id: randomId(), singer, photo, videoId, title: text(body.title, 150) || 'Música escolhida por link', device };
      state.queue.splice(fairIndex(state.queue, state.current, singer), 0, song);
      if (photo) state.gallery = [{ singer, photo }, ...state.gallery.filter((g) => g.singer !== singer)].slice(0, 40);
      if (!state.current) this.advance();
      this.changed();
      return { id: song.id, title: song.title };
    },

    // O id evita encerrar duas músicas quando dois pedidos chegam juntos.
    finish({ id }) {
      const { state } = this;
      if (state.current?.id !== id || state.phase !== 'song') return;
      clearTimeout(this.timer);
      if (this.call) this.hangUp();
      if (state.party.score === 'surpresa') this.showResult(70 + Math.floor(Math.random() * 31), 0);
      else if (state.party.score === 'plateia') {
        this.votes.clear();
        state.phase = 'voting';
        this.timer = setTimeout(() => this.closeVoting(), VOTE_MS);
      } else this.advance();
      this.changed();
    },

    next({ id }) {
      if (this.state.current?.id !== id) return;
      this.advance();
      this.changed();
    },

    title({ id, title }) {
      if (this.state.current?.id !== id || !title) return;
      this.state.current.title = text(title, 150);
      this.changed();
    },

    vote({ id, value }, device) {
      const { state } = this;
      if (state.phase !== 'voting' || state.current?.id !== id) throw new Error('A votação já fechou.');
      if (!Number.isInteger(value) || value < 1 || value > 10) throw new Error('Dê uma nota de 1 a 10.');
      if (!device || device === state.current.device) throw new Error('Quem canta não vota na própria música.');
      this.votes.set(device, value);
      this.changed();
    },

    remove({ id }) {
      this.state.queue = this.state.queue.filter((song) => song.id !== id);
      this.changed();
    },

    pause({ paused }) {
      this.state.paused = Boolean(paused) && Boolean(this.state.current);
      this.changed();
    },

    cake({ cake }) {
      if (!this.state.party.birthday) throw new Error('A festa não está como aniversário.');
      this.state.cake = oneOf(cake, [null, 'lit', 'blown']);
      this.changed();
    },

    effect({ type, message, from }, device) {
      if (!EFFECTS.includes(type)) throw new Error('Efeito desconhecido.');
      const words = text(message, 60);
      if (type === 'recado' && !words) throw new Error('Escreva o recado.');
      const wait = 4000 - (Date.now() - (this.lastEffect.get(device) || 0));
      if (wait > 0) throw new Error('Calma, espere uns segundos para mandar outro.');
      this.lastEffect.set(device, Date.now());
      this.onEffect({ type, message: words, from: text(from, 30) });
    },
  };
}

// ---------- Celular ----------

// Erro de conexão (não de regra): o pedido pode esperar e ser reenviado quando a TV voltar.
const offline = (message) => Object.assign(new Error(message), { offline: true });

export class Guest {
  constructor(code, device, { onState, onStatus }) {
    Object.assign(this, { code, device, onState, onStatus, pending: new Map(), count: 0 });
    this.connect();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !this.conn?.open) this.retry(0);
    });
  }

  async connect() {
    const attempt = this.attempt = {};
    this.peer?.destroy();
    this.peer = null;
    const peer = await newPeer();
    if (this.attempt !== attempt) return peer.destroy(); // outra tentativa começou enquanto esta esperava
    this.peer = peer;
    const active = () => this.peer === peer;
    this.watch = setTimeout(() => active() && this.lost('Não achei essa sala. Confira se a TV está aberta e se o código é o mesmo.'), 15000);
    peer.on('open', () => {
      const conn = this.conn = peer.connect(PREFIX + this.code, { reliable: true, metadata: { device: this.device } });
      conn.on('open', () => {
        clearTimeout(this.watch);
        this.heard = Date.now();
        conn.send({ hello: [...photos.keys()] });
        this.onStatus(true, '');
        // Sinal de vida: se a TV some sem fechar a conexão (Wi-Fi caiu, celular trocou de rede), reconecta.
        clearInterval(this.pulse);
        this.pulse = setInterval(() => {
          if (!active() || !conn.open) return clearInterval(this.pulse);
          if (Date.now() - this.heard > SILENCE_MS) return this.lost('A TV parou de responder. Reconectando.');
          conn.send({ ping: Date.now() });
        }, PING_MS);
      });
      conn.on('data', (message) => { if (active()) { this.heard = Date.now(); this.receive(message); } });
      conn.on('close', () => active() && this.lost('A conexão com a TV caiu. Reconectando.'));
    });
    peer.on('error', ({ type }) => {
      if (!active()) return;
      this.lost(type === 'peer-unavailable'
        ? 'Não achei essa sala. Confira se a TV está aberta e se o código é o mesmo.'
        : 'Sem conexão com a TV. Tentando de novo.');
    });
  }

  lost(reason) {
    clearTimeout(this.watch);
    clearInterval(this.pulse);
    this.peer?.destroy();
    this.peer = this.conn = null;
    for (const { reject } of this.pending.values()) reject(offline('A conexão caiu. Tente de novo.'));
    this.pending.clear();
    this.onStatus(false, reason);
    this.retry(3000);
  }

  retry(delay) {
    clearTimeout(this.again);
    this.again = setTimeout(() => this.connect(), delay);
  }

  receive({ state, photo, re, error, data }) {
    if (photo) photos.set(photo.id, photo.data);
    if (state) this.onState(state);
    const waiting = this.pending.get(re);
    if (!waiting) return;
    this.pending.delete(re);
    if (error) waiting.reject(new Error(error));
    else waiting.resolve(data);
  }

  send(action, body = {}) {
    if (!this.conn?.open) return Promise.reject(offline('Sem conexão com a TV. Tente de novo em instantes.'));
    const n = this.count += 1;
    return new Promise((resolve, reject) => {
      this.pending.set(n, { resolve, reject });
      this.conn.send({ n, action, body });
      setTimeout(() => {
        if (this.pending.delete(n)) reject(offline('A TV não respondeu. Tente de novo.'));
      }, 10000);
    });
  }

  async openMic() {
    if (!navigator.mediaDevices) throw new Error('Este navegador não libera o microfone.');
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    }).catch(() => { throw new Error('Libere o microfone nas permissões do navegador.'); });
    this.closeMic();
    this.stream = stream;
    if (!this.peer) throw new Error('Sem conexão com a TV. Tente de novo em instantes.');
    this.call = this.peer.call(PREFIX + this.code, stream, { metadata: { device: this.device } });
  }

  closeMic() {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.call?.close();
    this.stream = this.call = null;
  }
}

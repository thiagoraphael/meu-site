// Efeitos da TV: desenho em canvas e som sintetizado, sem arquivos externos.
import { BAT, gothic } from './festa.js';

const COLORS = gothic ? ['#ff4f79', '#f3e5c4', '#b48cff', '#d61f4b'] : ['#ff6fae', '#ffe14a', '#5fe3c0', '#ff5145'];
const BAT_PATH = new Path2D(BAT);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Modo leve (TV com pouca memória): só o som e a legenda, sem partículas no canvas.
let lite = false;
export const setLite = (value) => { lite = value; };

let audio;
export function wakeAudio() {
  audio ??= new AudioContext();
  audio.resume();
}

function noise(seconds, shape, { frequency = 1800, type = 'lowpass' } = {}) {
  if (!audio) return;
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * seconds), audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * shape(i / audio.sampleRate);
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  Object.assign(filter, { type });
  filter.frequency.value = frequency;
  source.buffer = buffer;
  source.connect(filter).connect(audio.destination);
  source.start();
}

function tone(frequency, delay, length, { type = 'triangle', volume = 0.16 } = {}) {
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const at = audio.currentTime + delay;
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.setValueAtTime(volume, at + length * 0.7);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(at);
  osc.stop(at + length);
}

export const drumroll = (seconds) =>
  noise(seconds, (t) => Math.exp(-((t * 22) % 1) * 5) * (0.1 + (0.25 * t) / seconds));
// No tema gótico, o acorde é menor, com timbre de órgão.
export const chord = () => (gothic
  ? [440, 523, 659, 880].forEach((f, i) => tone(f, i * 0.07, 1.6, { type: 'sawtooth', volume: 0.06 }))
  : [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 1.3)));

const SOUNDS = {
  fogos: () => [0.7, 1.4, 2.1, 2.9].forEach((delay) =>
    setTimeout(() => noise(1, (t) => 0.7 * Math.exp(-t * 6), { frequency: 500 }), delay * 1000)),
  aplausos: () => noise(4, (t) => 0.3 * Math.min(1, t * 3, (4 - t)) * (0.35 + 0.65 * Math.random() ** 6), { type: 'bandpass', frequency: 1500 }),
  buzina: () => [0, 0.22, 0.44].forEach((delay, i) => [370, 466, 554].forEach((f) =>
    tone(f, delay, i === 2 ? 1 : 0.16, { type: 'sawtooth', volume: 0.07 }))),
  chamas: () => noise(3, (t) => 0.25 * Math.min(1, t * 2, 3 - t), { frequency: 420 }),
};

// Cada partícula: x, y, vx, vy, g (gravidade), size, color, at (início), life, spin
const SHAPES = {
  square(ctx, p, t) {
    ctx.rotate(p.spin + t * 3);
    ctx.scale(1, Math.cos(p.spin + t * 6));
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
  },
  dot(ctx, p) {
    ctx.beginPath();
    ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
    ctx.fill();
  },
  heart(ctx, p, t) {
    ctx.rotate(Math.sin(p.spin + t * 3) * 0.25);
    ctx.scale(p.size, p.size);
    ctx.beginPath();
    ctx.moveTo(0, 0.45);
    ctx.bezierCurveTo(-0.95, -0.15, -0.5, -0.75, 0, -0.3);
    ctx.bezierCurveTo(0.5, -0.75, 0.95, -0.15, 0, 0.45);
    ctx.fill();
  },
  bat(ctx, p, t) {
    ctx.rotate(Math.sin(p.spin + t * 4) * 0.3);
    ctx.scale(p.size / 92, (p.size / 92) * (0.55 + 0.45 * Math.abs(Math.sin(p.spin + t * 18))));
    ctx.fill(BAT_PATH);
  },
  star(ctx, p, t) {
    ctx.rotate(p.spin + t * 2);
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 ? p.size * 0.24 : p.size * 0.56;
      ctx.lineTo(Math.sin((i * Math.PI) / 5) * r, -Math.cos((i * Math.PI) / 5) * r);
    }
    ctx.fill();
  },
};

const BUILD = {
  confete: (w, h, u) => Array.from({ length: 220 }, (_, i) => ({
    shape: 'square', x: rand(0, w), y: rand(-h * 0.7, 0), vx: rand(-60, 60), vy: rand(h * 0.25, h * 0.55), size: u * 1.5, life: 6,
    // No tema gótico, uma revoada de morcegos sobe no meio do confete.
    ...(gothic && i % 5 === 0 && {
      shape: 'bat', y: h + u * 8, vx: rand(-w * 0.12, w * 0.12), vy: -rand(h * 0.2, h * 0.4), size: rand(u * 5, u * 11),
      at: rand(0, 2.5), life: 4.5, color: pick(['#8f6bd6', '#d61f4b', '#f3e5c4']),
    }),
  })),
  coracoes: (w, h, u) => Array.from({ length: 80 }, () => ({
    shape: 'heart', x: rand(0, w), y: h + u * 6, vx: rand(-25, 25), vy: -rand(h * 0.25, h * 0.5), size: rand(u * 3, u * 9),
    at: rand(0, 2.6), life: 4, color: pick(gothic ? ['#d61f4b', '#ff4f79', '#6d1030'] : ['#ff6fae', '#ff5145', '#ffffff']),
  })),
  aplausos: (w, h, u) => Array.from({ length: 90 }, () => ({
    shape: 'star', x: rand(0, w), y: h, vx: rand(-w * 0.1, w * 0.1), vy: -rand(h * 0.7, h * 1.25), g: h * 0.75,
    size: rand(u * 2, u * 6), at: rand(0, 2.4), life: 3.4, color: pick(gothic ? ['#f3e5c4', '#b48cff'] : ['#ffe14a', '#ffffff']),
  })),
  buzina: (w, h, u) => Array.from({ length: 140 }, (_, i) => {
    const left = i % 2;
    return { shape: 'square', x: left ? 0 : w, y: h * 0.9, vx: (left ? 1 : -1) * rand(w * 0.1, w * 0.6), vy: -rand(h * 0.5, h * 1.3), g: h, size: u * 1.6, at: (i % 3) * 0.22, life: 4 };
  }),
  chamas: (w, h, u) => Array.from({ length: 320 }, () => ({
    shape: 'dot', x: rand(0, w), y: h + u * 3, vx: rand(-12, 12), vy: -rand(h * 0.15, h * 0.55), size: rand(u * 3, u * 10), shrink: true,
    at: rand(0, 3.4), life: rand(0.8, 1.7), color: pick(gothic ? ['#7a2cff', '#b48cff', '#ff2d6a', '#d61f4b'] : ['#ff5145', '#ff8a2b', '#ffb02e', '#ffe14a']),
  })),
  // As explosões ficam nas bordas, onde o vídeo não cobre.
  fogos: (w, h, u) => [[0.09, 0.3], [0.91, 0.25], [0.12, 0.62], [0.88, 0.6]].flatMap(([x, y], i) => {
    const color = COLORS[i];
    return Array.from({ length: 70 }, (_, k) => {
      const a = (k / 70) * Math.PI * 2;
      const v = h * (k % 2 ? 0.34 : 0.22) * rand(0.9, 1.1);
      return { shape: 'dot', x: x * w, y: y * h, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: h * 0.12, size: u * 1.4, shrink: true, at: 0.7 + i * 0.73, life: 1.7, color };
    });
  }),
  luzes: () => [],
};

function beams(ctx, w, h, t) {
  const fade = Math.min(1, t * 2, 5 - t);
  for (let i = 0; i < 6; i += 1) {
    const x = ((i + 0.5) / 6) * w;
    const a = Math.sin(t * 2 + i * 1.3) * 0.55;
    ctx.globalAlpha = 0.42 * fade;
    ctx.fillStyle = COLORS[i % 4];
    ctx.beginPath();
    ctx.moveTo(x, -10);
    ctx.lineTo(x + Math.tan(a - 0.1) * h * 1.2, h * 1.2);
    ctx.lineTo(x + Math.tan(a + 0.1) * h * 1.2, h * 1.2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function burst(canvas, type) {
  SOUNDS[type]?.();
  if (!BUILD[type] || lite || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const w = canvas.width = canvas.clientWidth;
  const h = canvas.height = canvas.clientHeight;
  const ctx = canvas.getContext('2d');
  const parts = BUILD[type](w, h, w / 160).map((p, i) => ({
    at: 0, g: 0, spin: rand(0, 6), color: COLORS[i % 4], ...p,
  }));
  const token = canvas.run = {};
  const start = performance.now();
  (function draw(now) {
    if (canvas.run !== token) return;
    const t = Math.max(0, now - start) / 1000;
    ctx.clearRect(0, 0, w, h);
    if (t > 7) return;
    if (type === 'luzes' && t < 5) beams(ctx, w, h, t);
    for (const p of parts) {
      const age = t - p.at;
      if (age < 0 || age > p.life) continue;
      const left = 1 - age / p.life;
      ctx.save();
      ctx.globalAlpha = Math.min(1, left * 3);
      ctx.fillStyle = p.color;
      ctx.translate(p.x + p.vx * age, p.y + p.vy * age + (p.g * age * age) / 2);
      if (p.shrink) ctx.scale(left, left);
      SHAPES[p.shape](ctx, p, age);
      ctx.restore();
    }
    requestAnimationFrame(draw);
  })(start);
}

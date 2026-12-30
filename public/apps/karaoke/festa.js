// Desenhos e utilidades usados na TV e no celular.
// O tema vem do tema.js, que marca <html data-tema> antes deste módulo rodar.
export const gothic = document.documentElement.dataset.tema === 'gotico';
const COLORS = gothic
  ? ['#ff4f79', '#f3e5c4', '#b48cff', '#d61f4b', '#8f6bd6']
  : ['#ff6fae', '#ffe14a', '#5fe3c0', '#ff5145', '#9fb0ff'];
const INK = gothic ? '#0e0816' : '#0c1364';
const LIGHT = gothic ? '#f3e5c4' : '#fff';
// Morcego com as asas abertas, centrado em 0,0, com 92 de largura. O mesmo do tema.js.
export const BAT = 'M0 -4L2 -9L4 -3C12 -8 28 -16 46 -14Q38 -6 36 4Q30 -2 24 6Q18 0 12 8Q8 2 3 10L0 12L-3 10Q-8 2 -12 8Q-18 0 -24 6Q-30 -2 -36 4Q-38 -6 -46 -14C-28 -16 -12 -8 -4 -3L-2 -9Z';
const SVG = 'http://www.w3.org/2000/svg';
let uid = 0;

// id -> imagem. As selfies vivem na memória da TV e dos celulares conectados.
export const photos = new Map();

export const $ = (id) => document.getElementById(id);

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
}

const colorOf = (name) => COLORS[[...name].reduce((sum, c) => sum + c.codePointAt(0), 0) % COLORS.length];

function wavy(radius, wave, bumps) {
  const points = [];
  for (let i = 0; i < 180; i += 1) {
    const a = (i / 180) * Math.PI * 2;
    const r = radius + wave * Math.cos(bumps * a);
    points.push(`${(100 + r * Math.cos(a)).toFixed(1)},${(100 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${points.join('L')}Z`;
}
const EDGE = wavy(93, 5, 16);

// Moldura com borda de cobertura de bolo. Sem foto, mostra a inicial.
export function frame(name, photo) {
  const id = `m${uid += 1}`;
  const color = colorOf(name || '?');
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('class', 'frame');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs><clipPath id="${id}"><circle cx="100" cy="100" r="80"/></clipPath></defs>
    <path d="${EDGE}" fill="${color}"/><circle cx="100" cy="100" r="80" fill="${INK}"/>`;
  if (photos.has(photo)) {
    const image = document.createElementNS(SVG, 'image');
    const attrs = { href: photos.get(photo), x: 20, y: 20, width: 160, height: 160,
      preserveAspectRatio: 'xMidYMid slice', 'clip-path': `url(#${id})` };
    for (const [key, value] of Object.entries(attrs)) image.setAttribute(key, value);
    svg.append(image);
  } else {
    const letter = document.createElementNS(SVG, 'text');
    for (const [key, value] of Object.entries({ x: 100, y: 134, 'text-anchor': 'middle', 'font-size': 96, fill: color })) {
      letter.setAttribute(key, value);
    }
    letter.textContent = ([...(name || '?').trim()][0] || '?').toUpperCase();
    svg.append(letter);
  }
  return svg;
}

export function bunting(flags = 18) {
  const w = 100;
  const width = flags * w;
  const y = (x) => 10 + 46 * (1 - ((x / width) * 2 - 1) ** 2);
  let shapes = '';
  for (let i = 0; i < flags; i += 1) {
    const [a, b] = [i * w + 10, (i + 1) * w - 10];
    const mid = (a + b) / 2;
    if (gothic && i % 3 === 1) {
      // No tema gótico, um morcego dorme de cabeça para baixo a cada duas bandeiras.
      shapes += `<path d="M${mid} ${y(mid)}v14" stroke="${LIGHT}" stroke-width="3"/><path d="${BAT}" transform="translate(${mid} ${y(mid) + 30}) rotate(180) scale(.95)" fill="#07040b" stroke="${LIGHT}" stroke-width="2.2"/>`;
      continue;
    }
    // Bandeira com a ponta recortada em V, como uma flâmula antiga.
    const tip = gothic ? `L${mid + 18} ${y(mid) + 92}L${mid} ${y(mid) + 66}L${mid - 18} ${y(mid) + 92}` : `L${mid} ${y(mid) + 88}`;
    const fill = gothic ? ['#6d1030', '#2a1238', '#d61f4b', '#3b1650'][i % 4] : COLORS[i % 4];
    shapes += `<path d="M${a} ${y(a)}L${b} ${y(b)}${tip}Z" fill="${fill}"${gothic ? ` stroke="${LIGHT}" stroke-width="2"` : ''}/>`;
  }
  const line = Array.from({ length: flags + 1 }, (_, i) => `${i * w} ${y(i * w)}`).join('L');
  return `<svg class="bunting" viewBox="0 0 ${width} 150" aria-hidden="true">
    <path d="M${line}" fill="none" stroke="${LIGHT}" stroke-width="5"/>${shapes}</svg>`;
}

const flame = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <g class="flame"><path d="M0 -40C13 -22 13 0 0 0C-13 0 -13 -22 0 -40Z" fill="#ffb02e"/>
  <path d="M0 -24C6 -13 6 -2 0 -2C-6 -2 -6 -13 0 -24Z" fill="#fff6c4"/></g>
  <path class="smoke" d="M0 -6q-9 -9 0 -18t0 -18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`;

// digits: a idade vira vela. Sem idade, desenha `count` velas.
export function cake({ count = 5, digits = '', base = true } = {}) {
  let candles = '';
  if (digits) {
    [...digits].forEach((d, i) => {
      const x = 250 + (i - (digits.length - 1) / 2) * 78;
      candles += `<g class="candle">${flame(x, 50, 1.1)}<path d="M${x} 50v12" stroke="${gothic ? LIGHT : '#070b3f'}" stroke-width="5"/>
        <text class="age" x="${x}" y="166" text-anchor="middle" font-size="132"
        fill="${COLORS[i % 3]}" stroke="${gothic ? '#07040b' : '#fff'}" stroke-width="8" paint-order="stroke">${d}</text></g>`;
    });
  } else {
    for (let i = 0; i < count; i += 1) {
      const x = 250 + (i - (count - 1) / 2) * 46;
      candles += `<g class="candle">${flame(x, 74)}<path d="M${x} 74v14" stroke="${LIGHT}" stroke-width="4"/>${gothic
        // Vela de cera escorrida, alternando marfim e vinho.
        ? `<rect x="${x - 9}" y="86" width="18" height="86" rx="3" fill="${i % 2 ? '#6d1030' : '#f3e5c4'}"/>
        <path d="M${x - 9} 86h18v14q-3 10 -5 0q-2 16 -5 0q-3 8 -8 2Z" fill="${i % 2 ? '#f3e5c4' : '#d61f4b'}"/>`
        : `<rect x="${x - 9}" y="86" width="18" height="86" rx="5" fill="${COLORS[i % 5]}"/>
        <path d="M${x - 9} 118l18 -14M${x - 9} 146l18 -14" stroke="#fff" stroke-width="5"/>`}</g>`;
    }
  }
  const drip = (x, w, y, n, color = '#fff') => {
    const step = w / n;
    let d = `M${x} ${y}h${w}v22`;
    for (let i = n; i > 0; i -= 1) d += `q${-step / 2} ${i % 2 ? 46 : 24} ${-step} 0`;
    return `<path d="${d}Z" fill="${color}"/>`;
  };
  const dots = (y, from, to) => {
    let out = '';
    for (let x = from, i = 0; x <= to; x += 44, i += 1) out += `<circle cx="${x}" cy="${y}" r="8" fill="${COLORS[(i + 1) % 4]}"/>`;
    return out;
  };
  // Bolo gótico: massa vinho com cobertura preta, andar de cima ameixa com calda vermelha e morcegos na frente.
  const bats = (y, xs) => xs.map((x) => `<path d="${BAT}" transform="translate(${x} ${y}) scale(.9)" fill="#07040b"/>`).join('');
  const gothicBody = `<ellipse cx="250" cy="430" rx="236" ry="22" fill="#000" opacity=".55"/>
    <rect x="50" y="288" width="400" height="140" rx="10" fill="#6d1030" stroke="#f3e5c4" stroke-width="4"/>${drip(50, 400, 288, 9, '#0e0816')}${bats(384, [130, 250, 370])}
    <rect x="120" y="166" width="260" height="124" rx="10" fill="#3b1650" stroke="#f3e5c4" stroke-width="4"/>${drip(120, 260, 166, 7, '#d61f4b')}${dots(256, 162, 340)}`;
  const body = !base ? '' : gothic ? gothicBody : `<ellipse cx="250" cy="430" rx="236" ry="22" fill="#070b3f" opacity=".45"/>
    <rect x="50" y="288" width="400" height="140" rx="16" fill="#ff6fae"/>${drip(50, 400, 288, 9)}${dots(382, 74, 430)}
    <rect x="120" y="166" width="260" height="124" rx="16" fill="#ffe14a"/>${drip(120, 260, 166, 7)}${dots(254, 162, 340)}`;
  return `<svg viewBox="0 0 500 ${base ? 455 : 190}" aria-hidden="true">${body}<g>${candles}</g></svg>`;
}

// Microfone de karaokê, para a tela de espera quando a festa não é de aniversário.
export function mic() {
  const [head, body, wave] = [COLORS[1], COLORS[0], COLORS[2]];
  return `<svg viewBox="0 0 500 455" aria-hidden="true">
    <path d="M118 150a150 150 0 0 0 0 150M78 112a205 205 0 0 0 0 226" fill="none" stroke="${wave}" stroke-width="18" stroke-linecap="round"/>
    <path d="M382 150a150 150 0 0 1 0 150M422 112a205 205 0 0 1 0 226" fill="none" stroke="${wave}" stroke-width="18" stroke-linecap="round"/>
    <g transform="rotate(-18 250 230)">
      <rect x="222" y="226" width="56" height="196" rx="24" fill="${body}"/>
      <rect x="208" y="212" width="84" height="34" rx="10" fill="${INK}"/>
      <circle cx="250" cy="138" r="92" fill="${head}"/>
      <path d="M172 104h156M160 138h180M172 172h156M216 52v172M250 46v184M284 52v172" stroke="${INK}" stroke-width="7" opacity=".35"/>
      <circle cx="250" cy="138" r="92" fill="none" stroke="${INK}" stroke-width="10"/>
    </g></svg>`;
}

// Contagem da chamada do cantor sem aniversário: luzes que se apagam uma por segundo.
export function lights(count = 5) {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const x = 250 + (i - (count - 1) / 2) * 70;
    out += `<g class="candle lamp"><circle cx="${x}" cy="95" r="26" fill="${COLORS[i % 4]}"/></g>`;
  }
  return `<svg viewBox="0 0 500 190" aria-hidden="true">${out}</svg>`;
}

// Corta no centro e reduz.
export async function readPhoto(file) {
  let source;
  const url = URL.createObjectURL(file);
  try {
    source = new Image();
    source.src = url;
    await source.decode();
  } catch {
    throw new Error('Não consegui abrir essa foto. Tente outra.');
  } finally {
    URL.revokeObjectURL(url);
  }
  const side = Math.min(source.naturalWidth, source.naturalHeight);
  const canvas = el('canvas', { width: 320, height: 320 });
  canvas.getContext('2d').drawImage(source,
    (source.naturalWidth - side) / 2, (source.naturalHeight - side) / 2, side, side, 0, 0, 320, 320);
  return canvas.toDataURL('image/jpeg', 0.8);
}

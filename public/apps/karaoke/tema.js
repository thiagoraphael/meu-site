// Tema visual do karaokê. Para voltar ao visual padrão, troque 'gotico' por 'padrao'.
// Roda antes do CSS pintar a tela e antes dos módulos, que leem o tema em <html data-tema>.
(() => {
  const TEMA = 'gotico';
  const root = document.documentElement;
  root.dataset.tema = TEMA;
  if (TEMA !== 'gotico') return;

  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#140b1d');

  // Morcego com as asas abertas, centrado em 0,0, com 92 de largura.
  const BAT = 'M0 -4L2 -9L4 -3C12 -8 28 -16 46 -14Q38 -6 36 4Q30 -2 24 6Q18 0 12 8Q8 2 3 10L0 12L-3 10Q-8 2 -12 8Q-18 0 -24 6Q-30 -2 -36 4Q-38 -6 -46 -14C-28 -16 -12 -8 -4 -3L-2 -9Z';
  const COLORS = ['#4b2466', '#7a1d40', '#3a1a4e', '#5b2d78'];

  // Cada morcego: altura (%), largura (vmin), duração e atraso do voo (s).
  const FLIGHTS = [
    [12, 14, 19, 0], [30, 9, 24, -9], [58, 12, 21, -4], [76, 8, 27, -15],
    [20, 7, 31, -21], [46, 16, 17, -12], [86, 10, 23, -2],
  ];

  function colony(target) {
    const layer = document.createElement('div');
    layer.className = 'morcegos';
    layer.setAttribute('aria-hidden', 'true');
    FLIGHTS.forEach(([top, size, duration, delay], i) => {
      const bat = document.createElement('span');
      bat.className = `morcego${i % 2 ? ' volta' : ''}`;
      bat.style.cssText = `top:${top}%;--w:max(${size}vmin, 30px);--d:${duration}s;--a:${delay}s`;
      bat.innerHTML = `<i><svg viewBox="-48 -18 96 32"><path d="${BAT}" fill="${COLORS[i % COLORS.length]}"/></svg></i>`;
      layer.append(bat);
    });
    target.prepend(layer);
  }

  addEventListener('DOMContentLoaded', () => document.querySelectorAll('[data-morcegos]').forEach(colony));
})();

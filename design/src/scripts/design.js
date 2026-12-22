// Marca o <html> quando a Velzyland (kit da Adobe) está pronta: o CSS usa isso pra corrigir a altura dela.
const pronta = (fonte) => /velzyland/i.test(fonte.family) && fonte.status === 'loaded';
const marcar = () => {
  if ([...document.fonts].some(pronta)) document.documentElement.classList.add('velzyland');
};
document.fonts.addEventListener('loadingdone', marcar);
marcar();

// Vídeo em loop: quem prefere menos movimento vê a imagem parada, e todo mundo pode pausar.
document.querySelectorAll('[data-video]').forEach((quadro) => {
  const video = quadro.querySelector('video');
  const botao = quadro.querySelector('button');
  const rotulo = () => {
    botao.setAttribute('aria-label', video.paused ? 'Reproduzir vídeo' : 'Pausar vídeo');
    botao.classList.toggle('is-parado', video.paused);
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.autoplay = false;
    video.pause();
  }
  botao.addEventListener('click', () => (video.paused ? video.play() : video.pause()));
  video.addEventListener('play', rotulo);
  video.addEventListener('pause', rotulo);
  rotulo();
  botao.hidden = false;
});

// Pílulas do título: alternam símbolos e imagens dos projetos, uma de cada vez.
// Param com o mouse em cima do título, fora da tela e pra quem prefere menos movimento.
const pilulas = [...document.querySelectorAll('[data-troca]')];
if (pilulas.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const titulo = pilulas[0].closest('h1');
  let visivel = true;
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(titulo);

  const iniciar = async () => {
    const filas = await Promise.all(pilulas.map(async (pilula) => {
      const primeira = pilula.querySelector('img');
      const outras = pilula.dataset.troca.split(' ').map((src) => Object.assign(new Image(), { src, alt: '' }));
      // Imagem que não carregar fica fora da fila.
      const prontas = await Promise.all(outras.map((img) => img.decode().then(() => img, () => null)));
      return { pilula, imgs: [primeira, ...prontas.filter(Boolean)], atual: 0 };
    }));
    let vez = 0;
    setInterval(() => {
      if (!visivel || document.hidden || titulo.matches(':hover')) return;
      const fila = filas[vez++ % filas.length];
      if (fila.imgs.length < 2) return;
      const antiga = fila.imgs[fila.atual];
      fila.atual = (fila.atual + 1) % fila.imgs.length;
      // A nova sobe por cima da antiga, que fica embaixo até a próxima troca.
      fila.pilula.replaceChildren(antiga, fila.imgs[fila.atual]);
    }, 1600);
  };
  if (document.readyState === 'complete') iniciar();
  else addEventListener('load', iniciar, { once: true });
}

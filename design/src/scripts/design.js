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
// Passar o mouse numa pílula troca a imagem dela na hora.
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pilulas = [...document.querySelectorAll('[data-troca]')];
if (pilulas.length && !menosMovimento) {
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
    const trocar = (fila) => {
      if (fila.imgs.length < 2) return;
      const antiga = fila.imgs[fila.atual];
      fila.atual = (fila.atual + 1) % fila.imgs.length;
      // A nova sobe por cima da antiga, que fica embaixo até a próxima troca.
      fila.pilula.replaceChildren(antiga, fila.imgs[fila.atual]);
    };
    filas.forEach((fila) => fila.pilula.addEventListener('mouseenter', () => trocar(fila)));
    let vez = 0;
    setInterval(() => {
      if (!visivel || document.hidden || titulo.matches(':hover')) return;
      trocar(filas[vez++ % filas.length]);
    }, 1600);
  };
  if (document.readyState === 'complete') iniciar();
  else addEventListener('load', iniciar, { once: true });
}

// Entrada ao rolar: títulos, cards e imagens sobem quando chegam na tela, em sequência.
// Só entra na espera o que está abaixo da dobra. Sem JS, ou com menos movimento, a página já nasce inteira.
if (!menosMovimento && 'IntersectionObserver' in window) {
  const alvos = [...document.querySelectorAll('.d-parte__topo, .d-secao__topo, .d-card, .d-artes > .media, .d-linha > div, .d-servicos li, .d-sobre__texto > *, .d-sobre__img, .d-contato__titulo')]
    .filter((el) => el.getBoundingClientRect().top > innerHeight);
  const observador = new IntersectionObserver((entradas) => {
    entradas.filter((e) => e.isIntersecting).forEach(({ target }, i) => {
      observador.unobserve(target);
      target.classList.remove('d-espera');
      target.animate(
        [{ opacity: 0, translate: '0 48px' }, { opacity: 1, translate: '0 0' }],
        { duration: 800, delay: Math.min(i, 6) * 80, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' },
      );
    });
  }, { rootMargin: '0px 0px -6% 0px' });
  alvos.forEach((el) => { el.classList.add('d-espera'); observador.observe(el); });
}

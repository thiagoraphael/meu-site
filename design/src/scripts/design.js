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

// Marca o <html> quando a Velzyland (kit da Adobe) está pronta: o CSS usa isso pra corrigir a altura dela.
const pronta = (fonte) => /velzyland/i.test(fonte.family) && fonte.status === 'loaded';
const marcar = () => {
  if ([...document.fonts].some(pronta)) document.documentElement.classList.add('velzyland');
};
document.fonts.addEventListener('loadingdone', marcar);
marcar();

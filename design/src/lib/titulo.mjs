// Título com destaque em Velzyland. O que está colado na palavra ("Ani[[medic]]", "[[personalidade]],")
// não pode ir parar em outra linha. Depois de hífen a quebra continua liberada ("Pós-[[graduação]]").
import { html, raw, rich, toString } from '../../../src/lib/html.mjs';

export const titulo = (texto, opcoes) => raw(String(texto).split(/(\S*\[\[.+?\]\]\S*)/).map((parte) => {
  const m = parte.match(/^(\S*?)(\[\[.+?\]\])(\S*)$/);
  if (!m) return toString(rich(parte, opcoes));
  const [, antes, palavra, depois] = m;
  const livre = antes.endsWith('-');
  const junto = html`${livre ? '' : antes}${rich(palavra, opcoes)}${depois}`;
  return toString(html`${livre ? antes : ''}${(antes && !livre) || depois ? html`<span class="d-junto">${junto}</span>` : junto}`);
}).join(''));

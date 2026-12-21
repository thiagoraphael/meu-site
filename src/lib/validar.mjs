// Regras que derrubam o build, iguais no site de dev e no de design.
export function validarPagina(path, out) {
  const h1 = (out.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) throw new Error(`${path}: precisa de exatamente um <h1> (achei ${h1})`);
  const semAlt = out.match(/<img(?![^>]*\balt=)[^>]*>/g);
  if (semAlt) throw new Error(`${path}: <img> sem alt → ${semAlt[0]}`);
}

/* Comprueba que el juego use exactamente la red que Lean demostró. Uso: node pruebas/coincide.cjs */
const fs = require('fs'), path = require('path'), { Reglas: R } = require('../reglas.js');
const w = {}; new Function('window', fs.readFileSync(path.join(__dirname, '../zonas.js'), 'utf8'))(w);
let mal = 0; const falla = (z, m) => { mal++; console.log('FALLA', z.id, m); };
for (const z of w.ZONAS) {
  const r = R.armarRed(z), e = R.entrada(r), src = fs.readFileSync(path.join(__dirname, '../../lean/Transito/Casos', z.mod + '.lean'), 'utf8');
  const lean = [...src.matchAll(/⟨(\d+), (\d+), (\d+), (\d+), (true|false), \d+, \d+⟩/g)].map(m => m[5]);
  const juego = r.carriles.filter(c => !c.cerrada && (r.zona.has(c.desde) || r.zona.has(c.hasta)));
  if (lean.length !== juego.length) falla(z, `carriles: Lean ${lean.length}, juego ${juego.length}`);
  if (lean.filter(x => x === 'true').length !== juego.filter(c => c.favor).length) falla(z, 'manos distintas');
  if (!e) { falla(z, 'sin entrada'); continue; }
  const a = R.alcanza(r, e);
  for (const q of a.esquinas.keys()) if (!r.zona.has(q)) falla(z, 'el juego deja salir por ' + q);
  if (!juego.some(c => r.zona.has(c.desde) && !r.zona.has(c.hasta) && !c.favor)) falla(z, 'no hay salida a contramano');
  z.alc = a.esquinas.size;
}
console.log(w.ZONAS.length, 'zonas,', mal, 'fallas. Alcanzables/total:', w.ZONAS.filter(z => z.est === 'calle').map(z => `${z.id} ${z.alc}/${z.z.length}`).join('; '));
process.exit(mal ? 1 : 0);

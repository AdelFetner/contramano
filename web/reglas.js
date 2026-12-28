/* Las mismas reglas que lean/Transito/Ley.lean, para que el juego y la prueba no se contradigan.
   pruebas/coincide.cjs compara este archivo con los casos demostrados en Lean. */
(function (global) {
  'use strict';
  const rumbo = (p, q) => (Math.round(Math.atan2(q[0] - p[0], p[1] - q[1]) * 180 / Math.PI) + 360) % 360;

  /* Cada tramo físico son dos carriles, uno por sentido. `favor` dice si ese sentido está permitido. */
  function armarRed(z) {
    const carriles = [], salen = z.n.map(() => []);
    z.k.forEach(([a, b, sentido, nombre, ancho, calle, d], tramo) => {
      const pts = [z.n[a]];
      for (let i = 0; i < d.length; i += 2) { const p = pts[pts.length - 1]; pts.push([p[0] + d[i], p[1] + d[i + 1]]); }
      pts.push(z.n[b]);
      let largo = 0; for (let i = 1; i < pts.length; i++) largo += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const base = { tramo, calle, ancho, nombre: z.nom[nombre], largo, cerrada: sentido === 2 }, inv = pts.slice().reverse(), i = carriles.length;
      carriles.push(
        { ...base, id: i, inverso: i + 1, desde: a, hasta: b, pts, favor: sentido === 0 || sentido === 1 },
        { ...base, id: i + 1, inverso: i, desde: b, hasta: a, pts: inv, favor: sentido === 0 || sentido === -1 });
    });
    for (const c of carriles) {
      const p = c.pts, n = p.length; c.sale = rumbo(p[0], p[1]); c.llega = rumbo(p[n - 2], p[n - 1]);
      if (!c.cerrada) salen[c.desde].push(c);
    }
    return { z, carriles, salen, zona: new Set(z.z), semaforos: new Set(z.sem), prohibidos: new Set(z.pro.map(p => p.join())) };
  }
  const esVuelta = (a, b) => b.tramo === a.tramo && b.hasta === a.desde && b.id !== a.id;
  const esSinSalida = (r, a) => r.salen[a.hasta].every(c => c.tramo === a.tramo);
  const esDobleMano = (r, a) => r.carriles[a.inverso].favor;
  const esIzquierda = (a, b) => { const d = (b.sale + 360 - a.llega) % 360; return d >= 200 && d <= 340; };

  /* Devuelve null si la maniobra es legal, o el motivo por el que no lo es. */
  function impedimento(r, a, b) {
    const j = r.z.j;
    if (!b.favor) return 'contramano';
    if (r.prohibidos.has([a.calle, a.hasta, b.calle].join())) return 'cartel';
    if (esVuelta(a, b)) return j !== 'caba' || esSinSalida(r, a) ? null : 'giroU';
    if (esIzquierda(a, b) && r.semaforos.has(a.hasta) && esDobleMano(r, a)) return 'izquierda';
    return null;
  }
  const opciones = (r, a) => r.salen[a.hasta].map(c => ({ c, no: impedimento(r, a, c), vuelta: esVuelta(a, c) }));

  /* Todas las esquinas a las que se llega legalmente desde el carril `a`, con la distancia en cuadras. */
  function alcanza(r, a) {
    const vistos = new Set([a.id]), esq = new Map([[a.hasta, 0]]), cola = [[a, 0]];
    for (let i = 0; i < cola.length; i++) for (const o of opciones(r, cola[i][0])) if (!o.no && !vistos.has(o.c.id)) {
      vistos.add(o.c.id); if (!esq.has(o.c.hasta)) esq.set(o.c.hasta, cola[i][1] + 1); cola.push([o.c, cola[i][1] + 1]);
    }
    return { carriles: vistos, esquinas: esq };
  }
  /* La entrada que deja recorrer más esquinas; si empatan, la cuadra más larga. */
  function entrada(r) {
    let mejor = null, m = [-1, -1];
    for (const c of r.carriles) if (c.favor && !r.zona.has(c.desde) && r.zona.has(c.hasta)) {
      const v = [alcanza(r, c).esquinas.size, c.largo]; if (v[0] > m[0] || (v[0] === m[0] && v[1] > m[1])) { mejor = c; m = v; }
    }
    return mejor;
  }
  global.Reglas = { armarRed, impedimento, opciones, alcanza, entrada };
})(typeof window === 'undefined' ? module.exports : window);

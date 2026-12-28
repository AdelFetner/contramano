/* Dibuja una trampa en un canvas de cualquier tamaño, con los mismos datos y colores que el juego.
   Lo usan el video (clip.html) y las imágenes para compartir (trampas.html). */
(function () {
  'use strict';
  const R = window.Reglas, U = 5, TINTA = '#10293a', ROJO = '#dc2430', AMARILLO = '#ffc529';
  const trazo = (c, p) => { c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); };
  const poligono = (c, f) => { let x = f[0], y = f[1]; c.moveTo(x, y); for (let i = 2; i < f.length && f[i] !== 'l'; i += 2) c.lineTo(x += f[i], y += f[i + 1]); };
  function enPunto(c, s) {
    const p = c.pts; let q = Math.max(0, Math.min(s, c.largo));
    for (let i = 1; i < p.length; i++) {
      const dx = p[i][0] - p[i - 1][0], dy = p[i][1] - p[i - 1][1], l = Math.hypot(dx, dy);
      if (q <= l || i === p.length - 1) { const t = l ? Math.min(1, q / l) : 0; return { x: p[i - 1][0] + dx * t, y: p[i - 1][1] + dy * t, r: Math.atan2(dy, dx) }; }
      q -= l;
    }
  }
  function flecha(c, x, y, r, t) {
    const a = Math.cos(r), b = Math.sin(r), P = (u, v, m) => c[m](x + u * a - v * b, y + u * b + v * a);
    P(-t, -t * .16, 'moveTo'); P(t * .1, -t * .16, 'lineTo'); P(t * .1, -t * .55, 'lineTo'); P(t, 0, 'lineTo'); P(t * .1, t * .55, 'lineTo'); P(t * .1, t * .16, 'lineTo'); P(-t, t * .16, 'lineTo'); c.closePath();
  }
  function armar(z) {
    const red = R.armarRed(z), e = { z, red, porAncho: new Map(), cerradas: new Path2D(), manos: new Path2D(), casas: new Path2D(), dentro: new Path2D(), verdes: new Path2D(), aguas: new Path2D(), rios: new Path2D(), nombres: [], zona: [] };
    (window.CASAS[z.id] || []).forEach((l, i) => { for (const f of l) { poligono(i ? e.dentro : e.casas, f); (i ? e.dentro : e.casas).closePath(); } });
    for (const f of z.ver) { poligono(e.verdes, f); e.verdes.closePath(); }
    for (const f of z.agu) poligono(f[f.length - 1] === 'l' ? e.rios : e.aguas, f);
    const puestos = [];
    for (let i = 0; i < red.carriles.length; i += 2) {
      const a = red.carriles[i], b = red.carriles[i + 1], g = (a.ancho * 1.35 + 1.5) * U; if (a.cerrada) { trazo(e.cerradas, a.pts); continue; }
      if (!e.porAncho.has(g)) e.porAncho.set(g, new Path2D()); trazo(e.porAncho.get(g), a.pts);
      const c = a.favor ? a : b, unica = a.favor !== b.favor, n = red.zona.has(a.desde) + red.zona.has(a.hasta), enZona = n === 2 || (n === 1 && red.zona.size === 1), manos = new Path2D(); let hueco = 0;
      if (a.nombre && a.ancho >= 7 && a.largo > (a.nombre.length * 4.2 + 14) * U) {
        const m = enPunto(a, a.largo / 2);
        if (!puestos.some(p => p.n === a.nombre && Math.hypot(p.x - m.x, p.y - m.y) < 190 * U)) { puestos.push({ n: a.nombre, x: m.x, y: m.y }); let r = m.r; if (Math.cos(r) < -.01) r += Math.PI; e.nombres.push({ t: a.nombre, x: m.x, y: m.y, r, zona: enZona }); hueco = (a.nombre.length * 2.1 + 7) * U; }
      }
      if (unica && c.largo > 16 * U) { const k = Math.max(1, Math.round(c.largo / (52 * U))); for (let j = 0; j < k; j++) { const s = c.largo * (j + .5) / k; if (hueco && Math.abs(s - c.largo / 2) < hueco + 6 * U) continue; const q = enPunto(c, s); flecha(manos, q.x, q.y, q.r, Math.min(5.2 * U, g * .42)); } e.manos.addPath(manos); }
      if (enZona) e.zona.push({ c, g, manos });
    }
    e.entrada = R.entrada(red); e.alc = R.alcanza(red, e.entrada);
    e.fin = Math.max(...[...red.zona].map(q => e.alc.esquinas.get(q) ?? 0)) + 1.01;
    const p = [...red.zona].map(i => z.n[i]), xs = p.map(q => q[0]), ys = p.map(q => q[1]); e.caja = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    return e;
  }
  /* cam: x, y (centro), e (escala) y px, py (dónde cae el centro). rojo: cuánto avanzó la trampa. */
  function dibujar(ctx, w, h, e, cam, { rojo = 0, auto = null, rastro = [], letras = true } = {}) {
    const k = cam.e, tx = w * (cam.px ?? .5) - cam.x * k, ty = h * (cam.py ?? .5) - cam.y * k, orden = q => e.alc.esquinas.get(q) ?? 99;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#eff4f6'; ctx.fillRect(0, 0, w, h); ctx.setTransform(k, 0, 0, k, tx, ty); ctx.lineCap = ctx.lineJoin = 'round';
    ctx.fillStyle = '#d9ebdc'; ctx.fill(e.verdes); ctx.fillStyle = ctx.strokeStyle = '#c3e1f0'; ctx.fill(e.aguas); ctx.lineWidth = 5 * U; ctx.stroke(e.rios);
    ctx.fillStyle = '#dbe5ea'; ctx.fill(e.casas); ctx.fillStyle = rojo > 1 ? '#f0a4a9' : '#c2d3dc'; ctx.fill(e.dentro);
    ctx.strokeStyle = '#b3c4cd'; ctx.lineWidth = 1.6 * U; ctx.setLineDash([4 * U, 5 * U]); ctx.stroke(e.cerradas); ctx.setLineDash([]);
    ctx.strokeStyle = '#c0cfd7'; for (const [g, c] of e.porAncho) { ctx.lineWidth = g + 1.5 * U; ctx.stroke(c); }
    ctx.strokeStyle = '#fff'; for (const [g, c] of e.porAncho) { ctx.lineWidth = g; ctx.stroke(c); }
    if (rastro.length > 1) { ctx.strokeStyle = AMARILLO; ctx.lineWidth = 4.4 * U; ctx.beginPath(); trazo(ctx, rastro); ctx.stroke(); }
    ctx.fillStyle = '#7f98a6'; ctx.fill(e.manos);
    if (rojo > 0) for (const { c, g, manos } of e.zona) {
      const t = Math.max(0, Math.min(1, rojo - Math.min(orden(c.desde), orden(c.hasta)))); if (!t) continue;
      ctx.strokeStyle = ROJO; ctx.lineWidth = g; ctx.setLineDash([c.largo * t, c.largo * 2]); ctx.beginPath(); trazo(ctx, c.pts); ctx.stroke(); ctx.setLineDash([]); if (t === 1) { ctx.fillStyle = '#fff'; ctx.fill(manos); }
    }
    if (letras) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `600 ${6.6 * U}px Figtree`; for (const n of e.nombres) { ctx.save(); ctx.translate(n.x, n.y); ctx.rotate(n.r); ctx.fillStyle = rojo > 1 && n.zona ? '#fff' : '#3b5565'; ctx.fillText(n.t, 0, .3 * U); ctx.restore(); } }
    ctx.setTransform(1, 0, 0, 1, 0, 0); if (auto) coche(ctx, auto.x * k + tx, auto.y * k + ty, auto.r, auto.l || Math.max(32, 16 * U * k));
  }
  function coche(ctx, x, y, r, l) {
    const w = l * .54, caja = (cx, cy, cw, ch, q, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(cx - cw / 2, cy - ch / 2, cw, ch, q); ctx.fill(); }; ctx.save(); ctx.translate(x, y); ctx.rotate(r);
    caja(0, l * .07, l, w, w * .4, 'rgb(16 41 58/.28)'); for (const i of [-.28, .28]) for (const j of [-.5, .5]) caja(l * i, w * j, l * .2, w * .16, 2, TINTA);
    caja(0, 0, l, w, [w * .3, w * .46, w * .46, w * .3], AMARILLO); ctx.lineWidth = l / 30; ctx.strokeStyle = TINTA; ctx.stroke();
    caja(l * .14, 0, l * .15, w * .74, 3, TINTA); caja(-l * .3, 0, l * .1, w * .62, 2, TINTA); caja(-l * .08, 0, l * .26, w * .72, 4, '#ffdc6b');
    for (const j of [-.3, .3]) { caja(l * .47, w * j, l * .06, w * .18, 2, '#fff'); caja(-l * .48, w * j, l * .05, w * .2, 1, ROJO); } ctx.restore();
  }
  function contramano(ctx, x, y, r) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r * 1.1, 0, 7); ctx.fill(); ctx.fillStyle = ROJO; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x - r * .6, y - r * .19, r * 1.2, r * .38); }
  window.Escena = { U, armar, dibujar, enPunto, coche, contramano, TINTA, ROJO, AMARILLO };
})();

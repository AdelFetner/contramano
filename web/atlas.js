/* Mapa de la Argentina: contorno y provincias (IGN), calles (OpenStreetMap) y puntos agrupados. Todo se dibuja en un canvas,
   asi que no hay imagenes que el navegador pueda arrastrar o seleccionar. */
'use strict';
window.Atlas = function ({ marco, lienzo, capa, globo, zonas, ciudades, municipios, senales, libre, tocarZonas, tocarProvincia, tocarCiudad, tocarPunto, contar, pasar, decir }) {
  const F = window.FRONTERAS, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, c = lienzo.getContext('2d');
  const MAR = '#c3e1f0', VECINO = '#e3ebee', LINEA = '#c3d0d6', TIERRA = '#fff', CLARO = '#dceefa', TINTA = '#10293a', AZUL = '#1565a5', GRIS = '#64808f', TIPO = getComputedStyle(document.body).fontFamily, AW = 1500, AH = 3285, MIN = .07, MAX = 1500, ROJO = '#dc2430', PISO = '#eff4f6';
  const merc = a => Math.asinh(Math.tan(a * Math.PI / 180)) * 180 / Math.PI, L0 = -73.7, L1 = -53.5, B0 = merc(-55.2), B1 = merc(-21.7);
  const aLamina = (la, lo) => [(lo - L0) / (L1 - L0) * AW, (B1 - merc(la)) / (B1 - B0) * AH];
  const anillo = (p, f, abierto) => { let x = f[0], y = f[1]; p.moveTo(x / 4, y / 4); for (let i = 2; i < f.length; i += 2) p.lineTo((x += f[i]) / 4, (y += f[i + 1]) / 4); if (!abierto) p.closePath(); };
  const camino = fs => { const p = new Path2D(); fs.forEach(f => anillo(p, f)); return p; };
  const esMalvinas = f => f[0] / 4 > 930 && f[0] / 4 < 1300 && f[1] / 4 > 2750, esSur = f => f[0] / 4 >= 1300 && f[1] / 4 > 2750, separar = fs => [camino(fs.filter(f => !esMalvinas(f) && !esSur(f))), camino(fs.filter(esMalvinas)), camino(fs.filter(esSur))];
  const cerca = separar(F.argentina), lejos = separar(F.lejos), vecinos = camino(F.vecinos), limites = new Path2D(); F.limites.filter(f => !esMalvinas(f)).forEach(f => anillo(limites, f, true));
  const provincias = F.provincias.map(([nom, x, y, fs]) => { const forma = camino(fs); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const f of fs) { let a = 0, b = 0; for (let i = 0; i < f.length; i += 2) { a += f[i]; b += f[i + 1]; x0 = Math.min(x0, a / 4); x1 = Math.max(x1, a / 4); y0 = Math.min(y0, b / 4); y1 = Math.max(y1, b / 4); } } return { nom, x, y, forma, caja: [x0, y0, x1, y1] }; });
  const pos = new Map(zonas.map(z => [z, aLamina(...z.c)])), rotulos = ciudades.map(([t, la, lo, desde]) => { const [x, y] = aLamina(la, lo); return { t, x, y, desde }; });
  const MARES = [['Mar Argentino', -59.6, -44.6, 0], ['Chile', -73.2, -35.6, .16], ['Uruguay', -56, -32.9, .16], ['Paraguay', -57.6, -23.6, .16], ['Brasil', -52.6, -28.2, .16], ['Bolivia', -64.3, -20.9, .3], ['Georgias del Sur', -38.3, -54.2, .16], ['Sandwich del Sur', -28, -57.8, .16], ['Orcadas del Sur', -46.4, -60.6, .3]].map(([t, lo, la, desde]) => { const [x, y] = aLamina(la, lo); return { t, x, y, desde, mar: t.startsWith('Mar'), isla: t.endsWith('del Sur') }; });

  /* ---- estado ---- */
  const v = { x: 750, y: 1640, e: .2, cx: 0, cy: 0 }; // punto de la lamina que cae en (cx, cy) de la pantalla, y escala
  let ancho = 0, alto = 0, dpr = 1, activo = false, pedido = 0, vuelo = null, impulso = null, rueda = null;
  let filtro = null, version = 0, clave = '', grupos = [], tuya = null, elegida = null, sobre = null, viva = null;
  let clase = null, foco = null, marca = null, pulso = 0;
  const limitar = () => { v.x = Math.max(-150, Math.min(1650, v.x)); v.y = Math.max(-100, Math.min(3400, v.y)); };
  const pedir = () => { if (!pedido && activo) pedido = requestAnimationFrame(cuadro); };

  /* ---- calles: una lamina general y partes finas que se bajan al acercar ---- */
  const base = new Image(); base.onload = pedir; base.src = 'pais.webp';
  const hay = new Set((window.PARTES || '').split(' ')), partes = new Map();
  function parte(id) { let p = partes.get(id); if (!p) { p = new Image(); p.onload = pedir; p.src = `pais/${id}.webp`; partes.set(id, p); } return p; }
  function calles() {
    if (!base.naturalWidth) return; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if (v.e > 15) return; c.globalAlpha = Math.max(.5, Math.min(.72, .5 + (v.e - .6) * .3)) * Math.min(1, Math.max(0, (15 - v.e) / 5)); // de lejos las calles son textura; de cerca, calles
    if (v.e * dpr < 1.15) { c.drawImage(base, 0, 0, AW, AH); c.globalAlpha = 1; return; }
    const T = 250, x0 = v.x - v.cx / v.e, y0 = v.y - v.cy / v.e, x1 = x0 + ancho / v.e, y1 = y0 + alto / v.e;
    for (let i = Math.max(0, Math.floor(x0 / T)); i <= Math.min(5, Math.floor(x1 / T)); i++) for (let j = Math.max(0, Math.floor(y0 / T)); j <= Math.min(13, Math.floor(y1 / T)); j++) {
      if (!hay.has(`${i}-${j}`)) continue; const p = parte(`${i}-${j}`), h = Math.min(T, AH - j * T);
      if (p.complete && p.naturalWidth) c.drawImage(p, i * T, j * T, T, T); else c.drawImage(base, i * T, j * T, T, h, i * T, j * T, T, h);
    }
    c.globalAlpha = 1;
  }

  /* ---- de cerca: cuadros con las calles, el agua y las plazas de cada ciudad ---- */
  const CU = window.CUADROS || { t: '', g: '' }, NIVEL = { g: { T: 32, k: 60, hay: new Set(CU.g.split(' ')) }, t: { T: 4, k: 1000, hay: new Set(CU.t.split(' ')) } }, cuadros = new Map(), LUZ = 420;
  const linea = (p, f, cierra) => { let x = f[0], y = f[1]; p.moveTo(x, y); for (let i = 2; i < f.length; i += 2) p.lineTo(x += f[i], y += f[i + 1]); if (cierra) p.closePath(); };
  function cuadroDe(n, i, j) {
    const id = n + i + '-' + j; let q = cuadros.get(id); if (q) return q;
    q = { listo: false, i, j }; cuadros.set(id, q);
    fetch(`${n}/${i}-${j}.json`).then(r => r.json()).then(d => {
      q.calles = d.c.map(l => { const p = new Path2D(); for (const f of l) linea(p, f); return p; });
      for (const k of ['a', 'v', 'm']) { q[k] = new Path2D(); for (const g of d[k] || []) for (const f of g) linea(q[k], f, true); } q.n = d.n; q.listo = true; pedir();
    }).catch(() => cuadros.delete(id));
    if (cuadros.size > 160) for (const k of cuadros.keys()) { cuadros.delete(k); if (cuadros.size <= 120) break; }
    return q;
  }
  function alaVista(n) {
    const { T, hay } = NIVEL[n], x0 = v.x - v.cx / v.e, y0 = v.y - v.cy / v.e, x1 = x0 + ancho / v.e, y1 = y0 + alto / v.e, l = [];
    for (let i = Math.floor(x0 / T); i <= Math.floor(x1 / T); i++) for (let j = Math.floor(y0 / T); j <= Math.floor(y1 / T); j++) if (hay.has(i + '-' + j)) l.push(cuadroDe(n, i, j)); return l.filter(q => q.listo);
  }
  function ciudad(k) { // k: pixeles reales por unidad
    if (v.e < 9.5) return []; const fino = v.e >= 55, gr = alaVista('g'), fi = fino ? alaVista('t') : [], tx = (v.cx - v.x * v.e) * dpr, ty = (v.cy - v.y * v.e) * dpr;
    const en = (n, q) => { const { T, k: K } = NIVEL[n]; c.setTransform(k / K, 0, 0, k / K, tx + q.i * T * k, ty + q.j * T * k); return K / k; }; // devuelve cuanto mide un pixel
    c.lineCap = c.lineJoin = 'round';
    for (const [l, n] of [[gr, 'g'], [fi, 't']]) for (const q of l) { en(n, q); if (n === 't') { c.fillStyle = PISO; c.fillRect(-8, -8, 4016, 4016); c.fillStyle = MAR; c.fill(q.m, 'evenodd'); } c.fillStyle = '#d9ebdc'; c.fill(q.v, 'evenodd'); c.fillStyle = MAR; c.fill(q.a, 'evenodd'); }
    const an = [.0125, .0095, .0068].map((a, i) => Math.max([2.2, 1.5, .8][i], a * v.e) * dpr), tapa = fino && fi.length;
    c.globalAlpha = tapa ? 1 : Math.min(1, (v.e - 9.5) / 5);
    const capas = tapa ? [[fi, 't', [2, 1, 0]]] : [[gr, 'g', [1, 0]]];
    for (const [l, n, cs] of capas) {
      for (const h of cs) for (const q of l) { const px = en(n, q); c.strokeStyle = '#c0cfd7'; c.lineWidth = (an[h] + 1.4 * dpr) * px; c.stroke(q.calles[h]); }
      for (const h of cs) for (const q of l) { const px = en(n, q); c.strokeStyle = '#fff'; c.lineWidth = an[h] * px; c.stroke(q.calles[h]); }
    }
    c.globalAlpha = 1; return fi;
  }
  function carteles(fi, cajas) { // nombres de calles, de las avenidas a los pasajes
    if (v.e < 300) return; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const f = `500 12px ${TIPO}`, puestos = [];
    for (const h of v.e < 560 ? [0, 1] : [0, 1, 2]) for (const q of fi) for (const [t, x, y, r, cl] of q.n) {
      if (cl !== h) continue; const px = v.cx + (q.i * 4 + x / 1000 - v.x) * v.e, py = v.cy + (q.j * 4 + y / 1000 - v.y) * v.e; if (px < -40 || py < -40 || px > ancho + 40 || py > alto + 40) continue;
      if (puestos.some(p => (p[2] === t ? 260 : 74) > Math.hypot(p[0] - px, p[1] - py))) continue; puestos.push([px, py, t]);
      let a = r * Math.PI / 180; if (Math.cos(a) < -.01) a += Math.PI; c.save(); c.translate(px, py); c.rotate(a); c.font = f; c.lineWidth = 3.5; c.strokeStyle = 'rgb(255 255 255/.95)'; c.strokeText(t, 0, .5); c.fillStyle = '#3b5565'; c.fillText(t, 0, .5); c.restore();
    }
    c.textAlign = 'left';
  }

  /* ---- hallazgos: de lejos son puntos rojos y de cerca, senales ---- */
  const DIB = Object.fromEntries(Object.entries(senales).map(([k, i]) => { i.onload = pedir; return [k, i]; })), ORDEN = ['t', 'i', 'p', 'c', 'v']; let vistos = [];
  function hallazgos() {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); const x0 = v.x - v.cx / v.e, y0 = v.y - v.cy / v.e, x1 = x0 + ancho / v.e, y1 = y0 + alto / v.e, e = v.e, ox = v.cx - v.x * e, oy = v.cy - v.y * e;
    vistos = []; let n = 0; const lejos = e < 60, lado = Math.max(1.5, Math.min(5, 1.5 + Math.log2(Math.max(1, e / .5)) * .5)); c.fillStyle = ROJO;
    if (lejos) c.globalAlpha = Math.min(1, .55 + e * .1);
    for (const m of municipios) {
      if (m.caja[0] > x1 || m.caja[2] < x0 || m.caja[1] > y1 || m.caja[3] < y0) continue;
      for (const k of ORDEN) {
        if (clase && clase !== k) continue; const p = m.pts[k];
        if (lejos) { if (e > 9.5) { c.beginPath(); for (let i = 0; i < p.length; i += 2) { const x = ox + p[i] * e, y = oy + p[i + 1] * e; if (x < -9 || y < -9 || x > ancho + 9 || y > alto + 9) continue; c.moveTo(x + lado / 2, y); c.arc(x, y, lado / 2, 0, 7); } c.fill(); } else for (let i = 0; i < p.length; i += 2) c.fillRect(ox + p[i] * e - lado / 2, oy + p[i + 1] * e - lado / 2, lado, lado); continue; }
        for (let i = 0; i < p.length; i += 2) { const x = ox + p[i] * e, y = oy + p[i + 1] * e; if (x > -16 && y > -16 && x < ancho + 16 && y < alto + 16) { vistos.push([x, y, k, m, i / 2]); n++; } }
      }
    }
    c.globalAlpha = 1; if (lejos) return;
    const s = e >= LUZ ? Math.min(30, 20 + (e - LUZ) / 60) : n < 45 ? 20 : 0;
    for (const [x, y, k] of vistos) if (s) c.drawImage(DIB[k], x - s / 2, y - s / 2, s, s); else { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fillStyle = ROJO; c.fill(); c.lineWidth = 1.3; c.strokeStyle = '#fff'; c.stroke(); }
    c.globalAlpha = 1;
  }
  function elegido(ahora) { // el que esta abierto: late, y si es una cuadra se pinta entera
    if (!marca) return; const X = x => v.cx + (x - v.x) * v.e, Y = y => v.cy + (y - v.y) * v.e; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (marca.linea && v.e > 40) {
      const g = marca.linea; c.beginPath(); for (let i = 0; i < g.length; i += 2) c.lineTo(X(g[i]), Y(g[i + 1])); c.lineCap = c.lineJoin = 'round'; c.lineWidth = Math.max(4, v.e * .008); c.strokeStyle = ROJO; c.stroke();
      for (const i of [0, g.length - 2]) { c.beginPath(); c.arc(X(g[i]), Y(g[i + 1]), 7, 0, 7); c.fillStyle = '#0a7a4b'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); }
    }
    const t = quieto ? .4 : (ahora % 1600) / 1600, x = X(marca.x), y = Y(marca.y); c.beginPath(); c.arc(x, y, 18 + t * 26, 0, 7); c.lineWidth = 3; c.strokeStyle = `rgb(220 36 48/${(1 - t) * .7})`; c.stroke();
    c.drawImage(DIB[marca.k], x - 20, y - 20, 40, 40); if (!quieto) { clearTimeout(pulso); pulso = setTimeout(pedir, 30); }
  }
  let trineo = null;
  function viajar(ahora) { // Papa Noel de La Quiaca a las Malvinas
    if (!trineo) return; const t = quieto ? .45 : ((ahora - (trineo.t0 ??= ahora)) % 24000) / 24000, R = trineo.ruta, n = R.length - 1, en = u => { const a = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(a), f = a - i, p = k => R[Math.max(0, Math.min(n, k))], m = j => { const [a0, a1, a2, a3] = [p(i - 1)[j], p(i)[j], p(i + 1)[j], p(i + 2)[j]]; return .5 * (2 * a1 + (a2 - a0) * f + (2 * a0 - 5 * a1 + 4 * a2 - a3) * f * f + (3 * a1 - a0 - 3 * a2 + a3) * f ** 3); }; return [v.cx + (m(0) - v.x) * v.e, v.cy + (m(1) - v.y) * v.e]; };
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = TINTA; for (let k = 1; k < 34; k++) { const u = t - k * .011; if (u < 0) break; const [x, y] = en(u); c.globalAlpha = 1 - k / 34; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }
    c.globalAlpha = 1; const [x, y] = en(t), [a, b] = en(Math.min(1, t + .012)), dx = a - x, s = trineo.lado = Math.abs(dx) < .15 ? trineo.lado || 1 : dx < 0 ? -1 : 1, w = Math.min(170, ancho * .3), h = w * 66 / 192; c.save(); c.translate(x, y); c.scale(s, 1); c.rotate(Math.max(-.35, Math.min(.35, Math.atan2(b - y, Math.abs(dx))))); c.drawImage(trineo.img, -w / 2, -h * .75, w, h); c.restore(); if (!quieto) { clearTimeout(pulso); pulso = setTimeout(pedir, 16); }
  }
  function puntoEn(mx, my) { let m = null, d = 20; for (const q of vistos) { const r = Math.hypot(q[0] - mx, q[1] - my); if (r <= d) { d = r; m = q; } } return m; }
  function ciudadEn(mx, my) { // el municipio del punto rojo mas cercano
    const x = v.x + (mx - v.cx) / v.e, y = v.y + (my - v.cy) / v.e, r = 16 / v.e; let b = null, d = r;
    for (const m of municipios) { if (m.caja[0] > x + r || m.caja[2] < x - r || m.caja[1] > y + r || m.caja[3] < y - r) continue; for (const k of ORDEN) { if (clase && clase !== k) continue; const p = m.pts[k]; for (let i = 0; i < p.length; i += 2) { const h = Math.hypot(p[i] - x, p[i + 1] - y); if (h < d) { d = h; b = m; } } } } return b;
  }

  /* ---- nombres: se ponen por importancia y el que no entra no se dibuja ---- */
  const anchos = new Map(), mide = (t, f) => { const k = f + t; if (!anchos.has(k)) { c.font = f; anchos.set(k, c.measureText(t).width); } return anchos.get(k); };
  function nombres() {
    const cajas = [], P = q => [v.cx + (q.x - v.x) * v.e, v.cy + (q.y - v.y) * v.e], choca = b => cajas.some(a => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
    const letra = (t, x, y, f, tinta, halo, g) => { c.font = f; c.lineWidth = g; c.strokeStyle = halo; c.strokeText(t, x, y); c.fillStyle = tinta; c.fillText(t, x, y); };
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round';
    for (const g of grupos) { const [x, y] = P(g), r = g.calles ? 15 : 7; cajas.push([x - r, y - r, x + r, y + r]); }
    if (tuya) { const [x, y] = P(tuya); cajas.push([x - 16, y - 17, x + 42 + mide(tuya.t, `600 13px ${TIPO}`), y + 17]); }
    const fm = `600 ${v.e < .15 ? 12 : 14}px ${TIPO}`, mv = provincias[provincias.length - 1], ma = mide(mv.nom, fm);
    { const [mx, my] = P({ x: 1063, y: mv.caja[1] }), b = [mx - ma / 2 - 3, my - 21, mx + ma / 2 + 3, my - 3]; if (!choca(b)) { cajas.push(b); letra(mv.nom, mx - ma / 2, my - 11, fm, TINTA, 'rgb(255 255 255/.9)', 3.5); } }
    const fc = `500 ${v.e < .15 ? 12 : 13}px ${TIPO}`;
    if (v.e < 45) for (const q of rotulos) {
      if (v.e < q.desde) continue; const [x, y] = P(q); if (x < -90 || x > ancho + 90 || y < -20 || y > alto + 20) continue; if (tuya && tuya.t === q.t) continue;
      const w = mide(q.t, fc), lados = [[x + 8, y], [x - 8 - w, y], [x - w / 2, y - 14], [x - w / 2, y + 15]];
      for (const [a, b] of lados) { const k = [a - 2, b - 8, a + w + 2, b + 8]; if (choca(k)) continue; cajas.push(k); c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = TINTA; c.fill(); letra(q.t, a, b, fc, TINTA, 'rgb(255 255 255/.9)', 3.5); break; }
    }
    const fp = `500 13px ${TIPO}`, fg = `italic 500 13px ${TIPO}`;
    if (v.e > .26 && v.e < 2.6) for (const p of provincias) { if (p === mv) continue; const w = mide(p.nom, fp); if (w > (p.caja[2] - p.caja[0]) * v.e) continue; const [x, y] = P(p), b = [x - w / 2 - 4, y - 9, x + w / 2 + 4, y + 9]; if (choca(b)) continue; cajas.push(b); letra(p.nom, x - w / 2, y, fp, GRIS, 'rgb(255 255 255/.85)', 4); }
    if (v.e < 30) for (const q of MARES) { if (v.e < q.desde) continue; const f = q.mar ? fg : fp, w = mide(q.t, f), [px, y] = P(q), x = q.isla ? px - w / 2 - 6 : px, b = [x - w / 2, y - 8, x + w / 2, y + 8]; if (choca(b) || (q.isla && px > ancho - 30)) continue; if (q.isla) { letra(q.t, x - w / 2, y, f, TINTA, 'rgb(255 255 255/.9)', 3.5); continue; } c.font = f; c.fillStyle = q.mar ? '#3a7ba0' : '#738995'; c.fillText(q.t, x - w / 2, y); }
  }

  function pintar(ahora) {
    const k = v.e * dpr, px = 1 / v.e; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = MAR; c.fillRect(0, 0, lienzo.width, lienzo.height);
    c.setTransform(k, 0, 0, k, (v.cx - v.x * v.e) * dpr, (v.cy - v.y * v.e) * dpr); c.lineJoin = 'round';
    const tierra = v.e < .55 ? lejos : cerca; c.strokeStyle = 'rgb(255 255 255/.45)'; c.lineWidth = 12 * px; tierra.forEach(t => c.stroke(t)); // espuma en la costa
    c.fillStyle = VECINO; c.fill(vecinos); c.strokeStyle = LINEA; c.lineWidth = px; c.stroke(vecinos);
    const fino = v.e < .15 ? .75 : 1, islas = Math.min(1, .5 + v.e * .6); // las islas chicas llevan borde fino para que no sea todo borde
    c.fillStyle = v.e > 9.5 ? PISO : TIERRA; tierra.forEach(t => c.fill(t)); c.fillStyle = CLARO;
    for (const p of provincias) if (v.e < 9.5 && p.nom !== 'Islas Malvinas' && ((p === sobre && v.e < 1.1) || p.nom === elegida)) c.fill(p.forma); // las Malvinas quedan blancas: en celeste se pierden en el mar
    calles(); const fi = ciudad(k); c.setTransform(k, 0, 0, k, (v.cx - v.x * v.e) * dpr, (v.cy - v.y * v.e) * dpr); c.globalAlpha = Math.max(0, Math.min(1, (24 - v.e) / 14)); // el contorno del pais es grueso para mirarlo de cerca
    if (c.globalAlpha) { c.strokeStyle = 'rgb(16 41 58/.2)'; c.lineWidth = px; c.stroke(limites); }
    if (c.globalAlpha) c.strokeStyle = TINTA, tierra.forEach((t, i) => { c.lineWidth = 1.7 * px * (i ? islas : fino); c.stroke(t); });
    c.globalAlpha = 1; c.strokeStyle = AZUL; if (v.e < 9.5) for (const p of provincias) { const si = p.nom === elegida; if (si || (p === sobre && v.e < 1.1)) { c.lineWidth = (si ? 2.6 : 1.6) * px; c.stroke(p.nom === 'Islas Malvinas' && v.e < .55 ? lejos[1] : p.forma); } }
    carteles(fi); hallazgos(); nombres(); elegido(ahora || 0); viajar(ahora || 0);
  }

  /* ---- puntos: los que se pisarian se juntan en uno con la cantidad ---- */
  const nodos = new Map();
  function agrupar() {
    const q = Math.round(Math.log2(v.e) * 4), k = q + '|' + version; if (k === clave) return; clave = k; const e = 2 ** (q / 4), R = 34 / e;
    grupos = trineo ? [] : zonas.filter(z => (!clase || clase === 's') && (!filtro || filtro.has(z))).map(z => { const [x, y] = pos.get(z); return { x, y, zs: [z] }; });
    for (let hubo = true; hubo;) { hubo = false; for (let i = 0; i < grupos.length; i++) for (let j = i + 1; j < grupos.length; j++) { const a = grupos[i], b = grupos[j]; if (Math.hypot(a.x - b.x, a.y - b.y) > R) continue; const n = a.zs.length, m = b.zs.length; a.x = (a.x * n + b.x * m) / (n + m); a.y = (a.y * n + b.y * m) / (n + m); a.zs.push(...b.zs); grupos.splice(j--, 1); hubo = true; } }
    const usados = new Set();
    for (const g of grupos) {
      g.calles = g.zs.filter(z => z.est === 'calle').length; const id = g.zs.map(z => z.id).sort().join(); usados.add(id); let b = nodos.get(id);
      if (!b) { b = document.createElement('button'); b.tabIndex = -1; b.className = 'calle'; b.setAttribute('aria-label', g.zs.length > 1 ? `${g.zs.length} lugares cerca de ${g.zs[0].muni}` : `${g.zs[0].muni}, ${g.zs[0].prov}`); capa.append(b); nodos.set(id, b); }
      b.grupo = g; g.nodo = b; b.classList.toggle('viva', !!viva && g.zs.includes(viva));
    }
    for (const [id, b] of nodos) if (!usados.has(id)) { b.remove(); nodos.delete(id); }
  }
  // con translate y no transform, agrandar el punto al pasar el mouse no lo corre de lugar
  function ubicar() { for (const g of [...grupos, ...(tuya ? [tuya] : [])]) g.nodo.style.translate = `${v.cx + (g.x - v.x) * v.e}px ${v.cy + (g.y - v.y) * v.e}px`; }

  /* ---- movimiento ---- */
  function acercar(e, mx, my) { e = Math.max(MIN, Math.min(MAX, e)); const k = 1 / v.e - 1 / e; v.x += (mx - v.cx) * k; v.y += (my - v.cy) * k; v.e = e; limitar(); }
  function cuadro(ahora) {
    pedido = 0; if ((vuelo || rueda) && !globo.hidden) sacarGlobo();
    if (vuelo) {
      const w = vuelo, t = Math.min(1, (ahora - (w.t0 ??= ahora)) / w.ms), q = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, e = w.a.e * (w.b.e / w.a.e) ** q;
      const u = Math.abs(w.b.e / w.a.e - 1) > .02 ? (1 / e - 1 / w.a.e) / (1 / w.b.e - 1 / w.a.e) : q;
      v.e = e; for (const k of ['x', 'y']) v[k] = w.a[k] + (w.b[k] - w.a[k]) * u; for (const k of ['cx', 'cy']) v[k] = w.a[k] + (w.b[k] - w.a[k]) * q; if (t === 1) { Object.assign(v, w.b); vuelo = null; }
    } else if (rueda) { const f = rueda.e / v.e; acercar(v.e * f ** .28, rueda.x, rueda.y); if (Math.abs(f - 1) < .004) rueda = null; }
    else if (impulso) { const dt = Math.min(40, ahora - (impulso.t ?? ahora)); impulso.t = ahora; v.x -= impulso.x * dt / v.e; v.y -= impulso.y * dt / v.e; limitar(); const f = .996 ** dt; impulso.x *= f; impulso.y *= f; if (Math.hypot(impulso.x, impulso.y) < .015) impulso = null; }
    agrupar(); ubicar(); pintar(ahora); if (vuelo || rueda || impulso) pedir();
  }
  const frenar = () => { vuelo = impulso = rueda = null; };
  function volar(x, y, e, ms) {
    const r = libre(), b = { x, y, e: Math.max(MIN, Math.min(MAX, e)), cx: (r[0] + r[2]) / 2, cy: (r[1] + r[3]) / 2 }; frenar();
    if (quieto || ms === 0) { Object.assign(v, b); return pedir(); } vuelo = { a: { ...v }, b, ms: ms || 850 }; pedir();
  }
  function encuadrar([x0, y0, x1, y1], tope, ms, aire = 46) { const r = libre(), w = Math.max(60, r[2] - r[0] - aire * 2), h = Math.max(60, r[3] - r[1] - aire * 2); volar((x0 + x1) / 2, (y0 + y1) / 2, Math.min(tope, w / Math.max(1, x1 - x0), h / Math.max(1, y1 - y0)), ms); }

  /* ---- mouse y dedos ---- */
  const dedos = new Map(); let arrastro = false, sep = 0, huella = [];
  const enControl = t => t.closest && t.closest('#zoom'), sacarGlobo = () => { globo.hidden = true; if (pasar) pasar(null); };
  marco.addEventListener('dragstart', ev => ev.preventDefault());
  marco.addEventListener('pointerdown', ev => { if (enControl(ev.target) || ev.button > 0) return; frenar(); dedos.set(ev.pointerId, [ev.clientX, ev.clientY]); if (dedos.size === 1) arrastro = false; sep = 0; huella = [[ev.timeStamp, ev.clientX, ev.clientY]]; });
  marco.addEventListener('pointermove', ev => {
    const d = dedos.get(ev.pointerId); if (!d) { if (ev.pointerType === 'mouse') mirar(ev); return; }
    const dx = ev.clientX - d[0], dy = ev.clientY - d[1];
    if (!arrastro) { if (Math.hypot(dx, dy) < (ev.pointerType === 'mouse' ? 3 : 7)) return; arrastro = true; marco.classList.add('arrastrando'); marco.setPointerCapture(ev.pointerId); sobre = null; sacarGlobo(); }
    dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (dedos.size === 2) { const [a, b] = [...dedos.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (sep) acercar(v.e * s / sep, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); sep = s; huella = []; }
    else { huella.push([ev.timeStamp, ev.clientX, ev.clientY]); while (huella.length > 2 && ev.timeStamp - huella[0][0] > 90) huella.shift(); }
    v.x -= dx / v.e / dedos.size; v.y -= dy / v.e / dedos.size; limitar(); pedir();
  });
  const soltar = ev => {
    if (!dedos.delete(ev.pointerId)) return; sep = 0; if (dedos.size) { huella = []; return; } marco.classList.remove('arrastrando');
    const h = huella, n = h.length - 1; if (arrastro && !quieto && n > 0 && ev.timeStamp - h[n][0] < 60) { const t = h[n][0] - h[0][0]; if (t > 0) { const x = (h[n][1] - h[0][1]) / t, y = (h[n][2] - h[0][2]) / t; if (Math.hypot(x, y) > .12) { impulso = { x, y }; pedir(); } } }
  };
  marco.addEventListener('pointerup', soltar); marco.addEventListener('pointercancel', soltar);
  marco.addEventListener('wheel', ev => { if (enControl(ev.target)) return; ev.preventDefault(); vuelo = impulso = null; const d = ev.deltaY * (ev.deltaMode === 1 ? 33 : ev.deltaMode ? 300 : 1), f = Math.exp(-Math.max(-240, Math.min(240, d)) * (ev.ctrlKey ? .01 : .0024)); rueda = { e: Math.max(MIN, Math.min(MAX, (rueda ? rueda.e : v.e) * f)), x: ev.clientX, y: ev.clientY }; if (quieto) { acercar(rueda.e, rueda.x, rueda.y); rueda = null; } pedir(); }, { passive: false });
  const provinciaEn = (mx, my) => { const x = v.x + (mx - v.cx) / v.e, y = v.y + (my - v.cy) / v.e, r = v.e < .3 ? 10 : 0; c.setTransform(1, 0, 0, 1, 0, 0); return provincias.find(p => x >= p.caja[0] - r && x <= p.caja[2] + r && y >= p.caja[1] - r && y <= p.caja[3] + r && (p.nom === 'Islas Malvinas' || c.isPointInPath(p.forma, x, y))); };
  marco.addEventListener('click', ev => { if (arrastro) { arrastro = false; return; } if (enControl(ev.target)) return; const b = ev.target.closest('button'); sacarGlobo(); if (b && b.grupo) return tocarZonas(b.grupo.zs); if (v.e >= 60) { const q = puntoEn(ev.clientX, ev.clientY); if (q) tocarPunto(q[3], q[2], q[4]); return; } if (v.e >= 1.1) { const m = ciudadEn(ev.clientX, ev.clientY); if (m) tocarCiudad(m); return; } const p = provinciaEn(ev.clientX, ev.clientY); if (p) tocarProvincia(p.nom); });
  marco.addEventListener('dblclick', ev => { if (enControl(ev.target) || ev.target.closest('button')) return; ev.preventDefault(); vuelo = impulso = null; rueda = { e: Math.min(MAX, v.e * 2), x: ev.clientX, y: ev.clientY }; pedir(); });
  marco.addEventListener('pointerleave', () => { sacarGlobo(); if (sobre) { sobre = null; pedir(); } });
  function mirar(ev) { // con mouse: cartelito sobre los puntos y provincia encendida
    const b = ev.target.closest('button'), g = b && b.grupo, p = g || v.e >= 1.1 || enControl(ev.target) ? null : provinciaEn(ev.clientX, ev.clientY) || null; if (p !== sobre) { sobre = p; pedir(); } marco.classList.toggle('tocable', !!p);
    if (p && p.nom !== elegida) { pasar(null); return cartelito(p.nom, contar(p.nom), ev.clientX, ev.clientY, 14); }
    if (!g && v.e >= 1.1 && !enControl(ev.target)) {
      const q = v.e >= 60 ? puntoEn(ev.clientX, ev.clientY) : null, m = v.e < 60 ? ciudadEn(ev.clientX, ev.clientY) : null; marco.classList.toggle('tocable', !!(q || m));
      if (q) return cartelito(decir(q[2]), 'Tocá para probar', q[0], q[1], 22); if (m) return cartelito(m.nom, 'Tocá para acercarte', ev.clientX, ev.clientY, 14);
    }
    if (!g) { if (!globo.hidden) sacarGlobo(); return; } const m = new Set(g.zs.map(z => z.muni)), z = g.zs[0]; pasar(g.zs);
    cartelito(g.zs.length > 1 ? `${g.zs.length} lugares${m.size === 1 ? ` en ${z.muni}` : ''}` : `${z.muni}${z.nombres.length ? `, ${z.nombres[0]}` : ''}`, g.zs.length > 1 ? m.size === 1 ? 'Tocá para verlos' : 'Tocá para acercarte' : 'Tocá para entrar manejando', v.cx + (g.x - v.x) * v.e, v.cy + (g.y - v.y) * v.e, 24);
  }
  function cartelito(titulo, texto, x, y, aire) {
    globo.replaceChildren(Object.assign(document.createElement('strong'), { textContent: titulo }), Object.assign(document.createElement('span'), { textContent: texto })); globo.hidden = false;
    const w = globo.offsetWidth; globo.style.transform = `translate(${Math.max(8, Math.min(ancho - w - 8, x - w / 2))}px,${y > 90 ? y - aire - globo.offsetHeight : y + aire + 8}px)`;
  }

  function medir() { dpr = Math.min(2, devicePixelRatio || 1); ancho = innerWidth; alto = innerHeight; lienzo.width = ancho * dpr; lienzo.height = alto * dpr; }
  medir(); document.fonts?.ready.then(() => { anchos.clear(); pedir(); });
  return {
    estado: v, aLamina, provincias, volar, encuadrar,
    grupos: () => grupos,
    activar(si) { activo = si; if (si) pedir(); else { frenar(); sacarGlobo(); } },
    pais(ms) { encuadrar([10, 6, 1490, 3267], 3, ms, 10); },
    puntos(ps, tope, ms) { const p = ps.map(q => aLamina(...q)), xs = p.map(q => q[0]), ys = p.map(q => q[1]); encuadrar([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], tope, ms); },
    provincia(nom, ver) { elegida = nom; const p = provincias.find(q => q.nom === nom); if (p && ver) encuadrar(p.caja, 3); pedir(); return !!p; },
    clase(k) { clase = k; version++; pedir(); },
    marcarPunto(m) { marca = m; if (trineo) { trineo = null; version++; } pedir(); },
    viajar(img, ruta) { img.onload = pedir; trineo = { img, ruta: ruta.map(q => aLamina(...q)) }; version++; pedir(); },
    caja([x0, y0, x1, y1], tope, ms, aire) { encuadrar([x0, y0, x1, y1], tope, ms, aire); },
    filtrar(zs) { filtro = zs ? new Set(zs) : null; version++; pedir(); },
    resaltar(z) { viva = z; for (const g of grupos) g.nodo.classList.toggle('viva', !!z && g.zs.includes(z)); },
    marcar(t, la, lo, sinPunto) { if (tuya) tuya.nodo.remove(); tuya = null; if (t) { const [x, y] = aLamina(la, lo), n = document.createElement('span'); n.className = 'aca' + (sinPunto ? ' sinpunto' : ''); n.append(Object.assign(document.createElement('b'), { textContent: t })); capa.append(n); tuya = { t, x, y, nodo: n }; } pedir(); },
    zoom(f) { const r = rueda ? rueda.e : v.e; vuelo = impulso = null; rueda = { e: Math.max(MIN, Math.min(MAX, r * f)), x: v.cx, y: v.cy }; pedir(); },
    redimensionar() { const cx = v.cx, cy = v.cy; medir(); const r = libre(); v.cx = (r[0] + r[2]) / 2; v.cy = (r[1] + r[3]) / 2; pedir(); return [cx, cy]; }
  };
};

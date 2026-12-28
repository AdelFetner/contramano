{
'use strict';
const $ = id => document.getElementById(id), R = window.Reglas, ZONAS = window.ZONAS, LOC = window.LOCALIDADES, PROV = window.PROVINCIAS;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const U = 5; // unidades del mapa por metro
const TIERRA = '#eff4f6', TINTA = '#10293a', AZUL = '#1565a5', ROJO = '#dc2430', AMARILLO = '#ffc529', TIPO = getComputedStyle(document.body).fontFamily;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const LEY = { nacion: 'Ley 24.449, artículo 48, inciso c.', cordoba: 'Ley 8560 de Córdoba.', caba: 'Código de Tránsito porteño, Ley 2148.' };
const ESTADO = 'La salida no existe en el mapa. Lo revisamos con fotos satelitales, pero no en la calle: los sentidos salen de OpenStreetMap, no de los carteles.';

/* ---------- Dibujo del barrio ---------- */
const lienzo = $('mapa'), ctx = lienzo.getContext('2d');
let ancho = 0, alto = 0, dpr = 1, escena = null;
const camara = { x: 0, y: 0, e: .4, px: .5, py: .5 }, meta = { ...camara };

function trazo(camino, pts) { camino.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) camino.lineTo(pts[i][0], pts[i][1]); }
function poligono(camino, f) { let x = f[0], y = f[1]; camino.moveTo(x, y); for (let i = 2; i < f.length && f[i] !== 'l'; i += 2) camino.lineTo(x += f[i], y += f[i + 1]); }
function enPunto(c, s) { // posición y rumbo a `s` unidades del inicio del carril
  const p = c.pts; let q = Math.max(0, Math.min(s, c.largo));
  for (let i = 1; i < p.length; i++) {
    const dx = p[i][0] - p[i - 1][0], dy = p[i][1] - p[i - 1][1], l = Math.hypot(dx, dy);
    if (q <= l || i === p.length - 1) { const t = l ? Math.min(1, q / l) : 0; return { x: p[i - 1][0] + dx * t, y: p[i - 1][1] + dy * t, r: Math.atan2(dy, dx) }; }
    q -= l;
  }
}
function flecha(camino, x, y, r, t) {
  const c = Math.cos(r), s = Math.sin(r), P = (a, b, m) => camino[m](x + a * c - b * s, y + a * s + b * c);
  P(-t, -t * .16, 'moveTo'); P(t * .1, -t * .16, 'lineTo'); P(t * .1, -t * .55, 'lineTo'); P(t, 0, 'lineTo');
  P(t * .1, t * .55, 'lineTo'); P(t * .1, t * .16, 'lineTo'); P(-t, t * .16, 'lineTo'); camino.closePath();
}
const grosor = c => (c.ancho * 1.35 + 1.5) * U;

function casas(z, e) { // huellas reales, en un archivo por zona que se carga al entrar
  const datos = window.CASAS && window.CASAS[z.id];
  if (datos) return datos.forEach((l, i) => { const c = i ? e.dentro : e.casas; for (const f of l) { poligono(c, f); c.closePath(); } });
  const s = document.createElement('script'); s.src = `casas/${z.id}.js`; s.onload = () => casas(z, e); document.head.append(s);
}
function armarEscena(z) {
  const red = R.armarRed(z), e = { z, red, porAncho: new Map(), cerradas: new Path2D(), dobles: new Path2D(), manos: new Path2D(), casas: new Path2D(), verdes: new Path2D(), aguas: new Path2D(), rios: new Path2D(), nombres: [], zona: [] };
  e.dentro = new Path2D(); casas(z, e);
  for (const f of z.ver) { poligono(e.verdes, f); e.verdes.closePath(); }
  for (const f of z.agu) poligono(f[f.length - 1] === 'l' ? e.rios : e.aguas, f);
  const puestos = [];
  for (let i = 0; i < red.carriles.length; i += 2) {
    const a = red.carriles[i], b = red.carriles[i + 1], g = grosor(a);
    if (a.cerrada) { trazo(e.cerradas, a.pts); continue; }
    if (!e.porAncho.has(g)) e.porAncho.set(g, new Path2D());
    trazo(e.porAncho.get(g), a.pts);
    const c = a.favor ? a : b, unica = a.favor !== b.favor, adentro = red.zona.has(a.desde) + red.zona.has(a.hasta), enZona = adentro === 2 || (adentro === 1 && red.zona.size === 1);
    let hueco = 0;
    if (a.nombre && a.ancho >= 7 && a.largo > (a.nombre.length * 4.2 + 14) * U) {
      const m = enPunto(a, a.largo / 2);
      if (!puestos.some(p => p.n === a.nombre && Math.hypot(p.x - m.x, p.y - m.y) < 190 * U)) {
        puestos.push({ n: a.nombre, x: m.x, y: m.y }); let r = m.r; if (Math.cos(r) < -.01) r += Math.PI;
        e.nombres.push({ t: a.nombre, x: m.x, y: m.y, r, zona: enZona }); hueco = (a.nombre.length * 2.1 + 7) * U;
      }
    }
    const manos = new Path2D();
    if (unica) {
      const n = Math.max(1, Math.round(c.largo / (52 * U)));
      if (c.largo > 16 * U) for (let k = 0; k < n; k++) { const s = c.largo * (k + .5) / n; if (hueco && Math.abs(s - c.largo / 2) < hueco + 6 * U) continue; const q = enPunto(c, s); flecha(manos, q.x, q.y, q.r, Math.min(5.2 * U, g * .42)); }
      e.manos.addPath(manos);
    } else if (!hueco) trazo(e.dobles, a.pts);
    if (enZona) e.zona.push({ c, g, manos });
  }
  e.entrada = R.entrada(red); e.alc = R.alcanza(red, e.entrada);
  e.orden = q => e.alc.esquinas.get(q) ?? 99;
  e.salidas = red.carriles.filter(c => !c.cerrada && red.zona.has(c.desde) && !red.zona.has(c.hasta));
  return e;
}

function redimensionar() {
  dpr = Math.min(2, devicePixelRatio || 1); ancho = innerWidth; alto = innerHeight;
  lienzo.width = ancho * dpr; lienzo.height = alto * dpr; encuadrar(); dibujar();
}
const movil = () => ancho <= 760;
const escalaJuego = () => (movil() ? 1.75 : Math.min(3, Math.max(2.1, ancho / 560))) / U;
function encuadrar() { // el cartel tapa una parte: el mapa se corre para dejar el auto a la vista
  const abierto = !$('cartel').hidden && !$('juego').classList.contains('apagado');
  meta.px = abierto && !movil() ? .5 + 186 / ancho : .5;
  meta.py = !movil() ? .54 : abierto ? (62 + $('cartel').offsetTop) / 2 / alto : .46;
}
function verZona(e) {
  const p = [...e.red.zona].map(i => e.z.n[i]), xs = p.map(q => q[0]), ys = p.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = movil() ? ancho * .8 : (ancho - 430) * .8, h = movil() ? ($('cartel').hidden ? alto * .3 : $('cartel').offsetTop - 62) * .78 : alto * .66;
  meta.x = (x0 + x1) / 2; meta.y = (y0 + y1) / 2; meta.e = Math.min(escalaJuego(), w / Math.max(1, x1 - x0), h / Math.max(1, y1 - y0));
}

function dibujar() {
  if (!escena || !ancho) return;
  const e = escena, k = camara.e * dpr, tx = ancho * dpr * camara.px - camara.x * k, ty = alto * dpr * camara.py - camara.y * k;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = TIERRA; ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.setTransform(k, 0, 0, k, tx, ty); ctx.lineCap = ctx.lineJoin = 'round';
  ctx.fillStyle = '#d9ebdc'; ctx.fill(e.verdes);
  ctx.fillStyle = ctx.strokeStyle = '#c3e1f0'; ctx.fill(e.aguas); ctx.lineWidth = 5 * U; ctx.stroke(e.rios);
  ctx.fillStyle = '#dbe5ea'; ctx.fill(e.casas); ctx.fillStyle = e.rojo > 1 ? '#f0a4a9' : '#c2d3dc'; ctx.fill(e.dentro);
  ctx.strokeStyle = '#b3c4cd'; ctx.lineWidth = 1.6 * U; ctx.setLineDash([4 * U, 5 * U]); ctx.stroke(e.cerradas); ctx.setLineDash([]);
  ctx.strokeStyle = '#c0cfd7'; for (const [g, c] of e.porAncho) { ctx.lineWidth = g + 1.5 * U; ctx.stroke(c); }
  ctx.strokeStyle = '#fff'; for (const [g, c] of e.porAncho) { ctx.lineWidth = g; ctx.stroke(c); }
  ctx.strokeStyle = '#c0cfd7'; ctx.lineWidth = .7 * U; ctx.lineCap = 'butt'; ctx.setLineDash([5 * U, 5 * U]); ctx.stroke(e.dobles); ctx.setLineDash([]); ctx.lineCap = 'round';
  if (e.rastro.length > 1) { ctx.strokeStyle = AMARILLO; ctx.lineWidth = 4.4 * U; ctx.beginPath(); trazo(ctx, e.rastro); ctx.stroke(); }
  ctx.fillStyle = '#7f98a6'; ctx.fill(e.manos);
  if (e.rojo > 0) for (const { c, g, manos } of e.zona) { // la trampa se cierra cuadra por cuadra
    const t = Math.max(0, Math.min(1, e.rojo - Math.min(e.orden(c.desde), e.orden(c.hasta)))); if (!t) continue;
    ctx.strokeStyle = ROJO; ctx.lineWidth = g; ctx.setLineDash([c.largo * t, c.largo * 2]); ctx.beginPath(); trazo(ctx, c.pts); ctx.stroke(); ctx.setLineDash([]);
    if (t === 1) { ctx.fillStyle = '#fff'; ctx.fill(manos); }
  }
  const pant = (x, y) => [(x * k + tx) / dpr, (y * k + ty) / dpr], pintadas = [];
  if (e.jugando || e.rojo > 0) for (const c of e.salidas) { // la salida se ve, pero está del otro lado del contramano
    const s = enPunto(c, Math.min(c.largo, Math.max(62 * U, 148 / camara.e))), [x, y] = pant(s.x, s.y);
    const [ax, ay] = pant(e.auto.x, e.auto.y); if (Math.hypot(ax - x, ay - y) < 72) continue;
    if (!pintadas.some(p => Math.hypot(p[0] - x, p[1] - y) < 60)) pintadas.push([x, y]);
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `600 ${6.6 * U}px ${TIPO}`;
  for (const n of e.nombres) {
    const [nx, ny] = pant(n.x, n.y); if (pintadas.some(p => Math.hypot(p[0] - nx, p[1] - ny) < 40 + n.t.length * 2.2 * U * camara.e)) continue;
    ctx.save(); ctx.translate(n.x, n.y); ctx.rotate(n.r); ctx.fillStyle = e.rojo > 1 && n.zona ? '#fff' : '#3b5565'; ctx.fillText(n.t, 0, .3 * U); ctx.restore();
  }
  if (e.jugando) for (const q of e.alc.esquinas.keys()) { // esquinas alcanzables: huecas hasta que las pisás
    const p = e.z.n[q], v = e.vistas.has(q); ctx.beginPath(); ctx.arc(p[0], p[1], 3.4 * U, 0, 7); ctx.fillStyle = v ? AZUL : '#fff'; ctx.fill(); ctx.lineWidth = 1.3 * U; ctx.strokeStyle = AZUL; ctx.stroke();
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.font = `600 13px ${TIPO}`;
  for (const [x, y] of pintadas) { ctx.fillStyle = '#0a7a4b'; ctx.beginPath(); ctx.roundRect(x - 28, y - 13, 56, 26, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText('Salida', x, y + .5); }
  auto(pant);
}
function auto(pant) {
  const a = escena.auto, [x, y] = pant(a.x, a.y), l = Math.max(32, 16 * U * camara.e), w = l * .54;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a.r);
  const caja = (cx, cy, cw, ch, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(cx - cw / 2, cy - ch / 2, cw, ch, r); ctx.fill(); };
  caja(0, l * .07, l, w, w * .4, 'rgb(16 41 58/.28)');
  for (const i of [-.28, .28]) for (const j of [-.5, .5]) caja(l * i, w * j, l * .2, w * .16, 2, TINTA);
  caja(0, 0, l, w, [w * .3, w * .46, w * .46, w * .3], AMARILLO);
  ctx.lineWidth = 1.25; ctx.strokeStyle = TINTA; ctx.stroke();
  caja(l * .14, 0, l * .15, w * .74, 3, TINTA); caja(-l * .3, 0, l * .1, w * .62, 2, TINTA); caja(-l * .08, 0, l * .26, w * .72, 4, '#ffdc6b');
  for (const j of [-.3, .3]) { caja(l * .47, w * j, l * .06, w * .18, 2, '#fff'); caja(-l * .48, w * j, l * .05, w * .2, 1, ROJO); }
  ctx.restore();
}

/* ---------- Manejo ---------- */
const dormir = ms => new Promise(r => setTimeout(r, ms));
let turno = 0; // cambia al cargar otra zona, para cortar lo que estuviera animándose
function animar(ms, f) {
  const t = turno; return new Promise(ok => { const t0 = performance.now(); (function paso(ahora) {
    if (t !== turno) return ok(false); const q = Math.min(1, Math.max(0, (ahora - t0) / ms)); f(q); q < 1 ? requestAnimationFrame(paso) : ok(true);
  })(t0); });
}
async function recorrer(c, desde = 0, lento = 1) {
  const e = escena, tramo = c.largo - desde, ms = Math.min(2200, Math.max(280, tramo / U / 62 * 1000)) * lento;
  e.carril = c; mostrarCalle(c);
  return animar(ms, q => {
    const p = enPunto(c, desde + tramo * q); let g = p.r - e.auto.r; g = Math.atan2(Math.sin(g), Math.cos(g));
    e.auto = { x: p.x, y: p.y, r: e.auto.r + g * (q < 1 ? .3 : 1) }; const u = e.rastro[e.rastro.length - 1];
    if (!u || Math.hypot(u[0] - p.x, u[1] - p.y) > 2 * U || q === 1) e.rastro.push([p.x, p.y]);
    meta.x = p.x; meta.y = p.y;
  });
}
function mostrarCalle(c) { $('calle').textContent = c.nombre || 'Calle sin nombre'; }
function mostrarCuenta() { $('cuenta').textContent = `${escena.vistas.size} de ${plural(escena.alc.esquinas.size, 'esquina', 'esquinas')}`; }

function cargar(z) {
  turno++; escena = armarEscena(z); const e = escena, c = e.entrada, s = Math.max(0, c.largo - 130 * U), p = enPunto(c, s);
  Object.assign(e, { auto: { x: p.x, y: p.y, r: p.r }, rastro: [[p.x, p.y]], vistas: new Set(), rojo: 0, jugando: false, desde: s });
  Object.assign(meta, { x: p.x, y: p.y, e: escalaJuego() }); avisar(); limpiarFlechas(); $('hud').hidden = $('rendirse').hidden = true;
  lienzo.setAttribute('aria-label', `Mapa de ${z.muni}, ${z.prov}`);
}
async function intro(z) {
  cargar(z); const e = escena, t = turno, donde = `${esc(z.muni)}, ${esc(z.prov)}`;
  poner(`<h1>Entraste. Ahora salí.</h1><p>${z.z.length === 1 ? 'Esta calle' : 'Este barrio'} está en ${donde}${z.dentro > 4 ? `, y tiene unas ${z.dentro} construcciones` : ''}. Manejá hasta la salida sin ir a contramano.</p><div class="acciones"><button id="manejar">Manejar</button></div>`);
  Object.assign(camara, meta); $('manejar').onclick = () => jugar(t);
  await dormir(quieto ? 0 : 500); if (t !== turno) return;
  e.llegando = recorrer(e.entrada, e.desde, quieto ? .01 : 1.5);
}
async function jugar(t) {
  const e = escena; poner(null); $('hud').hidden = $('rendirse').hidden = false; e.jugando = true; mostrarCalle(e.entrada); mostrarCuenta();
  await e.llegando; if (t !== turno) return; llegar(e.entrada);
}
async function llegar(c) {
  const e = escena; e.vistas.add(c.hasta); mostrarCuenta();
  if (![...R.alcanza(e.red, c).esquinas.keys()].some(q => !e.vistas.has(q))) { await dormir(500); if (e === escena && e.jugando) revelar(true); return; }
  const op = R.opciones(e.red, c), otras = op.filter(o => !o.vuelta);
  if (otras.length === 1 && !otras[0].no) return avanzar(otras[0].c);
  ponerFlechas(op);
}
async function avanzar(c) { limpiarFlechas(); avisar(); if (await recorrer(c)) llegar(c); }

const caja = $('flechas'); let puestas = [];
function limpiarFlechas() { puestas = []; caja.replaceChildren(); }
function ponerFlechas(op) {
  limpiarFlechas(); const q = escena.z.n[op[0].c.desde];
  puestas = op.map(o => {
    const p = enPunto(o.c, Math.min(o.c.largo, 14 * U)), r = Math.atan2(p.y - q[1], p.x - q[0]), b = document.createElement('button');
    b.setAttribute('aria-label', (o.no ? 'Contramano: ' : o.vuelta ? 'Volver por ' : 'Seguir por ') + (o.c.nombre || 'calle sin nombre'));
    if (o.no) b.className = 'no'; else b.innerHTML = `<svg viewBox="0 0 26 26" style="rotate:${r}rad"><path d="M2 10h11V3l12 10-12 10v-7H2z"/></svg>`;
    b.onclick = () => elegir(o, b); caja.append(b); return { o, b, r, q };
  });
  puestas.sort((a, b) => a.r - b.r); // si dos calles salen muy juntas, se separan los botones
  for (let v = 0; v < 6; v++) puestas.forEach((a, i) => { const b = puestas[(i + 1) % puestas.length]; if (a === b) return; let d = b.r - a.r; if (d < 0) d += 2 * Math.PI; if (d < .85) { a.r -= (.85 - d) / 2; b.r += (.85 - d) / 2; } });
  ubicarFlechas();
}
function ubicarFlechas() {
  const d = movil() ? 66 : 76;
  for (const { b, r, q } of puestas) { const x = (q[0] - camara.x) * camara.e + ancho * camara.px, y = (q[1] - camara.y) * camara.e + alto * camara.py; b.style.transform = `translate(${x + Math.cos(r) * d}px,${y + Math.sin(r) * d}px)`; }
}
function elegir(o, b) {
  if (!o.no) return avanzar(o.c);
  b.classList.remove('golpe'); void b.offsetWidth; b.classList.add('golpe');
  const z = escena.z, afuera = !escena.red.zona.has(o.c.hasta);
  if (o.no === 'contramano') avisar('Contramano', LEY[z.j], afuera ? () => escapar(o.c) : null);
  else if (o.no === 'giroU') avisar('Giro en U prohibido', 'Ley 2148, artículo 6.1.6, inciso c.');
  else avisar('Giro prohibido', 'Hay un cartel o un semáforo que no lo permite.');
}
function avisar(t, d, f) { $('aviso').hidden = !t; if (!t) return; $('avisot').textContent = t; $('avisod').textContent = d; $('igual').hidden = !f; $('igual').onclick = f; }
addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && document.activeElement === document.body && $('manejar')) return $('manejar').click();
  const d = { ArrowRight: 0, KeyD: 0, ArrowDown: 1, KeyS: 1, ArrowLeft: 2, KeyA: 2, ArrowUp: 3, KeyW: 3 }[ev.code];
  if (d === undefined || !puestas.length || ev.target.tagName === 'INPUT') return; ev.preventDefault();
  let m = null, md = .95; for (const p of puestas) { const g = Math.abs(Math.atan2(Math.sin(p.r - d * Math.PI / 2), Math.cos(p.r - d * Math.PI / 2))); if (g < md) { md = g; m = p; } }
  if (m) elegir(m.o, m.b);
});

/* ---------- Finales ---------- */
const URL_PUBLICA = 'https://contramano.adelfetner.com/'; // la que llevan los tuits
function rutaDe() { // cada ciudad tiene su pagina, con su propia imagen para compartir
  const h = decodeURIComponent(location.hash.slice(1)); if (h === 'multas' || h === 'papa-noel') return h; if (h.startsWith('provincia/')) return 'p/' + h.slice(10); if (ZONAS.some(z => z.id === h)) return 'salir/' + h;
  const id = h.startsWith('ver/') ? h.split('/')[1] : h.startsWith('ciudad/') && aqui && aqui.m ? aqui.m.id : ''; return id ? `c/${id}${h === 'ciudad/' + id ? '' : '#' + h}` : h ? '#' + h : '';
}
const enlace = texto => `https://x.com/intent/post?text=${encodeURIComponent(texto)}&url=${encodeURIComponent(URL_PUBLICA + rutaDe())}`, enlaceWa = texto => `https://wa.me/?text=${encodeURIComponent(`${texto} ${URL_PUBLICA + rutaDe()}`)}`;
const compartir = texto => `<a class="boton" href="${esc(enlace(texto))}" target="_blank" rel="noopener">Compartir en X</a><a class="boton wa" href="${esc(enlaceWa(texto))}" target="_blank" rel="noopener">WhatsApp</a>`;
const lugar = z => `${z.muni}, ${z.prov}`;
const prueba = z => `<details><summary>Ver la demostración en Lean</summary><pre>structure Trampa (r : Red) (zona : List Nat) : Prop where
  seEntra  : ∃ e ∈ r.carriles, e.aFavor = true
               ∧ e.desde ∉ zona ∧ e.hasta ∈ zona
  noSeSale : ∀ (j : Jurisdiccion) (a b : Carril),
    a.hasta ∈ zona → Alcanza j r a b → b.hasta ∈ zona

-- Casos/${esc(z.mod)}.lean
theorem esTrampa : Trampa red zona :=
  trampa_de_chequeo (by decide +kernel) (by decide +kernel)</pre><p>Se entra por una calle permitida, y cualquier recorrido legal, del largo que sea, termina adentro. Vale con las reglas de Nación, Santa Fe, Buenos Aires, Córdoba y la Ciudad de Buenos Aires.</p></details>`;

async function revelar(completo) {
  const e = escena, z = e.z, t = turno, faltan = e.alc.esquinas.size - e.vistas.size; e.jugando = false; limpiarFlechas(); avisar(); $('hud').hidden = $('rendirse').hidden = true;
  verZona(e); const fin = Math.max(...[...e.red.zona].map(q => e.alc.esquinas.get(q) ?? 0)) + 1.01;
  if (quieto) e.rojo = 99; else await animar(Math.min(2200, 500 + fin * 260), q => { e.rojo = q * fin; }); if (t !== turno) return; e.rojo = 99;
  const n = e.alc.esquinas.size;
  poner(`<h2>No hay salida legal.</h2><p>${!completo ? `Hacés bien. ${faltan === 1 ? 'Te faltaba una esquina, y tampoco servía.' : `Te faltaban ${faltan} esquinas, y tampoco servían.`}` : n === 1 ? 'Solo podés llegar a una esquina, y de ahí todo es contramano.' : faltan ? 'Llegaste a la última cuadra, y de ahí ya no se puede ni volver.' : `Se puede llegar a ${n} esquinas, y ninguna tiene salida.`} No manejás mal: está demostrado con Lean, un verificador de teoremas.</p>${z.dentro > 4 ? `<p>Unas <strong>${z.dentro} construcciones</strong> quedan adentro.</p>` : ''}
    <div class="acciones">${compartir(`Entré manejando a este lugar de ${lugar(z)} y, según el mapa, no hay forma legal de salir. Está demostrado con Lean. Probá vos:`)}<button class="linea" id="otra">Probar otro</button></div>
    ${prueba(z)}<p class="estado">${ESTADO}</p>`);
  $('otra').onclick = () => ir(ZONAS[(ZONAS.indexOf(z) + 1) % ZONAS.length].id); if (movil()) verZona(e); // ya con el alto real del cartel
}
async function escapar(c) {
  const e = escena, z = e.z, t = turno; limpiarFlechas(); avisar(); $('rendirse').hidden = true; e.jugando = false;
  if (!await recorrer(c)) return; await dormir(250); if (t !== turno) return; $('hud').hidden = true;
  const m = Math.max(1, Math.round(c.largo / U));
  poner(`<h2>Saliste, pero a contramano.</h2><p>Hiciste ${plural(m, 'metro', 'metros')} en sentido prohibido${c.nombre ? ` por ${esc(c.nombre)}` : ''}. Según el mapa, no hay otra manera de salir de acá.</p>
    <div class="acciones">${compartir(`Para salir de este lugar de ${lugar(z)} tuve que ir a contramano. Según el mapa, no hay otra manera. Probá vos:`)}<button class="linea" id="porque">Ver por qué</button></div><p class="estado">${ESTADO}</p>`);
  $('porque').onclick = () => { e.vistas = new Set(e.alc.esquinas.keys()); revelar(true); };
}
$('rendirse').onclick = () => revelar(false);

function poner(html, clase = '') { const c = $('cartel'); c.hidden = !html; c.className = 'cartel ' + clase; if (html) { c.innerHTML = html; c.scrollTop = 0; } encuadrar(); }

/* ---------- Municipios y hallazgos ---------- */
const H = window.Hallazgos, { mil, CLASE, CLASES } = H, cuantos = (n, k) => `${mil(n)} ${n === 1 ? CLASE[k].uno : CLASE[k].varios}`;
const provincia = i => PROV[i].split(',')[0], sinTilde = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), slug = s => sinTilde(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// los municipios que la gente conoce por el nombre de su ciudad
const CIUDAD = {"general-pueyrredon-buenos-aires":"Mar del Plata","confluencia-neuquen":"Centenario","capital-santiago-del-estero":"Santiago del Estero","copo-santiago-del-estero":"Monte Quemado","rosario-vera-penaloza-la-rioja":"Chepes","lago-argentino-santa-cruz":"El Calafate","guer-aike-santa-cruz":"Río Gallegos","adolfo-alsina-buenos-aires":"Carhué","patagones-buenos-aires":"Carmen de Patagones","coronel-de-marina-leonardo-rosales-buenos-aires":"Punta Alta","general-alvarado-buenos-aires":"Miramar","rio-chico-santa-cruz":"Gobernador Gregores","arauco-la-rioja":"Aimogasta","monte-buenos-aires":"San Miguel del Monte","villa-de-merlo-san-luis":"Merlo","corpen-aike-santa-cruz":"Comandante Luis Piedrabuena","lago-buenos-aires-santa-cruz":"Perito Moreno","magallanes-santa-cruz":"Puerto San Julián","general-felipe-varela-la-rioja":"Villa Unión","general-taboada-santiago-del-estero":"Añatuya","rio-hondo-santiago-del-estero":"Termas de Río Hondo"};
const MUNIS = window.PUNTOS.map(([nom, p, id, una, ...ls]) => {
  const m = { nom, ciudad: provincia(p).startsWith('Ciudad') ? 'la Ciudad de Buenos Aires' : CIUDAD[id] || nom, prov: provincia(p), id, una, pts: {}, n: {}, caja: [1e9, 1e9, -1e9, -1e9] };
  'vi'.split('').forEach((k, j) => { const l = ls[j], o = new Float64Array(l.length); let x = 0, y = 0; for (let i = 0; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; o[i] = x / 400; o[i + 1] = y / 400; m.caja[0] = Math.min(m.caja[0], o[i]); m.caja[1] = Math.min(m.caja[1], o[i + 1]); m.caja[2] = Math.max(m.caja[2], o[i]); m.caja[3] = Math.max(m.caja[3], o[i + 1]); } m.pts[k] = o; m.n[k] = l.length / 2; });
  m.zonas = ZONAS.filter(z => z.muni === nom && z.prov.split(',')[0] === m.prov); m.n.s = m.zonas.length; m.total = m.n.v + m.n.s; return m; // la izquierda no suma: es un dato aparte
});
const TOTAL = { s: ZONAS.length, v: MUNIS.reduce((s, m) => s + m.n.v, 0), i: MUNIS.reduce((s, m) => s + m.n.i, 0) };
const detalles = new Map(), detalle = m => { if (!detalles.has(m)) detalles.set(m, fetch(`d/${m.id}.json`).then(r => r.json()).catch(e => { detalles.delete(m); throw e; })); return detalles.get(m); };

/* ---------- Mapa del pais (el dibujo y el arrastre estan en atlas.js) ---------- */
const CIUDADES = [ // nombre, lat, lon y desde que acercamiento se muestra
  ['Buenos Aires', -34.61, -58.44, 0], ['Córdoba', -31.42, -64.18, 0], ['Rosario', -32.95, -60.64, 0], ['Santa Fe', -31.63, -60.7, 0], ['Mendoza', -32.89, -68.84, 0], ['Salta', -24.79, -65.41, 0], ['Neuquén', -38.95, -68.06, 0], ['Posadas', -27.37, -55.9, 0], ['Ushuaia', -54.8, -68.3, 0], ['Comodoro Rivadavia', -45.86, -67.48, 0], ['Bahía Blanca', -38.72, -62.27, 0], ['Resistencia', -27.45, -58.99, .17],
  ['San Miguel de Tucumán', -26.83, -65.2, .25], ['Mar del Plata', -38, -57.56, .2], ['San Juan', -31.54, -68.54, .25], ['Bariloche', -41.13, -71.31, .2], ['Río Gallegos', -51.62, -69.22, .17], ['Santa Rosa', -36.62, -64.29, .25], ['San Salvador de Jujuy', -24.19, -65.3, .4], ['Santiago del Estero', -27.79, -64.26, .35], ['Corrientes', -27.47, -58.83, .5], ['Formosa', -26.18, -58.17, .3], ['Catamarca', -28.47, -65.78, .4], ['La Rioja', -29.41, -66.86, .35], ['San Luis', -33.3, -66.34, .4], ['Paraná', -31.73, -60.53, .5], ['La Plata', -34.92, -57.95, .4], ['Trelew', -43.25, -65.31, .3], ['Viedma', -40.81, -63, .3],
  ...['Rafaela/Santa Fe', 'Reconquista/Santa Fe', 'Venado Tuerto/Santa Fe', 'Concordia/Entre Ríos', 'Gualeguaychú/Entre Ríos', 'Río Cuarto/Córdoba', 'Villa María/Córdoba', 'San Francisco/Córdoba', 'San Rafael/Mendoza', 'Malargüe/Mendoza', 'Villa Mercedes/San Luis', 'Merlo/San Luis', 'Tandil/Buenos Aires', 'Olavarría/Buenos Aires', 'Junín/Buenos Aires', 'Pergamino/Buenos Aires', 'San Nicolás de los Arroyos/Buenos Aires', 'Necochea/Buenos Aires', 'Tres Arroyos/Buenos Aires', 'Puerto Madryn/Chubut', 'Esquel/Chubut', 'General Roca/Río Negro', 'San Martín de los Andes/Neuquén', 'Zapala/Neuquén', 'San Ramón de la Nueva Orán/Salta', 'Tartagal/Salta', 'Cafayate/Salta', 'Oberá/Misiones', 'Puerto Iguazú/Misiones', 'Goya/Corrientes', 'Paso de los Libres/Corrientes', 'Presidencia Roque Sáenz Peña/Chaco', 'Río Grande/Tierra del Fuego', 'El Calafate/Santa Cruz', 'Puerto Deseado/Santa Cruz', 'Caleta Olivia/Santa Cruz', 'Las Lomitas/Formosa', 'General Pico/La Pampa', 'Chilecito/La Rioja', 'La Quiaca/Jujuy', 'Termas de Río Hondo/Santiago del Estero'].flatMap(q => { const [n, p] = q.split('/'), l = LOC.find(m => m[0] === n && PROV[m[1]].startsWith(p)); return l ? [[n, l[3], l[4], .8]] : []; }),
  ['Puerto Argentino', -51.69, -57.86, .8]
];
const atlas = window.Atlas({
  marco: $('pais'), lienzo: $('atlas'), capa: $('marcas'), globo: $('globo'), zonas: ZONAS, ciudades: CIUDADES, municipios: MUNIS, senales: Object.fromEntries(CLASES.map(k => [k, H.imagen(k)])),
  libre: () => movil() ? [10, 62, ancho - 10, $('cartel').hidden ? alto - 34 : Math.max(200, $('cartel').offsetTop - 10)] : [$('cartel').hidden ? 20 : 392, 14, ancho - 70, alto - 20],
  tocarZonas(zs) { zs.length === 1 ? entrarA(zs[0]) : atlas.puntos(zs.map(z => z.c), 9); },
  tocarProvincia(n) { const l = LUGARES.find(q => n === 'Ciudad de Buenos Aires' ? q.muni === '*' : q.nom === n && (q.entera || q.islas)); if (l) elegirLugar(l); },
  tocarCiudad(m) { const l = lugarDe(m); if (l) elegirLugar(l); },
  tocarPunto(m, k, i) { abrir(m, k, i); },
  decir: k => CLASE[k].t,
  contar(n) { const t = MUNIS.filter(m => m.prov === n).reduce((s, m) => s + m.n.v, 0); return n === 'Islas Malvinas' ? 'Son argentinas' : cuantos(t, 'v'); },
  pasar() {}
});
$('pais').atlas = atlas; $('mas').onclick = () => atlas.zoom(1.8); $('menos').onclick = () => atlas.zoom(1 / 1.8);

/* ---------- Buscador ---------- */
const titulo = m => m.ciudad.replace(/^la /, ''), lugarDe = m => m && (LUGARES.find(q => q.m === m && !q.menor) || LUGARES.find(q => q.m === m && q.nom === m.ciudad) || LUGARES.find(q => q.m === m));
const LUGARES = []; { // provincias primero; sin repetidos
  const vistos = new Set(), suma = PROV.map(() => [0, 0, 0]), porId = new Map(MUNIS.map(m => [m.prov + '/' + m.nom, m])), usados = new Set();
  LOC.forEach(l => { const s = suma[l[1]]; s[0] += l[3]; s[1] += l[4]; s[2]++; });
  PROV.forEach((p, i) => { if (!p.startsWith('Ciudad')) LUGARES.push({ nom: provincia(i), prov: provincia(i), pos: [suma[i][0] / suma[i][2], suma[i][1] / suma[i][2]], entera: true, id: 'provincia/' + slug(provincia(i)) }); });
  for (const l of LOC) { const id = 'ciudad/' + slug(`${l[0]} ${provincia(l[1])}`), k = id + l[2]; if (vistos.has(k)) continue; vistos.add(k); const caba = l[2] === '*', m = caba ? porId.get('Ciudad de Buenos Aires/Buenos Aires') : porId.get(`${provincia(l[1])}/${l[2] || l[0]}`); usados.add(m); LUGARES.push({ nom: l[0], prov: provincia(l[1]), muni: l[2] || l[0], pos: [l[3], l[4]], id, menor: !!l[2] && !caba && l[2] !== l[0], m }); }
  for (const m of MUNIS) if (!usados.has(m) && m.total + m.n.i) LUGARES.push({ nom: m.nom, prov: m.prov, muni: m.nom, id: 'ciudad/' + m.id, m });
  const BARRIOS = 'caba|capital federal|buenos aires|agronomia|almagro|balvanera|once|barracas|belgrano|boedo|caballito|chacarita|coghlan|colegiales|constitucion|flores|floresta|la boca|la paternal|liniers|mataderos|monte castro|monserrat|nueva pompeya|nunez|palermo|parque avellaneda|parque chacabuco|parque chas|parque patricios|puerto madero|recoleta|retiro|saavedra|san cristobal|san nicolas|san telmo|velez sarsfield|versalles|villa crespo|villa del parque|villa devoto|villa lugano|villa luro|villa ortuzar|villa pueyrredon|villa real|villa riachuelo|villa santa rita|villa soldati|villa urquiza'.split('|');
  LUGARES.push({ nom: 'Islas Malvinas', prov: 'Tierra del Fuego', pos: [-51.75, -59.2], islas: true, id: 'islas-malvinas' });
  for (const l of LUGARES) l.claves = l.islas ? ['islas malvinas', 'malvinas', 'puerto argentino'] : l.muni === '*' ? [sinTilde(l.nom), ...BARRIOS] : [sinTilde(l.nom)];
}
let clase = null, aqui = null; // la señal que filtra el mapa y el lugar elegido
const filas = (n, caba) => `<ul class="clases">${['v', 'i'].filter(k => n[k]).map(k => `<li><button data-k="${k}" aria-pressed="${clase === k}">${H.senal(k)}<b>${CLASE[k].t}</b><small>${k === 'v' && caba ? 'Pasos a nivel en avenidas' : CLASE[k].d}</small><span>${mil(n[k])}</span></button><div class="abre" id="abre-${k}" hidden></div></li>`).join('')}</ul>`;
const APODO = { 'San Ramón de la Nueva Orán': 'Orán', 'Villa de Merlo': 'Merlo' }, apodo = z => APODO[z.muni] || z.muni;
const trampa = z => `<button class="foto" data-z="${z.id}"><img src="salir/${z.id}-mapa.jpg" width="648" height="360" alt="Plano de la trampa de ${esc(lugar(z))}, pintada de rojo"><span><b>${esc(apodo(z))}<small>${esc(z.prov)}</small></b><i>Probá salir</i></span></button>`;
const fichitas = zs => `<ul class="fichitas">${zs.map(z => `<li><button data-z="${z.id}">${esc(apodo(z))}<small>${esc(z.nombres[0].replace(/ y .*/, ''))}</small></button></li>`).join('')}</ul>`;
const enchufarTrampas = () => $('resultado').querySelectorAll('[data-z]').forEach(b => b.onclick = () => entrarA(ZONAS.find(z => z.id === b.dataset.z)));
const NOTA = '<p class="estado">Sale de cruzar la ley con OpenStreetMap y el padrón oficial de escuelas. No lo confirmamos en la calle: puede haber más, y puede haber alguno con un cartel que el mapa no conoce. Contamos como avenida a la que se llama así, porque la ley nacional nunca dice qué es una avenida.</p>';

function filtrarClase(k) { // en el mapa y en la lista; tocar la misma la apaga
  clase = clase === k ? null : k; atlas.clase(clase); document.querySelectorAll('[data-k][aria-pressed]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === clase));
  document.querySelectorAll('.abre').forEach(d => { d.hidden = d.id !== 'abre-' + clase; });
}
function enchufar(lugar) {
  $('resultado').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { filtrarClase(b.dataset.k); if (clase) abrirLista(lugar, clase); });
}
const PUESTO = MUNIS.filter(m => m.n.v).sort((a, b) => b.n.v - a.n.v);
async function porCalle(l) { // busca una calle entre todos los hallazgos de la ciudad
  const q = sinTilde($('micalle').value.trim()), caja = $('encalle'); if (q.length < 3) { caja.innerHTML = ''; return; } let d; try { d = await detalle(l.m); } catch { caja.innerHTML = '<p>No pudimos traer los datos. Probá de nuevo.</p>'; return; }
  if (!$('micalle') || sinTilde($('micalle').value.trim()) !== q) return; const r = []; for (const k of 'vi') d[k].forEach((x, i) => { if (x.some(s => typeof s === 'string' && (' ' + sinTilde(s)).includes(' ' + q))) r.push([k, x, i]); });
  caja.innerHTML = r.length ? `<p><strong>${r.length === 1 ? 'Un lugar' : mil(r.length) + ' lugares'}</strong> por ahí.</p><ul class="joyas">${r.slice(0, 8).map(([k, x], j) => `<li><button data-r="${j}">${H.senal(k)}<b>${esc(nombreDe(k, x))}</b><small>${CLASE[k].t}</small></button></li>`).join('')}</ul>` : '<p>Zafa, por ahora.</p>';
  caja.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const [k, , i] = r[b.dataset.r]; abrir(l.m, k, i); });
}
const nombreDe = (k, d) => k === 'v' ? d[2] ? `Paso a nivel${d[1] ? ' de ' + d[1] : ''}` : d[0] : d.join(' y ') || 'Esquina sin nombre';
const abajoDe = (k, d) => k === 'v' && !d[2] ? d[1] : '';
async function abrirLista(l, k, tope = 6) {
  const caja = $('abre-' + k); if (!caja) return;
  if (!l || !l.m) { // en el pais o en una provincia: las ciudades con mas
    const ms = MUNIS.filter(m => m.n[k] && (!l || m.prov === l.prov)).sort((a, b) => b.n[k] - a.n[k]).slice(0, tope); caja.innerHTML = `<ul>${ms.map(m => `<li><button data-m="${m.id}">${esc(titulo(m))}<small>${l ? '' : esc(m.prov)}</small><span>${mil(m.n[k])}</span></button></li>`).join('')}</ul>`;
    caja.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const m = MUNIS.find(q => q.id === b.dataset.m), q = lugarDe(m); elegirLugar(q, k); }); return;
  }
  caja.innerHTML = '<p>Cargando…</p>'; let d; try { d = await detalle(l.m); } catch { caja.innerHTML = '<p>No pudimos traer la lista. Probá de nuevo.</p>'; return; } if (aqui !== l) return;
  caja.innerHTML = `<ul>${d[k].slice(0, tope).map((x, i) => `<li><button data-i="${i}">${esc(nombreDe(k, x))}${abajoDe(k, x) ? `<small>${esc(abajoDe(k, x))}</small>` : ''}</button></li>`).join('')}</ul>${d[k].length > tope ? `<button class="mas linea">Ver ${tope < 40 ? 'más' : 'todos'}</button>` : ''}`;
  caja.querySelectorAll('[data-i]').forEach(b => b.onclick = () => abrir(l.m, k, +b.dataset.i)); const mas = caja.querySelector('.mas'); if (mas) mas.onclick = () => abrirLista(l, k, tope < 40 ? 40 : 1e4);
}

/* ---------- Portada ---------- */
const JOYAS = window.JOYAS;
function mostrar(html) { $('resultado').innerHTML = html; atlas.marcarPunto(null); }
function sinFiltro(quieta) {
  aqui = null; clase = null; atlas.clase(null); atlas.marcar(); atlas.provincia(null);
  mostrar(`${navigator.geolocation ? '<button class="aqui" id="aqui">Usar mi ubicación</button>' : ''}
    <section class="estrella"><h2>${H.senal('s')}Entrás y no podés salir</h2><p>Hay <strong>${TOTAL.s} lugares</strong> en la Argentina donde podés entrar manejando pero, según el mapa, no hay forma legal de salir. Elegí uno y probá.</p>${trampa(ZONAS[0])}${fichitas(ZONAS.slice(1))}</section>
    <section class="estrella"><h2>${H.senal('v')}Toda velocidad es multa</h2><p>Escuela sobre una avenida: el máximo es <strong>20</strong> y el mínimo es <strong>30</strong>. Pasa en <strong>${mil(TOTAL.v)} lugares</strong> del país. Movelo y fijate.</p>${H.pedal()}
    <h3>Dónde hay más</h3><ol class="podio">${PUESTO.slice(0, 5).map(m => `<li><button data-m="${m.id}">${esc(titulo(m))}<span>${mil(m.n.v)}</span></button></li>`).join('')}</ol>
    <h3>Para no creerlo</h3><ul class="joyas">${JOYAS.map((j, i) => `<li><button data-j="${i}">${H.senal(j.k)}<b>${esc(j.t)}</b><small>${esc(j.d)}</small></button></li>`).join('')}</ul></section>
    <h3>También</h3>${filas({ i: TOTAL.i })}<button class="promo" id="multas"><b>¿Y vos cuánto debés?</b><small>18 boludeces que son multa</small></button>${NOTA}`);
  H.pisar(s => $('resultado').querySelector(s)); enchufarTrampas(); if ($('aqui')) $('aqui').onclick = cercaMio; enchufar(null); $('multas').onclick = () => ir('multas');
  $('resultado').querySelectorAll('.podio [data-m]').forEach(b => b.onclick = () => { const m = MUNIS.find(q => q.id === b.dataset.m); elegirLugar(lugarDe(m)); });
  $('resultado').querySelectorAll('[data-j]').forEach(b => b.onclick = () => { const j = JOYAS[b.dataset.j]; if (j.p) { elegirLugar(LUGARES.find(l => l.id === j.p)); return $('entoda').scrollIntoView({ block: 'center' }); } abrir(MUNIS.find(m => m.id === j.m), j.k, j.i); }); atlas.pais(quieta ? 0 : undefined);
}
function cercaMio() { // la ubicacion no sale del navegador
  const b = $('aqui'); b.disabled = true; b.textContent = 'Buscando…'; navigator.geolocation.getCurrentPosition(g => {
    const [x, y] = atlas.aLamina(g.coords.latitude, g.coords.longitude); let m = null, d = 40; for (const q of MUNIS) for (const k of 'vi') { const p = q.pts[k]; for (let i = 0; i < p.length; i += 2) { const h = Math.hypot(p[i] - x, p[i + 1] - y); if (h < d) { d = h; m = q; } } }
    if (!m) { b.disabled = false; b.textContent = 'No encontramos nada cerca tuyo. Buscá por nombre.'; return; } elegirLugar(lugarDe(m)); atlas.marcar('Vos', g.coords.latitude, g.coords.longitude); if (d < 4) atlas.volar(x, y, 330, 1500);
  }, () => { b.disabled = false; b.textContent = 'No pudimos ver tu ubicación. Buscá por nombre.'; }, { timeout: 9000, maximumAge: 6e5 });
}
let pausa = 0;
function encuadreDe(l) { // el grupo de puntos de la ciudad, sin los que quedan en otros pueblos del municipio
  const [px, py] = l.pos ? atlas.aLamina(...l.pos) : [NaN, NaN]; let P = []; for (const k of 'vi') { const p = l.m.pts[k]; for (let i = 0; i < p.length; i += 2) if (!l.menor || Math.hypot(p[i] - px, p[i + 1] - py) < 3) P.push([p[i], p[i + 1]]); }
  const celdas = new Map(), T = 1.6; for (const p of P) { const c = Math.floor(p[0] / T) + ',' + Math.floor(p[1] / T); celdas.has(c) ? celdas.get(c).push(p) : celdas.set(c, [p]); }
  let mejor = [], tope = 0; const vistas = new Set(); for (const c of celdas.keys()) { if (vistas.has(c)) continue; vistas.add(c); const cola = [c], g = []; while (cola.length) { const q = cola.pop(), [a, b] = q.split(',').map(Number); g.push(...celdas.get(q)); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const s = `${a + i},${b + j}`; if (celdas.has(s) && !vistas.has(s)) { vistas.add(s); cola.push(s); } } } const d = l.pos ? Math.min(...g.map(p => Math.hypot(p[0] - px, p[1] - py))) : 0, vale = g.length > 2 && d < 5 ? 1e6 + g.length : g.length; if (vale > tope) { tope = vale; mejor = g; } }
  P = mejor; const xs = P.map(p => p[0]).sort((a, b) => a - b), ys = P.map(p => p[1]).sort((a, b) => a - b);
  if (xs.length < 2) { const x = xs[0] ?? px, y = ys[0] ?? py; return [x - .9, y - .9, x + .9, y + .9]; } const q = (l, t) => l[Math.round((l.length - 1) * t)], c = xs.length > 20 ? .05 : 0; return [q(xs, c) - .15, q(ys, c) - .15, q(xs, 1 - c) + .15, q(ys, 1 - c) + .15];
}
function elegirLugar(l, k) {
  clearTimeout(pausa); history.replaceState(null, '', '#' + l.id); aqui = l; clase = null; atlas.clase(null); if (!$('ciudad')) armarBuscador();
  $('ciudad').value = l.entera ? `Provincia de ${l.nom}` : l.nom; $('ciudad').blur(); $('borrar').hidden = false; $('sugeridas').hidden = true; $('cartel').classList.remove('escribiendo'); $('cartel').scrollTop = 0;
  if (l.islas) { mostrar('<h2>Las Malvinas son argentinas.</h2><p>Todavía no revisamos sus calles.</p>'); atlas.marcar(); return atlas.provincia('Islas Malvinas', true); }
  const ms = l.entera ? MUNIS.filter(m => m.prov === l.prov) : l.m ? [l.m] : [], n = Object.fromEntries(CLASES.map(k => [k, ms.reduce((s, m) => s + m.n[k], 0)])), una = ms.reduce((s, m) => s + m.una, 0), total = n.s + n.v + n.i, caba = l.muni === '*', nom = l.entera ? `la provincia de ${l.nom}` : caba ? 'la Ciudad de Buenos Aires' : l.nom, may = nom[0].toUpperCase() + nom.slice(1);
  if (!total) {
    const cerca = MUNIS.filter(m => m.n.v).map(m => { const [x, y] = atlas.aLamina(...l.pos), p = m.pts.v; return [Math.hypot(p[0] - x, p[1] - y), m]; }).sort((a, b) => a[0] - b[0]).slice(0, 3).map(q => q[1]);
    mostrar(`<h2>${esc(may)} zafa, por ahora.</h2><p>${una ? `Eso sí: tiene ${mil(una)} ${una === 1 ? 'escuela' : 'escuelas'} donde la única velocidad legal es 20 kilómetros por hora clavados.` : 'Con los datos que hay en el mapa no encontramos nada raro.'}</p><div class="acciones"><button id="multas">Ver cuánto debés vos</button></div><h3>Cerca tuyo</h3><ul class="joyas">${cerca.map(m => `<li><button data-m="${m.id}">${H.senal('v')}<b>${esc(titulo(m))}</b><small>${cuantos(m.n.v, 'v')}</small></button></li>`).join('')}</ul>${NOTA}`);
    $('multas').onclick = () => ir('multas'); $('resultado').querySelectorAll('[data-m]').forEach(b => b.onclick = () => elegirLugar(lugarDe(MUNIS.find(m => m.id === b.dataset.m))));
    atlas.provincia(null); atlas.marcar(l.nom, ...l.pos); const [x, y] = atlas.aLamina(...l.pos); return atlas.volar(x, y, 60);
  }
  const zs = l.m ? l.m.zonas : ZONAS.filter(z => z.prov.split(',')[0] === l.prov), p = CLASES.find(k => n[k]), dato = n[p] === 1 ? 'un ' + CLASE[p].uno : cuantos(n[p], p);
  const enPais = l.m ? PUESTO.indexOf(l.m) + 1 : 0, vecinos = l.m ? PUESTO.filter(m => m.prov === l.prov) : [], enProv = vecinos.indexOf(l.m) + 1, puesto = p !== 'v' || !l.m ? '' : enPais <= 50 ? `Puesto ${enPais} del país.` : vecinos.length > 3 ? `Puesto ${enProv} de ${vecinos.length} en ${esc(l.prov)}.` : '';
  mostrar(`<h2>${esc(may)} tiene ${dato}.</h2>${puesto || l.menor ? `<p>${l.menor ? `Contamos todo ${esc(l.muni)}. ` : ''}${puesto}</p>` : ''}${zs.length ? trampa(zs[0]) + (zs.length > 1 ? fichitas(zs.slice(1)) : '') : ''}${filas(n, caba)}${l.m && n.v + n.i > 9 ? '<div class="busca calle"><input id="micalle" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Buscá tu calle o tu escuela" aria-label="Tu calle o tu escuela"></div><div id="encalle" role="status"></div>' : ''}${una ? caba ? `<p>Además, frente a sus ${mil(una)} escuelas hay una sola velocidad legal: 20 clavados en las calles y 30 clavados en las avenidas.</p>` : `<p>Además, tiene ${mil(una)} ${una === 1 ? 'escuela' : 'escuelas'} donde la única velocidad legal es 20 clavados: ni uno más, ni uno menos.</p>` : ''}
    ${l.prov === 'Mendoza' ? `<h3 id="entoda">Y esto pasa en toda Mendoza</h3><p>Para cruzar una avenida en una esquina sin semáforo, el máximo es <strong>20</strong> y el mínimo es <strong>30</strong>. No hay velocidad legal. La ley nacional ahí permite 30: la provincia lo bajó a 20 y se olvidó del mínimo.</p>${H.prueba('esq')}` : ''}
    <div class="acciones">${compartir(`${may} tiene ${dato}${p === 'i' ? '' : ', según el mapa'}. Está demostrado con Lean. ¿Y tu ciudad?`)}</div>
    ${zs.length ? '' : `<h3>De acá se puede salir</h3><p>Según el mapa, ninguna calle te deja encerrado. En Orán, Salta, sí.</p>${trampa(ZONAS[0])}`}${NOTA}`);
  enchufar(l); enchufarTrampas(); if ($('micalle')) $('micalle').oninput = () => porCalle(l); const abre = k && n[k] ? k : l.m && n.v ? 'v' : ''; if (abre) { filtrarClase(abre); abrirLista(l, abre, 4); }
  if (l.entera) { atlas.marcar(); return atlas.provincia(l.prov, true); }
  atlas.provincia(null); atlas.marcar(); const c = l.m ? encuadreDe(l) : null; for (const z of zs) { const [x, y] = atlas.aLamina(...z.c); c[0] = Math.min(c[0], x - .4); c[1] = Math.min(c[1], y - .4); c[2] = Math.max(c[2], x + .4); c[3] = Math.max(c[3], y + .4); } atlas.caja(c, 420, 1500, 20);
}
function armarBuscador() {
  poner(`<h1>¿Qué tiene de ilegal tu ciudad?</h1><div class="busca"><input id="ciudad" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="search" placeholder="Buscá tu ciudad" aria-label="Tu ciudad o provincia" role="combobox" aria-expanded="false" aria-controls="sugeridas"><button id="borrar" aria-label="Borrar la búsqueda" hidden><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><ul id="sugeridas" role="listbox" hidden></ul></div><div id="resultado"></div>`, 'mapa');
  const inp = $('ciudad'), ul = $('sugeridas'); let hay = [], i = 0;
  const pintar = () => { const q = sinTilde(inp.value.trim()); ul.hidden = !hay.length && !q; inp.setAttribute('aria-expanded', String(!ul.hidden)); ul.innerHTML = hay.length ? hay.map((h, k) => `<li role="option" id="op${k}" data-o="${k}" aria-selected="${k === i}">${esc(h.nom)}<span>${h.entera ? 'Toda la provincia' : h.menor && h.muni !== '*' ? esc(h.muni) : esc(h.prov)}</span></li>`).join('') : '<li class="nada">No encontramos ese lugar. Probá con el nombre del municipio.</li>'; hay.length ? inp.setAttribute('aria-activedescendant', 'op' + i) : inp.removeAttribute('aria-activedescendant'); };
  const limpiar = () => { inp.value = ''; hay = []; pintar(); $('borrar').hidden = true; clearTimeout(pausa); history.replaceState(null, '', location.pathname + location.search); sinFiltro(); };
  inp.oninput = () => {
    const q = sinTilde(inp.value.trim()), p = []; i = 0; if (!q) return limpiar(); $('borrar').hidden = false; if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    for (const l of LUGARES) { const v = Math.min(...l.claves.map(s => s === q ? 0 : s.startsWith(q) ? 1 : s.includes(' ' + q) ? 2 : 9)); if (v < 9) p.push([v * 2 + (l.entera ? .5 : l.menor ? 1 : 0) - (l.m ? Math.min(.9, Math.log10(1 + l.m.total) / 4) : 0), l.nom.length, l]); }
    hay = p.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 5).map(x => x[2]); pintar();
  };
  inp.onfocus = () => { inp.select(); $('cartel').classList.add('escribiendo'); }; inp.onblur = () => setTimeout(() => { if (document.activeElement !== inp) $('cartel').classList.remove('escribiendo'); }, 180);
  inp.onkeydown = ev => { if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (hay.length) { i = (i + (ev.key === 'ArrowDown' ? 1 : -1) + hay.length) % hay.length; pintar(); } } else if (ev.key === 'Enter' && !ul.hidden && hay[i]) elegirLugar(hay[i]); else if (ev.key === 'Escape') limpiar(); };
  ul.onpointerdown = ev => ev.preventDefault(); ul.onclick = ev => { const o = ev.target.closest('[data-o]'); if (o) elegirLugar(hay[o.dataset.o]); };
  $('borrar').onclick = () => { limpiar(); inp.focus(); };
}
function inicio(l) { armarBuscador(); if (l) return elegirLugar(l); sinFiltro(true); if (!movil()) $('ciudad').focus({ preventScroll: true }); }
async function entrarA(z) { poner(null); if (!quieto) { atlas.volar(...atlas.aLamina(...z.c), 420, 1100); await dormir(1080); } ir(z.id); }

/* ---------- Ficha de un hallazgo ---------- */
function abrir(m, k, i) { ir(`ver/${m.id}/${k}${i + 1}`); }
async function ficha(m, k, i) {
  const t = ++turno, p = m.pts[k], x = p[i * 2], y = p[i * 2 + 1], l = lugarDe(m); aqui = l; clase = null; atlas.clase(null); atlas.marcar(); atlas.provincia(null);
  poner(`<button class="volver" id="volver">${esc(titulo(m))}</button><p>Cargando…</p>`, 'mapa ficha'); $('volver').onclick = () => ir(l.id); let d;
  try { d = (await detalle(m))[k][i]; } catch { if (t === turno) $('cartel').lastElementChild.textContent = 'No pudimos traer los datos. Revisá la conexión y probá de nuevo.'; return; } if (t !== turno) return;
  const f = H.FICHA[k](d, m), j = H.J(m.prov);
  poner(`<button class="volver" id="volver">${esc(titulo(m))}</button><div class="titulo">${H.senal(k)}<h2>${f.h}</h2></div><p>${f.p}</p>${f.juego}
    ${j === 'nacion' ? `<p class="multa">${H.litros(...f.multa)[0].toUpperCase() + H.litros(...f.multa).slice(1)}, según el decreto nacional.</p>` : ''}
    <div class="acciones">${compartir(f.tuit)}<button class="linea" id="otro">Ver otro</button></div>
    <p class="estado">${H.LEY[k][j]}. ${f.nota}</p>${H.prueba(k)}`, 'mapa ficha');
  const q = s => $('cartel').querySelector(s), qq = s => $('cartel').querySelectorAll(s); f.armar(q, qq); $('volver').onclick = () => ir(l.id);
  $('otro').onclick = () => { const n = m.n[k]; if (n > 1) return abrir(m, k, (i + 1) % n); const o = MUNIS.filter(z => z !== m && z.n[k]); const z = o[Math.floor(Math.random() * o.length)]; abrir(z, k, 0); };
  atlas.marcarPunto({ x, y, k }); atlas.volar(x, y, 700, 1400);
}

/* ---------- Boludeces que son multa ---------- */
function multas() {
  aqui = null; atlas.clase(null); atlas.marcarPunto(null); atlas.marcar(); atlas.provincia(null); const si = new Set();
  poner(`<button class="volver" id="volver">Volver al mapa</button><h2>¿Cuánto debés?</h2><p>Las multas se miden en litros de nafta. Tocá lo que hiciste este mes.</p><ul class="boludeces">${H.MULTAS.map(([t, a, , art, d], i) => `<li><button aria-pressed="false" data-b="${i}"><b>${t}</b><span>${a} litros</span><small hidden>${d} <em>Artículo ${art}.</em></small></button></li>`).join('')}</ul><p class="estado">Multa mínima de cada una, según el decreto 779/95, que reglamenta la ley nacional 24.449. La ley cuenta en «unidades fijas»: cada una vale un litro de nafta especial. Mendoza y la Ciudad de Buenos Aires tienen su propia ley.</p><button class="linea" id="noel">Ver la boleta de Papá Noel</button><div class="debe" role="status"><div><b id="deuda">0</b><span>litros de nafta</span></div><a class="boton" id="tuit" target="_blank" rel="noopener">X</a><a class="boton wa" id="wa" target="_blank" rel="noopener">WhatsApp</a></div>`, 'mapa ficha');
  $('volver').onclick = () => ir(''); $('noel').onclick = () => ir('papa-noel'); const cuenta = () => { const s = [...si].reduce((a, i) => a + H.MULTAS[i][1], 0); $('deuda').textContent = mil(s); const x = s ? `Este mes hice ${mil(s)} litros de nafta en multas, y ni me enteré. La peor: ${H.MULTAS[[...si].sort((a, b) => H.MULTAS[b][1] - H.MULTAS[a][1])[0]][0].toLowerCase()}. ¿Vos cuánto debés?` : 'En la Argentina las multas se miden en litros de nafta. ¿Vos cuánto debés?'; $('tuit').href = enlace(x); $('wa').href = enlaceWa(x); };
  $('cartel').querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const i = +b.dataset.b, on = !si.has(i); on ? si.add(i) : si.delete(i); b.setAttribute('aria-pressed', on); b.querySelector('small').hidden = !on; cuenta(); }); cuenta(); atlas.pais();
}
function noel() {
  aqui = null; atlas.clase(null); atlas.marcarPunto(null); atlas.marcar(); atlas.provincia(null); const a = H.NOEL.reduce((s, x) => s + x[1], 0), b = H.NOEL.reduce((s, x) => s + x[2], 0);
  poner(`<button class="volver" id="volver">Volver al mapa</button><h2>La boleta de Papá Noel</h2><p>Un trineo, nueve renos y toda la Argentina en una noche. Le aplicamos la ley de tránsito.</p><div class="boleta"><ul>${H.NOEL.map(([t, m, , art]) => `<li><span>${t}<small>Artículo ${art}</small></span><b>${mil(m)}</b></li>`).join('')}</ul><p><span>Total, con la multa mínima</span><b>${mil(a)} litros de nafta</b></p></div><p>Si el juez está de mal humor, son ${mil(b)}.</p><div class="acciones">${compartir(`Según la ley de tránsito argentina, Papá Noel debe ${mil(a)} litros de nafta en multas. Entre otras, por usar patines de metal sin que haya nieve. La boleta completa:`)}<button class="linea" id="yo">¿Cuánto debés vos?</button></div><p class="estado">Es un chiste. Los artículos y los montos son los de la ley 24.449 y el decreto 779/95, en unidades fijas: cada una vale un litro de nafta especial.</p>`, 'mapa ficha');
  $('volver').onclick = () => ir(''); $('yo').onclick = () => ir('multas'); atlas.pais(); atlas.viajar(H.trineo(), [[-24.2, -65.3], [-27.4, -59], [-31.6, -60.7], [-32.9, -68.8], [-34.6, -58.4], [-38.9, -68], [-41.1, -71.3], [-45.9, -67.5], [-51.6, -69.2], [-54.8, -68.3], [-51.7, -57.9]]);
}

/* ---------- Navegación: portada, #ciudad/<lugar>, #provincia/<lugar>, #ver/<municipio>/<hallazgo>, #multas, #papa-noel o #<zona> ---------- */
function ir(h) { location.hash.slice(1) === h ? navegar() : h ? location.hash = h : (history.pushState(null, '', location.pathname + location.search), navegar()); }
function navegar() {
  const h = decodeURIComponent(location.hash.slice(1)), z = ZONAS.find(q => q.id === h), mapa = !z, v = h.match(/^ver\/([a-z0-9-]+)\/([vi])(\d+)$/), viejo = h.match(/^ver\/([a-z0-9-]+)\//), m = v && MUNIS.find(q => q.id === v[1]);
  $('pais').hidden = !mapa; $('juego').classList.toggle('apagado', mapa); $('irmapa').hidden = mapa; atlas.activar(mapa); if (!mapa) return intro(z);
  turno++; escena = null; limpiarFlechas(); avisar(); $('hud').hidden = $('rendirse').hidden = true;
  if (m && +v[3] >= 1 && +v[3] <= m.n[v[2]]) return ficha(m, v[2], v[3] - 1); if (h === 'multas') return multas(); if (h === 'papa-noel') return noel(); inicio(LUGARES.find(l => l.id === h) || lugarDe(MUNIS.find(m => 'ciudad/' + m.id === h || (viejo && m.id === viejo[1]))));
}
$('irmapa').onclick = () => ir(''); addEventListener('hashchange', navegar); addEventListener('popstate', () => { if (!location.hash) navegar(); });
$('logo').onclick = ev => { ev.preventDefault(); ir(''); };
addEventListener('resize', () => { redimensionar(); atlas.redimensionar(); if (escena) meta.e = escena.rojo ? meta.e : escalaJuego(); });

(function cuadro() { // la cámara persigue su meta
  if (escena && !$('juego').classList.contains('apagado')) {
    const s = quieto ? 1 : .11; for (const k in camara) camara[k] += (meta[k] - camara[k]) * s; dibujar(); if (puestas.length) ubicarFlechas();
  }
  requestAnimationFrame(cuadro);
})();
redimensionar(); navegar(); document.fonts?.ready.then(dibujar);
}

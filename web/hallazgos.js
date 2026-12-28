/* Los hallazgos: senales, textos, multas y los jueguitos de cada ficha. Los numeros salen de la ley y del decreto 779/95. */
'use strict';
window.Hallazgos = (function () {
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), mil = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  const litros = (a, b) => `de ${mil(a)} a ${mil(b)} litros de nafta`;

  /* ---- senales de transito, las mismas en el mapa y en el panel ---- */
  const aro = d => `<circle cx="16" cy="16" r="15.5" fill="#fff"/><circle cx="16" cy="16" r="12.6" fill="#fff" stroke="#dc2430" stroke-width="3.6"/>${d}`;
  const FIGURA = {
    v: aro('<path d="M12 12.6c.2-2.500 1.900-4 4.200-4 2.400 0 4.100 1.400 4.100 3.500 0 3.200-3.900 3.300-3.900 6.300" fill="none" stroke="#10293a" stroke-width="3" stroke-linecap="round"/><circle cx="16.300" cy="23" r="1.900" fill="#10293a"/>'),
    i: aro('<path d="M20.500 23.500v-7.500a2.500 2.500 0 0 0-2.500-2.500h-5v-3.700l-5.300 5.200 5.300 5.200v-3.700h4.300v7z" fill="#10293a"/><path d="M8 8l16 16" stroke="#dc2430" stroke-width="3.200"/>'),
    s: '<circle cx="16" cy="16" r="15.5" fill="#fff"/><circle cx="16" cy="16" r="14" fill="#dc2430"/><path d="M8 13.200h16v5.600H8z" fill="#fff"/>'
  };
  const senal = k => `<svg class="senal" viewBox="0 0 32 32" aria-hidden="true">${FIGURA[k]}</svg>`;
  const imagen = k => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="96" height="96">${FIGURA[k]}</svg>`); return i; };

  const CLASES = ['s', 'v', 'i']; // en orden de prioridad: las dos primeras mandan
  const CLASE = {
    s: { t: 'Entrás y no podés salir', d: 'Calles sin salida legal, para manejar', uno: 'lugar del que no podés salir', varios: 'lugares de los que no podés salir' },
    v: { t: 'Toda velocidad es multa', d: 'Escuelas en avenidas y pasos a nivel', uno: 'lugar donde toda velocidad es multa', varios: 'lugares donde toda velocidad es multa' },
    i: { t: 'Doblar a la izquierda es multa', d: 'Semáforos en calles de doble mano', uno: 'semáforo donde doblar a la izquierda es multa', varios: 'semáforos donde doblar a la izquierda es multa' }
  };

  /* ---- la ley que vale en cada lugar ---- */
  const J = prov => prov.startsWith('Ciudad') ? 'caba' : prov === 'Córdoba' ? 'cordoba' : prov === 'Mendoza' ? 'mendoza' : 'nacion';
  const LEY = {
    v: { nacion: 'Ley 24.449, artículos 51 y 52', cordoba: 'Ley 8560 de Córdoba, artículos 54 y 55', mendoza: 'Ley 9024 de Mendoza, artículos 60 y 61', caba: 'Ley 2148 de la Ciudad, puntos 6.2.3 y 6.2.7' },
    i: { nacion: 'Ley 24.449, artículo 44, inciso f', cordoba: 'Ley 8560 de Córdoba, artículo 45, inciso f', mendoza: 'Ley 9024 de Mendoza, artículo 48, inciso f', caba: 'Ley 2148 de la Ciudad, punto 6.1.14, inciso f' }
  };
  const LEAN = {
    v: ['Velocidad.lean', `theorem escuela_en_avenida (j : Jurisdiccion) (hj : j ≠ .caba) :
    ¬ ∃ x, Legal j .avenida .escuela x

-- ni siquiera con el 10 % de tolerancia
theorem escuela_en_avenida_ni_con_tolerancia
    (j : Jurisdiccion) (hj : j ≠ .caba) :
    ¬ ∃ x, Tolerada j .avenida .escuela x`, 'No existe ninguna velocidad, con los decimales que quieras, que cumpla el máximo y el mínimo a la vez.'],
    esq: ['Velocidad.lean', `theorem mendoza_esquina_de_avenida :
    ¬ ∃ x, Legal .mendoza .avenida .esquina x := by
  rw [hay_iff]; decide`, 'En Mendoza no existe ninguna velocidad legal para cruzar una esquina de avenida sin semáforo.'],
    i: ['Izquierda.lean', `theorem todos : ∀ l ∈ lista,
    IzquierdaProhibida (redDeCruce l.2) :=
  todas_prohibidas (by decide +kernel)`, 'En cada uno de estos semáforos hay al menos un giro a la izquierda que la ley prohíbe sin que haga falta un cartel.']
  };
  const prueba = k => { const [f, c, q] = LEAN[k]; return `<details><summary>Ver la demostración en Lean</summary><pre>-- ${f}\n${esc(c)}</pre><p>${q}</p></details>`; };
  const fallo = (el, t, m) => { el.innerHTML = `<strong>${t}</strong>${m ? `<span>${m}</span>` : ''}`; el.classList.remove('salta'); void el.offsetWidth; el.classList.add('salta'); };

  /* ---- el pedal: se mueve y siempre es multa ---- */
  const pedal = () => `<div class="toy veloz"><output id="kmh">25</output><span>km/h</span><input type="range" id="pedal" min="0" max="80" value="25" aria-label="Velocidad en kilómetros por hora"><div class="fallo" id="fallo" role="status"></div></div>`;
  function pisar(q, { paso = false, camino = false, min = 30 } = {}) {
    const r = q('#pedal'), f = q('#fallo'), max = 20, ver = () => {
      const x = +r.value; q('#kmh').textContent = x; r.style.setProperty('--x', x / 80 * 100 + '%');
      const m = x === 0 ? ['Frenar en el medio también es multa.', 'De 50 a 100 litros de nafta.'] : x <= max ? ['Multa por ir despacio.', `El mínimo ${camino ? 'en un camino' : 'en avenida'} es ${min}.`] : x < min ? ['Multa por ir rápido y por ir despacio.', 'Pasás el máximo y no llegás al mínimo.'] : ['Multa por ir rápido.', `El máximo ${paso ? 'para cruzar las vías' : 'frente a la escuela'} es 20.`];
      f.innerHTML = `<strong>${m[0]}</strong><span>${m[1]}</span>`;
    }; r.oninput = ver; ver();
  }

  /* ---- fichas: titulo, texto, jueguito y tuit de cada hallazgo ---- */
  const FICHA = {
    v(d, c) {
      const paso = d[2] === 1, camino = paso && !d[5], min = camino ? 40 : 30, caba = J(c.prov) === 'caba', av = d[1] ? esc(d[1]) : 'este camino';
      return {
        h: paso ? `Paso a nivel de ${d[1] ? av : 'la ruta'}` : esc(d[0]),
        p: paso ? `Para cruzar las vías, el máximo es <strong>20</strong>${caba ? '' : ' cuando no hay barrera ni semáforo'}. Pero ${camino ? 'en un camino' : 'en una avenida'} el mínimo es <strong>${min}</strong>. Probá vos.` : `Está sobre ${av}. Frente a una escuela el máximo es <strong>20</strong>. En una avenida el mínimo es <strong>30</strong>. Probá vos.`,
        juego: pedal(), armar: q => pisar(q, { paso, camino, min }),
        multa: [150, 1000], nota: paso ? 'En el mapa este paso figura sin barrera ni luces. Si las pusieron, el máximo especial no corre.' : 'El límite de 20 vale mientras la escuela funciona. Un juez seguramente aplicaría ese: la contradicción está en el texto de la ley.' + (J(c.prov) === 'nacion' ? ' La ley perdona hasta un 10 % para cada lado, y tampoco alcanza.' : ''),
        tuit: paso ? `Hay un paso a nivel en ${c.ciudad} donde cualquier velocidad es multa: máximo 20, mínimo ${min}. Está demostrado en Lean. Probá vos:` : `Frente a la escuela "${d[0]}", en ${c.ciudad}, cualquier velocidad es multa: el máximo es 20 y el mínimo es 30. Está demostrado en Lean. Probá vos:`
      };
    },
    i(d, c) {
      const e = d.length > 1 ? `${esc(d[0])} y ${esc(d[1])}` : d.length ? esc(d[0]) : 'Este semáforo';
      return {
        h: e, p: 'Semáforo en verde, nadie de frente y vos en una calle de doble mano. ¿Doblás a la izquierda?',
        juego: `<div class="toy"><svg class="cruce" viewBox="0 0 240 150" aria-hidden="true"><path d="M0 75h240M120 0v150" stroke="#fff" stroke-width="52"/><path d="M0 75h94M146 75h94M120 0v49M120 101v49" stroke="#c0cfd7" stroke-width="2" stroke-dasharray="7 7"/><circle cx="158" cy="37" r="7" fill="#0a7a4b"/><g class="auto" id="autito"><rect x="124" y="106" width="17" height="30" rx="6" fill="#ffc529" stroke="#10293a" stroke-width="1.500"/><rect x="126.500" y="113" width="12" height="5" rx="1.500" fill="#10293a"/></g></svg><div class="acciones"><button id="doblar">Doblar a la izquierda</button></div><div class="fallo" id="fallo" role="status" hidden></div></div>`,
        armar(q) { q('#doblar').onclick = () => { q('#autito').classList.add('dobla'); q('#fallo').hidden = false; fallo(q('#fallo'), 'Multa.', 'Con semáforo y doble mano no se dobla a la izquierda, salvo que una señal lo permita.'); }; },
        multa: [100, 300], nota: 'Si en la esquina hay una flecha o un cartel que lo permite, se puede. Los sentidos y el semáforo salen de OpenStreetMap.',
        tuit: `Según el mapa, en ${c.ciudad} hay ${mil(c.n.i)} ${c.n.i === 1 ? 'semáforo' : 'semáforos'} donde doblar a la izquierda es multa, aunque no haya ningún cartel. Fijate en tu ciudad:`
      };
    }
  };

  /* ---- boludeces que son multa: litros, articulo y lo que dice la ley, textual ---- */
  const MULTAS = [
    ['Bajarte del auto por la puerta del conductor', 50, 100, '38, inciso a', 'Por la calzada solo pueden pasar «los ocupantes del asiento trasero, sólo para el ascenso-descenso». Del que maneja no se acordó nadie.'],
    ['Tocar bocina para saludar', 50, 100, '48, inciso v', 'Está prohibido «usar la bocina o señales acústicas; salvo en caso de peligro o en zona rural».'],
    ['Cruzar a mitad de cuadra', 50, 100, '38, inciso a', 'Los peatones cruzan «en las intersecciones, por la senda peatonal».'],
    ['Pasar una esquina sin hacer guiño de luces', 100, 300, '47, inciso d', '«Destello: debe usarse en los cruces de vías». En todos.'],
    ['Ir a 120 por la izquierda de la autopista', 100, 300, '46, inciso a', 'Ese carril es para ir «a la máxima velocidad admitida por la vía». O sea, a 130 clavados.'],
    ['Hacer una maniobra caprichosa', 100, 300, '48, inciso d', 'Están prohibidas las «maniobras caprichosas e intempestivas». Así, textual.'],
    ['Dejar el auto una semana en el mismo lugar', 50, 100, '49, inciso b', 'No se puede estacionar «por un período mayor de cinco días».'],
    ['Arreglar el auto en la calle', 50, 100, '48, inciso r', 'No se pueden «efectuar reparaciones en zonas urbanas, salvo arreglos de circunstancia».'],
    ['Frenar en la parada para que se baje alguien', 50, 100, '49, inciso b', 'A diez metros de la parada «tampoco se admite la detención voluntaria».'],
    ['Dar marcha atrás porque te pasaste', 50, 100, '48, inciso h', 'Solo se puede «para estacionar, egresar de un garage o de una calle sin salida».'],
    ['Quedar cruzado en la bocacalle', 50, 100, '48, inciso f', 'Es multa «aun con derecho a hacerlo», si del otro lado no había lugar.'],
    ['Vender torta asada al costado de la ruta', 100, 300, '48, inciso t', 'Está prohibido «instalarse o realizar venta de productos en zona alguna del camino».'],
    ['Andar en bici sin casco', 50, 100, '40 bis', 'La ley también pide espejos de los dos lados, timbre, guardabarros y no usar «ropa suelta».'],
    ['Andar en moto sin anteojos', 150, 500, '40, inciso j', 'Si la moto no tiene parabrisas, la ley pide que «su conductor use anteojos».'],
    ['Soltar al perro en la calle', 100, 300, '48, inciso s', 'Está prohibido «dejar animales sueltos».'],
    ['Llevar puesta la bocha del enganche', 50, 100, '48, inciso y', 'No se puede circular con «enganches sobresalientes».'],
    ['Cortar la calle para festejar', 150, 500, '60', 'El uso de la calle «para fines extraños al tránsito» se autoriza antes.'],
    ['Manejar con auriculares', 150, 500, '48, inciso x', 'Está prohibido «conducir utilizando auriculares».']
  ];
  const NOEL = [
    ['Trineo sin patente', 50, 100, '40, inciso d'],
    ['Patines de metal: solo valen «sobre el barro, nieve o hielo», y acá es verano', 100, 300, '48, inciso u'],
    ['Circular fuera de la calzada, a unos 300 metros de altura', 200, 1000, '48, inciso c'],
    ['Exceso de velocidad: todo el país en una noche', 150, 1000, '51'],
    ['Bolsa que sobresale y tapa las luces', 150, 500, '48, inciso q'],
    ['Sin luces: la nariz de Rodolfo no está homologada', 100, 300, '47'],
    ['Sin cinturón', 100, 300, '40, inciso k'],
    ['Cascabeles sin que haya peligro', 50, 100, '48, inciso v'],
    ['Sin matafuego ni balizas', 50, 100, '40, inciso f'],
    ['Sin revisión técnica', 100, 300, '34']
  ];
  const reno = (x, y, roja) => `<g transform="translate(${x} ${y})"><path d="M-9 3l-6 6M-6 4l-3 8M7 3l7 5M5 4l3 8" fill="none" stroke="#7a4a24" stroke-width="2.600" stroke-linecap="round"/><path d="M-11-1c0-4 4-5 9-5 5 0 7-1 10-6l5 3c-2 7-4 12-9 13-6 1-15 1-15-5z" fill="#b5753f"/><path d="M8-13c2-3 6-4 9-2l5 3c1 2-1 3-3 3-5 1-9 1-11-1z" fill="#b5753f"/><path d="M10-14c-3-3-3-6-1-9M8.500-18l-4-1M14-15c0-3 1-6 4-8M15-19l4 0" fill="none" stroke="#7a4a24" stroke-width="1.700" stroke-linecap="round"/><circle cx="14.500" cy="-12" r="1" fill="#10293a"/><circle cx="22" cy="-10.500" r="${roja ? 3 : 1.500}" fill="${roja ? '#dc2430' : '#10293a'}"/><path d="M-1-6l2 9" stroke="#dc2430" stroke-width="2.200"/></g>`;
  const TRINEO = `<path d="M34 40L172 30M34 44l138-10" stroke="#10293a" stroke-width="1" opacity=".7"/>${reno(84, 38)}${reno(122, 35)}${reno(160, 32, true)}<path d="M2 55c3 5 7 5 11 5h34c6 0 9-3 9-8M14 60v-8M42 60v-8" fill="none" stroke="#10293a" stroke-width="2.400" stroke-linecap="round"/><path d="M6 21c-9-14 7-24 17-17 8 5 5 15 2 24H10z" fill="#ffc529"/><path d="M12 6c3 2 7 2 10-1" fill="none" stroke="#10293a" stroke-width="1.600" stroke-linecap="round"/><path d="M29 44c-2-14 2-21 9-21s11 8 9 21z" fill="#dc2430"/><path d="M31 34h16" stroke="#10293a" stroke-width="2.600"/><path d="M42 30l9 7" stroke="#dc2430" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="17" r="6" fill="#f3c9a5"/><path d="M34 18c0 8 4 10 7 10 4 0 6-4 6-9-4 2-8 1-13-1z" fill="#fff"/><path d="M33 14c0-9 9-12 14-4-4 0-6 1-14 4z" fill="#dc2430"/><path d="M33 14.500l14-3" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="31.500" cy="8" r="2.600" fill="#fff"/><path d="M34 13c-2-2-3-3-2.500-5" stroke="#dc2430" stroke-width="3"/><path d="M1 24c8 0 9 14 17 14h34l4-6c2 10-3 21-11 21H15C2 53-3 37 1 24z" fill="#c41d29"/><path d="M1 24c8 0 9 14 17 14h34l4-6" fill="none" stroke="#ffc529" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>`;
  const trineo = () => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -2 192 66" width="576" height="198">${TRINEO}</svg>`); return i; };
  return { trineo, pedal, pisar, esc, mil, litros, senal, imagen, CLASES, CLASE, FICHA, LEY, J, prueba, MULTAS, NOEL };
})();

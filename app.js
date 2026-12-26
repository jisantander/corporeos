import {HALLAZGOS, HOY, REVISADO, fechaSantiago, proximas, vigente, POR_ID, TIPOS, LIMITE, aMetros, aGrados} from './datos.js';
import {svg, PERSONAJES} from './dibujos.js';
import {crearMapa} from './mapa3d.js';

const $ = id => document.getElementById(id), app = $('app');
const RADIO = 45, INICIO = [15, -20], TOTAL = HALLAZGOS.length;
const CORP = HALLAZGOS.filter(h => h.tipo === 'corporeo');
const VOTOS = [['piscolin', 'Piscolín', 41], ['completo', 'Don Completo', 35], ['pollo', 'Pollo Lucho', 24]];
const deHoy = () => { const f = fechaSantiago(); return HOY.filter(h => vigente(h, f)); }, alertaRio = () => vigente(POR_ID.mapocho, fechaSantiago());
const dia = (f, o = {day: 'numeric', month: 'short'}) => new Intl.DateTimeFormat('es-CL', {timeZone: 'UTC', ...o}).format(new Date(f + 'T12:00Z'));
const esCorp = h => h.tipo === 'corporeo', enLetras = t => { const d = document.createElement('i'); d.textContent = t; return d.innerHTML; };

// ---------- lo que se guarda en el teléfono ----------
const CLAVE = 'corporeos-chile-v2';
let E = {tengo: [], vistos: [], traje: 'piscolin', voto: 'piscolin', hora: 'auto', x: INICIO[0], y: INICIO[1], paso: false};
try { const g = JSON.parse(localStorage.getItem(CLAVE) || 'null'); if (g && Array.isArray(g.tengo)) E = {...E, ...g}; } catch (e) {}
E.tengo = E.tengo.filter(id => POR_ID[id]); if (!PERSONAJES[E.traje]) E.traje = 'piscolin';
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch (e) {} };
const verFoto = id => { try { return localStorage.getItem(CLAVE + '-foto-' + id); } catch (e) { return null; } };
const guardarFoto = (id, f) => { try { localStorage.setItem(CLAVE + '-foto-' + id, f); return true; } catch (e) { return false; } };
const tengo = h => E.tengo.includes(h.id);

let mapa, ruta = [], gps = {on: false, id: null, prec: 0, meta: null}, sel = null, cerca = null, enCurso = null, huidos = {}, abierta = 'inicio';

function aviso(t, ms = 3800) { const a = $('aviso'); a.textContent = t; a.style.opacity = 1; clearTimeout(aviso.t); aviso.t = setTimeout(() => a.style.opacity = 0, ms); }
function abrir(id) { abierta = id; document.querySelectorAll('.capa').forEach(c => c.classList.toggle('on', c.id === id)); app.classList.toggle('abierto', !!id); $('aviso').style.opacity = 0; if (mapa) mapa.vista.retrato = id === 'foto' ? 1 : 0; if (id !== 'foto') apagarCamara(); }
const cerrar = () => { abrir(''); enCurso = null; med.on = ''; };
document.querySelectorAll('[data-cerrar]').forEach(b => b.addEventListener('click', cerrar));

// ---------- sol de Santiago: 0 es día, 1 es noche ----------
function oscuridad() {
  if (E.hora !== 'auto') return E.hora === 'noche' ? 1 : 0;
  const f = new Date(), n = (f - Date.UTC(f.getUTCFullYear(), 0, 0)) / 864e5, B = 2 * Math.PI * (n - 81) / 365, rad = Math.PI / 180;
  const ecu = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = 23.45 * Math.sin(B) * rad, lat = -33.43 * rad;
  const ang = ((f.getUTCHours() * 60 + f.getUTCMinutes() + ecu + 4 * -70.62) / 4 - 180) * rad;
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ang)) / rad;
  return Math.min(1, Math.max(0, (5 - alt) / 11));
}

// ---------- distancias ----------
const dist = (x, y) => Math.hypot(x - mapa.jug.x, -y - mapa.jug.z);
const alcance = () => RADIO + (gps.on ? Math.min(35, gps.prec * .6) : 0);
function punto(h) { let m = null, d = 1e9; for (const p of h.puntos) { const e = dist(p[0], p[1]); if (e < d) { d = e; m = p; } } return {x: m[0], y: m[1], d}; }
const metros = d => d < 995 ? Math.max(5, Math.round(d / 5) * 5) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km';
const disponible = h => !(huidos[h.id] > Date.now());
const conocido = h => !esCorp(h) || tengo(h) || E.vistos.includes(h.id);

function actualizar() {
  const lista = [], libres = [];
  for (const h of HALLAZGOS) {
    const p = punto(h), listo = tengo(h);
    if (esCorp(h) && !conocido(h) && p.d < 160) { E.vistos.push(h.id); guardar(); }
    if (!listo && disponible(h)) libres.push([p.d, h, p]);
    if (disponible(h) && !(listo && esCorp(h))) lista.push({clave: h.id, id: h.id, x: p.x, y: p.y, tipo: h.tipo, color: TIPOS[h.tipo].color, silueta: !conocido(h), cerca: p.d < alcance(), h, d: p.d});
  }
  for (const h of deHoy()) { const p = punto(h); lista.push({clave: h.id, id: h.id, x: p.x, y: p.y, tipo: 'hoy', color: TIPOS.hoy.color, silueta: false, cerca: false, h, d: p.d}); }
  mapa.marcar(lista); libres.sort((a, b) => a[0] - b[0]);
  if (sel && (tengo(sel) || !disponible(sel))) sel = null;
  cerca = libres[0] && libres[0][0] < alcance() ? libres[0][1] : null;
  const foco = cerca || sel || (libres[0] && libres[0][1]);
  $('camara').classList.toggle('listo', !!cerca); $('cerca').classList.toggle('listo', !!cerca); $('cerca').dataset.id = foco ? foco.id : '';
  if (foco) {
    const visto = conocido(foco), ic = $('cercaIcono'), clave = foco.id + visto;
    if (ic.dataset.k !== clave) { ic.innerHTML = svg(foco.id); ic.className = visto ? '' : 'oculto'; ic.dataset.k = clave; }
    $('cercaTipo').textContent = TIPOS[foco.tipo].uno; $('cercaTipo').style.color = document.querySelector('.noche') ? '#FFD98A' : TIPOS[foco.tipo].color;
    $('cercaNombre').textContent = visto ? foco.nombre : 'Sin identificar'; $('cercaDist').textContent = cerca ? 'Foto' : metros(punto(foco).d);
  } else { $('cercaTipo').textContent = ''; $('cercaIcono').innerHTML = svg('piscolin'); $('cercaIcono').className = ''; $('cercaIcono').dataset.k = ''; const listos = E.tengo.length === TOTAL; $('cercaNombre').textContent = listos ? '¡Colección completa!' : 'Ya vuelven los que se arrancaron'; $('cercaDist').textContent = listos ? 'Bravo' : 'Espera'; }
  $('cuenta').textContent = E.tengo.length + ' de ' + TOTAL; $('avanceBarra').style.width = 100 * E.tengo.length / TOTAL + '%';
  $('btnHora').textContent = {auto: 'Hora real', dia: 'Día', noche: 'Noche'}[E.hora]; $('btnGps').classList.toggle('on', gps.on); $('btnGps').setAttribute('aria-pressed', gps.on);
  if ($('avatar').dataset.k !== E.traje) { $('avatar').innerHTML = svg(E.traje); $('avatar').dataset.k = E.traje; mapa.traje(E.traje); }
  $('calle').textContent = mapa.calleEn(mapa.jug.x, mapa.jug.z);
}
function letreros() {
  const c = $('letreros'), xs = [...mapa.marcas.values()].filter(m => m.sprite.visible && m.dato.d < 420).sort((a, b) => a.dato.d - b.dato.d).slice(0, 7), puestos = []; let n = 0;
  for (const m of xs) {
    const p = mapa.pantalla(m.dato.x, m.techo + 1.5, -m.dato.y); if (!p || p[0] < 20 || p[0] > app.clientWidth - 20 || p[1] < 120 || p[1] > app.clientHeight - 190) continue;
    const e = c.children[n] || c.appendChild(document.createElement('span')), t = m.dato.silueta ? '?' : m.dato.h.nombre; if (e.textContent !== t) e.textContent = t; e.style.display = '';
    const w = e.offsetWidth, x = Math.min(Math.max(p[0] - w / 2, 6), app.clientWidth - w - 6), y = p[1] - 26;
    if (puestos.some(q => x < q[0] + q[2] && x + w > q[0] && Math.abs(y - q[1]) < 27)) { e.style.display = 'none'; continue; }
    puestos.push([x, y, w + 4]); e.style.transform = `translate(${x}px,${y}px)`; n++;
  }
  for (; n < c.children.length; n++) c.children[n].style.display = 'none';
}

// ---------- caminar ----------
function irA(x, z) { if (gps.on) return aviso('Estás usando el GPS: camina hasta allá. Para pasear con el dedo, apaga el GPS arriba.'); const r = mapa.ruta(mapa.jug.x, mapa.jug.z, x, z); if (r.length > 1 && Math.hypot(r[1][0] - mapa.jug.x, r[1][1] - mapa.jug.z) < Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1])) r.shift(); ruta = r; }
function elegir(h) { if (h.tipo === 'hoy') return mostrar(h); const p = punto(h); if (p.d < alcance()) return tengo(h) ? mostrar(h) : empezarFoto(h); sel = tengo(h) ? null : h; if (gps.on) aviso(`${conocido(h) ? h.nombre : 'Está'} a ${metros(p.d)}. Acércate para sacarle la foto.`); else irA(p.x, -p.y); }
function avanzar(dt) {
  if (gps.on && gps.meta) { const k = Math.min(1, dt / 500), dx = gps.meta[0] - mapa.jug.x, dz = gps.meta[1] - mapa.jug.z; mapa.jug.x += dx * k; mapa.jug.z += dz * k; return Math.hypot(dx, dz) > 1.5; }
  if (!ruta.length) return false; let q = dt * .036;
  while (ruta.length && q > 0) { const n = ruta[0], dx = n[0] - mapa.jug.x, dz = n[1] - mapa.jug.z, d = Math.hypot(dx, dz); if (d <= q) { mapa.jug.x = n[0]; mapa.jug.z = n[1]; q -= d; ruta.shift(); } else { mapa.jug.x += dx / d * q; mapa.jug.z += dz / d * q; q = 0; } }
  if (!ruta.length) { E.x = mapa.jug.x; E.y = -mapa.jug.z; guardar(); } return true;
}
function iniciarGps() {
  if (!navigator.geolocation) { aviso('Este navegador no entrega la ubicación. Puedes pasear tocando el mapa.'); return; }
  aviso('Buscando tu ubicación…', 9000); if (gps.id !== null) navigator.geolocation.clearWatch(gps.id);
  gps.id = navigator.geolocation.watchPosition(p => {
    const [x, y] = aMetros(p.coords.latitude, p.coords.longitude);
    if (x < LIMITE.x0 || x > LIMITE.x1 || y < LIMITE.y0 || y > LIMITE.y1) { const d = Math.hypot(Math.max(LIMITE.x0 - x, 0, x - LIMITE.x1), Math.max(LIMITE.y0 - y, 0, y - LIMITE.y1)); apagarGps(); return aviso(`Estás a ${metros(Math.max(d, 100))} del mapa, que por ahora cubre Providencia. Mientras, pasea tocando las calles.`, 7000); }
    const primero = !gps.on; gps.on = true; gps.prec = p.coords.accuracy; gps.meta = [x, -y]; ruta = []; E.x = x; E.y = y;
    if (alertaRio() && mapa.distRio(x, -y) < 80) { if (!gps.rio) aviso('Estás cerca del Mapocho y hay alerta sanitaria. No bajes al río ni toques el agua.', 9000); gps.rio = true; } else gps.rio = false;
    if (primero) { mapa.jug.x = x; mapa.jug.z = -y; mapa.precargar(); guardar(); if (!gps.rio) aviso('Listo, el mapa sigue tus pasos.'); }
  }, e => { if (gps.on && e.code !== 1) return aviso('Se perdió la señal del GPS. Sigo intentando.'); apagarGps(); aviso(e.code === 1 ? 'No tengo permiso para ver tu ubicación. Puedes pasear tocando el mapa.' : 'No encontré tu ubicación. Prueba al aire libre o pasea tocando el mapa.', 6000); }, {enableHighAccuracy: true, maximumAge: 2000, timeout: 20000});
}
function apagarGps() { if (gps.id !== null) navigator.geolocation.clearWatch(gps.id); gps = {on: false, id: null, prec: 0, meta: null}; }
$('btnGps').addEventListener('click', () => { if (gps.on) { apagarGps(); aviso('GPS apagado. Toca una calle para pasear.'); } else iniciarGps(); });
$('btnHora').addEventListener('click', () => { E.hora = {auto: 'dia', dia: 'noche', noche: 'auto'}[E.hora]; guardar(); actualizar(); });
$('cerca').addEventListener('click', () => { const h = POR_ID[$('cerca').dataset.id]; if (h) elegir(h); });
$('camara').addEventListener('click', () => cerca ? empezarFoto(cerca) : aviso('Acércate a un hallazgo. Cuando quede dentro del círculo, podrás sacarle la foto.'));

// un dedo gira, dos dedos acercan, un toque camina
const dedos = new Map(); let arrastre = 0, separa = 0;
const lienzo = $('mapa');
lienzo.addEventListener('pointerdown', e => { lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) arrastre = 0; separa = 0; });
lienzo.addEventListener('pointermove', e => {
  const a = dedos.get(e.pointerId); if (!a || !mapa) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 1) { arrastre += Math.hypot(dx, dy); if (arrastre > 8) mapa.vista.giro -= dx * .007; }
  else { arrastre = 99; const [p, q] = [...dedos.values()], s = Math.hypot(p[0] - q[0], p[1] - q[1]); if (separa) acercar(separa / s); separa = s; }
});
const acercar = f => mapa.vista.zoom = Math.min(2.6, Math.max(.6, mapa.vista.zoom * f));
const soltar = e => { if (!dedos.delete(e.pointerId)) return; separa = 0; if (e.type === 'pointerup' && arrastre <= 8 && mapa && !abierta) { const r = lienzo.getBoundingClientRect(), t = mapa.tocar(e.clientX - r.left, e.clientY - r.top); if (t.marca) elegir(t.marca.h); else if ('x' in t) { sel = null; irA(t.x, t.z); } } };
lienzo.addEventListener('pointerup', soltar); lienzo.addEventListener('pointercancel', soltar);
lienzo.addEventListener('wheel', e => { e.preventDefault(); if (mapa) acercar(Math.exp(e.deltaY * .001)); }, {passive: false});
addEventListener('keydown', e => { if (!mapa) return; if (e.key === 'Escape' && abierta && abierta !== 'inicio') return cerrar(); if (abierta) return; if (e.key === 'ArrowLeft') mapa.vista.giro += .12; else if (e.key === 'ArrowRight') mapa.vista.giro -= .12; else if (e.key === 'ArrowUp' && !gps.on) irA(mapa.jug.x - Math.sin(mapa.vista.giro) * 60, mapa.jug.z - Math.cos(mapa.vista.giro) * 60); });

// ---------- medidor de ritmo ----------
const med = {on: '', pos: 0, ini: 40, ancho: 20, vel: 1};
function preparar(cual, ancho, vel) { Object.assign(med, {on: cual, ancho, vel, ini: 12 + Math.random() * (76 - ancho)}); const z = document.querySelector('#' + cual + ' .zona'); z.style.left = med.ini + '%'; z.style.width = ancho + '%'; }
const acierto = () => med.pos >= med.ini && med.pos <= med.ini + med.ancho;
function pintar(ok) { const p = document.querySelector('#' + med.on + ' .pista'); p.className = 'pista ' + (ok ? 'ok' : 'mal'); setTimeout(() => p.className = 'pista', 350); }

// ---------- cámara y foto ----------
let flujo = null, quiereCamara = false;
function apagarCamara() { if (flujo) flujo.getTracks().forEach(t => t.stop()); flujo = null; $('video').srcObject = null; $('foto').classList.remove('camara'); $('btnCam').textContent = 'Usar mi cámara'; }
async function prenderCamara() {
  if (!navigator.mediaDevices?.getUserMedia) { quiereCamara = false; return aviso('La cámara no está disponible aquí. Puedes seguir con la foto del juego.'); }
  try {
    const f = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}}, audio: false});
    if (abierta !== 'foto') return f.getTracks().forEach(t => t.stop());
    apagarCamara(); flujo = f; $('video').srcObject = f; $('foto').classList.add('camara'); $('btnCam').textContent = 'Apagar cámara'; quiereCamara = true; textoFoto();
  } catch (e) { quiereCamara = false; aviso(e.name === 'NotAllowedError' ? 'No tengo permiso para usar la cámara. Puedes seguir con la foto del juego.' : 'No encontré una cámara. Puedes seguir con la foto del juego.', 5000); }
}
$('btnCam').addEventListener('click', () => { if (flujo) { quiereCamara = false; apagarCamara(); textoFoto(); } else prenderCamara(); });
function textoFoto() { if (!enCurso) return; const h = enCurso.h; $('fotoMsg').textContent = esCorp(h) ? 'Dispara cuando la marca cruce el amarillo.' : flujo ? {lugar: 'Encuádralo y dispara.', flora: 'Busca el árbol y dispara.', fauna: '¿La ves? Acércate despacio y dispara.'}[h.tipo] : h.tipo === 'fauna' ? 'Este parque es buen lugar para buscarla.' : 'Sácale una foto para guardarlo.'; }
function empezarFoto(h) {
  enCurso = {h, fotos: 3}; ruta = []; const c = esCorp(h);
  $('sujeto').innerHTML = svg(h.id); $('sujeto').className = c ? 'baila' : 'escena'; $('fotoNombre').textContent = h.nombre;
  $('fotoPaso').textContent = c ? 'Paso 1 de 2' : TIPOS[h.tipo].uno; $('fotoCuenta').textContent = c ? '3 fotos' : ''; $('fotoMed').hidden = !c; textoFoto();
  abrir('foto'); if (c) preparar('foto', [0, 30, 23, 16][h.rar], [0, .8, 1, 1.35][h.rar]); else med.on = ''; if (quiereCamara) prenderCamara();
}
function capturaCamara() {
  const v = $('video'); if (!flujo || !v.videoWidth) return; const c = document.createElement('canvas'), g = c.getContext('2d'), r = $('foto').getBoundingClientRect(); c.width = 480; c.height = 400;
  const k = Math.max(r.width / v.videoWidth, r.height / v.videoHeight), marco = {x: 0, y: r.height * .46 - r.width * .417, w: r.width, h: r.width * .833}, ox = (r.width - v.videoWidth * k) / 2, oy = (r.height - v.videoHeight * k) / 2;
  g.drawImage(v, (marco.x - ox) / k, (marco.y - oy) / k, marco.w / k, marco.h / k, 0, 0, 480, 400);
  const fin = () => guardarFoto(enCurso.h.id, c.toDataURL('image/jpeg', .8)) || aviso('No quedó espacio para guardar la foto, pero el hallazgo sí se guarda.');
  if (!esCorp(enCurso.h)) return fin();
  const s = $('sujeto').firstElementChild, vb = s.viewBox.baseVal, im = new Image(), h = r.height * .38 * 480 / r.width, w = h * vb.width / vb.height, y = (r.height * .27 - marco.y) * 480 / r.width;
  return new Promise(ok => { im.onload = () => { g.drawImage(im, 240 - w / 2, y, w, h); fin(); ok(); }; im.onerror = () => { fin(); ok(); }; im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(s.outerHTML.replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}"`)); });
}
function huye(h) { huidos[h.id] = Date.now() + 20000; cerrar(); aviso(h.nombre + ' se arrancó. Vuelve en 20 segundos.'); }
$('disparo').addEventListener('click', async () => {
  if (!enCurso || enCurso.listo) return; const h = enCurso.h, c = esCorp(h), f = $('flash'); f.style.opacity = .9; setTimeout(() => f.style.opacity = 0, 90);
  if (c && !acierto()) { pintar(false); enCurso.fotos--; $('fotoCuenta').textContent = enCurso.fotos + (enCurso.fotos === 1 ? ' foto' : ' fotos'); $('fotoMsg').textContent = 'Salió movida. Inténtalo otra vez.'; if (!enCurso.fotos) huye(h); return; }
  enCurso.listo = true; if (c) { pintar(true); med.on = ''; $('fotoMsg').textContent = '¡Buena foto! Ahora ponte el traje.'; }
  await capturaCamara(); if (!c) { sumar(h); return mostrar(h, true); }
  setTimeout(() => enCurso && enCurso.h === h && empezarTraje(), 650);
});

// ---------- traje ----------
const PIEZAS = [['piernas', 'inset(70% 0 0 0)'], ['cuerpo', 'inset(36% 0 30% 0)'], ['cabeza', 'inset(0 0 64% 0)']];
function empezarTraje() { Object.assign(enCurso, {paso: 0, vidas: 2}); $('piezas').innerHTML = PIEZAS.map(p => `<div style="clip-path:${p[1]}">${svg(enCurso.h.id)}</div>`).join(''); $('trajeMsg').textContent = enCurso.h.nombre; abrir('traje'); pasoTraje(); }
function pasoTraje() {
  const {h, paso: p, vidas} = enCurso; [...$('pasos').children].forEach((d, i) => d.className = i < p ? 'ok' : i === p ? 'act' : ''); [...$('piezas').children].forEach((d, i) => d.classList.toggle('ok', i < p));
  $('vidas').textContent = vidas + (vidas === 1 ? ' intento' : ' intentos'); if (p < 3) { $('calzar').textContent = 'Calzar ' + PIEZAS[p][0]; preparar('traje', [0, 26, 20, 15][h.rar] - p * 2, [0, .9, 1.1, 1.35][h.rar] + p * .22); }
}
$('calzar').addEventListener('click', () => {
  if (!enCurso || enCurso.paso > 2) return; const h = enCurso.h;
  if (acierto()) { pintar(true); enCurso.paso++; pasoTraje(); $('trajeMsg').textContent = enCurso.paso === 3 ? '¡Traje puesto!' : 'Calzó perfecto.'; if (enCurso.paso === 3) { med.on = ''; setTimeout(() => { if (enCurso && enCurso.h === h) { sumar(h); mostrar(h, true); } }, 750); } }
  else { pintar(false); enCurso.vidas--; $('trajeMsg').textContent = 'No calzó.'; $('vidas').textContent = enCurso.vidas + (enCurso.vidas === 1 ? ' intento' : ' intentos'); if (!enCurso.vidas) huye(h); }
});
function sumar(h) { if (!tengo(h)) E.tengo.push(h.id); if (sel === h) sel = null; guardar(); }

// ---------- ficha ----------
let fichaDe = null, volverA = '';
function imagen(h) { const f = verFoto(h.id); return f && f.startsWith('data:image/jpeg') ? `<img alt="" src="${enLetras(f)}">` : svg(h.id); }
function mostrar(h, nuevo) {
  fichaDe = h; volverA = nuevo || !abierta ? '' : abierta; const c = esCorp(h), t = TIPOS[h.tipo], p = punto(h), g = aGrados(p.x, p.y), f = $('ficha');
  f.style.setProperty('--color', t.color); $('fTitulo').textContent = nuevo ? (c ? '¡Traje conseguido!' : '¡Nuevo hallazgo!') : t.uno;
  $('fArte').className = 'arte' + (c ? '' : ' escena'); $('fArte').innerHTML = (tengo(h) ? imagen(h) : svg(h.id)) + `<span class="chapa">${t.uno}${h.tipo === 'hoy' ? '' : ' ' + h.n}</span>` + (c ? `<span class="chapa rar">${'★'.repeat(h.rar)}</span>` : '');
  $('fNombre').textContent = h.nombre; $('fSub').textContent = h.sub; $('fDato').textContent = h.dato || ''; $('fDato').hidden = !h.dato;
  $('fAttrs').hidden = !c; if (c) $('fAttrs').innerHTML = ['Baile', 'Aguante', 'Carisma'].map((n, i) => `<div><b class="d">${h.a[i]}</b>${n}</div>`).join('');
  const fs = h.fuentes || (h.fuente ? [h.fuente] : []); $('fFuentes').hidden = !fs.length;
  $('fFuentes').replaceChildren(...fs.map(u => { const e = document.createElement('a'); e.textContent = 'Fuente: ' + u[0]; e.href = u[1]; e.target = '_blank'; e.rel = 'noopener'; return e; }));
  const ribera = h.tipo !== 'hoy' && !c && alertaRio() && mapa.distRio(p.x, -p.y) < 120, al = h.alerta || (ribera ? 'Queda junto al Mapocho, que está con alerta sanitaria. No bajes al río ni toques el agua.' : '');
  $('fAlerta').hidden = !al; $('fAlerta').textContent = al;
  const fn = proximas(h, fechaSantiago()); $('fFunciones').hidden = !fn.length;
  $('fFunciones').innerHTML = fn.map(x => `<li><span>${dia(x[0], {weekday: 'short', day: 'numeric', month: 'short'})}${x[1] ? '<br>' + x[1] + ' h' : ''}</span>${x[2]}</li>`).join('');
  const hoy = h.tipo === 'hoy'; $('fNota').hidden = !hoy; if (hoy) $('fNota').textContent = [h.nota, `Revisado el ${dia(REVISADO, {day: 'numeric', month: 'long', year: 'numeric'})}.`, h.funciones ? 'Confirma la función antes de ir.' : ''].filter(Boolean).join(' ');
  $('fCupon').hidden = !(c && tengo(h)); if (c) { $('cTxt').textContent = h.cupon; $('cTienda').textContent = h.sub; }
  const s = $('fSec'); s.hidden = h.tipo === 'hoy' || (c ? !tengo(h) : tengo(h)); s.textContent = c ? (E.traje === h.id ? 'Traje puesto' : 'Ponérmelo') : 'Ir a buscarlo';
  const m = $('fMapa'); m.hidden = c || h.id === 'mapocho'; m.href = `https://www.google.com/maps/search/?api=1&query=${g[0].toFixed(6)},${g[1].toFixed(6)}`;
  $('fSeguir').textContent = volverA ? 'Volver' : 'Seguir explorando'; enCurso = null; abrir('ficha'); f.querySelector('.scroll').scrollTop = 0;
}
$('fSec').addEventListener('click', () => { const h = fichaDe; if (esCorp(h)) { E.traje = h.id; guardar(); cerrar(); aviso('Ahora recorres la ciudad como ' + h.nombre + '.'); } else { cerrar(); elegir(h); } });
$('fSeguir').addEventListener('click', () => volverA === 'coleccion' ? abrirColeccion() : cerrar());
$('usar').addEventListener('click', () => aviso('Es un cupón de ejemplo: todavía no hay tiendas asociadas.'));

// ---------- colección ----------
let filtro = 'corporeo';
const NOTAS = {corporeo: 'Personajes y tiendas inventados. Descúbrelos caminando.', lugar: 'Lugares reales. Toca uno para leer su historia y saber cómo llegar.', hoy: 'Eventos y hechos con fecha y fuente. Se leen, no se capturan, y salen del mapa cuando vencen. Las marchas ya ocurrieron: la app no convoca.', flora: 'Los puntos del mapa son árboles reales registrados en OpenStreetMap.', fauna: 'Cada punto es un parque sugerido para buscar el ave. La app no sabe si está ahí en este momento.'};
const estadoHoy = (h, d) => { const f = proximas(h, fechaSantiago())[0]; return f ? (f[0] === fechaSantiago() ? 'Hoy' : dia(f[0])) + ' · ' + f[2] : h.id === 'mapocho' ? 'Alerta sanitaria' : 'A ' + metros(d); };
function abrirColeccion() {
  $('filtros').innerHTML = Object.entries(TIPOS).map(([k, t]) => { const l = k === 'hoy' ? deHoy() : HALLAZGOS.filter(h => h.tipo === k); return `<button role="tab" aria-selected="${k === filtro}" data-f="${k}" class="${k === filtro ? 'on' : ''}" style="--c:${t.color}">${t.nombre}<small>${k === 'hoy' ? l.length : l.filter(tengo).length + ' de ' + l.length}</small></button>`; }).join('');
  $('filtroNota').textContent = NOTAS[filtro];
  const l = (filtro === 'hoy' ? deHoy() : HALLAZGOS.filter(h => h.tipo === filtro)).map(h => [h, punto(h).d]);
  $('grilla').innerHTML = (filtro === 'corporeo' ? `<button class="item" data-h="piscolin"><div class="im">${svg('piscolin')}</div><b class="d">Piscolín</b><span>${E.traje === 'piscolin' ? 'Traje puesto' : 'Tocar para ponérmelo'}</span></button>` : '')
    + l.map(([h, d]) => `<button class="item ${h.tipo}${tengo(h) || h.tipo === 'hoy' ? '' : ' no'}" data-h="${h.id}"><div class="im${esCorp(h) ? '' : ' escena'}">${tengo(h) ? imagen(h) : svg(h.id)}</div><b class="d">${conocido(h) ? h.nombre : 'Sin identificar'}</b><span>${h.tipo === 'hoy' ? estadoHoy(h, d) : tengo(h) ? (E.traje === h.id ? 'Traje puesto' : 'Conseguido') : 'A ' + metros(d)}</span></button>`).join('');
  abrir('coleccion');
}
$('filtros').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { filtro = b.dataset.f; abrirColeccion(); $('grilla').scrollTop = 0; } });
$('grilla').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b) return; if (b.dataset.h === 'piscolin') { E.traje = 'piscolin'; guardar(); return abrirColeccion(); } const h = POR_ID[b.dataset.h]; if (esCorp(h) && !tengo(h)) { cerrar(); elegir(h); } else mostrar(h); });
$('btnColeccion').addEventListener('click', abrirColeccion); $('btnPerfil').addEventListener('click', abrirColeccion);

// ---------- Corpogala ----------
function abrirGala() {
  const alt = [44, 30, 22], pos = [34.5, 2, 67], hc = [128, 96, 88], n = CORP.filter(tengo).length;
  $('podio').innerHTML = VOTOS.map((v, i) => `<div class="esc d" style="left:${pos[i]}%;height:${alt[i]}%">${i + 1}</div><div class="p" style="left:${pos[i]}%;bottom:${alt[i] - 3}%;height:${hc[i]}px">${svg(v[0])}</div>`).join('');
  $('invTxt').textContent = n + ' de ' + CORP.length; $('invBarra').style.width = 100 * n / CORP.length + '%'; $('invFalta').textContent = n === CORP.length ? '¡Estás en la lista de invitados!' : 'Los lugares, árboles y aves suman a tu colección, no a la invitación.';
  $('votos').innerHTML = VOTOS.map(v => `<button class="voto${E.voto === v[0] ? ' si' : ''}" aria-pressed="${E.voto === v[0]}" data-v="${v[0]}"><i style="width:${v[2]}%"></i><span class="c">${svg(v[0])}</span><b>${v[1]}</b><em class="d">${E.voto === v[0] ? 'Tu voto · ' : ''}${v[2]}%</em></button>`).join(''); abrir('gala');
}
$('votos').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { E.voto = b.dataset.v; guardar(); abrirGala(); } });
$('btnGala').addEventListener('click', abrirGala);

// ---------- partida ----------
$('iniPiscolin').innerHTML = svg('piscolin');
const entrar = () => { abrir(''); if (!E.paso) { E.paso = true; guardar(); } };
$('iniGps').addEventListener('click', () => { entrar(); iniciarGps(); });
$('iniPaseo').addEventListener('click', () => { entrar(); aviso('Toca una calle para caminar. Arrastra para girar el mapa.', 6000); });
let previo = 0, tic = 0;
function cuadro(t) {
  const dt = Math.min(80, t - previo || 16); previo = t;
  if (med.on) { med.pos = 50 + 48 * Math.sin(t / 1000 * med.vel * 2.2); document.querySelector('#' + med.on + ' .pista .marca').style.left = med.pos + '%'; }
  if (!abierta || (abierta === 'foto' && !flujo)) {
    const anda = !abierta && avanzar(dt); if (t - tic > 200) { tic = t; const n = oscuridad(); app.classList.toggle('noche', n > .5); mapa.iluminar(n); actualizar(); }
    mapa.pintarRuta(ruta); mapa.cuadro(t, anda); if (!abierta) letreros();
  }
  $('letreros').hidden = !!abierta; requestAnimationFrame(cuadro);
}
crearMapa(lienzo, a => $('cargaBarra').style.width = a * 100 + '%', alertaRio()).then(m => {
  mapa = m; const tramo = {}; for (const q of m.rio || []) (tramo[Math.floor(q[0] / 300)] ||= []).push(q);
  POR_ID.mapocho.puntos = Object.values(tramo).map(l => [l.reduce((a, q) => a + q[0], 0) / l.length, -l.reduce((a, q) => a + q[1], 0) / l.length]);
  for (const [id, x, y] of m.flora) POR_ID[id].puntos.push([x, y]);
  if (!isFinite(E.x) || !isFinite(E.y)) [E.x, E.y] = INICIO; m.jug.x = E.x; m.jug.z = -E.y; m.precargar(); new ResizeObserver(() => m.medir()).observe(app);
  if (E.paso) $('iniTexto').textContent = `Qué bueno verte de nuevo. Llevas ${E.tengo.length} de ${TOTAL} hallazgos. ¿Seguimos?`;
  $('iniCarga').hidden = true; $('iniBotones').hidden = false; globalThis.__corporeos = {mapa: m, E, med, HALLAZGOS, HOY, elegir, mostrar, empezarFoto, punto}; requestAnimationFrame(cuadro);
}).catch(e => { console.error(e); $('iniCarga').innerHTML = '<small></small>'; $('iniCarga').firstChild.textContent = 'No pude cargar el mapa 3D. Revisa tu conexión y vuelve a abrir la página.'; });

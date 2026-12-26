// Mapa 3D de Providencia hecho con datos de Overture Maps / OpenStreetMap.
// El eje x apunta al este y el eje z al sur. Todo está en metros.
import * as THREE from 'three';
import {url, medida} from './dibujos.js';

const ALTO = .52;            // los edificios se dibujan más bajos que en la realidad para que no tapen la calle
const LOTE = 300;            // los edificios se arman por cuadros de este tamaño, a medida que te acercas
const DIA = {arriba: '#5FB4E8', medio: '#BFE3F1', bajo: '#FCE9CB', suelo: '#EFE4CF', calle: '#FFFDF6', borde: '#D9CDB6', sendero: '#F8EFDC', p: '#A9D588', z: '#E9D7B4', c: '#8CC9A4', a: '#7CC4DE', sol: '#FFF1D6', solF: 2.5, amb: '#DCEBFF', piso: '#C9B79A', ambF: 1.75, andes: '#A9A6D2', andes2: '#C6BFDD', nieve: '#FFFFFF'};
const NOCHE = {arriba: '#070D2B', medio: '#16255E', bajo: '#35498F', suelo: '#25326B', calle: '#4A5CA6', borde: '#1C2858', sendero: '#33437F', p: '#1F5A5E', z: '#33407C', c: '#24666B', a: '#2C55A8', sol: '#A9BEFF', solF: .9, amb: '#8FA5F0', piso: '#1B2452', ambF: 1.35, andes: '#1B2A63', andes2: '#26397F', nieve: '#8FA2DE'};
const MUROS = ['#F6E3C5', '#F2CDB0', '#EFE9DC', '#DDE6E4', '#F4D9A8', '#E8D3C4', '#D8DEE8'];
const TECHOS = ['#D77A5C', '#E2946F', '#CFC7BA', '#B9C4CC', '#D9B07A', '#C98468', '#AEB9C6'];

export async function crearMapa(lienzo, avance, alertaRio) {
  const uNoche = {value: 0};
  const nombres = ['suelo', 'calles', 'edificios', 'arboles', 'bosque', 'flora'];
  let listos = 0;
  const [suelo, calles, edificios, arboles, bosque, flora] = await Promise.all(nombres.map(async n => {
    const r = await fetch('./mapa/' + n + '.json');
    if (!r.ok) throw new Error('No se pudo cargar ' + n);
    const d = await r.json(); avance(++listos / nombres.length); return d;
  }));

  const rend = new THREE.WebGLRenderer({canvas: lienzo, antialias: true, powerPreference: 'high-performance'});
  rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFShadowMap;
  const escena = new THREE.Scene(); escena.fog = new THREE.Fog('#fff', 260, 1050);
  const cam = new THREE.PerspectiveCamera(52, 1, 2, 5000);
  const sol = new THREE.DirectionalLight('#fff', 2), amb = new THREE.HemisphereLight('#fff', '#ccc', 1.5);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .6;
  Object.assign(sol.shadow.camera, {left: -210, right: 210, top: 210, bottom: -210, near: 10, far: 900});
  escena.add(sol, sol.target, amb);

  // ---- suelo plano: se pinta por capas, sin profundidad ----
  const matPlano = {};
  function plano(clave, orden) { return matPlano[clave] ||= Object.assign(new THREE.MeshLambertMaterial({depthWrite: false, depthTest: false}), {orden}); }
  function malla(pos, idx, clave, orden) {
    if (!idx.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const m = new THREE.Mesh(g, plano(clave)); m.renderOrder = orden; m.receiveShadow = true; m.frustumCulled = false; escena.add(m);
  }
  malla([-4e3, 0, -4e3, 4e3, 0, -4e3, 4e3, 0, 4e3, -4e3, 0, 4e3], [0, 2, 1, 0, 3, 2], 'suelo', -20);
  const puntos = (f, desde) => { const r = []; let x = 0, y = 0; for (let i = desde; i < f.length; i += 2) { x += f[i]; y += f[i + 1]; r.push([x / 10, -y / 10]); } return r; };
  // El Mapocho es el agua que cruza todo el mapa. Si hay alerta, se pinta aparte y brilla.
  let rio = null;
  const tRio = {value: 0}, matRio = new THREE.MeshBasicMaterial({depthWrite: false, depthTest: false});
  matRio.onBeforeCompile = s => {
    s.uniforms.tRio = tRio; s.uniforms.uNoche = uNoche;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vR; uniform float tRio,uNoche;').replace('#include <color_fragment>', `
      vec2 r=mat2(.82,-.57,.57,.82)*vR; float o=sin(r.x*.05+tRio*1.1+sin(r.y*.22)*1.6)*.5+.5, v=smoothstep(.86,1.,sin(r.y*.55+sin(r.x*.06+tRio*.7)*2.4));
      diffuseColor.rgb=mix(vec3(.0,.62,.36),vec3(.05,.93,.45),o)*mix(1.,.92,uNoche)+vec3(.3,.34,.04)*v;`);
  };
  function brilloRio(p) {
    const pos = [], cl = [], idx = [], w = 13;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < .3) continue;
      const nx = -dz / l * w, nz = dx / l * w, o = pos.length / 3;
      for (const q of [a, b]) for (const k of [-1, 0, 1]) { pos.push(q[0] + nx * k, 0, q[1] + nz * k); const c = k ? 0 : 1; cl.push(.1 * c, c, .5 * c); }
      idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false})); m.renderOrder = -15.4; m.frustumCulled = false; escena.add(m); return m;
  }
  for (const [k, orden] of [['p', -19], ['z', -18], ['c', -17], ['a', -16]]) {
    const pos = [], idx = [];
    for (const f of suelo) if (f[0] === k) {
      const p = puntos(f, 1), xs = p.map(q => q[0]);
      if (k === 'a' && Math.max(...xs) - Math.min(...xs) > 1500) rio = p;
      const b = pos.length / 3, v = p.map(q => new THREE.Vector2(q[0], q[1]));
      for (const q of p) pos.push(q[0], 0, q[1]);
      for (const t of THREE.ShapeUtils.triangulateShape(v, [])) {
        const [i, j, l] = t, c = (v[j].x - v[i].x) * (v[l].y - v[i].y) - (v[j].y - v[i].y) * (v[l].x - v[i].x);
        c > 0 ? idx.push(b + i, b + l, b + j) : idx.push(b + i, b + j, b + l);
      }
    }
    malla(pos, idx, k, orden);
  }
  if (rio && alertaRio) {
    const v = rio.map(q => new THREE.Vector2(q[0], q[1])), g = new THREE.BufferGeometry(), idx = [];
    g.setAttribute('position', new THREE.Float32BufferAttribute(rio.flatMap(q => [q[0], 0, q[1]]), 3));
    for (const t of THREE.ShapeUtils.triangulateShape(v, [])) idx.push(...t); g.setIndex(idx); matRio.side = THREE.DoubleSide;
    const m = new THREE.Mesh(g, matRio); m.renderOrder = -15.5; m.frustumCulled = false; escena.add(m); brilloRio(rio);
  }
  // metros desde un punto hasta la orilla más cercana
  function distRio(x, z) {
    let d = 1e9;
    for (let i = 0; rio && i < rio.length; i++) { const a = rio[i], b = rio[(i + 1) % rio.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z)); }
    return d;
  }
  const vias = calles.map(f => ({c: f[0], nombre: f[1], p: puntos(f, 2)}));
  const ANCHO = {'-1': 1.6, 0: 3, 1: 4.2, 2: 5.6, 3: 7, 4: 8.4};
  function cintas(filtro, extra, clave, orden) {
    const pos = [], idx = [];
    for (const v of vias) if (filtro(v)) {
      const w = ANCHO[v.c] + extra;
      for (let i = 0; i < v.p.length; i++) {
        const a = v.p[i], b = v.p[i + 1], o = pos.length / 3;
        if (b) {
          const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w;
          pos.push(a[0] + nx, 0, a[1] + nz, a[0] - nx, 0, a[1] - nz, b[0] + nx, 0, b[1] + nz, b[0] - nx, 0, b[1] - nz);
          idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
        }
        if (v.c >= 0) { const q = pos.length / 3; pos.push(a[0], 0, a[1]); for (let k = 0; k < 8; k++) pos.push(a[0] + w * Math.cos(k * .7854), 0, a[1] + w * Math.sin(k * .7854)); for (let k = 0; k < 8; k++) idx.push(q, q + 1 + (k + 1) % 8, q + 1 + k); }
      }
    }
    malla(pos, idx, clave, orden);
  }
  cintas(v => v.c < 0, 0, 'sendero', -15); cintas(v => v.c >= 0, 1.6, 'borde', -14); cintas(v => v.c >= 0, 0, 'calle', -13);

  // ---- edificios ----
  const U = {uNoche, uJug: {value: new THREE.Vector3()}, uCam: {value: new THREE.Vector3()}};
  // Los edificios que quedan entre la cámara y el jugador se achican para no taparlo.
  const ACHICAR = `vec3 transformed=vec3(position); { vec2 a=uCam.xz, ab=uJug.xz-a, q=position.xz-a; float t=clamp(dot(q,ab)/dot(ab,ab),0.,1.); float d=length(q-ab*t); transformed.y*=mix(.1,1.,smoothstep(12.,46.,d)); }`;
  const encoger = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uJug,uCam;').replace('#include <begin_vertex>', ACHICAR); };
  const matSombra = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}); matSombra.onBeforeCompile = encoger;
  function materialEdificio(niebla) {
    const m = new THREE.MeshLambertMaterial({vertexColors: true, fog: niebla});
    m.onBeforeCompile = s => {
      encoger(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aU; varying float vU; varying vec3 vP;').replace(ACHICAR, ACHICAR + '\nvU=aU; vP=transformed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNoche; uniform vec3 uCam; varying float vU; varying vec3 vP; float azar(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float vent=0., luz=0.; float lejos=1.-smoothstep(170.,420.,distance(vP,uCam));
          if(vU>=0.){ vec2 c=vec2(vU/3.4,vP.y/2.6); vec2 f=fract(c); vent=step(.26,f.x)*step(f.x,.74)*step(.3,f.y)*step(f.y,.76)*lejos; luz=step(.52,azar(floor(c)+floor(vP.xz/40.))); }
          diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),vec3(.40,.47,.86),uNoche),mix(vec3(.47,.62,.72),vec3(.16,.2,.42),uNoche),vent*.75);`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.72,.34)*vent*luz*uNoche*.95;');
    };
    return m;
  }
  const matEdif = materialEdificio(true), matHito = materialEdificio(false);
  const lotes = new Map(), hitos = [];
  edificios.forEach((f, n) => {
    if (f[0] > 200) return hitos.push([f, n]);
    const k = Math.floor(f[1] / 10 / LOTE) + ',' + Math.floor(-f[2] / 10 / LOTE);
    if (!lotes.has(k)) lotes.set(k, {f: [], m: null}); lotes.get(k).f.push([f, n]);
  });
  const col = new THREE.Color();
  function armar(lista, mat) {
    const pos = [], nor = [], cl = [], u = [], idx = [];
    const vert = (x, y, z, a, b, c, t) => { pos.push(x, y, z); nor.push(a, b, c); cl.push(col.r, col.g, col.b); u.push(t); };
    for (const [f, n] of lista) {
      const p = puntos(f, 1), h = f[0] * ALTO, alto = f[0] > 24;
      col.set(MUROS[(n * 7) % MUROS.length]); let largo = 0;
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < .3) continue;
        const o = pos.length / 3, nx = -dz / l, nz = dx / l;
        vert(a[0], 0, a[1], nx, 0, nz, largo); vert(b[0], 0, b[1], nx, 0, nz, largo + l); vert(a[0], h, a[1], nx, 0, nz, largo); vert(b[0], h, b[1], nx, 0, nz, largo + l); largo += l;
        idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
      col.set(alto ? '#D5DCE2' : TECHOS[(n * 5) % TECHOS.length]);
      const o = pos.length / 3, v = p.map(q => new THREE.Vector2(q[0], q[1]));
      for (const q of p) vert(q[0], h, q[1], 0, 1, 0, -1);
      for (const [i, j, l] of THREE.ShapeUtils.triangulateShape(v, [])) { const c = (v[j].x - v[i].x) * (v[l].y - v[i].y) - (v[j].y - v[i].y) * (v[l].x - v[i].x); c > 0 ? idx.push(o + i, o + l, o + j) : idx.push(o + i, o + j, o + l); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(u, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.customDepthMaterial = matSombra; m.castShadow = m.receiveShadow = true; escena.add(m); return m;
  }
  if (hitos.length) armar(hitos, matHito);
  function revisarLotes(x, z, cuantos) {
    const falta = [];
    for (const [k, l] of lotes) {
      const [i, j] = k.split(',').map(Number), d = Math.hypot((i + .5) * LOTE - x, (j + .5) * LOTE - z);
      if (l.m) l.m.visible = d < 1250; else if (d < 1150) falta.push([d, l]);
    }
    falta.sort((a, b) => a[0] - b[0]).slice(0, cuantos).forEach(([, l]) => l.m = armar(l.f, matEdif));
  }

  // ---- árboles ----
  const verdes = {'': '#6DB35C', o: '#93B94F', l: '#7FA84B', q: '#4F9460', e: '#A3B768', s: '#8CB966', v: '#9A80DA', c: '#C8504F', b: '#7DB56A', r: '#33704C', j: '#5E9C4E', d: '#76AC58'};
  const matArbol = new THREE.MeshLambertMaterial({flatShading: true}), matTronco = new THREE.MeshLambertMaterial({color: '#8A6547'});
  const formas = {
    bola: new THREE.IcosahedronGeometry(3.6, 1).scale(1, 1.1, 1).translate(0, 7, 0),
    cono: new THREE.ConeGeometry(3.4, 11, 7).translate(0, 8.5, 0),
    palma: (() => { const p = []; for (let k = 0; k < 9; k++) { const a = k * .698, c = Math.cos(a), s = Math.sin(a), e = (r, y, w) => [c * r - s * w, y, s * r + c * w]; const A = e(0, 10, 0), B = e(3, 11, 1), C = e(3, 11, -1), D = e(5.6, 8.4, 0); p.push(...A, ...B, ...C, ...B, ...D, ...C, ...A, ...C, ...B, ...B, ...C, ...D); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; })()
  };
  const TOPE = 1500, copas = {}, todos = arboles.concat(bosque).map((a, i) => [a[0] / 10, -a[1] / 10, a[2], .75 + (i * 37 % 50) / 100]);
  for (const k in formas) { const m = copas[k] = new THREE.InstancedMesh(formas[k], matArbol, TOPE); m.castShadow = true; m.frustumCulled = false; m.count = 0; escena.add(m); }
  const troncos = new THREE.InstancedMesh(new THREE.CylinderGeometry(.5, .7, 10, 5).translate(0, 4, 0), matTronco, TOPE); troncos.frustumCulled = false; troncos.count = 0; escena.add(troncos);
  let centroArboles = null; const M4 = new THREE.Matrix4();
  function plantar(x, z) {
    if (centroArboles && Math.hypot(centroArboles[0] - x, centroArboles[1] - z) < 70) return;
    centroArboles = [x, z]; const n = {bola: 0, cono: 0, palma: 0}; let t = 0;
    const cerca = todos.map(a => [Math.hypot(a[0] - x, a[1] - z), a]).filter(a => a[0] < 620).sort((a, b) => a[0] - b[0]).slice(0, TOPE);
    for (const [, a] of cerca) {
      const f = a[2] === 'r' ? 'cono' : a[2] === 'j' || a[2] === 'd' ? 'palma' : 'bola', s = a[3];
      M4.makeRotationY(a[0]).scale(new THREE.Vector3(s, s, s)).setPosition(a[0], 0, a[1]);
      copas[f].setMatrixAt(n[f], M4); copas[f].setColorAt(n[f]++, col.set(verdes[a[2]] || verdes[''])); troncos.setMatrixAt(t++, M4);
    }
    for (const k in copas) { copas[k].count = n[k]; copas[k].instanceMatrix.needsUpdate = true; if (copas[k].instanceColor) copas[k].instanceColor.needsUpdate = true; }
    troncos.count = t; troncos.instanceMatrix.needsUpdate = true;
  }

  // ---- cielo y cordillera (al este, como corresponde) ----
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(4200, 24, 16), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {a: {value: new THREE.Color()}, b: {value: new THREE.Color()}, c: {value: new THREE.Color()}, n: U.uNoche},
    vertexShader: 'varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p; uniform vec3 a,b,c; uniform float n; float r(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);} void main(){vec3 d=normalize(p); float h=max(d.y,0.); vec3 k=mix(c,b,smoothstep(0.,.13,h)); k=mix(k,a,smoothstep(.1,.5,h)); vec2 g=vec2(atan(d.z,d.x)*90.,d.y*110.); float s=step(.985,r(floor(g)))*smoothstep(.35,.1,length(fract(g)-.5)); gl_FragColor=vec4(k+s*n*smoothstep(.06,.2,h),1.); #include <colorspace_fragment>\n}'.replace('#include', '\n#include')}));
  cielo.renderOrder = -40; escena.add(cielo);
  function cordillera(radio, clave, base, amp, semilla, orden) {
    const pos = [], idx = [], c = [], N = 160, nieve = [];
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, este = Math.pow(Math.max(0, Math.cos(a)), .7), r = Math.abs(Math.sin(i * 1.7 + semilla)) * .5 + Math.abs(Math.sin(i * .63 + semilla * 2)) * .5;
      const h = (base + amp * este) * (.55 + .45 * r) * (Math.abs(i - N / 2) < 80 ? 1 : 1);
      pos.push(Math.cos(a) * radio, 0, Math.sin(a) * radio, Math.cos(a) * radio, h, Math.sin(a) * radio, Math.cos(a) * radio, h + .1, Math.sin(a) * radio); nieve.push(este);
      const corte = h * (1 - .28 * este); pos[i * 9 + 4] = corte; pos[i * 9 + 7] = h;
      if (i < N) { const o = i * 3; idx.push(o, o + 1, o + 3, o + 3, o + 1, o + 4, o + 1, o + 2, o + 4, o + 4, o + 2, o + 5); }
      c.push(0, 0, este > .35 && amp > 300 ? 1 : 0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('nieve', new THREE.Float32BufferAttribute(c, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({side: THREE.DoubleSide, depthWrite: false, fog: false, uniforms: {k: {value: new THREE.Color()}, w: {value: new THREE.Color()}, b: {value: new THREE.Color()}},
      vertexShader: 'attribute float nieve; varying float v,y; void main(){v=nieve; y=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying float v,y; uniform vec3 k,w,b; void main(){vec3 c=mix(b,k,smoothstep(20.,260.,y)); gl_FragColor=vec4(mix(c,w,smoothstep(.45,.6,v)),1.);\n#include <colorspace_fragment>\n}'}));
    m.renderOrder = orden; m.frustumCulled = false; escena.add(m); return [m, clave];
  }
  const cerros = [cordillera(3900, 'andes', 170, 560, 1.3, -39), cordillera(3700, 'andes2', 110, 220, 4.1, -38)];

  // ---- personajes y señales ----
  const carga = new THREE.TextureLoader(), texturas = new Map();
  function figura(id) {
    if (!texturas.has(id)) { const t = carga.load(url(id, 384)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texturas.set(id, t); }
    return texturas.get(id);
  }
  function insignia(id, color) {
    const k = id + color; if (texturas.has(k)) return texturas.get(k);
    const c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const im = new Image(); im.onload = () => {
      g.fillStyle = color; g.beginPath(); g.moveTo(90, 220); g.lineTo(128, 312); g.lineTo(166, 220); g.fill(); g.beginPath(); g.arc(128, 126, 122, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 126, 108, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(128, 126, 99, 0, 7); g.clip(); g.drawImage(im, 26, 24, 204, 204); g.restore(); t.needsUpdate = true;
    }; im.src = url(id, 256); texturas.set(k, t); return t;
  }
  const sombraT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(20,20,50,.55)'); r.addColorStop(1, 'rgba(20,20,50,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const disco = (r, mat) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), mat); m.renderOrder = -5; escena.add(m); return m; };
  const plana = o => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, depthTest: false, fog: false, ...o});
  function crearSprite(t, alto, prop) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, fog: false, depthTest: false, alphaTest: .02})); s.center.set(.5, 0); s.scale.set(alto * prop, alto, 1); escena.add(s); return s; }
  const jug = {x: 0, z: 0, id: '', sprite: null, sombra: disco(6, plana({map: sombraT}))};
  const alcance = disco(45, plana({color: '#E6247A', opacity: .09})), aro = new THREE.Mesh(new THREE.RingGeometry(44, 45.6, 64).rotateX(-Math.PI / 2), plana({color: '#fff', opacity: .9})); aro.renderOrder = -4; escena.add(aro);
  function traje(id) { if (jug.id === id) return; if (jug.sprite) escena.remove(jug.sprite); const [w, h] = medida(id); jug.id = id; jug.sprite = crearSprite(figura(id), 17, w / h); }
  const marcas = new Map();
  // lista: [{clave, id, x, y, tipo, color, silueta, cerca}]
  function marcar(lista) {
    const vivas = new Set(lista.map(l => l.clave));
    for (const [k, m] of marcas) if (!vivas.has(k)) { escena.remove(m.sprite, m.sombra); marcas.delete(k); }
    for (const l of lista) {
      let m = marcas.get(l.clave);
      if (!m) {
        const corp = l.tipo === 'corporeo', [w, h] = corp ? medida(l.id) : [256, 320], alto = corp ? 19 : l.tipo === 'lugar' || l.tipo === 'hoy' ? 22 : 16;
        m = {sprite: crearSprite(corp ? figura(l.id) : insignia(l.id, l.color), alto, w / h), sombra: disco(corp ? 7 : 4, plana({map: sombraT})), alto, prop: w / h, corp};
        marcas.set(l.clave, m);
      }
      m.dato = l; m.sprite.material.color.set(l.silueta ? '#1A1F3D' : '#fff');
    }
  }
  const linea = new THREE.InstancedMesh(new THREE.CircleGeometry(1.5, 12).rotateX(-Math.PI / 2), plana({color: '#E6247A'}), 400); linea.renderOrder = -6; linea.frustumCulled = false; linea.count = 0; escena.add(linea);
  function pintarRuta(r) {
    let n = 0, resto = 0; const pasos = [[jug.x, jug.z], ...r];
    for (let i = 0; i + 1 < pasos.length && n < 400; i++) { const [a, b] = [pasos[i], pasos[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = resto; for (; d < l && n < 400; d += 8) linea.setMatrixAt(n++, M4.makeTranslation(a[0] + (b[0] - a[0]) * d / l, 0, a[1] + (b[1] - a[1]) * d / l)); resto = d - l; }
    linea.count = n; linea.instanceMatrix.needsUpdate = true;
  }

  // ---- red de calles, para caminar por ellas ----
  const nodos = new Map();
  const nodo = q => { const k = Math.round(q[0] * 10) + ',' + Math.round(q[1] * 10); let n = nodos.get(k); if (!n) nodos.set(k, n = {x: q[0], z: q[1], v: []}); return n; };
  for (const v of vias) for (let i = 1; i < v.p.length; i++) { const a = nodo(v.p[i - 1]), b = nodo(v.p[i]); if (a === b) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); a.v.push([b, d, v]); b.v.push([a, d, v]); }
  let red = [];
  for (const n of nodos.values()) if (!n.g) { const g = [n]; n.g = g; for (let i = 0; i < g.length; i++) for (const [m] of g[i].v) if (!m.g) { m.g = g; g.push(m); } if (g.length > red.length) red = g; }
  function masCercano(x, z) { let m = null, d = 1e9; for (const n of red) { const e = (n.x - x) ** 2 + (n.z - z) ** 2; if (e < d) { d = e; m = n; } } return m; }
  let corrida = 0;
  function ruta(x0, z0, x1, z1) {
    const ini = masCercano(x0, z0), fin = masCercano(x1, z1); corrida++;
    const h = n => Math.hypot(n.x - fin.x, n.z - fin.z), monton = [[h(ini), ini]]; ini.c = corrida; ini.d = 0; ini.de = null;
    const meter = e => { let i = monton.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (monton[p][0] <= monton[i][0]) break; [monton[p], monton[i]] = [monton[i], monton[p]]; i = p; } };
    const sacar = () => { const r = monton[0], u = monton.pop(); if (monton.length) { monton[0] = u; let i = 0; for (;;) { let j = 2 * i + 1; if (j >= monton.length) break; if (j + 1 < monton.length && monton[j + 1][0] < monton[j][0]) j++; if (monton[i][0] <= monton[j][0]) break; [monton[i], monton[j]] = [monton[j], monton[i]]; i = j; } } return r[1]; };
    while (monton.length) { const n = sacar(); if (n === fin) break; if (n.f === corrida) continue; n.f = corrida; for (const [m, d] of n.v) { const c = n.d + d; if (m.c !== corrida || c < m.d) { m.c = corrida; m.d = c; m.de = n; meter([c + h(m), m]); } } }
    const r = []; for (let n = fin; n; n = n.de) r.unshift([n.x, n.z]); return r;
  }
  function calleEn(x, z) { let mejor = '', d = 45 ** 2; for (const n of red) { const e = (n.x - x) ** 2 + (n.z - z) ** 2; if (e < d) { const c = n.v.find(w => w[2].nombre); if (c) { d = e; mejor = c[2].nombre; } } } return mejor; }

  // ---- cámara, luz y cuadro ----
  const vista = {giro: -.5, zoom: 1, retrato: 0};
  let W = 1, H = 1;
  function medir() { const r = lienzo.parentElement.getBoundingClientRect(); W = r.width; H = r.height; rend.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); rend.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
  const A = new THREE.Color(), B = new THREE.Color(), tarde = new THREE.Color('#FFB27A');
  const mezcla = (k, n) => A.set(DIA[k]).lerp(B.set(NOCHE[k]), n);
  let luzPrevia = -1;
  function iluminar(n) {
    if (Math.abs(n - luzPrevia) < .002) return; luzPrevia = n; U.uNoche.value = n; const ocaso = Math.max(0, 1 - Math.abs(n - .45) * 2.4);
    for (const k in matPlano) matPlano[k].color.copy(mezcla(k, n));
    cielo.material.uniforms.a.value.copy(mezcla('arriba', n)); cielo.material.uniforms.b.value.copy(mezcla('medio', n)); const bajo = mezcla('bajo', n).lerp(tarde, ocaso * .8); cielo.material.uniforms.c.value.copy(bajo); escena.fog.color.copy(bajo);
    for (const [m, k] of cerros) { m.material.uniforms.b.value.copy(bajo); m.material.uniforms.k.value.copy(mezcla(k, n)); m.material.uniforms.w.value.copy(mezcla('nieve', n)); }
    sol.color.copy(mezcla('sol', n)).lerp(tarde, ocaso * .6); sol.intensity = DIA.solF + (NOCHE.solF - DIA.solF) * n; amb.color.copy(mezcla('amb', n)); amb.groundColor.copy(mezcla('piso', n)); amb.intensity = DIA.ambF + (NOCHE.ambF - DIA.ambF) * n;
    matArbol.color.set('#fff').lerp(B.set('#6F86D8'), n * .8); matTronco.color.set('#8A6547').lerp(B.set('#3A3F78'), n * .8);
  }
  const V = new THREE.Vector3(); let paso = 0;
  function pantalla(x, y, z) { V.set(x, y, z).project(cam); return V.z > 1 ? null : [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H]; }
  function cuadro(t, andando) {
    tRio.value = t / 1000;
    if (paso++ % 4 === 0) { revisarLotes(jug.x, jug.z, 1); plantar(jug.x, jug.z); }
    const r = vista.retrato, dist = r ? 46 : 104 * vista.zoom, alto = r ? 13 : 74 * Math.pow(vista.zoom, 1.35), s = Math.sin(vista.giro), c = Math.cos(vista.giro);
    cam.position.set(jug.x + s * dist, alto, jug.z + c * dist); cam.lookAt(jug.x - s * (r ? 60 : 62), r ? 15 : 12, jug.z - c * (r ? 60 : 62));
    U.uCam.value.copy(cam.position); U.uJug.value.set(jug.x, 7, jug.z);
    cielo.position.set(jug.x, 0, jug.z); for (const [m] of cerros) m.position.set(jug.x, -20, jug.z);
    sol.position.set(jug.x - 170, 260, jug.z - 120); sol.target.position.set(jug.x, 0, jug.z);
    const ver = !r; if (jug.sprite) { jug.sprite.visible = ver; jug.sprite.position.set(jug.x, andando ? Math.abs(Math.sin(t / 110)) * 1.5 : 0, jug.z); jug.sprite.material.rotation = andando ? Math.sin(t / 110) * .07 : Math.sin(t / 700) * .02; jug.sprite.renderOrder = 1000; }
    jug.sombra.visible = alcance.visible = aro.visible = linea.visible = ver; for (const o of [jug.sombra, alcance, aro]) o.position.set(jug.x, 0, jug.z); const e = 1 + .012 * Math.sin(t / 420); aro.scale.set(e, 1, e);
    const orden = [];
    for (const m of marcas.values()) { const l = m.dato, z = -l.y, d = Math.hypot(l.x - jug.x, z - jug.z); m.sprite.visible = m.sombra.visible = ver && d < 900; const crece = (l.cerca ? 1.15 : 1) * Math.max(1, d / 300); m.sprite.scale.set(m.alto * m.prop * crece, m.alto * crece, 1); m.sprite.position.set(l.x, m.corp ? 0 : 1.5 + Math.sin(t / 500 + l.x), z); m.sprite.material.rotation = m.corp ? Math.sin(t / 280 + l.x) * .08 : 0; m.sombra.position.set(l.x, 0, z); m.techo = m.sprite.position.y + m.alto * crece; orden.push([cam.position.distanceToSquared(m.sprite.position), m.sprite]); }
    
    orden.sort((a, b) => b[0] - a[0]).forEach((o, i) => o[1].renderOrder = 10 + i);
    rend.render(escena, cam);
  }
  const rayo = new THREE.Raycaster(), piso = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function tocar(px, py) {
    let mejor = null, d = 46;
    for (const m of marcas.values()) if (m.sprite.visible) { const p = pantalla(m.dato.x, m.techo * .6, -m.dato.y); if (p) { const e = Math.hypot(p[0] - px, p[1] - py); if (e < d) { d = e; mejor = m.dato; } } }
    if (mejor) return {marca: mejor};
    rayo.setFromCamera(new THREE.Vector2(px / W * 2 - 1, 1 - py / H * 2), cam); const q = rayo.ray.intersectPlane(piso, new THREE.Vector3());
    return q && Math.hypot(q.x - jug.x, q.z - jug.z) < 900 ? {x: q.x, z: q.z} : {};
  }
  medir();
  return {flora, rio, distRio, vista, jug, medir, traje, marcar, marcas, pintarRuta, ruta, masCercano, calleEn, iluminar, cuadro, tocar, pantalla, info: rend.info, precargar: () => revisarLotes(jug.x, jug.z, 14), lienzo, rend};
}

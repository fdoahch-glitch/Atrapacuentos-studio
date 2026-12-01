/* Núcleo del personaje 2D con malla y pesos suaves. GENERADO desde fdoahch-glitch/Creador-de-personajes- (src/mesh2d). No editar a mano. */
(function(){"use strict";
/* Plantillas de esqueleto 2D (coordenadas normalizadas 0..1 sobre la silueta, mirando a la DERECHA).
   Cada junta es {id,n,p,x,y}; el hueso de una junta va desde su padre hasta ella.
   Marcas: pata:{g:'t'|'d',l:'c'|'l'} en la cadera/hombro de una pata (IK); brazo:{l} en el hombro de un brazo. */
const J = (id, n, p, x, y, extra = {}) => ({ id, n, p, x, y, ...extra });

function pata(pre, g, l, padre, x, y, dx = 0) {
  return [
    J(pre + "_cad", (g === "t" ? "cadera" : "hombro") + (l === "l" ? " lejana" : ""), padre, x + dx, y, { pata: { g, l } }),
    J(pre + "_rod", "rodilla", pre + "_cad", x - .025 + dx, y + .21),
    J(pre + "_tob", "tobillo", pre + "_rod", x + .005 + dx, y + .39),
    J(pre + "_pie", "pie", pre + "_tob", x + .085 + dx, y + .50)
  ];
}
function brazo(pre, l, padre, x, y, dx = 0) {
  return [
    J(pre + "_hom", "hombro" + (l === "l" ? " lejano" : ""), padre, x + dx, y, { brazo: { l } }),
    J(pre + "_cod", "codo", pre + "_hom", x + .04 + dx, y + .11),
    J(pre + "_man", "mano", pre + "_cod", x + .09 + dx, y + .17)
  ];
}
const cuello = (nx = [.72, .83, .95], ny = [.27, .17, .12]) => [
  J("cuello1", "cuello 1", "torax", nx[0], ny[0]),
  J("cuello2", "cuello 2", "cuello1", nx[1], ny[1]),
  J("cabeza", "cabeza", "cuello2", nx[2], ny[2]),
  J("bisagra", "bisagra de la boca", "cabeza", nx[2] - .015, ny[2] + .012),
  J("mandibula", "mandíbula", "bisagra", nx[2] + .035, ny[2] + .025)
];
const cola = (y = .43) => [
  J("cola1", "cola 1", "pelvis", .26, y),
  J("cola2", "cola 2", "cola1", .13, y),
  J("cola3", "cola 3", "cola2", .02, y - .05)
];

const PLANTILLAS = {
  cuadrupedo: {
    nombre: "Cuadrúpedo (saurópodo, anquilosaurio…)",
    juntas: () => [
      J("pelvis", "pelvis", null, .40, .40), J("torax", "tórax", "pelvis", .60, .38),
      ...cuello(), ...cola(),
      ...pata("tc", "t", "c", "pelvis", .40, .47), ...pata("tl", "t", "l", "pelvis", .40, .47, .04),
      ...pata("dc", "d", "c", "torax", .62, .46), ...pata("dl", "d", "l", "torax", .62, .46, .04)
    ]
  },
  bipedo: {
    nombre: "Bípedo (terópodo, ornitópodo…)",
    juntas: () => [
      J("pelvis", "pelvis", null, .45, .45), J("torax", "tórax", "pelvis", .58, .35),
      ...cuello([.66, .74, .86], [.25, .17, .10]), ...cola(.47),
      ...pata("tc", "t", "c", "pelvis", .46, .52), ...pata("tl", "t", "l", "pelvis", .46, .52, .04),
      ...brazo("bc", "c", "torax", .66, .42), ...brazo("bl", "l", "torax", .66, .42, .03)
    ]
  }
};

/* Crea el esqueleto en píxeles sobre `box` {x,y,w,h}; si no mira a la derecha se refleja. */
function crearEsqueleto(tipo, box, mirarDerecha = true) {
  const pl = PLANTILLAS[tipo]; if (!pl) throw new Error("tipo de esqueleto desconocido: " + tipo);
  return pl.juntas().map(j => ({ ...j, x: box.x + (mirarDerecha ? j.x : 1 - j.x) * box.w, y: box.y + j.y * box.h }));
}

/* Ajuste automático (heurístico, sin IA) del esqueleto a la silueta. Siempre es corregible a mano. */

/* rgba: Uint8ClampedArray (w*h*4). Devuelve máscara, caja y datos por columna. */
function analizar(rgba, w, h, umbral = 40) {
  const m = new Uint8Array(w * h); let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3] > umbral) { m[y * w + x] = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error("La imagen está vacía (sin píxeles opacos). Usa un PNG sin fondo.");
  const box = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  const top = new Int32Array(w).fill(-1), bot = new Int32Array(w).fill(-1), cen = new Float32Array(w), cnt = new Int32Array(w);
  for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = 0; y < h; y++) if (m[y * w + x]) { if (top[x] < 0) top[x] = y; bot[x] = y; s += y; n++; } cnt[x] = n; cen[x] = n ? s / n : 0; }
  return { m, w, h, box, top, bot, cen, cnt };
}

/* Adivina hacia dónde mira: el lado donde está lo más alto de la silueta (cabeza erguida). */
function adivinarMirada(a) {
  let ymin = 1e9, xm = 0; for (let x = a.box.x; x < a.box.x + a.box.w; x++) if (a.top[x] >= 0 && a.top[x] < ymin) { ymin = a.top[x]; xm = x; }
  return xm >= a.box.x + a.box.w / 2 ? 1 : -1;
}

function ajustar(tipo, a, dir = 1) {
  const { box } = a, J = crearEsqueleto(tipo, box, dir > 0), por = id => J.find(j => j.id === id);
  const fx = u => dir > 0 ? box.x + u * (box.w - 1) : box.x + (1 - u) * (box.w - 1); /* fracción hacia adelante → columna */
  const colOk = x => { x = Math.round(Math.max(box.x, Math.min(box.x + box.w - 1, x))); return a.cnt[x] > 0 ? x : -1; };
  /* tronco: altura según la silueta sobre sus columnas */
  const suelo = box.y + box.h - 1;
  for (const id of ["pelvis", "torax"]) {
    const j = por(id), c = colOk(j.x); if (c < 0) continue; const t = a.top[c];
    j.y = t + .24 * (suelo - t);
  }
  /* cola: sigue el centro de la silueta en sus columnas */
  const cola = ["cola1", "cola2", "cola3"].map(id => por(id)), us = [.30, .15, .015];
  cola.forEach((j, i) => { const c = colOk(fx(us[i])); if (c >= 0) { j.x = c; j.y = a.cen[c]; } });
  /* cabeza: punta más adelantada; cuello interpolado entre tórax y cabeza */
  const ext = Math.max(2, Math.round(box.w * .03)); let sx = 0, sy = 0, n = 0;
  for (let k = 0; k < ext; k++) { const c = colOk(fx(1) + (dir > 0 ? -k : k)); if (c >= 0) { sx += c; sy += a.cen[c]; n++; } }
  const cab = por("cabeza"), tor = por("torax");
  if (n) { cab.x = sx / n - dir * .04 * box.w; cab.y = sy / n; }
  const bis = por("bisagra"), man = por("mandibula");
  if (bis && man) { bis.x = cab.x - dir * .015 * box.w; bis.y = cab.y + .015 * box.h; man.x = cab.x + dir * .035 * box.w; man.y = cab.y + .03 * box.h; }
  const c1 = por("cuello1"), c2 = por("cuello2");
  c1.x = tor.x + (cab.x - tor.x) * .38; c1.y = tor.y + (cab.y - tor.y) * .40;
  c2.x = tor.x + (cab.x - tor.x) * .72; c2.y = tor.y + (cab.y - tor.y) * .75;
  /* patas: grupos de pies en las filas de abajo */
  const fila0 = suelo - Math.round(.08 * box.h), ocup = new Uint8Array(a.w);
  for (let y = fila0; y <= suelo; y++) for (let x = box.x; x < box.x + box.w; x++) if (a.m[y * a.w + x]) ocup[x] = 1;
  const runs = []; let ini = -1, ult = -1;
  const gap = Math.max(2, Math.round(.025 * box.w));
  for (let x = box.x; x <= box.x + box.w; x++) {
    if (x < box.x + box.w && ocup[x]) { if (ini < 0) ini = x; ult = x; }
    else if (ini >= 0 && x - ult > gap) { if (ult - ini >= .015 * box.w) runs.push([ini, ult]); ini = -1; }
  }
  const atras = dir > 0 ? runs : runs.slice().reverse(); /* de atrás hacia adelante */
  const traseras = J.filter(j => j.pata?.g === "t"), grupos = [];
  const delanteras = J.filter(j => j.pata?.g === "d");
  if (tipo === "cuadrupedo" && atras.length >= 2) {
    let corte = 1, mayor = -1; for (let i = 1; i < atras.length; i++) { const g = Math.abs(atras[i][0] - atras[i - 1][1]); if (g > mayor) { mayor = g; corte = i; } }
    grupos.push(["t", atras.slice(0, corte)], ["d", atras.slice(corte)]);
  } else if (tipo === "bipedo" && atras.length >= 1) grupos.push(["t", atras]);
  for (const [g, rs] of grupos) {
    const x0 = Math.min(...rs.map(r => r[0])), x1 = Math.max(...rs.map(r => r[1])), cx = (x0 + x1) / 2, ancho = x1 - x0;
    let pie = suelo; /* base real de la silueta en ese grupo */
    for (let x = x0; x <= x1; x++) if (a.bot[x] >= 0) pie = Math.min(pie, Math.max(a.bot[x], suelo - .03 * box.h));
    const cads = J.filter(j => j.pata?.g === g);
    for (const cad of cads) {
      const lejos = cad.pata.l === "l", sep = Math.max(.02 * box.w, ancho * (rs.length > 1 ? .5 : .28));
      const px = cx + (lejos ? 1 : -1) * dir * sep / 2 * (rs.length > 1 ? 1 : .6);
      const i = J.indexOf(cad), rod = J[i + 1], tob = J[i + 2], pi = J[i + 3];
      const hy = cad.y, ty = pie - .04 * box.h;
      cad.x = px; tob.x = px; tob.y = ty; pi.x = px + dir * .06 * box.w; pi.y = pie - 2;
      rod.x = px - dir * .012 * box.w; rod.y = hy + (ty - hy) * .52;
    }
  }
  return { juntas: J, runs, grupos: grupos.length };
}

/* Malla triangular a partir de la silueta (alfa) y pesos de piel por distancia a los huesos. */
function huesos(juntas) {
  const por = new Map(juntas.map((j, i) => [j.id, i]));
  const hs = [];
  juntas.forEach((j, i) => { if (j.p != null) hs.push({ j: i, p: por.get(j.p) }); });
  return hs; /* hueso k: de juntas[hs[k].p] a juntas[hs[k].j] */
}

/* alfa: Uint8 (w*h) ya umbralizado 0/1. Devuelve {v:Float32Array xy, tris:Uint32Array, nv}. */
function mallar(mascara, w, h, paso) {
  const gw = Math.ceil(w / paso), gh = Math.ceil(h / paso);
  const dentro = new Uint8Array(gw * gh), r = Math.ceil(paso * .6);
  /* integral para consultar "algún píxel opaco" en una celda ampliada */
  const I = new Int32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let f = 0; for (let x = 0; x < w; x++) { f += mascara[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + f; } }
  const suma = (x0, y0, x1, y1) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w, x1); y1 = Math.min(h, y1); return I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]; };
  for (let cy = 0; cy < gh; cy++) for (let cx = 0; cx < gw; cx++)
    dentro[cy * gw + cx] = suma(cx * paso - r, cy * paso - r, (cx + 1) * paso + r, (cy + 1) * paso + r) > 0 ? 1 : 0;
  const idx = new Int32Array((gw + 1) * (gh + 1)).fill(-1), v = [];
  const vert = (gx, gy) => { const k = gy * (gw + 1) + gx; if (idx[k] < 0) { idx[k] = v.length / 2; v.push(Math.min(gx * paso, w), Math.min(gy * paso, h)); } return idx[k]; };
  const tris = [];
  for (let cy = 0; cy < gh; cy++) for (let cx = 0; cx < gw; cx++) if (dentro[cy * gw + cx]) {
    const a = vert(cx, cy), b = vert(cx + 1, cy), c = vert(cx + 1, cy + 1), d = vert(cx, cy + 1);
    if ((cx + cy) & 1) tris.push(a, b, c, a, c, d); else tris.push(a, b, d, b, c, d);
  }
  return { v: Float32Array.from(v), tris: Uint32Array.from(tris), nv: v.length / 2 };
}

function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const x = ax + t * dx - px, y = ay + t * dy - py; return Math.sqrt(x * x + y * y);
}

/* Pesos suaves: ~1/d^4 a los huesos, suavizados sobre la malla (evita cortes en las articulaciones).
   Devuelve {idx:Uint16Array(nv*K), w:Float32Array(nv*K), K}. */
function calcularPesos(malla, juntas, opc = {}) {
  const K = 4, hs = huesos(juntas), B = hs.length, nv = malla.nv;
  const tam = opc.tam || 500, r2 = Math.pow(tam * (opc.suavidad ?? .02), 2), iter = opc.iter ?? 8;
  let W = new Float32Array(nv * B);
  for (let i = 0; i < nv; i++) {
    const x = malla.v[2 * i], y = malla.v[2 * i + 1]; let s = 0;
    for (let k = 0; k < B; k++) {
      const a = juntas[hs[k].p], b = juntas[hs[k].j], d = distSeg(x, y, a.x, a.y, b.x, b.y);
      const q = 1 / (d * d + r2); const w = q * q; W[i * B + k] = w; s += w;
    }
    for (let k = 0; k < B; k++) W[i * B + k] /= s;
  }
  /* vecinos de la malla */
  const ady = Array.from({ length: nv }, () => new Set());
  for (let t = 0; t < malla.tris.length; t += 3) for (let e = 0; e < 3; e++) { const a = malla.tris[t + e], b = malla.tris[t + (e + 1) % 3]; ady[a].add(b); ady[b].add(a); }
  for (let it = 0; it < iter; it++) {
    const N = new Float32Array(nv * B);
    for (let i = 0; i < nv; i++) {
      const vs = [...ady[i]]; if (!vs.length) { for (let k = 0; k < B; k++) N[i * B + k] = W[i * B + k]; continue; }
      for (let k = 0; k < B; k++) { let m = 0; for (const j of vs) m += W[j * B + k]; N[i * B + k] = .5 * W[i * B + k] + .5 * m / vs.length; }
    }
    W = N;
  }
  const idx = new Uint16Array(nv * K), w = new Float32Array(nv * K);
  for (let i = 0; i < nv; i++) {
    const o = Array.from({ length: B }, (_, k) => k).sort((a, b) => W[i * B + b] - W[i * B + a]).slice(0, K);
    let s = 0; for (const k of o) s += W[i * B + k];
    o.forEach((k, n) => { idx[i * K + n] = k; w[i * K + n] = s ? W[i * B + k] / s : 0; });
    if (!s) w[i * K] = 1;
  }
  return { idx, w, K, B };
}

/* Pincel de pesos: sube/baja la influencia de un hueso en los vértices cercanos y renormaliza. */
function pintarPeso(malla, pesos, hueso, cx, cy, radio, delta) {
  const { idx, w, K } = pesos;
  for (let i = 0; i < malla.nv; i++) {
    const d = Math.hypot(malla.v[2 * i] - cx, malla.v[2 * i + 1] - cy); if (d > radio) continue;
    const f = delta * (1 - d / radio); let pos = -1;
    for (let n = 0; n < K; n++) if (idx[i * K + n] === hueso) pos = n;
    if (pos < 0) { if (f <= 0) continue; pos = 0; let m = 0; for (let n = 1; n < K; n++) if (w[i * K + n] < w[i * K + m]) m = n; pos = m; idx[i * K + pos] = hueso; w[i * K + pos] = 0; }
    w[i * K + pos] = Math.max(0, w[i * K + pos] + f);
    let s = 0; for (let n = 0; n < K; n++) s += w[i * K + n];
    if (s <= 0) w[i * K + pos] = s = 1; for (let n = 0; n < K; n++) w[i * K + n] /= s;
  }
}

/* Triángulos cuya piel pertenece (peso medio > umbral) a las juntas `ids` (p. ej. cabeza y mandíbula): sirven para cambiar a la imagen con la boca abierta. */
function triangulosDe(malla, pesos, juntas, ids, umbral = .5) {
  const hs = huesos(juntas), en = new Set(); hs.forEach((h, k) => { if (ids.includes(juntas[h.j].id)) en.add(k); });
  const { idx, w, K } = pesos, sel = [];
  for (let t = 0; t < malla.tris.length; t += 3) {
    let s = 0; for (let e = 0; e < 3; e++) { const v = malla.tris[t + e]; for (let n = 0; n < K; n++) if (en.has(idx[v * K + n])) s += w[v * K + n]; }
    if (s / 3 > umbral) sel.push(t);
  }
  return Uint32Array.from(sel);
}

/* Pose: cinemática directa + IK de 2 huesos en patas + ciclo de caminata. Todo en el plano de la imagen (y hacia abajo). */

const ang = (x, y) => Math.atan2(y, x);

function prepararModelo(juntas) {
  /* orden topológico (padres antes que hijos) y mapas útiles */
  const orden = [], vistos = new Set(); const por = new Map(juntas.map((j, i) => [j.id, i]));
  const visita = i => { if (vistos.has(i)) return; const p = juntas[i].p; if (p != null) visita(por.get(p)); vistos.add(i); orden.push(i); };
  juntas.forEach((_, i) => visita(i));
  const hijos = juntas.map(() => []); juntas.forEach((j, i) => { if (j.p != null) hijos[por.get(j.p)].push(i); });
  const cadena = (i, n) => { const c = [i]; while (c.length < n && hijos[c[c.length - 1]].length) c.push(hijos[c[c.length - 1]][0]); return c; };
  const patas = [], brazos = [];
  juntas.forEach((j, i) => {
    if (j.pata) { const c = cadena(i, 4); if (c.length === 4) patas.push({ c, g: j.pata.g, l: j.pata.l }); }
    if (j.brazo) { brazos.push({ c: cadena(i, 3), l: j.brazo.l }); }
  });
  const raiz = juntas.findIndex(j => j.p == null);
  return { juntas, orden, hijos, por, patas, brazos, raiz, hs: huesos(juntas) };
}

/* estado: {tx,ty,rot, th:{idJunta:θ local}, ik:{idCadera:{x,y,pie}} (objetivo absoluto del tobillo + giro de pie)} */
function resolver(M, estado) {
  const { juntas, orden, por, raiz } = M, n = juntas.length;
  const X = new Float64Array(n), Y = new Float64Array(n), D = new Float64Array(n); /* D: giro del hueso (padre→junta) */
  const fijo = new Array(n).fill(null);
  X[raiz] = juntas[raiz].x + (estado.tx || 0); Y[raiz] = juntas[raiz].y + (estado.ty || 0); D[raiz] = estado.rot || 0;
  const th = estado.th || {};
  for (const i of orden) {
    if (i === raiz) continue;
    const j = juntas[i], p = por.get(j.p);
    if (fijo[i]) { X[i] = fijo[i].x; Y[i] = fijo[i].y; D[i] = fijo[i].d; }
    else {
      const d = D[p === raiz ? raiz : p] + (th[j.id] || 0);
      /* D[p] = giro del hueso que llega a p; para hijos directos de la raíz es el giro de la raíz */
      const ux = j.x - juntas[p].x, uy = j.y - juntas[p].y, c = Math.cos(d), s = Math.sin(d);
      X[i] = X[p] + ux * c - uy * s; Y[i] = Y[p] + ux * s + uy * c; D[i] = d;
    }
    const pa = M.patas.find(q => q.c[0] === i);
    const tg = pa && estado.ik && estado.ik[j.id];
    if (tg) {
      const [H, K, A, T] = pa.c, h = juntas[H], k = juntas[K], a = juntas[A], t = juntas[T];
      const L1 = Math.hypot(k.x - h.x, k.y - h.y), L2 = Math.hypot(a.x - k.x, a.y - k.y);
      const s0 = Math.sign((a.x - h.x) * (k.y - h.y) - (a.y - h.y) * (k.x - h.x)) || 1;
      let dx = tg.x - X[H], dy = tg.y - Y[H], d = Math.hypot(dx, dy);
      const dmax = L1 + L2 - 1e-3, dmin = Math.abs(L1 - L2) + 1e-3; const dd = Math.min(dmax, Math.max(dmin, d));
      const phi = ang(dx, dy), al = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd))));
      const aK = phi + s0 * al; /* dirección posada hueso H→K */
      const kx = X[H] + L1 * Math.cos(aK), ky = Y[H] + L1 * Math.sin(aK);
      const ax = X[H] + dd * Math.cos(phi), ay = Y[H] + dd * Math.sin(phi);
      const aA = ang(ax - kx, ay - ky);
      const r1 = ang(k.x - h.x, k.y - h.y), r2 = ang(a.x - k.x, a.y - k.y), r3 = ang(t.x - a.x, t.y - a.y);
      const dF = tg.pie || 0, lf = Math.hypot(t.x - a.x, t.y - a.y);
      fijo[K] = { x: kx, y: ky, d: aK - r1 }; fijo[A] = { x: ax, y: ay, d: aA - r2 };
      fijo[T] = { x: ax + lf * Math.cos(r3 + dF), y: ay + lf * Math.sin(r3 + dF), d: dF };
    }
  }
  return { X, Y, D };
}

/* Piel: posición de cada vértice con LBS de rotaciones por hueso. */
function deformar(M, malla, pesos, P, salida) {
  const { juntas, hs } = M, { idx, w, K } = pesos, out = salida || new Float32Array(malla.v.length);
  const cs = new Float64Array(hs.length), sn = new Float64Array(hs.length);
  hs.forEach((h, k) => { const d = P.D[h.j]; cs[k] = Math.cos(d); sn[k] = Math.sin(d); });
  for (let i = 0; i < malla.nv; i++) {
    const vx = malla.v[2 * i], vy = malla.v[2 * i + 1]; let ox = 0, oy = 0;
    for (let n = 0; n < K; n++) {
      const wt = w[i * K + n]; if (!wt) continue; const k = idx[i * K + n], p = hs[k].p, dx = vx - juntas[p].x, dy = vy - juntas[p].y;
      ox += wt * (P.X[p] + dx * cs[k] - dy * sn[k]); oy += wt * (P.Y[p] + dx * sn[k] + dy * cs[k]);
    }
    out[2 * i] = ox; out[2 * i + 1] = oy;
  }
  return out;
}

/* Ciclo de caminata. t en segundos. dir=+1 mira a la derecha, -1 a la izquierda. */
function caminar(M, t, o = {}) {
  const { juntas, por } = M, dir = o.dir ?? 1, T = o.T ?? 1.2, duty = o.duty ?? (M.patas.length > 2 ? .72 : .6);
  const xs = juntas.map(j => j.x), ys = juntas.map(j => j.y);
  const W = Math.max(...xs) - Math.min(...xs), H = Math.max(...ys) - Math.min(...ys), ph = t / T;
  const est = { tx: 0, ty: 0, rot: 0, th: {}, ik: {} };
  est.ty = (o.bob ?? .012) * H * Math.cos(4 * Math.PI * ph + .6);
  est.rot = dir * (o.cabeceo ?? .012) * Math.sin(4 * Math.PI * ph);
  const fase = (g, l) => M.patas.length > 2 ? ({ tc: 0, dc: .25, tl: .5, dl: .75 })[g + l] : ({ tc: 0, tl: .5 })[g + l] ?? 0;
  let largo = 0;
  for (const p of M.patas) {
    const [H0, K, A] = p.c; const L = Math.hypot(juntas[K].x - juntas[H0].x, juntas[K].y - juntas[H0].y) + Math.hypot(juntas[A].x - juntas[K].x, juntas[A].y - juntas[K].y);
    largo = Math.max(largo, L);
    const stride = (o.paso ?? .5) * L, lift = (o.alzar ?? .16) * L, f = ((ph + fase(p.g, p.l)) % 1 + 1) % 1;
    let dx, dy, pie = 0;
    if (f < duty) { const u = f / duty; dx = stride / 2 - stride * u; dy = 0; pie = 0; }
    else { const u = (f - duty) / (1 - duty), e = u - Math.sin(2 * Math.PI * u) / (2 * Math.PI); dx = -stride / 2 + stride * e; dy = -lift * Math.sin(Math.PI * u); pie = -dir * .35 * Math.sin(Math.PI * u); }
    const a = juntas[A];
    est.ik[juntas[H0].id] = { x: a.x + dir * dx, y: a.y + dy, pie };
  }
  /* columna, cuello y cola con ondas desfasadas */
  const w = 2 * Math.PI * ph, par = id => M.juntas[por.get(id)];
  juntas.forEach(j => {
    if (/^cuello/.test(j.id)) est.th[j.id] = dir * .05 * Math.sin(w * 2 - (j.id === "cuello1" ? 0 : .9)) * (o.suave ?? 1);
    if (j.id === "cabeza") est.th[j.id] = dir * .05 * Math.sin(w * 2 - 1.8);
    if (j.id === "mandibula") est.th[j.id] = dir * (o.boca ?? .32) * (o.speak || 0);
    if (/^cola/.test(j.id)) est.th[j.id] = dir * .09 * Math.sin(w - (+j.id.slice(4)) * .9) * (o.suave ?? 1);
  });
  for (const b of M.brazos) {
    const s = (b.l === "l" ? Math.PI : 0); est.th[juntas[b.c[0]].id] = dir * .25 * Math.sin(w + s);
    est.th[juntas[b.c[1]].id] = dir * .15 * (1 + Math.sin(w + s + 1)) / 2;
  }
  est.velocidad = (o.paso ?? .5) * largo / (duty * T); /* px/s que debe moverse el suelo hacia atrás */
  return est;
}

/* Dibujo de la malla texturizada en un canvas 2D (triángulos afines con recorte ligeramente ampliado). */
function dibujarMalla(ctx, img, malla, pos, opc = {}) {
  const { v, tris } = malla, e = opc.expandir ?? .7;
  const ox = opc.ox || 0, oy = opc.oy || 0, s = opc.escala || 1, sX = opc.escalaX ?? s, sY = opc.escalaY ?? s, sx0 = opc.srcX || 0, sy0 = opc.srcY || 0;
  const lista = opc.sel || null, N = lista ? lista.length : tris.length / 3;
  for (let q = 0; q < N; q++) {
    const t = lista ? lista[q] : q * 3;
    const a = tris[t], b = tris[t + 1], c = tris[t + 2];
    const u0 = v[2 * a], v0 = v[2 * a + 1], u1 = v[2 * b], v1 = v[2 * b + 1], u2 = v[2 * c], v2 = v[2 * c + 1];
    const x0 = pos[2 * a] * sX + ox, y0 = pos[2 * a + 1] * sY + oy, x1 = pos[2 * b] * sX + ox, y1 = pos[2 * b + 1] * sY + oy, x2 = pos[2 * c] * sX + ox, y2 = pos[2 * c + 1] * sY + oy;
    const det = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0); if (Math.abs(det) < 1e-6) continue;
    const A = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / det, C = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / det;
    const B = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / det, D = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / det;
    const E = x0 - A * u0 - C * v0, F = y0 - B * u0 - D * v0;
    const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3;
    const ex = (x, y) => { const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1; return [x + dx / l * e, y + dy / l * e]; };
    const [p0x, p0y] = ex(x0, y0), [p1x, p1y] = ex(x1, y1), [p2x, p2y] = ex(x2, y2);
    ctx.save(); ctx.beginPath(); ctx.moveTo(p0x, p0y); ctx.lineTo(p1x, p1y); ctx.lineTo(p2x, p2y); ctx.closePath(); ctx.clip();
    ctx.setTransform(A, B, C, D, E, F);
    const bx = Math.floor(Math.min(u0, u1, u2)) - 1, by = Math.floor(Math.min(v0, v1, v2)) - 1;
    const bw = Math.ceil(Math.max(u0, u1, u2)) - bx + 2, bh = Math.ceil(Math.max(v0, v1, v2)) - by + 2;
    ctx.drawImage(img, sx0 + bx, sy0 + by, bw, bh, bx, by, bw, bh);
    ctx.restore();
  }
}

window.Mesh2D={triangulosDe,PLANTILLAS,crearEsqueleto,analizar,adivinarMirada,ajustar,huesos,mallar,calcularPesos,pintarPeso,prepararModelo,resolver,deformar,caminar,dibujarMalla};})();
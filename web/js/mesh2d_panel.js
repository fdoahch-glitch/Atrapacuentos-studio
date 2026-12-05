/* Panel del personaje 2D con malla. GENERADO desde fdoahch-glitch/Creador-de-personajes- (src/mesh2d/panel.js). No editar a mano. */
(function(){"use strict";
const {PLANTILLAS,analizar,ajustar,adivinarMirada,mallar,calcularPesos,triangulosDe,prepararModelo,resolver,deformar,caminar,dibujarMalla}=window.Mesh2D;
/* Panel «Personaje 2D»: tipo → imagen → esqueleto editable → modelo procedural 2D (malla con pesos suaves) → caminar. */

const CAT = { dino: "Dinosaurio", animal: "Animal / criatura" };
const POS = { cuadrupedo: "Cuadrúpedo (4 patas)", bipedo: "Bípedo (2 patas + 2 brazos)" };

function initMesh2D({ root, status = () => {}, onUsar = null }) {
  root.innerHTML = `
  <div class="m2d">
    <div class="m2d-side">
      <h4>1 · ¿Qué personaje?</h4>
      <select id="m2dCat" class="select">${Object.entries(CAT).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
      <select id="m2dPos" class="select">${Object.entries(POS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
      <h4>2 · Imagen (PNG sin fondo)</h4>
      <button class="control" id="m2dImg">＋ Elegir imagen</button><input type="file" id="m2dFile" accept="image/*" hidden>
      <div class="m2d-row"><span>Mira hacia</span><button class="control" id="m2dDer">derecha →</button><button class="control" id="m2dIzq">← izquierda</button></div>
      <div class="m2d-row"><button class="control" id="m2dAbBtn" title="Misma imagen, mismo tamaño y encuadre, pero con la boca abierta">＋ Imagen con boca abierta (opcional)</button><input type="file" id="m2dAbFile" accept="image/*" hidden></div>
      <h4>3 · Esqueleto editable</h4>
      <div class="m2d-note" id="m2dNota">Sube la imagen: el esqueleto se ajusta solo. Arrastra los puntos para corregirlo.</div>
      <div class="m2d-row"><button class="control" id="m2dAdd">＋ Hueso</button><button class="control" id="m2dDel">🗑 Quitar</button><button class="control" id="m2dAuto">↻ Reajustar</button></div>
      <h4>4 · Modelo procedural</h4>
      <select id="m2dDim" class="select"><option value="2d">Modelo procedural 2D (malla con piel suave)</option><option value="3d" disabled>Modelo procedural 3D (próxima etapa)</option></select>
      <button class="primary" id="m2dGen" disabled>⚙ Generar modelo procedural</button>
      <div id="m2dProbar" hidden>
        <div class="m2d-row"><button class="control" id="m2dPlay">⏸ Pausa</button><button class="control" id="m2dEdit">✎ Editar esqueleto</button></div>
        <label class="m2d-row"><span>Velocidad</span><input type="range" id="m2dVel" min=".4" max="2" step=".1" value="1"></label>
        <label class="m2d-row"><span>Largo del paso</span><input type="range" id="m2dPaso" min=".2" max=".8" step=".05" value=".5"></label>
        <label class="m2d-row"><span>Suavidad de piel</span><input type="range" id="m2dSuav" min=".005" max=".08" step=".005" value=".03"></label>
        <label class="m2d-row"><input type="checkbox" id="m2dHue"> Ver huesos</label>
        <label class="m2d-row"><input type="checkbox" id="m2dMal"> Ver malla</label>
        <label class="m2d-row"><input type="checkbox" id="m2dHab"> Hablar (abre la boca)</label>
        <div class="m2d-row"><button class="control" id="m2dJson">⭳ Guardar esqueleto</button></div>
        <button class="primary" id="m2dUsar" hidden>✔ Usar este personaje</button>
      </div>
    </div>
    <div class="m2d-stage"><canvas id="m2dCv" width="960" height="600"></canvas><div class="m2d-vacio" id="m2dVacio">Elige el tipo de personaje y sube una imagen PNG sin fondo.</div></div>
  </div>`;
  const $ = id => root.querySelector("#" + id), cv = $("m2dCv"), g = cv.getContext("2d");
  const S = { abierta: null, tipo: "cuadrupedo", dir: 1, img: null, a: null, juntas: null, sel: -1, modo: "editar", agregando: false, malla: null, pes: null, M: null, t0: 0, pausa: false, raf: 0, arr: null, vel: 1 };
  const post = () => $("m2dPos").value;
  const vista = () => { const a = S.a, W = cv.width, H = cv.height, s = Math.min((W - 40) / a.box.w, (H - 40) / a.box.h); return { s, ox: (W - a.box.w * s) / 2 - a.box.x * s, oy: (H - a.box.h * s) / 2 - a.box.y * s }; };
  const aImg = (x, y) => { const v = vista(); return [(x - v.ox) / v.s, (y - v.oy) / v.s]; };

  function cargarImagen(file) {
    if (!file) return;
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0);
      try {
        S.a = analizar(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); S.img = c;
      } catch (e) { status(e.message); return; }
      S.dir = adivinarMirada(S.a); marcarDir(); reajustar(); $("m2dVacio").hidden = true; $("m2dGen").disabled = false;
      status("Imagen cargada. Revisa el esqueleto y arrastra lo que esté mal."); dibujar();
    };
    img.onerror = () => { URL.revokeObjectURL(url); status("No se pudo abrir la imagen."); };
    img.src = url;
  }
  const marcarDir = () => { $("m2dDer").classList.toggle("selected", S.dir > 0); $("m2dIzq").classList.toggle("selected", S.dir < 0); };
  function reajustar() {
    if (!S.a) return; const r = ajustar(post(), S.a, S.dir); S.juntas = r.juntas; S.sel = -1;
    const pies = r.grupos, esp = post() === "cuadrupedo" ? 2 : 1;
    $("m2dNota").textContent = pies >= esp ? "Esqueleto ajustado a la silueta. Es una propuesta: corrige a mano lo que veas mal (cuello, patas, cola)." : "No pude separar las patas en la silueta: dejé la plantilla centrada. Arrastra las patas a su lugar.";
    S.modo = "editar"; $("m2dProbar").hidden = true; cancelAnimationFrame(S.raf); dibujar();
  }

  function dibujar() {
    if (!S.a) return; const v = vista(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.fillStyle = "#1b2631"; g.fillRect(0, 0, cv.width, cv.height);
    g.globalAlpha = S.modo === "editar" ? .85 : 1; g.drawImage(S.img, 0, 0, S.img.width, S.img.height, v.ox, v.oy, S.img.width * v.s, S.img.height * v.s); g.globalAlpha = 1;
    const J = S.juntas; g.lineWidth = 2.5;
    J.forEach((j, i) => { if (j.p == null) return; const p = J.find(q => q.id === j.p); g.strokeStyle = j.pata?.l === "l" || j.brazo?.l === "l" ? "#ffb347" : "#ff4fd8"; g.beginPath(); g.moveTo(p.x * v.s + v.ox, p.y * v.s + v.oy); g.lineTo(j.x * v.s + v.ox, j.y * v.s + v.oy); g.stroke(); });
    J.forEach((j, i) => { g.fillStyle = i === S.sel ? "#fff" : "#46d7b7"; g.strokeStyle = "#06222a"; g.beginPath(); g.arc(j.x * v.s + v.ox, j.y * v.s + v.oy, i === S.sel ? 8 : 6, 0, 7); g.fill(); g.stroke(); });
    if (S.sel >= 0) { g.fillStyle = "#fff"; g.font = "13px sans-serif"; g.fillText(J[S.sel].n, J[S.sel].x * v.s + v.ox + 12, J[S.sel].y * v.s + v.oy - 10); }
  }
  /* arrastrar / agregar */
  let arr = null;
  cv.addEventListener("pointerdown", e => {
    if (S.modo !== "editar" || !S.a) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height, [ix, iy] = aImg(x, y);
    if (S.agregando && S.sel >= 0) {
      const p = S.juntas[S.sel], n = S.juntas.length; S.juntas.push({ id: "x" + Date.now().toString(36), n: "hueso " + n, p: p.id, x: ix, y: iy }); S.sel = S.juntas.length - 1; S.agregando = false; $("m2dAdd").classList.remove("selected"); dibujar(); return;
    }
    const v = vista(); let mejor = -1, md = 14 / 1;
    S.juntas.forEach((j, i) => { const d = Math.hypot(j.x * v.s + v.ox - x, j.y * v.s + v.oy - y); if (d < md) { md = d; mejor = i; } });
    S.sel = mejor; arr = mejor >= 0 ? true : null; cv.setPointerCapture(e.pointerId); dibujar();
  });
  cv.addEventListener("pointermove", e => {
    if (!arr || S.sel < 0) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height, [ix, iy] = aImg(x, y);
    const j = S.juntas[S.sel], dx = ix - j.x, dy = iy - j.y; j.x = ix; j.y = iy;
    if (e.shiftKey) S.juntas.forEach(q => { let p = q.p; while (p != null) { if (p === j.id) { q.x += dx; q.y += dy; break; } p = S.juntas.find(z => z.id === p)?.p; } });
    dibujar();
  });
  cv.addEventListener("pointerup", () => { arr = null; });

  function generar() {
    if (!S.a || !S.juntas) return;
    const a = S.a, tam = Math.max(a.box.w, a.box.h), paso = Math.max(8, Math.round(tam / 70));
    S.malla = mallar(a.m, a.w, a.h, paso); S.suav = +$("m2dSuav").value;
    S.pes = calcularPesos(S.malla, S.juntas, { tam, suavidad: S.suav }); S.M = prepararModelo(S.juntas); S.selBoca = triangulosDe(S.malla, S.pes, S.juntas, ["cabeza", "bisagra", "mandibula"]);
    S.modo = "probar"; S.pausa = false; $("m2dPlay").textContent = "⏸ Pausa"; $("m2dProbar").hidden = false; S.sel = -1;
    status("Modelo procedural 2D listo: " + S.malla.nv + " vértices, " + (S.malla.tris.length / 3) + " triángulos. El contorno de tu imagen se conserva."); S.t0 = performance.now(); S.t = 0; cancelAnimationFrame(S.raf); loop();
  }
  function escena(t) {
    const a = S.a, W = cv.width, H = cv.height, o = { dir: S.dir, paso: +$("m2dPaso").value, speak: $("m2dHab").checked ? (.5 + .5 * Math.sin(t * 14)) * (.55 + .45 * Math.sin(t * 5.3)) : 0 };
    const est = caminar(S.M, t, o), P = resolver(S.M, est), pos = deformar(S.M, S.malla, S.pes, P);
    const s = Math.min((W - 60) / a.box.w, (H - 100) / a.box.h), sueloY = H - 50;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#8abe78"; g.fillRect(0, 0, W, H); g.fillStyle = "#6ea35c"; g.fillRect(0, sueloY, W, H - sueloY);
    const off = (((t * est.velocidad * s) % 90) + 90) % 90; g.fillStyle = "#4f8a43"; for (let x = -90; x < W + 90; x += 90) g.fillRect(S.dir > 0 ? x - off : x + off, sueloY + 18, 40, 5);
    const ox = (W - a.box.w * s) / 2 - a.box.x * s, oy = sueloY - (a.box.y + a.box.h) * s + 4;
    dibujarMalla(g, S.img, S.malla, pos, { ox, oy, escala: s }); if (S.abierta && o.speak > .3) dibujarMalla(g, S.abierta, S.malla, pos, { ox, oy, escala: s, sel: S.selBoca }); g.setTransform(1, 0, 0, 1, 0, 0);
    if ($("m2dMal").checked) { g.strokeStyle = "#ffffff55"; g.lineWidth = 1; const T = S.malla.tris; g.beginPath(); for (let k = 0; k < T.length; k += 3) { g.moveTo(pos[2 * T[k]] * s + ox, pos[2 * T[k] + 1] * s + oy); g.lineTo(pos[2 * T[k + 1]] * s + ox, pos[2 * T[k + 1] + 1] * s + oy); g.lineTo(pos[2 * T[k + 2]] * s + ox, pos[2 * T[k + 2] + 1] * s + oy); g.closePath(); } g.stroke(); }
    if ($("m2dHue").checked) { g.strokeStyle = "#ff4fd8"; g.lineWidth = 2.5; S.M.hs.forEach(h => { g.beginPath(); g.moveTo(P.X[h.p] * s + ox, P.Y[h.p] * s + oy); g.lineTo(P.X[h.j] * s + ox, P.Y[h.j] * s + oy); g.stroke(); }); }
  }
  function loop(now = performance.now()) {
    if (S.modo !== "probar") return; if (!S.pausa) { S.t += (now - (S.ult || now)) / 1000 * S.vel; } S.ult = now;
    escena(S.t); S.raf = requestAnimationFrame(loop);
  }

  $("m2dImg").onclick = () => $("m2dFile").click(); $("m2dFile").onchange = e => { cargarImagen(e.target.files?.[0]); e.target.value = ""; };
  $("m2dPos").onchange = reajustar; $("m2dCat").onchange = () => { };
  $("m2dDer").onclick = () => { S.dir = 1; marcarDir(); reajustar(); }; $("m2dIzq").onclick = () => { S.dir = -1; marcarDir(); reajustar(); };
  $("m2dAuto").onclick = reajustar;
  $("m2dAdd").onclick = () => { if (S.sel < 0) { status("Primero toca el punto del que saldrá el hueso nuevo."); return; } S.agregando = !S.agregando; $("m2dAdd").classList.toggle("selected", S.agregando); status(S.agregando ? "Toca en la imagen dónde termina el hueso nuevo." : ""); };
  $("m2dDel").onclick = () => { const j = S.juntas?.[S.sel]; if (!j) { status("Toca un punto para quitarlo."); return; } if (j.p == null || S.juntas.some(q => q.p === j.id)) { status("Solo se pueden quitar huesos del final de una cadena."); return; } S.juntas.splice(S.sel, 1); S.sel = -1; dibujar(); };
  $("m2dGen").onclick = generar;
  $("m2dEdit").onclick = () => { S.modo = "editar"; $("m2dProbar").hidden = true; cancelAnimationFrame(S.raf); dibujar(); };
  $("m2dPlay").onclick = () => { S.pausa = !S.pausa; $("m2dPlay").textContent = S.pausa ? "▶ Seguir" : "⏸ Pausa"; };
  $("m2dVel").oninput = e => { S.vel = +e.target.value; };
  let deb = 0; $("m2dSuav").oninput = () => { clearTimeout(deb); deb = setTimeout(() => { if (S.modo === "probar") { const t = S.t; generar(); S.t = t; } }, 250); };
  $("m2dJson").onclick = () => {
    const b = new Blob([JSON.stringify({ formato: "creador-esqueleto-2d", v: 1, tipo: post(), dir: S.dir, caja: S.a.box, juntas: S.juntas }, null, 1)], { type: "application/json" });
    const u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = "esqueleto-2d.json"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
  };
  if (onUsar) { $("m2dUsar").hidden = false; $("m2dUsar").onclick = () => onUsar({ abierta: S.abierta, img: S.img, a: S.a, juntas: S.juntas, dir: S.dir, tipo: post(), suavidad: +$("m2dSuav").value }); }
  $("m2dAbBtn").onclick = () => $("m2dAbFile").click();
  $("m2dAbFile").onchange = e => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; const u = URL.createObjectURL(f), im = new Image();
    im.onload = () => { URL.revokeObjectURL(u); if (S.img && (im.width !== S.img.width || im.height !== S.img.height)) { status("La imagen con la boca abierta debe tener el mismo tamaño que la principal (" + S.img.width + "×" + S.img.height + ")."); return; }
      const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d").drawImage(im, 0, 0); S.abierta = c; status("Imagen con la boca abierta cargada: se usa al hablar."); };
    im.src = u; };
  S.vista = vista; S.dibujar = dibujar; window.__mesh2d = S;
  return { cargarImagen, estado: S };
}

window.Mesh2DPanel={initMesh2D};})();
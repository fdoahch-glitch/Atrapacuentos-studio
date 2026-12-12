/* Taller de piezas: convierte una ilustración en un personaje con partes que se mueven.
   1) subes la imagen  2) dibujas el contorno de cada parte  3) marcas dónde se dobla  4) pruebas el movimiento y lo guardas. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const TAU=Math.PI*2;
const ROLES=[["cuerpo","Cuerpo (tronco)"],["cabeza","Cabeza"],["mandibula","Mandíbula o boca (se abre al hablar)"],["cola","Cola (ondula)"],["cuello","Cuello (se curva)"],["brazo","Brazo (se balancea)"],["saluda","Brazo que saluda"],["pata","Pata o pierna (camina)"],["muslo","Muslo / pata de arriba (con rodilla)"],["canilla","Canilla / pata de abajo"],["colgante","Colgante (pelo, bufanda, flequillo)"],["ala","Ala (aletea)"],["oreja","Oreja"],["ojo","Ojo (parpadea)"],["jinete","Persona o cosa montada"],["otro","Otra parte"]];
const COLS=["#ff6b6b","#4ecdc4","#ffd93d","#a78bfa","#6bcB77","#ff9f43","#54a0ff","#f368e0","#00d2d3","#feca57"];
let T=null,pvRaf=0;
function fresh(){return {img:null,w:0,h:0,k:1,polys:[],cur:[],mode:"idle",draft:null,sel:-1,nombre:"Mi personaje",paso:1,zoom:1,face:1,pvMode:"walk",vel:1,hist:[],fut:[]};}
const PASOS=[[1,"Imagen","subir, quitar fondo, agrandar"],[2,"Partes","cómo se corta el dibujo"],[3,"Ajustar","nombres, giros, delante/detrás"],[4,"Probar y guardar","movimiento y nombre"]];
const CSS=`.tw{max-width:1180px;width:96vw;max-height:95vh;overflow:auto}.tw h2{display:flex;align-items:center;gap:8px;margin:0 0 10px}.tw h2 .sp{flex:1}.tw h2 button{font-size:12px;padding:5px 10px}
.tSteps{display:flex;gap:6px;margin:0 0 10px}.tSteps button{flex:1;display:flex;align-items:center;gap:8px;text-align:left;background:#23264a;border:2px solid transparent;border-radius:10px;padding:7px 10px}
.tSteps button b{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#3a3d63;flex:none}.tSteps button small{display:block;opacity:.6;font-size:11px}
.tSteps button.ok b{background:#2fbf6a;color:#fff}.tSteps button.on{border-color:#7a5cff;background:#2d2f60}.tSteps button.on b{background:#7a5cff;color:#fff}
.tGrid{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px}.tCvW{background:#0e1016;border-radius:10px;padding:6px;overflow:auto;text-align:center;max-height:calc(95vh - 250px);min-height:200px}
.tZoom{display:flex;gap:4px;justify-content:flex-end;margin-top:6px;align-items:center;font-size:12px}.tZoom button{padding:3px 9px;font-size:12px}
.tWay{display:flex;gap:9px;align-items:flex-start;width:100%;text-align:left;background:transparent;border:1px solid #3a3d63;border-radius:10px;padding:8px;margin-bottom:6px}
.tWay big{font-size:20px;line-height:1}.tWay small{display:block;opacity:.7;font-size:11.5px;font-weight:400}.tWay.on{border-color:#7a5cff;background:#2d2f60}
.tTag{background:#2fbf6a;color:#062;font-size:10px;border-radius:6px;padding:1px 5px;margin-left:4px;font-weight:700}
.tPz{border-left:4px solid;padding:5px 6px;margin:4px 0;border-radius:4px;background:#1d2040}.tPz.sel{background:#2d2f55}.tPz .r{display:flex;gap:4px;align-items:center;margin:2px 0}
.tPz input[type=text]{flex:1;min-width:0;background:#12141c;color:#fff;border:1px solid #343a58;border-radius:6px;padding:2px 5px;font-size:12px}.tPz select{flex:1;min-width:0;font-size:11px}.tPz button{padding:2px 7px;font-size:11.5px}
.tNav{display:flex;justify-content:space-between;gap:6px;margin-top:8px}.tModos button{font-size:12px;padding:5px 9px}`;

function abrir(){
  if(!document.getElementById("tallerCss")){const st=document.createElement("style");st.id="tallerCss";st.textContent=CSS;document.head.appendChild(st);}
  const m=$("tallerDlg");m.hidden=false;if(!T)T=fresh();render();
}
function cerrar(){stopPreview();$("tallerDlg").hidden=true;}
/* ---------- deshacer / rehacer ---------- */
function snap(){return {img:T.img,w:T.w,h:T.h,face:T.face,polys:JSON.parse(JSON.stringify(T.polys)),bones:T.sk?JSON.parse(JSON.stringify(T.sk.bones)):null,skFace:T.sk?T.sk.face:1};}
function guardaPaso(){if(!T)return;T.hist.push(snap());if(T.hist.length>60)T.hist.shift();T.fut=[];botHist();}
function botHist(){const d=$("tDes"),r=$("tReh");if(d)d.disabled=!T.hist.length;if(r)r.disabled=!T.fut.length;}
function aplicar(s){T.img=s.img;T.w=s.w;T.h=s.h;T.face=s.face;T.polys=s.polys;
  if(s.bones){if(!T.sk)T.sk=skNuevo();T.sk.bones=s.bones;T.sk.face=s.skFace;if(T.sk.sel&&!T.sk.bones.some(b=>b.id===T.sk.sel))T.sk.sel=null;}else if(T.sk)T.sk.bones=[];
  if(T.sel>=T.polys.length)T.sel=-1;T.def=null;T.cur=[];T.draft=null;if(T.mode!=="sk")T.mode="idle";if(!T.polys.length&&T.paso>2)T.paso=2;render();if(T.mode==="sk")skCalc(true);}
function deshacer(){if(!T||!T.hist.length)return;T.fut.push(snap());aplicar(T.hist.pop());msg("↩ Deshecho.");}
function rehacer(){if(!T||!T.fut.length)return;T.hist.push(snap());aplicar(T.fut.pop());msg("↪ Rehecho.");}
/* escala piezas y huesos cuando la imagen cambia de tamaño */
function escalar(k){const sc=p=>p&&[p[0]*k,p[1]*k];(T.polys||[]).forEach(q=>{q.pts=q.pts.map(sc);q.pv=sc(q.pv);q.tip=sc(q.tip);});
  if(T.sk&&T.sk.bones)T.sk.bones.forEach(b=>{b.pv=sc(b.pv);b.tip=sc(b.tip);b.brush=(b.brush||[]).map(sc);});}
function ponerImg(c){const k=c.width/T.w;T.img=c;T.w=c.width;T.h=c.height;if(Math.abs(k-1)>1e-6)escalar(k);T.def=null;if(T.sk)T.sk.zones=null;}

function irPaso(n){
  if(n>1&&!T.img)return;if(n>2&&!T.polys.length)return;
  if(n!==2&&T.mode!=="idle"){T.mode="idle";T.cur=[];T.draft=null;}
  if(T.mode==="giro")T.mode="idle";
  T.paso=n;render();
}
function render(){
  const m=$("tallerDlg");const P=T.paso;
  const stepBtn=([n,t,s])=>{const ok=(n===1&&T.img)||(n===2&&T.polys.length)||(n===3&&T.vio3)||false;const dis=(n>1&&!T.img)||(n>2&&!T.polys.length);
    return `<button data-paso="${n}" class="${P===n?"on":""} ${ok&&P!==n?"ok":""}" ${dis?"disabled":""}><b>${ok&&P!==n?"✓":n}</b><span>${t}<small>${s}</small></span></button>`;};
  m.innerHTML=`<div class="mbox tw"><h2>✂️ Taller de piezas <span class="sp"></span><button id="tDes" ${T.hist.length?"":"disabled"} title="Ctrl+Z">↩ Deshacer</button><button id="tReh" ${T.fut.length?"":"disabled"} title="Ctrl+Y">↪ Rehacer</button><button id="tExit">✕ Cerrar</button></h2>
  <div class="tSteps">${PASOS.map(stepBtn).join("")}</div>
  <div class="tGrid">
   <div><div id="tMsg" style="min-height:34px;background:#232740;border-radius:9px;padding:8px 10px;margin-bottom:8px;font-size:12.5px"></div>
    <div class="tCvW" id="tCvW"><canvas id="tCv" style="cursor:crosshair;background:repeating-conic-gradient(#2a2f45 0% 25%,#232740 0% 50%) 0 0/20px 20px;border-radius:6px"></canvas></div>
    <div class="tZoom"><span style="opacity:.6;margin-right:auto">Consejo: usa un PNG con fondo transparente. Ctrl + rueda del mouse = zoom.</span><button id="tZm" ${T.img?"":"disabled"}>－</button><button id="tZ1" ${T.img?"":"disabled"} title="Ver todo">${Math.round(T.zoom*100)}%</button><button id="tZp" ${T.img?"":"disabled"}>＋</button></div></div>
   <div><div id="tPanel"></div>
    <div class="card"><h4>▶ ${P===4?"Probar":"Vista previa"}</h4><canvas id="tPv" width="300" height="220" style="width:${P===4?"100%":"62%"};background:#cfe9f7;border-radius:8px;display:block;margin:0 auto"></canvas>
     ${P===4?`<div class="btns tModos" style="margin-top:6px"><button id="tWalk">🚶 Caminar</button><button id="tTalk">🗣 Hablar</button><button id="tJump">🦘 Saltar</button><button id="tIdle">😌 Quieto</button></div>
     <div style="font-size:12px;margin-top:6px">Velocidad <input id="tVel" type="range" min="0.25" max="2" step="0.05" value="${T.vel}" style="vertical-align:middle;width:150px"> <span id="tVelN">${T.vel.toFixed(2)}×</span></div>`:""}</div>
    <div class="tNav">${P>1?`<button id="tPrev">← ${PASOS[P-2][1]}</button>`:"<span></span>"}${P<4?`<button id="tNext" class="pri" ${(P===1&&!T.img)||(P>=2&&!T.polys.length)?"disabled":""}>${PASOS[P][1]} →</button>`:""}</div></div></div></div>`;
  m.querySelectorAll("[data-paso]").forEach(b=>b.onclick=()=>irPaso(+b.dataset.paso));
  $("tExit").onclick=cerrar;$("tDes").onclick=deshacer;$("tReh").onclick=rehacer;
  if($("tPrev"))$("tPrev").onclick=()=>irPaso(P-1);
  if($("tNext"))$("tNext").onclick=()=>{if(P===2&&T.mode==="sk"&&T.sk&&T.sk.bones.length&&!T.polys.length){skCrear();return;}irPaso(P+1);};
  $("tZm").onclick=()=>zoomA(T.zoom/1.25);$("tZp").onclick=()=>zoomA(T.zoom*1.25);$("tZ1").onclick=()=>zoomA(1);
  if(P===4){$("tWalk").onclick=()=>{T.pvMode="walk";mark();};$("tTalk").onclick=()=>{T.pvMode="talk";mark();};$("tJump").onclick=()=>{T.pvMode="jump";mark();};$("tIdle").onclick=()=>{T.pvMode="idle";mark();};
    $("tVel").oninput=e=>{T.vel=+e.target.value;$("tVelN").textContent=T.vel.toFixed(2)+"×";};mark();}
  if(P===3)T.vio3=true;
  panel();setupCv();
  if(T.mode==="pivot")msg("Ahora haz clic <b>donde se dobla</b> esta pieza (por ejemplo el hombro, la cadera o la bisagra de la mandíbula).");
  else if(T.mode==="form")formUI();
  else if(T.mode==="sk")skMsg();
  else if(T.mode==="draw")msg("Haz clic alrededor de la parte que quieres mover. Ciérralo con «Cerrar contorno», Enter, o haciendo clic en el primer punto.");
  else if(T.mode==="giro")msg("🎯 Haz clic en el dibujo <b>donde se dobla</b> «"+esc((T.polys[T.sel]||{}).name||"la pieza")+"». <span style='opacity:.7'>(Esc para cancelar)</span>");
  else msg(msgPaso());
  paint();startPreview();
}
function msgPaso(){
  if(T.paso===1)return T.img?"Imagen lista ("+T.w+"×"+T.h+" px). Si tiene fondo, quítalo. Luego pulsa <b>Partes →</b>.":"Empieza subiendo la imagen de tu personaje con <b>🖼 Elegir imagen</b>.";
  if(T.paso===2)return T.polys.length?"Ya tienes "+T.polys.length+" piezas. Puedes agregar más o seguir a <b>Ajustar →</b>.":"Elige a la derecha <b>cómo</b> quieres sacar las partes. Lo más fácil es <b>🦴 Automático</b>.";
  if(T.paso===3)return "Revisa cada pieza: nombre, qué tipo es, si va delante o detrás, y con <b>🎯 Giro</b> marca otra vez dónde se dobla. Toca una pieza para verla resaltada.";
  return "Míralo moverse. Si te gusta, ponle nombre y guárdalo.";
}
function panel(){
  const c=$("tPanel"),P=T.paso;
  if(P===1){const fondo=T.img&&window.IA&&IA.tieneAlfa&&!IA.tieneAlfa(T.img),iaOk=!!(window.IA&&IA.ok&&IA.ok());
    c.innerHTML=`<div class="card"><h4>🖼 Tu imagen</h4><div class="btns" style="flex-direction:column;align-items:stretch">
      <button id="tImg" class="pri">🖼 ${T.img?"Cambiar imagen":"Elegir imagen"}</button>
      <button id="tFondo" ${T.img&&iaOk?"":"disabled"} title="${iaOk?"Quita el fondo con IA (tarda unos segundos)":"Primero descarga el módulo en 🧠 Módulos de IA"}">🪄 Quitar fondo (IA)</button>
      <button id="tUp" ${T.img?"":"disabled"} title="Hace la imagen más grande con bordes más nítidos (mejora clásica, sin IA ni descargas)">🔎 Agrandar imagen ×2</button></div>
      ${fondo?`<div style="font-size:12px;margin-top:6px;color:#ffd93d">⚠ Tu imagen tiene fondo. Quitarlo ayuda a que el esqueleto y los recortes salgan bien.${iaOk?"":` <a href="#" id="tModIA" style="color:#4ecdc4">Abrir Módulos de IA</a>`}</div>`:""}
      <div style="font-size:12px;margin-top:10px">Tu personaje mira hacia: <button data-f2="1" class="${T.face===1?"on":""}">derecha →</button> <button data-f2="-1" class="${T.face===-1?"on":""}">← izquierda</button></div></div>`;
    $("tImg").onclick=pick;
    $("tUp").onclick=()=>{const c2=Detecta.agrandar(T.img,2,4096);if(!c2){msg("Esta imagen ya es muy grande (más de 4096 px). No hace falta agrandarla.");return;}
      const w0=T.w,h0=T.h;guardaPaso();ponerImg(c2);render();msg("🔎 Listo: de "+w0+"×"+h0+" a "+c2.width+"×"+c2.height+" píxeles. (Es una mejora clásica de nitidez, no una IA: no inventa detalles nuevos.)");};
    $("tFondo").onclick=quitarFondo;
    const mi=$("tModIA");if(mi)mi.onclick=e=>{e.preventDefault();window.ModulosIA&&ModulosIA.abrir();};
    c.querySelectorAll("[data-f2]").forEach(b=>b.onclick=()=>{guardaPaso();T.face=+b.dataset.f2;if(T.sk)T.sk.face=T.face;T.def=null;render();});
  }else if(P===2){const M=T.mode;
    c.innerHTML=`<div class="card"><h4>¿Cómo quieres sacar las partes?</h4>
      <button id="tAuto" class="tWay ${M==="sk"?"on":""}"><big>🦴</big><span><b>Automático</b><span class="tTag">recomendado</span><small>El programa pone los huesos solo y corta siguiendo el borde.</small></span></button>
      <button id="tClic" class="tWay ${M==="clic"?"on":""}" title="Haces clic sobre una parte del dibujo y el programa la recorta por ti"><big>👆</big><span><b>Con un clic</b><small>Tocas una parte (sombrero, brazo) y se recorta sola.</small></span></button>
      <button id="tNew" class="tWay ${M==="draw"||M==="form"||M==="pivot"?"on":""}"><big>✂</big><span><b>A mano</b><small>Dibujas el contorno punto por punto.</small></span></button></div>
      <div class="card" id="tSkCard" hidden></div><div id="tCtx"></div>
      ${T.polys.length&&M!=="sk"?`<div style="font-size:12px;opacity:.8;margin:4px 2px">🧩 Piezas hechas: <b>${T.polys.length}</b>. Lo que no recortes queda como <b>cuerpo</b>.</div>`:""}`;
    $("tAuto").onclick=()=>skStart();
    $("tNew").onclick=()=>{T.mode="draw";T.cur=[];render();};
    $("tClic").onclick=()=>{T.mode="clic";T.cur=[];render();};
    const x=$("tCtx");
    if(M==="draw"){x.innerHTML=`<div class="card"><h4>✂ A mano</h4><div class="btns"><button id="tClose" ${T.cur.length>2?"":"disabled"} class="pri">✔ Cerrar contorno</button><button id="tUndo" ${T.cur.length?"":"disabled"}>↩ Quitar punto</button><button id="tCanc">Cancelar</button></div></div>`;
      $("tClose").onclick=closePoly;$("tUndo").onclick=()=>{T.cur.pop();render();};$("tCanc").onclick=()=>{T.mode="idle";T.cur=[];render();};}
    else if(M==="clic"){x.innerHTML=`<div class="card"><h4>👆 Con un clic</h4><div style="font-size:12px">Haz <b>clic sobre la parte</b> que quieres separar. Si recorta de más o de menos, cambia la sensibilidad y vuelve a hacer clic.</div>
      <div style="margin-top:6px;font-size:12px">Sensibilidad: <input id="tTol" type="range" min="10" max="90" value="${T.tol||38}" style="vertical-align:middle"><br><span style="opacity:.7">(menos = recorta solo colores casi iguales)</span></div><div class="btns" style="margin-top:6px"><button id="tCanc">Terminar</button></div></div>`;
      $("tTol").oninput=e=>{T.tol=+e.target.value;};$("tCanc").onclick=()=>{T.mode="idle";render();};}
    skUI();
  }else if(P===3){
    c.innerHTML=`<div class="card"><h4>🧩 Ajustar piezas</h4><div id="tList" style="max-height:calc(95vh - 450px);min-height:120px;overflow:auto"></div>
      <div class="sub" style="font-size:11px;opacity:.65">Lo que no recortes queda como <b>cuerpo</b> (la pieza que no se dobla). Los cambios se ven al instante en la vista previa.</div>
      <div class="btns" style="margin-top:6px">${T.sk&&T.sk.bones.length?`<button id="tVolverSk">🦴 Volver a editar el esqueleto</button>`:""}<button id="tMas">➕ Agregar otra pieza</button></div></div>`;
    list();
    if($("tVolverSk"))$("tVolverSk").onclick=()=>{T.paso=2;skStart();};
    $("tMas").onclick=()=>{T.paso=2;T.mode="idle";render();};
  }else{const acts=((window.Studio&&Studio.serie&&Studio.serie.proj().actores)||[]);
    c.innerHTML=`<div class="card"><h4>💾 Guardar</h4><label style="font-size:12px">Nombre</label><input id="tNom" type="text" value="${esc(T.nombre)}" style="width:100%;margin-bottom:6px">
      <label style="font-size:12px">Guardar como</label><select id="tVista" style="width:100%;margin-bottom:6px" title="Si tienes un dibujo del mismo personaje de lado, guárdalo como su vista de perfil: se usa solo cuando camina."><option value="">Personaje nuevo</option>${acts.map(a=>`<option value="${esc(a.id)}" ${T.vistaDe===a.id?"selected":""}>Vista de lado (mira a la derecha) de: ${esc(a.n||a.id)}</option>`).join("")}</select>
      <button id="tSave" class="go" style="width:100%" ${T.polys.length?"":"disabled"}></button></div>`;
    const lbl=()=>{const a=acts.find(x=>x.id===T.vistaDe);$("tSave").textContent=a?"🔁 Usar como vista de lado de «"+(a.n||a.id)+"»":"💾 Guardar como personaje nuevo";};
    $("tVista").onchange=e=>{T.vistaDe=e.target.value||null;lbl();};lbl();
    $("tNom").onchange=e=>{T.nombre=e.target.value||"Mi personaje";};$("tSave").onclick=guardar;
  }
}
function quitarFondo(){
  if(!T.img||!(window.IA&&IA.ok()))return;const w0=document.createElement("div");w0.style.cssText="position:fixed;inset:0;display:grid;place-items:center;background:#000a;color:#fff;font:600 18px sans-serif;z-index:99999";w0.textContent="Quitando el fondo…";document.body.appendChild(w0);
  IA.quitarFondo(T.img,t=>w0.textContent=t).then(c=>{guardaPaso();ponerImg(c);render();msg("🪄 Fondo quitado. Si no te gusta, pulsa ↩ Deshacer.");}).catch(e=>msg("😕 No pude quitar el fondo: "+esc(e.message))).finally(()=>w0.remove());
}
function zoomA(z){T.zoom=Math.max(.25,Math.min(6,z));const b=$("tZ1");if(b)b.textContent=Math.round(T.zoom*100)+"%";setupCv();paint();}
function mark(){const ids={walk:"tWalk",talk:"tTalk",jump:"tJump",idle:"tIdle"};for(const k in ids){const e=$(ids[k]);if(e)e.classList.toggle("on",(T.pvMode||"walk")===k);}}
function msg(h){const e=$("tMsg");if(e)e.innerHTML=h;}
function pick(){
  const f=$("fUp");f.accept="image/*";f.multiple=false;
  f.onchange=()=>{const file=f.files[0];if(!file)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{
    const MAXD=1400,k=Math.min(1,MAXD/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);
    const keep=T&&T.img?T:null;T=fresh();if(keep){T.pvMode=keep.pvMode;T.vel=keep.vel;}T.img=c;T.w=c.width;T.h=c.height;T.nombre=file.name.replace(/\.[^.]+$/,"").slice(0,24)||"Mi personaje";render();};im.src=r.result;};r.readAsDataURL(file);f.value="";};f.click();
}
function setupCv(){
  const cv=$("tCv");if(!cv)return;if(!T.img){cv.width=640;cv.height=360;const g=cv.getContext("2d");g.fillStyle="#9aa";g.font="16px sans-serif";g.textAlign="center";g.fillText("Aquí aparecerá tu imagen",320,180);return;}
  const W=$("tCvW"),maxW=Math.max(240,(W&&W.clientWidth?W.clientWidth:Math.min(760,window.innerWidth-420))-14),maxH=Math.max(260,window.innerHeight-300);
  T.k=Math.min(maxW/T.w,maxH/T.h,1.2)*(T.zoom||1);
  cv.width=Math.round(T.w*T.k);cv.height=Math.round(T.h*T.k);
  cv.onwheel=e=>{if(!e.ctrlKey)return;e.preventDefault();zoomA(T.zoom*(e.deltaY<0?1.15:1/1.15));};
  cv.onclick=e=>{
    const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*T.w,y=(e.clientY-r.top)/r.height*T.h;
    if(T.mode==="draw"){
      if(T.cur.length>2&&Math.hypot(x-T.cur[0][0],y-T.cur[0][1])*T.k<12){closePoly();return;}
      T.cur.push([x,y]);if($("tClose"))$("tClose").disabled=T.cur.length<3;if($("tUndo"))$("tUndo").disabled=false;paint();
    }else if(T.mode==="clic"){
      const R=Detecta.recorteClic(T.img,x,y,T.tol||38);
      if(!R.polys.length||R.polys[0].length<3){msg("😕 Ahí no hay dibujo (o es fondo transparente). Prueba en otro punto.");return;}
      if(R.area>.8){msg("⚠ Eso recortó casi todo el dibujo. Baja la sensibilidad o haz clic en una parte de otro color.");return;}
      T.draft={pts:R.polys[0],role:"otro",name:"",quitar:true,atras:false,pv:null};T.mode="form";render();
    }else if(T.mode==="pivot"){T.draft.pv=[x,y];finishPiece();}
    else if(T.mode==="giro"){const p=T.polys[T.sel];if(p){guardaPaso();p.pv=[x,y];T.def=null;}T.mode="idle";render();if(p)msg("🎯 Listo: «"+esc(p.name||"pieza")+"» ahora se dobla en el punto nuevo.");}
    else if(T.paso===3){let hit=-1;for(let i=T.polys.length-1;i>=0;i--)if(dentro(T.polys[i].pts,x,y)){hit=i;break;}if(hit!==T.sel){T.sel=hit;list();paint();}}
  };
  cv.oncontextmenu=e=>{e.preventDefault();if(T.mode==="draw")closePoly();};
  skPointer(cv);
}
function dentro(pts,x,y){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
window.addEventListener("keydown",e=>{if($("tallerDlg").hidden||!T)return;if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if((e.ctrlKey||e.metaKey)&&(e.key==="z"||e.key==="Z")){e.preventDefault();if(e.shiftKey)rehacer();else deshacer();return;}
  if((e.ctrlKey||e.metaKey)&&(e.key==="y"||e.key==="Y")){e.preventDefault();rehacer();return;}
  if(e.key==="Enter"&&T.mode==="draw")closePoly();else if(e.key==="Escape"&&T.mode!=="idle"){T.mode="idle";T.cur=[];T.draft=null;render();}else if(e.key==="Backspace"&&T.mode==="draw"){T.cur.pop();render();}});
/* ---------- esqueleto automático: huesos + corte que sigue el borde del dibujo ---------- */
const BCOL=["#ff6b6b","#4ecdc4","#ffd93d","#a78bfa","#6bcB77","#ff9f43","#54a0ff","#f368e0","#00d2d3","#feca57","#ee5a6f","#1dd1a1"];
function skNuevo(){return {bones:[],sel:null,tool:"move",face:T?T.face||1:1,pend:null,zones:null,L:null,role:"otro"};}
function skStart(tpl){
  if(!T.img)return;
  T.mode="sk";T.paso=2;T.sk=T.sk||skNuevo();
  if(tpl){guardaPaso();const r=RigAuto.plantilla(tpl,T.img);T.sk.bones=r.bones;T.sk.face=r.face;T.face=r.face;T.sk.sel=r.bones[0]?r.bones[0].id:null;}
  render();skCalc();
}
function skBone(id){return T.sk.bones.find(b=>b.id===id);}
let skTmr=0;
function skCalc(now){
  clearTimeout(skTmr);const go=()=>{if(!T||T.mode!=="sk")return;const B=T.sk.bones;if(!B.length){T.sk.zones=null;paint();return;}
    const L=RigAuto.labels(T.img,B,{});T.sk.L=L;T.sk.zones=RigAuto.paintZones(L,B.map((_,i)=>BCOL[i%BCOL.length]),120);paint();};
  if(now)go();else skTmr=setTimeout(go,160);
}
function skUI(){
  const c=$("tSkCard");if(!c)return;if(T.mode!=="sk"){c.hidden=true;return;}c.hidden=false;const S=T.sk,B=S.bones;
  c.innerHTML=`<h4>🦴 Esqueleto automático</h4>
   <div style="font-size:12px;margin-bottom:4px"><b>1.</b> ¿Qué es tu dibujo?</div>
   <div class="btns" style="margin-bottom:6px;align-items:center"><button data-deta="1" class="pri" title="Para dinosaurios y animales dibujados de lado: cabeza, mandíbula, cola y patas">🦖 Animal de lado</button><select id="skTipoA" title="Tipo de animal"><option value="">Automático</option><option value="bipedo">Bípedo (T. rex, gallina)</option><option value="cuadrupedo">Cuadrúpedo (oso, perro)</option></select></div>
   <div class="btns" style="margin-bottom:6px"><button data-det="1" class="pri" title="Mira la silueta de tu dibujo y coloca los huesos solos">🧍 Persona u otra figura</button></div>
   <details style="margin-bottom:6px;font-size:12px"><summary style="cursor:pointer;opacity:.8">Empezar con huesos de plantilla (sin detectar)</summary><div class="btns" style="margin-top:4px"><button data-tp="humano">🧍 Persona</button><button data-tp="dino">🦖 Animal de lado</button><button data-tp="vacio">⬜ Vacío</button></div></details>
   <div id="skDet" style="font-size:11.5px;margin-bottom:6px"></div>
   <div style="font-size:12px;margin:6px 0 4px"><b>2.</b> Corrige si hace falta:</div>
   <div class="btns" style="margin-bottom:6px"><button data-tl="move" class="${S.tool==="move"?"on":""}">✋ Mover puntos</button><button data-tl="add" class="${S.tool==="add"?"on":""}">➕ Hueso nuevo</button><button data-tl="brush" class="${S.tool==="brush"?"on":""}">🖌 Reforzar zona</button></div>
   <div style="font-size:12px;margin:4px 0">Mira hacia: <button data-f="1" class="${S.face===1?"on":""}">derecha →</button><button data-f="-1" class="${S.face===-1?"on":""}">← izquierda</button></div>
   <div id="skList" style="max-height:200px;overflow:auto"></div>
   <div class="btns" style="margin-top:8px"><button id="skGo" class="pri" ${B.length>=1?"":"disabled"}>✨ Crear las piezas y seguir →</button><button id="skX">Cancelar</button></div>
   <div class="sub" style="font-size:11px;opacity:.7;margin-top:6px">Los colores muestran cómo se va a cortar. Mueve los puntos blancos (articulación) y los rombos (punta del hueso). Con 🖌 pintas encima de lo que debe moverse con ese hueso.</div>`;
  c.querySelectorAll("[data-det]").forEach(b=>b.onclick=()=>{const r=Detecta.detectar(T.img);const d=$("skDet");
    if(!r.ok){d.innerHTML="⚠ "+r.nota;return;}
    guardaPaso();S.bones=r.bones;S.face=r.face;T.face=r.face;S.sel=r.bones[0].id;S.det=r;skUI();skCalc();skMsg();});
  c.querySelectorAll("[data-deta]").forEach(b=>b.onclick=()=>{const t=$("skTipoA").value;const r=Detecta.detectarAnimal(T.img,t?{tipo:t}:{});const d=$("skDet");
    if(!r.ok){d.innerHTML="⚠ "+(r.nota||"No pude ver el animal.");return;}
    guardaPaso();S.bones=r.bones;S.face=r.face;T.face=r.face;S.sel=r.bones[0].id;S.det=r;skUI();skCalc();skMsg();});
  if(S.det&&$("skDet"))$("skDet").innerHTML=`<b>Detecté:</b> ${S.det.hitos.map(h=>h.nombre).join(", ")}.<br>Seguridad: <b>${Math.round(S.det.conf*100)}%</b>. ${S.det.notas.map(esc).join(" ")}<br><span style="opacity:.7">Si algo quedó mal, arrastra los puntos: todo es corregible.</span>`;
  c.querySelectorAll("[data-tp]").forEach(b=>b.onclick=()=>{S.bones=[];skStart(b.dataset.tp);});
  c.querySelectorAll("[data-tl]").forEach(b=>b.onclick=()=>{S.tool=b.dataset.tl;S.pend=null;skUI();skMsg();paint();});
  c.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{guardaPaso();S.face=+b.dataset.f;T.face=S.face;skUI();});
  const L=c.querySelector("#skList");
  B.forEach((b,i)=>{const d=document.createElement("div");d.style.cssText="border-left:4px solid "+BCOL[i%BCOL.length]+";padding:3px 4px 3px 6px;margin:3px 0;background:"+(S.sel===b.id?"#2d2f55":"transparent");
    d.innerHTML=`<div style="display:flex;gap:4px;align-items:center"><input data-n value="${esc(b.name)}" style="flex:1;min-width:0;background:#12141c;color:#fff;border:1px solid #343a58;border-radius:6px;padding:2px 5px;font-size:12px"><button data-x style="padding:1px 6px" class="danger">✕</button></div>
     <div style="display:flex;gap:4px;margin-top:3px;align-items:center;font-size:11px"><select data-r style="flex:1;min-width:0">${ROLES.map(([v,l])=>`<option value="${v}" ${b.role===v?"selected":""}>${l.split(" (")[0]}</option>`).join("")}</select>
     <select data-p style="flex:1;min-width:0"><option value="">sin padre</option>${B.filter(q=>q.id!==b.id).map(q=>`<option value="${q.id}" ${b.parent===q.id?"selected":""}>sigue a ${esc(q.name)}</option>`).join("")}</select></div>
     <label style="font-size:11px"><input type="checkbox" data-a ${b.atras?"checked":""}> va detrás del cuerpo</label>${b.brush&&b.brush.length?` <button data-cb style="font-size:10px;padding:0 5px">borrar pinceladas</button>`:""}`;
    d.onclick=e=>{if(e.target.tagName==="INPUT"||e.target.tagName==="SELECT"||e.target.tagName==="BUTTON")return;S.sel=b.id;skUI();paint();};
    d.querySelector("[data-n]").onchange=e=>{b.name=e.target.value||b.name;};
    d.querySelector("[data-x]").onclick=()=>{guardaPaso();S.bones=B.filter(q=>q.id!==b.id);B.forEach(q=>{if(q.parent===b.id)q.parent=null;});if(S.sel===b.id)S.sel=null;skUI();skCalc();};
    d.querySelector("[data-r]").onchange=e=>{guardaPaso();b.role=e.target.value;};
    d.querySelector("[data-p]").onchange=e=>{guardaPaso();b.parent=e.target.value||null;};
    d.querySelector("[data-a]").onchange=e=>{guardaPaso();b.atras=e.target.checked;};
    const cb=d.querySelector("[data-cb]");if(cb)cb.onclick=()=>{guardaPaso();b.brush=[];skUI();skCalc();};
    d.onfocusin=()=>{S.sel=b.id;};
    L.appendChild(d);});
  $("skGo").onclick=skCrear;$("skX").onclick=()=>{T.mode="idle";render();};
}
function skMsg(){
  const S=T.sk;let m="";
  if(S.tool==="move")m="Arrastra los <b>puntos blancos</b> (donde se dobla) y los <b>rombos</b> (hasta dónde llega el hueso). Verás los colores cambiar.";
  else if(S.tool==="add")m=S.pend?"Ahora haz clic en la <b>punta</b> del hueso (por ejemplo la mano, el pie o la punta de la cola).":"Haz clic donde <b>se dobla</b> la parte nueva (hombro, cadera, cuello…). Elige su tipo en la lista.";
  else m="Pinta con el mouse sobre lo que debe moverse con el hueso <b>seleccionado</b> ("+((skBone(S.sel)||{}).name||"elige uno en la lista")+").";
  msg("🦴 "+m);
}
function skPaint(g,k){
  const S=T.sk;if(S.zones){g.save();g.globalAlpha=1;g.drawImage(S.zones,0,0,g.canvas.width,g.canvas.height);g.restore();}
  S.bones.forEach((b,i)=>{const col=BCOL[i%BCOL.length],on=S.sel===b.id;
    if(b.brush&&b.brush.length){g.fillStyle=col+"aa";for(const q of b.brush){g.beginPath();g.arc(q[0]*k,q[1]*k,3,0,TAU);g.fill();}}
    g.lineWidth=on?5:3;g.strokeStyle="#000";g.beginPath();g.moveTo(b.pv[0]*k,b.pv[1]*k);g.lineTo(b.tip[0]*k,b.tip[1]*k);g.stroke();
    g.lineWidth=on?3:1.6;g.strokeStyle=col;g.stroke();
    g.fillStyle="#fff";g.strokeStyle="#000";g.lineWidth=2;g.beginPath();g.arc(b.pv[0]*k,b.pv[1]*k,on?8:6,0,TAU);g.fill();g.stroke();
    g.fillStyle=col;g.beginPath();const tx=b.tip[0]*k,ty=b.tip[1]*k,r=on?8:6;g.moveTo(tx,ty-r);g.lineTo(tx+r,ty);g.lineTo(tx,ty+r);g.lineTo(tx-r,ty);g.closePath();g.fill();g.stroke();
    if(on){g.fillStyle="#000a";g.font="bold 11px sans-serif";g.fillText(b.name,b.pv[0]*k+10,b.pv[1]*k-10);}});
  if(S.pend){g.fillStyle="#fff";g.beginPath();g.arc(S.pend[0]*k,S.pend[1]*k,7,0,TAU);g.fill();}
}
window.skPaint=skPaint;
function skPointer(cv){
  let drag=null;const P=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/r.width*T.w,(e.clientY-r.top)/r.height*T.h];};
  cv.onpointerdown=e=>{if(T.mode!=="sk")return;const S=T.sk,p=P(e),k=T.k,near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])*k<14;
    if(S.tool==="add"){if(!S.pend){S.pend=p;skMsg();paint();}else{const id="b"+Date.now().toString(36)+Math.floor(Math.random()*99);
        const role=(S.newRole||"otro");guardaPaso();S.bones.push({id,name:role+"_"+(S.bones.length+1),role,pv:S.pend,tip:p,parent:S.sel||null,atras:false,brush:[]});S.sel=id;S.pend=null;skUI();skMsg();skCalc();}return;}
    if(S.tool==="brush"){const b=skBone(S.sel);if(!b)return;guardaPaso();cv.setPointerCapture(e.pointerId);drag={m:"b",b};b.brush=b.brush||[];b.brush.push(p);paint();return;}
    for(const b of S.bones){if(near(b.pv,p)){guardaPaso();S.sel=b.id;drag={m:"pv",b};cv.setPointerCapture(e.pointerId);skUI();paint();return;}if(near(b.tip,p)){guardaPaso();S.sel=b.id;drag={m:"tip",b};cv.setPointerCapture(e.pointerId);skUI();paint();return;}}
    let best=null,bd=1e9;for(const b of S.bones){const dx=b.tip[0]-b.pv[0],dy=b.tip[1]-b.pv[1],L2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((p[0]-b.pv[0])*dx+(p[1]-b.pv[1])*dy)/L2)),d=Math.hypot(p[0]-(b.pv[0]+dx*t),p[1]-(b.pv[1]+dy*t));if(d<bd){bd=d;best=b;}}
    if(best&&bd*k<14){S.sel=best.id;skUI();paint();}};
  cv.onpointermove=e=>{if(!drag)return;const p=P(e),S=T.sk,b=drag.b;
    if(drag.m==="pv"){const d=[p[0]-b.pv[0],p[1]-b.pv[1]];b.pv=p;if(b.parent){const par=skBone(b.parent);if(par&&par.role==="muslo")par.tip=[p[0],p[1]];}}
    else if(drag.m==="tip"){b.tip=p;S.bones.forEach(q=>{if(q.parent===b.id&&q.role==="canilla")q.pv=[p[0],p[1]];});}
    else if(drag.m==="b"){const l=b.brush[b.brush.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])*T.k>3)b.brush.push(p);}
    paint();skCalc();};
  cv.onpointerup=cv.onpointercancel=()=>{if(drag){const was=drag.m;drag=null;if(was==="b")skUI();skCalc(true);}};
}
function skCrear(){
  const S=T.sk,B=S.bones;if(!B.length)return;msg("⏳ Cortando siguiendo los bordes…");
  setTimeout(()=>{
    guardaPaso();const R=RigAuto.segment(T.img,B,{});T.polys=[];T.face=S.face;
    B.forEach((b,i)=>{(R.polys[i]||[]).forEach((pts,k)=>{if(pts.length<3)return;
      T.polys.push({pts,role:b.role,name:b.name+(k?"_"+k:""),quitar:b.role!=="cuerpo",atras:!!b.atras,pv:[b.pv[0],b.pv[1]],tip:[b.tip[0],b.tip[1]],bone:b.id,parentBone:b.parent,main:k===0});});});
    T.def=null;T.sel=-1;T.mode="idle";T.paso=3;render();
    msg("✨ Listo: "+T.polys.length+" piezas. Míralas en la vista previa. Aquí puedes corregir cada una; si algo no mueve bien, usa «🦴 Volver a editar el esqueleto».");
  },30);
}

function closePoly(){
  if(T.cur.length<3)return;T.draft={pts:T.cur.slice(),role:"otro",name:"",quitar:true,atras:false,pv:null};T.cur=[];T.mode="form";render();
}
function formUI(){
  const d=T.draft,n=T.polys.length+1;
  const e=$("tMsg");e.innerHTML=`<b>¿Qué parte es?</b> <select id="fRole">${ROLES.map(([v,l])=>`<option value="${v}" ${d.role===v?"selected":""}>${l}</option>`).join("")}</select>
   <label style="margin-left:8px"><input type="checkbox" id="fQ" ${d.quitar?"checked":""}> Quitarla del cuerpo</label>
   <label style="margin-left:8px"><input type="checkbox" id="fA" ${d.atras?"checked":""}> Va detrás del cuerpo</label>
   <button id="fOk" class="pri" style="margin-left:8px">Siguiente: dónde se dobla →</button>`;
  $("fRole").onchange=ev=>{d.role=ev.target.value;};$("fQ").onchange=ev=>{d.quitar=ev.target.checked;};$("fA").onchange=ev=>{d.atras=ev.target.checked;};
  $("fOk").onclick=()=>{d.name=(ROLES.find(r=>r[0]===d.role)||[0,"pieza"])[1].split(" ")[0].toLowerCase()+"_"+n;T.mode="pivot";render();};
}
function finishPiece(){
  guardaPaso();T.polys.push(T.draft);T.def=null;T.sel=T.polys.length-1;T.draft=null;T.mode="idle";render();
  msg("✔ Pieza «"+esc(T.polys[T.sel].name)+"» lista. Recorta otra o pasa a <b>Ajustar →</b>.");
}
/* lista de piezas del paso 3: todo se puede cambiar sin volver a recortar */
function list(){
  const L=$("tList");if(!L)return;L.innerHTML="";
  T.polys.forEach((p,i)=>{const d=document.createElement("div");d.className="tPz"+(T.sel===i?" sel":"");d.style.borderLeftColor=COLS[i%COLS.length];
    d.innerHTML=`<div class="r"><input type="text" data-n value="${esc(p.name||((ROLES.find(r=>r[0]===p.role)||[0,"pieza"])[1].split(" ")[0].toLowerCase()+"_"+(i+1)))}" title="Nombre de la pieza"><button data-a="u" title="Más atrás en la lista">↑</button><button data-a="d" title="Más adelante en la lista">↓</button><button data-a="x" class="danger" title="Borrar pieza">✖</button></div>
     <div class="r"><select data-r title="Qué parte es (decide cómo se mueve)">${ROLES.map(([v,l])=>`<option value="${v}" ${p.role===v?"selected":""}>${l.split(" (")[0]}</option>`).join("")}</select><select data-o title="Delante o detrás del cuerpo"><option value="0" ${p.atras?"":"selected"}>delante</option><option value="1" ${p.atras?"selected":""}>detrás</option></select><button data-g title="Marcar otra vez dónde se dobla">🎯 Giro</button></div>
     <label style="font-size:11px;opacity:.85"><input type="checkbox" data-q ${p.quitar?"checked":""}> quitarla del cuerpo (rellena el hueco)</label>`;
    const cambio=f=>{guardaPaso();f();T.def=null;startPreview();paint();};
    d.querySelector("[data-n]").onchange=e=>cambio(()=>{p.name=e.target.value.trim()||p.name;});
    d.querySelector("[data-r]").onchange=e=>cambio(()=>{p.role=e.target.value;});
    d.querySelector("[data-o]").onchange=e=>cambio(()=>{p.atras=e.target.value==="1";});
    d.querySelector("[data-q]").onchange=e=>cambio(()=>{p.quitar=e.target.checked;});
    d.querySelector("[data-g]").onclick=()=>{T.sel=i;T.mode="giro";render();};
    d.onclick=ev=>{const a=ev.target.dataset.a;
      if(a==="x"||a==="u"||a==="d"){guardaPaso();if(a==="x"){T.polys.splice(i,1);if(T.sel>=T.polys.length)T.sel=-1;}else if(a==="u"&&i>0)[T.polys[i-1],T.polys[i]]=[T.polys[i],T.polys[i-1]];else if(a==="d"&&i<T.polys.length-1)[T.polys[i+1],T.polys[i]]=[T.polys[i],T.polys[i+1]];
        T.def=null;if(!T.polys.length){T.paso=2;}render();return;}
      if(/INPUT|SELECT|BUTTON|LABEL/.test(ev.target.tagName))return;
      if(T.sel!==i){T.sel=i;L.querySelectorAll(".tPz").forEach((x,j)=>x.classList.toggle("sel",j===i));paint();}};
    L.appendChild(d);});
  if(T.sel>=0){const e=L.children[T.sel];if(e&&e.scrollIntoView)e.scrollIntoView({block:"nearest"});}
}
function path(g,pts,k){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0]*k,p[1]*k):g.moveTo(p[0]*k,p[1]*k));g.closePath();}
function paint(){
  const cv=$("tCv");if(!cv||!T.img)return;const g=cv.getContext("2d"),k=T.k;g.clearRect(0,0,cv.width,cv.height);g.drawImage(T.img,0,0,cv.width,cv.height);
  T.polys.forEach((p,i)=>{path(g,p.pts,k);g.fillStyle=COLS[i%COLS.length]+(T.sel===i?"66":"30");g.fill();g.strokeStyle=COLS[i%COLS.length];g.lineWidth=2;g.stroke();
    if(p.pv){g.fillStyle="#fff";g.strokeStyle="#000";g.lineWidth=2;g.beginPath();g.arc(p.pv[0]*k,p.pv[1]*k,6,0,TAU);g.fill();g.stroke();}});
  if(T.mode==="sk"&&window.skPaint)skPaint(g,k);
  if(false)T.ap.forEach((a,i)=>{g.fillStyle=COLS[i%COLS.length];g.strokeStyle="#000";g.lineWidth=2;g.beginPath();g.arc(a.c[0]*k,a.c[1]*k,8,0,TAU);g.fill();g.stroke();if(a.pv){g.beginPath();g.moveTo(a.c[0]*k,a.c[1]*k);g.lineTo(a.pv[0]*k,a.pv[1]*k);g.stroke();g.fillStyle="#fff";g.beginPath();g.arc(a.pv[0]*k,a.pv[1]*k,5,0,TAU);g.fill();g.stroke();}});
  if(T.draft){path(g,T.draft.pts,k);g.fillStyle="#ffb34755";g.fill();g.strokeStyle="#ffb347";g.lineWidth=2;g.stroke();}
  if(T.cur.length){g.strokeStyle="#ffb347";g.lineWidth=2;g.beginPath();T.cur.forEach((p,i)=>i?g.lineTo(p[0]*k,p[1]*k):g.moveTo(p[0]*k,p[1]*k));g.stroke();T.cur.forEach((p,i)=>{g.fillStyle=i?"#ffb347":"#fff";g.beginPath();g.arc(p[0]*k,p[1]*k,i?4:7,0,TAU);g.fill();});}
}

/* ---------- construir el personaje ---------- */
function bbox(pts,pad){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,y] of pts){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y);}a=Math.max(0,Math.floor(a-pad));b=Math.max(0,Math.floor(b-pad));c=Math.min(T.w,Math.ceil(c+pad));d=Math.min(T.h,Math.ceil(d+pad));return {x:a,y:b,w:Math.max(2,c-a),h:Math.max(2,d-b)};}
function cvs(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c;}
/* rellena los huecos del cuerpo con el color de alrededor (difusión a baja resolución) */
function rellenar(base,hole,orig,tintes,maxIt){
  const W=base.width,H=base.height,s=6,w=Math.ceil(W/s),h=Math.ceil(H/s);
  const sm=cvs(w,h),sg=sm.getContext("2d");sg.drawImage(base,0,0,w,h);const D=sg.getImageData(0,0,w,h).data;
  const hm=cvs(w,h),hg=hm.getContext("2d");hg.drawImage(hole,0,0,w,h);const Hm=hg.getImageData(0,0,w,h).data;
  const col=new Float32Array(w*h*3),ok=new Uint8Array(w*h),need=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++){if(Hm[i*4+3]>30)need[i]=1;else if(D[i*4+3]>200){ok[i]=1;col[i*3]=D[i*4];col[i*3+1]=D[i*4+1];col[i*3+2]=D[i*4+2];}}
  for(let it=0;it<(maxIt||120);it++){
    let left=0;const add=[];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(ok[i]||!need[i])continue;left++;let r=0,g2=0,b=0,n=0;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const j=yy*w+xx;if(ok[j]){r+=col[j*3];g2+=col[j*3+1];b+=col[j*3+2];n++;}}
      if(n){add.push([i,r/n,g2/n,b/n]);}}
    for(const [i,r,g2,b] of add){ok[i]=1;col[i*3]=r;col[i*3+1]=g2;col[i*3+2]=b;}
    if(!left||!add.length)break;
  }
  const out=cvs(w,h),og=out.getContext("2d"),img=og.createImageData(w,h);
  for(let i=0;i<w*h;i++){if(need[i]&&ok[i]){img.data[i*4]=col[i*3];img.data[i*4+1]=col[i*3+1];img.data[i*4+2]=col[i*3+2];img.data[i*4+3]=255;}}
  og.putImageData(img,0,0);
  const big=cvs(W,H),bg=big.getContext("2d");bg.imageSmoothingEnabled=true;bg.imageSmoothingQuality="high";bg.filter="blur("+s*.6+"px)";bg.drawImage(out,0,0,W,H);bg.filter="none";
  /* tintes propios (por ejemplo, el interior de la boca) */
  for(const t of tintes){bg.save();path(bg,t.pts,1);bg.fillStyle=t.col;bg.fill();bg.restore();}
  bg.globalCompositeOperation="destination-in";bg.drawImage(hole,0,0);bg.globalCompositeOperation="destination-over";
  return big;
}
function physOf(p,pv,bb,g){const cx=bb.x+bb.w/2,cy=bb.y+bb.h/2,d=Math.hypot(cx-pv[0],cy-pv[1])||1;return {r:[(cx-pv[0])/d,(cy-pv[1])/d],k:55,c:5.5,g,max:.7,w:.25};}
function motion(role,pv,bb,state,p,names){
  const far=Math.max(Math.hypot(bb.x-pv[0],bb.y-pv[1]),Math.hypot(bb.x+bb.w-pv[0],bb.y-pv[1]),Math.hypot(bb.x-pv[0],bb.y+bb.h-pv[1]),Math.hypot(bb.x+bb.w-pv[0],bb.y+bb.h-pv[1]));
  switch(role){
    case "cabeza":state.head=state.head||"cabeza";return {aw:.03,pw:.6,ai:.02,ta:.045};
    case "mandibula":return {ta:-.5,jaw:1,par:state.headName||undefined};
    case "ojo":return {blink:1,par:state.headName||undefined};
    case "cola":return {wave:{x:pv[0],y:pv[1],amp:.2,len:Math.max(80,far*.55),mx:Math.max(120,far*1.05),ph:1.1},aw:.05,pw:-1,ai:.03};
    case "cuello":return {bend:{x:pv[0],y:pv[1],amp:.14,mx:Math.max(90,far*.9),ph:.6},aw:.02,pw:.5,ai:.015};
    case "brazo":{const pw=(state.brazos++%2)?Math.PI:0;return {aw:.32,pw,ai:.05};}
    case "saluda":return {osc:[-.05,.38,1.7]};
    case "pata":{const pw=(state.patas++%2)?Math.PI:0;return {aw:.3,pw,lift:[Math.max(8,bb.h*.06),pw+Math.PI]};}
    case "ala":return {osc:[0,.45,2.4]};
    case "oreja":return {osc:[0,.10,1.4,state.orejas++],phys:physOf(p,pv,bb,.9)};
    case "colgante":return {phys:physOf(p,pv,bb,1)};
    case "muslo":{const sh=T.polys.find(q=>q.parentBone&&q.parentBone===p.bone&&q.role==="canilla"&&q.main!==false);const ph=(state.patas++%2)?Math.PI:0;
      if(!sh)return {aw:.3,pw:ph,lift:[Math.max(8,bb.h*.06),ph+Math.PI]};
      return {ik:{shin:names.get(sh),foot:[sh.tip[0],sh.tip[1]],phase:ph,bend:1}};}
    case "canilla":{const th=T.polys.find(q=>q.bone===p.parentBone);return th?{par:names.get(th)}:{aw:.3,ai:.02};}
    case "jinete":return {aw:.03,pw:.4,ai:.03};
    default:return {ai:.03};
  }
}
function buildDef(){
  const W=T.w,H=T.h,piezas=[],state={brazos:0,patas:0,orejas:0};
  /* nombre de la cabeza para que la mandíbula la siga */
  const headIdx=T.polys.findIndex(p=>p.role==="cabeza"&&p.main!==false);const headName=headIdx>=0?"p"+(headIdx+1)+"_cabeza":null;state.headName=headName;
  const hole=cvs(W,H),hg=hole.getContext("2d");hg.fillStyle="#000";const tintes=[];
  const base=cvs(W,H),bg=base.getContext("2d");bg.drawImage(T.img,0,0);
  T.polys.forEach(p=>{if(p.quitar&&!p.atras){path(hg,p.pts,1);hg.fill();hg.lineWidth=3;hg.strokeStyle="#000";hg.stroke();if(p.role==="mandibula")tintes.push({pts:p.pts,col:"#6b1d28"});}});
  /* lo que va detrás se queda transparente en el cuerpo para que se vea la pieza de atrás */
  hg.globalCompositeOperation="destination-out";T.polys.forEach(p=>{if(p.quitar&&p.atras){path(hg,p.pts,1);hg.fill();}});hg.globalCompositeOperation="source-over";
  /* solo se rellena donde había dibujo */
  hg.globalCompositeOperation="destination-in";hg.drawImage(T.img,0,0);hg.globalCompositeOperation="source-over";
  /* a la base se le borran las partes recortadas */
  bg.globalCompositeOperation="destination-out";T.polys.forEach(p=>{if(p.quitar){path(bg,p.pts,1);bg.fill();bg.lineWidth=2;bg.strokeStyle="#000";bg.stroke();}});bg.globalCompositeOperation="source-over";
  let baseFinal=base;
  if(T.polys.some(p=>p.quitar)){const fill=rellenar(base,hole,T.img,tintes,T.polys.some(p=>p.bone)?12:120);const b2=cvs(W,H),g2=b2.getContext("2d");g2.drawImage(base,0,0);g2.drawImage(fill,0,0);baseFinal=b2;}
  const parts=[];const names=new Map();T.polys.forEach((p,i)=>names.set(p,"p"+(i+1)+"_"+p.role));
  T.polys.forEach((p,i)=>{if(p.role==="cuerpo"&&p.bone)return;
    const bb=bbox(p.pts,2),c=cvs(bb.w,bb.h),g=c.getContext("2d");g.save();g.translate(-bb.x,-bb.y);path(g,p.pts,1);g.clip();g.drawImage(T.img,0,0);g.restore();
    const nm=names.get(p);
    let mm=motion(p.role,p.pv,bb,state,p,names);
    if(p.main===false){const mp=T.polys.find(q=>q.bone===p.bone&&q.main);mm=mp?{par:names.get(mp)}:{ai:.02};}
    else if(p.parentBone&&p.role!=="canilla"&&p.role!=="muslo"&&!mm.par){const pp=T.polys.find(q=>q.bone===p.parentBone&&q.role==="cabeza"&&q.main!==false);if(pp)mm.par=names.get(pp);}
    parts.push({n:nm,x:bb.x,y:bb.y,w:bb.w,h:bb.h,pv:[Math.round(p.pv[0]),Math.round(p.pv[1])],m:mm,img:c.toDataURL("image/png"),atras:p.atras});
  });
  const cuerpo={n:"cuerpo",x:0,y:0,w:W,h:H,pv:[0,0],m:{ai:.01},img:baseFinal.toDataURL("image/png")};
  /* orden: atrás → cuerpo → delante */
  for(const p of parts)if(p.atras)piezas.push(p);piezas.push(cuerpo);for(const p of parts)if(!p.atras)piezas.push(p);
  piezas.forEach(p=>delete p.atras);
  /* mandíbula: seguir a la cabeza solo si existe */
  for(const p of piezas)if(p.m&&p.m.par&&!piezas.some(q=>q.n===p.m.par))delete p.m.par;
  /* dónde pisa y tamaño */
  const al=T.img.getContext("2d").getImageData(0,0,W,H).data;let x0=W,x1=0,y1=0,y0=H;
  for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){if(al[(y*W+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y>y1)y1=y;if(y<y0)y0=y;}}
  if(x1<x0){x0=0;x1=W;y0=0;y1=H;}
  const alto=y1-y0;
  return {id:"c"+Date.now().toString(36),n:T.nombre||"Mi personaje",face:T.face||1,w:W,h:H,feet:[Math.round((x0+x1)/2),y1],esc:Math.min(1.2,480/Math.max(60,alto)),bob:Math.max(4,alto*.012),piezas};
}

/* ---------- prueba de movimiento ---------- */
function stopPreview(){cancelAnimationFrame(pvRaf);pvRaf=0;}
async function startPreview(){
  stopPreview();const cv=$("tPv");if(!cv||!T.img||!T.polys.length){if(cv){const g=cv.getContext("2d");g.fillStyle="#cfe9f7";g.fillRect(0,0,300,220);g.fillStyle="#789";g.font="13px sans-serif";g.textAlign="center";g.fillText("Aquí lo verás moverse",150,110);}return;}
  if(!T.def){try{T.def=buildDef();}catch(e){console.error(e);return;}}
  const def=T.def;await window.SerieRig.prep(def);const g=cv.getContext("2d"),t0=performance.now();
  const loop=now=>{
    if($("tallerDlg").hidden||!$("tPv"))return;const t=(now-t0)/1000;
    g.fillStyle="#cfe9f7";g.fillRect(0,0,300,220);g.fillStyle="#9fd37a";g.fillRect(0,185,300,35);
    const md=T.pvMode||"walk",tv=t*(T.vel||1),k=Math.min(150/def.h,130/def.w*1.1),talk=md==="talk"?(.5+.5*Math.sin(tv*14))*(.55+.45*Math.sin(tv*5.3)):0;
    const salto=md==="jump"?Math.max(0,Math.sin(tv*4.2))*42:0;
    window.SerieRig.draw(g,def,{ax:150,ay:200-salto,s:k,flip:1,t:tv,walk:md==="walk"?1:0,speak:talk,hz:1});
    pvRaf=requestAnimationFrame(loop);};
  pvRaf=requestAnimationFrame(loop);
}
function guardar(){
  if(!T.polys.length)return;let def=T.def||buildDef();def.n=T.nombre||def.n;
  if(T.vistaDe){const P=Studio.serie.proj(),a=(P.actores||[]).find(x=>x.id===T.vistaDe);
    if(a){const v=def;a.vistas=a.vistas||{};v.n="perfil";delete v.vistas;a.vistas.perfil=v;if(window.SerieRig&&SerieRig.liberar)SerieRig.liberar(a);Studio.changed();Studio.say("Listo: «"+(a.n||a.id)+"» ahora usa este dibujo cuando camina de lado.");cerrar();T=null;return;}}
  window.Serie.addActorDef(def);cerrar();T=null;
}
window.Taller={abrir,cerrar,_T:()=>T,_skCrear:()=>skCrear(),_skStart:skStart,_build:()=>buildDef()};
})();

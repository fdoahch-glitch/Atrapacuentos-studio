/* 🦕 Personajes por poses (dibujos): al crear uno nuevo aparecen las casillas con el nombre de cada pose
   (perfil caminando con boca cerrada y abierta, de frente, cabeza con boca cerrada / a medias / abierta, etc.).
   Cada casilla se llena con un PNG, WEBP, JPG o SVG. Con las 8 de perfil ya camina y habla; con las de cabeza, el primer plano habla solo.
   Se guarda en el programa (IndexedDB, para todos los proyectos) y, al ponerlo en una escena, una copia dentro del proyecto. */
(function(){
"use strict";
if(window.__RENDER)return;
const AP=()=>window.ActorPoses,S=()=>window.Serie;
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const say=t=>{try{S().say(t);}catch(e){}};
const NIVELES=[[36,"Completo · 36 poses (caminata de 8 cuadros, quieto hablando, cabezas y ángulos; como el Gonkoken)"],[24,"24 poses (como el Arackar)"],[16,"16 poses (perfil, frente y cabezas para el primer plano)"],[8,"8 poses (solo camina y habla de perfil, para probar rápido)"]];
const nivelN=n=>({8:"de 8",16:"de 16",24:"de 24",36:"completo de 36"})[n]||"";
/* ---------- guardado en el programa ---------- */
let dbp=null;
function db(){if(!dbp)dbp=new Promise((ok,no)=>{const r=indexedDB.open("atr_poses_pj",1);r.onupgradeneeded=()=>r.result.createObjectStore("pj",{keyPath:"id"});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});return dbp;}
const FICHAS={};
async function guardar(f){FICHAS[f.id]=f;AP().registrarFicha(f);
  try{const p=S()&&S().proj;if(p&&p.posesPj&&p.posesPj[f.id]){p.posesPj[f.id]=JSON.parse(JSON.stringify(f));S().changed&&S().changed(true);}}catch(e){}
  try{const d=await db();await new Promise((ok,no)=>{const tx=d.transaction("pj","readwrite");tx.objectStore("pj").put(f);tx.oncomplete=ok;tx.onerror=()=>no(tx.error);});}
  catch(e){say("No pude guardar el personaje en este equipo: "+(e&&e.message||e));}
  refrescar();}
async function borrarFicha(id){delete FICHAS[id];try{const d=await db();d.transaction("pj","readwrite").objectStore("pj").delete(id);}catch(e){}
  try{for(const c of Colecciones.lista())for(const it of (c.grupos.poses||[]))if(it.ref===id)Colecciones.quitar(c.id,"poses",it.id);}catch(e){}refrescar();}
async function cargarTodas(){try{const d=await db();const L=await new Promise(ok=>{const r=d.transaction("pj").objectStore("pj").getAll();r.onsuccess=()=>ok(r.result||[]);r.onerror=()=>ok([]);});
  for(const f of L){FICHAS[f.id]=f;AP().registrarFicha(f);}if(L.length)refrescar();}catch(e){}
  incluidos();sembrarGonkoken();}
/* el lobo y el cerdito que vienen con el programa: se ven y se editan en sus casillas como uno propio (si se cambia un dibujo, se guarda en este equipo) */
function incluidos(){const ap=AP();if(!ap.INCLUIDOS)return;
  for(const id in ap.INCLUIDOS)if(!FICHAS[id])FICHAS[id]=ap.fichaIncluida(id);
  const K="atr_cuentos_poses_sembrado";try{if(localStorage.getItem(K)==="1")return;}catch(e){return;}
  try{const C=window.Colecciones;if(C){let col=C.lista().find(c=>c.n==="Cuentos clásicos");if(!col)col=C.crear("Cuentos clásicos");
    for(const id in ap.INCLUIDOS)C.agregar(col.id,"poses",{n:ap.INCLUIDOS[id].n,tipo:"poses",ref:id});}
    localStorage.setItem(K,"1");}catch(e){}
  refrescar();}
/* primera vez: el Gonkoken de prueba (36 dibujos en assets/gonkoken/w) como personaje propio, editable en sus casillas y en «Huellas serie» */
async function sembrarGonkoken(){
  const K="atr_gonkoken_sembrado";try{if(localStorage.getItem(K)==="1")return;}catch(e){return;}
  if(Object.values(FICHAS).some(f=>f.n==="Gonkoken"))return;
  const imgs={};
  await Promise.all(AP().casillasDe(36).map(async c=>{try{const r=await fetch("assets/gonkoken/w/"+c.id+".webp");if(!r.ok)return;const b=await r.blob();
    imgs[c.id]=await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.readAsDataURL(b);});}catch(e){}}));
  if(!Object.keys(imgs).length)return;
  /* tamaño: sus hojas de perfil miden 477 px de alto; el perfil del Arackar mide 679 en una de 925 */
  await guardar({id:"pj_gonkoken",n:"Gonkoken",nivel:36,imgs,ref:Math.round(477*925/679),refDe:"perfil_c2"});
  try{window.Colecciones&&Colecciones.agregar("huellas","poses",{n:"Gonkoken",tipo:"poses",ref:"pj_gonkoken"});}catch(e){}
  try{localStorage.setItem(K,"1");}catch(e){}refrescar();}
function refrescar(){try{S().renderLib();S().draw();}catch(e){}}
/* al ponerlo en una escena: copia dentro del proyecto (así el proyecto se abre igual en otro computador) */
function alProyecto(id){const f=FICHAS[id];if(!f)return;const p=S()&&S().proj;if(!p)return;p.posesPj=p.posesPj||{};p.posesPj[id]=JSON.parse(JSON.stringify(f));}
const ficha=id=>FICHAS[id]||(S()&&S().proj&&S().proj.posesPj&&S().proj.posesPj[id])||null;
/* ---------- leer un archivo de imagen o SVG a un dibujo (webp) ---------- */
const lee=(f,modo)=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;modo==="txt"?r.readAsText(f):r.readAsDataURL(f);});
const carga=url=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error("No pude abrir ese dibujo."));i.src=url;});
async function svgAImagen(file){
  const doc=new DOMParser().parseFromString(await lee(file,"txt"),"image/svg+xml"),root=doc.documentElement;
  if(!root||root.nodeName.toLowerCase()!=="svg"||doc.querySelector("parsererror"))throw new Error("Este archivo no es un SVG válido.");
  doc.querySelectorAll("script,foreignObject").forEach(e=>e.remove());
  let w=parseFloat(root.getAttribute("width")),h=parseFloat(root.getAttribute("height"));const vb=(root.getAttribute("viewBox")||"").split(/[\s,]+/).map(Number);
  if(!(w>0)||!(h>0)||/%/.test(root.getAttribute("width")||"")){if(vb.length===4&&vb[2]>0&&vb[3]>0){w=vb[2];h=vb[3];}else{w=800;h=800;}}
  if(vb.length!==4||!(vb[2]>0))root.setAttribute("viewBox","0 0 "+w+" "+h);
  const k=1600/Math.max(w,h);root.setAttribute("width",Math.round(w*k));root.setAttribute("height",Math.round(h*k));
  const u=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)],{type:"image/svg+xml"}));
  try{return await carga(u);}finally{setTimeout(()=>URL.revokeObjectURL(u),2000);}}
async function archivoADibujo(file){
  const svg=/\.svg$/i.test(file.name)||file.type==="image/svg+xml";
  let im=svg?await svgAImagen(file):await carga(await lee(file));
  /* si trae fondo, se ofrece quitarlo con la IA del programa (igual que al subir un elemento) */
  if(!svg&&window.IA&&IA.ok&&IA.ok()&&!IA.tieneAlfa(im)&&confirm("«"+file.name+"» tiene fondo. ¿Quitarlo con IA? (tarda unos segundos)")){
    try{say("Quitando el fondo…");const c=await IA.quitarFondo(im,say);im=await carga(c.toDataURL("image/png"));}catch(e){say("No pude quitar el fondo: "+e.message);}}
  const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,k=Math.min(1,2000/Math.max(W,H));
  const c=document.createElement("canvas");c.width=Math.max(1,Math.round(W*k));c.height=Math.max(1,Math.round(H*k));c.getContext("2d").drawImage(im,0,0,c.width,c.height);
  let url=c.toDataURL("image/webp",.92);if(!url.startsWith("data:image/webp"))url=c.toDataURL("image/png");
  return {url,h:c.height};}
/* tamaño: el dibujo de perfil se ve del mismo alto que el Arackar (su perfil mide 679 px en una hoja de 925) */
function ajustaRef(f,id,h){if(id.startsWith("perfil_")&&(!f.refDe||f.refDe===id||id==="perfil_c2")){f.ref=Math.round(h*925/679);f.refDe=id;}}
/* ---------- ventana ---------- */
const CSS=`.ppw{max-width:980px;width:96vw}.pp-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:9px;margin:8px 0}
.pp-c{background:#23264a;border:1px solid #3a3d63;border-radius:11px;padding:7px;display:flex;flex-direction:column;gap:5px;font-size:12px}
.pp-c.ok{border-color:#3fa66b}.pp-c.falta{border-style:dashed;opacity:.92}.pp-c .pp-im{width:100%;aspect-ratio:1;border-radius:7px;background:#dfeef8;object-fit:contain;display:flex;align-items:center;justify-content:center;color:#556;font-size:12px}
.pp-c b{font-size:12px;line-height:1.25}.pp-c .pp-b{display:flex;gap:4px;flex-wrap:wrap}.pp-c button{font-size:11px;padding:3px 7px}.pp-est{font-size:12px;margin:4px 0}.pp-sec{margin:12px 0 2px;font-weight:600;opacity:.9}
.pp-t{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px;background:#1a1d3a;border-radius:10px;margin:6px 0}.pp-t button{font-size:12px;padding:4px 9px}`;
let dlg=null;
function ventana(html){
  if(!document.getElementById("ppCss")){const st=document.createElement("style");st.id="ppCss";st.textContent=CSS;document.head.appendChild(st);}
  if(!dlg){dlg=document.createElement("div");dlg.className="modal";dlg.id="ppDlg";document.body.appendChild(dlg);dlg.addEventListener("pointerdown",e=>{if(e.target===dlg)cerrar();});}
  dlg.hidden=false;dlg.innerHTML=`<div class="mbox ppw">${html}</div>`;return dlg;}
function cerrar(){if(dlg){dlg.remove();dlg=null;}}
/* ---------- crear un personaje nuevo: nombre + cuántas poses + categoría ---------- */
function crear(){
  const C=window.Colecciones,cols=C?C.lista():[];
  const d=ventana(`<h2>🦕 Personaje por poses (dibujos) <button class="ppX" style="float:right">✕</button></h2>
   <p style="opacity:.85;font-size:13px">Escribe el nombre y elige cuántas poses vas a dibujar. Después aparecen las casillas con el nombre de cada pose para cargar tus dibujos.</p>
   <div class="row"><span>Nombre</span><input class="ppN" placeholder="Ej.: Gonkoken" maxlength="30" style="flex:1"></div>
   <div style="margin:8px 0">${NIVELES.map(([n,t],i)=>`<label style="display:block;margin:4px 0"><input type="radio" name="ppNiv" value="${n}" ${i===0?"checked":""}> ${esc(t)}</label>`).join("")}</div>
   <div class="row"><span>Guardar en la categoría</span><select class="ppCol"><option value="">(solo en Genéricos)</option>${cols.map(c=>`<option value="${esc(c.id)}" ${c.id==="huellas"?"selected":""}>${esc(c.n)}</option>`).join("")}</select></div>
   <p style="opacity:.7;font-size:12px">Consejo: todos los dibujos mirando a la <b>izquierda</b>, con fondo transparente y en hojas del mismo tamaño (así no cambia de tamaño al caminar).</p>
   <div style="margin-top:10px"><button class="pri ppGo">Crear y ver las casillas →</button></div>`);
  d.querySelector(".ppX").onclick=cerrar;setTimeout(()=>d.querySelector(".ppN").focus(),50);
  d.querySelector(".ppGo").onclick=async()=>{
    const n=d.querySelector(".ppN").value.trim();if(!n){d.querySelector(".ppN").focus();say("Escribe el nombre del personaje.");return;}
    const nivel=+d.querySelector("input[name=ppNiv]:checked").value,col=d.querySelector(".ppCol").value;
    const f={id:"pj_"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),n:n.slice(0,30),nivel,imgs:{},ref:925};
    await guardar(f);
    if(col&&C)C.agregar(col,"poses",{n:f.n,tipo:"poses",ref:f.id});
    refrescar();ver(f.id);};
}
/* ---------- casillas de un personaje (o lista de poses del Arackar) ---------- */
function estado(L,tiene){
  const fal=g=>L.filter(c=>c.g===g&&!tiene(c.id)),n=g=>L.filter(c=>c.g===g).length;
  const camina=fal("wc"),habla=fal("wa"),cab=["cabp_c","cabp_m","cabp_a"].filter(i=>!tiene(i)),cabf=["cabf_c","cabf_m","cabf_a"].filter(i=>!tiene(i));
  const L2=[];
  L2.push(camina.length?`🚶 Para caminar faltan ${camina.length} de los ${n("wc")} pasos de perfil con boca cerrada.`:"✅ Camina de perfil.");
  L2.push(habla.length?`🗣 Para hablar caminando faltan ${habla.length} de los ${n("wa")} pasos con boca abierta.`:"✅ Habla mientras camina (boca abierta en todos los pasos).");
  L2.push(!cab.length||!cabf.length?"✅ Primer plano: la cabeza abre y cierra la boca con las voces.":`🎥 Para el primer plano falta la cabeza (de perfil o de frente) con boca cerrada, a medias y abierta.`);
  return L2.map(t=>`<div>${t}</div>`).join("");}
function ver(id){
  const ap=AP();if(!ap)return;const e=ap.especie(id);const f=ficha(id);
  if(!e&&!f){say("No encontré ese personaje.");return;}
  const propio=!!f,nom=(f&&f.n)||(e&&e.n)||"Personaje";
  let nivel=propio?(f.nivel||36):24;
  const tiene=propio?(i=>!!f.imgs[i]):(i=>{const c=ap.CASILLAS.find(x=>x.id===i);return !!(c&&c.ark&&e&&ap.url(id,c.ark));});
  const urlDe=c=>propio?f.imgs[c.id]:ap.url(id,c.ark);
  function pinta(){
    const L=ap.casillasDe(nivel),hechas=L.filter(c=>tiene(c.id)).length,extra=propio?ap.CASILLAS.filter(c=>!L.includes(c)&&tiene(c.id)).length:0,grupos=[...new Set(L.map(c=>c.g))];
    const d=ventana(`<h2>🦕 ${esc(nom)} · poses <button class="ppX" style="float:right">✕</button></h2>
     <div class="pp-est"><b>${hechas} de ${L.length}</b> poses (juego ${nivelN(nivel)})${extra?` · y ${extra} más`:""}. ${propio?"Pulsa una casilla vacía para cargar su dibujo (PNG, WEBP, JPG o SVG).":"Este personaje ya viene con sus dibujos."}</div>
     <div class="pp-est" style="opacity:.9">${estado(L,tiene)}</div>
     ${propio?`<div class="pp-t"><span style="font-size:12px;opacity:.8">Casillas:</span><select class="ppNv">${NIVELES.map(([n,t])=>`<option value="${n}" ${n===nivel?"selected":""}>${esc(t)}</option>`).join("")}</select>
       <button class="ppVarios" title="Elige varios dibujos de una vez: llenan las casillas vacías en orden">📂 Cargar varios…</button>
       <button class="ppSvg" title="Crea o importa un dibujo SVG / PSD; después cárgalo en su casilla">✏ Creador SVG / PSD</button>
       <button class="ppIA" title="Sube la resolución ×4 de un dibujo (Real-ESRGAN) o pásalo a vector; después carga el mejorado en su casilla">🔎 Mejorar calidad</button>
       <button class="ppRen">Renombrar</button><button class="ppDel">🗑 Borrar personaje</button></div>`:""}
     ${grupos.map(g=>`<div class="pp-sec">${esc(L.find(c=>c.g===g).gn)} · ${L.filter(c=>c.g===g).length}</div><div class="pp-g" data-g="${g}"></div>`).join("")}
     <div style="margin-top:10px;display:flex;gap:8px"><button class="pri ppPon">Poner en la escena</button><button class="ppCer">Cerrar</button></div>`);
    for(const c of L){const g=d.querySelector(`.pp-g[data-g="${c.g}"]`),ok=tiene(c.id);
      const k=document.createElement("div");k.className="pp-c "+(ok?"ok":"falta");k.dataset.casilla=c.id;
      k.innerHTML=`${ok?`<img class="pp-im" src="${esc(urlDe(c))}" alt="">`:`<div class="pp-im">${propio?"＋ Cargar dibujo":"Falta"}</div>`}<b>${ok?"✔":"○"} ${esc(c.n)}</b>
        ${propio?`<div class="pp-b"><button class="ppCar">📂 ${ok?"Cambiar":"Cargar"}</button>${ok?`<button class="ppQ" title="Vaciar la casilla">🗑</button>`:""}</div>`:""}`;
      if(propio){const elegir=()=>pedir(false,fs=>llenar([c.id],fs));k.querySelector(".ppCar").onclick=elegir;if(!ok)k.querySelector(".pp-im").onclick=elegir;
        const qq=k.querySelector(".ppQ");if(qq)qq.onclick=async()=>{delete f.imgs[c.id];if(f.refDe===c.id)delete f.refDe;await guardar(f);pinta();};}
      g.appendChild(k);}
    d.querySelector(".ppX").onclick=cerrar;d.querySelector(".ppCer").onclick=cerrar;
    d.querySelector(".ppPon").onclick=()=>{if(propio&&!Object.keys(f.imgs).length){say("Primero carga al menos un dibujo.");return;}cerrar();S().addPoses(id);};
    if(propio){
      d.querySelector(".ppNv").onchange=async ev=>{nivel=+ev.target.value;f.nivel=nivel;await guardar(f);pinta();};
      d.querySelector(".ppVarios").onclick=()=>pedir(true,fs=>llenar(L.filter(c=>!tiene(c.id)).map(c=>c.id),[...fs].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}))));
      d.querySelector(".ppSvg").onclick=()=>{window.Importar?Importar.abrir():say("El importador SVG no está disponible.");};
      d.querySelector(".ppIA").onclick=()=>{window.ModulosIA?ModulosIA.abrir():say("Los módulos de IA no están disponibles.");};
      d.querySelector(".ppRen").onclick=async()=>{const n=prompt("Nuevo nombre:",f.n);if(n&&n.trim()){f.n=n.trim().slice(0,30);
        try{Colecciones.renombrarRef(f.id,f.n);}catch(e){}
        await guardar(f);pinta();}};
      d.querySelector(".ppDel").onclick=async()=>{if(!confirm("¿Borrar «"+f.n+"» y sus dibujos de este equipo? Los que ya pusiste en escenas se quedan."))return;await borrarFicha(f.id);cerrar();say("Personaje borrado.");};}
  }
  async function llenar(ids,files){let n=0;
    for(let i=0;i<files.length&&i<ids.length;i++){try{say("Cargando «"+files[i].name+"»…");const r=await archivoADibujo(files[i]);f.imgs[ids[i]]=r.url;ajustaRef(f,ids[i],r.h);n++;}catch(e){say("⚠ "+(e.message||e));}}
    if(n){await guardar(f);say(n===1?"Dibujo cargado.":n+" dibujos cargados.");}pinta();}
  pinta();
}
function pedir(varios,cb){const i=document.createElement("input");i.type="file";i.accept="image/png,image/webp,image/jpeg,.svg,image/svg+xml";i.multiple=!!varios;i.onchange=()=>{if(i.files&&i.files.length)cb(i.files);};i.click();}
window.PosesPJ={crear,ver,cerrar,alProyecto,ficha,_guardar:guardar,_lista:()=>Object.values(FICHAS)};
if(window.ActorPoses)cargarTodas();else addEventListener("load",cargarTodas);
})();

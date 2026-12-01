/* Módulos de IA: se descargan solo cuando la persona pulsa «Descargar», quedan guardados en el PC y funcionan sin internet.
   Hoy: Real-ESRGAN (subir la resolución de un dibujo ×4). Ningún dibujo se sube a un servidor. */
(function(){
if(window.__RENDER)return;
const T=window.__TAURI__,inv=T&&T.core&&T.core.invoke;
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const Q=(s,r)=>(r||document).querySelector(s);
const mb=n=>(n/1048576).toFixed(1)+" MB";
function ventana(html){const m=document.createElement("div");m.className="ia-modal";m.style.zIndex=9500;m.innerHTML=`<div class="ia-box" style="max-width:640px;max-height:90vh;overflow:auto">${html}</div>`;document.body.appendChild(m);
  m.addEventListener("pointerdown",e=>{if(e.target===m)m.remove();});return m;}

/* ---- Paquetes de modelos: descargar todo, ver cuál enlace falló, agregar a mano y exportar un zip para subir a GitHub ---- */
function paquetes(m){
  const S=document.createElement("div");S.id="paqSec";S.style.cssText="margin-top:18px;padding-top:12px;border-top:1px solid #343a58";
  S.innerHTML=`<h3 style="margin:0 0 6px">📦 Modelos de IA (paquetes)</h3><p style="opacity:.8;margin:0 0 8px;font-size:13px">Se guardan en este equipo y funcionan sin internet. Si un enlace falla, te digo cuál: lo buscas tú y lo agregas con «Agregar archivo manual».</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px"><button class="paqTodo">⬇ Descargar todo</button><button class="paqRel">☁ Bajar pack desde GitHub</button><button class="paqExp">📦 Exportar pack (zip) para subir a GitHub</button><button class="paqImp">📥 Importar pack (zip)</button></div>
  <div class="paqBar" hidden style="height:8px;background:#2a2d4a;border-radius:4px;margin:6px 0"><div class="paqBarIn" style="height:8px;width:0;background:#6c8cff;border-radius:4px"></div></div>
  <div class="paqMsg" style="margin:6px 0;font-size:13px"></div><div class="paqFallos"></div><div class="paqLista"></div>`;
  Q(".ia-box",m).appendChild(S);
  const msg=Q(".paqMsg",S),bar=Q(".paqBar",S),bin=Q(".paqBarIn",S),LF=Q(".paqFallos",S),LP=Q(".paqLista",S);
  let fallos=[];
  const dicho=(t,ok)=>{msg.style.color=ok?"#7ee787":"#ffb347";msg.textContent=t;};
  function pintaFallos(){
    LF.innerHTML=fallos.length?`<div style="border:1px solid #a4552b;background:#2b1d16;border-radius:10px;padding:10px;margin:8px 0"><b style="color:#ffb347">⚠ ${fallos.length} descarga${fallos.length>1?"s":""} fallaron</b>`+fallos.map((f,i)=>`<div class="paqF" data-i="${i}" style="margin:8px 0;padding-top:8px;border-top:1px solid #4a3326"><b>${esc(f.paquete)}</b> → <code>${esc(f.archivo)}</code><div style="font-size:12px;opacity:.9;margin:3px 0">Motivo: ${esc(f.motivo)}</div><div style="font-size:12px;word-break:break-all;opacity:.8">Enlace que falló: <a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.url)}</a></div><button class="paqMan" style="margin-top:6px">📂 Agregar archivo manual…</button></div>`).join("")+`</div>`:"";
    for(const b of LF.querySelectorAll(".paqMan"))b.onclick=async()=>{
      const f=fallos[+b.closest(".paqF").dataset.i];let ruta;
      try{ruta=await inv("paquetes_elegir_archivo",{nombre:f.archivo});}catch(e){dicho(String(e));return;}
      if(!ruta)return;
      try{const pk=(await inv("paquetes_lista")).find(x=>x.nombre===f.paquete);await inv("paquetes_agregar",{id:pk.id,destino:f.archivo,origen:ruta});fallos=fallos.filter(x=>x!==f);dicho("Agregado: "+f.archivo,true);pintaFallos();await pintaLista();}
      catch(e){dicho("No pude agregarlo: "+e);}
    };
  }
  async function pintaLista(){
    let l;try{l=await inv("paquetes_lista");}catch(e){LP.textContent="No pude leer los paquetes: "+e;return;}
    LP.innerHTML=l.map(x=>{const ok=x.listos===x.total;return `<div class="paqIt" data-id="${esc(x.id)}" style="display:flex;gap:8px;align-items:center;justify-content:space-between;border:1px solid #3a3d63;border-radius:10px;padding:8px;margin:6px 0"><div><b>${esc(x.nombre)}</b>${x.verificado?"":` <small style="color:#ffb347">(enlace sin verificar)</small>`}<div style="opacity:.75;font-size:12px">${esc(x.detalle)} · ${x.mb?x.mb+" MB":"tamaño por confirmar"} · ${esc(x.licencia)}</div><div style="font-size:12px;color:${ok?"#7ee787":"#ffb347"}">${ok?"✔ Listo":x.listos+" de "+x.total+" archivos"}</div></div>${ok?(x.id==="birefnet"?`<label style="font-size:12px"><input type="checkbox" class="paqBi" ${(()=>{try{return localStorage.atr_birefnet==="1"?"checked":""}catch(e){return""}})()}> Usarlo (experimental)</label>`:x.id==="lama"?`<button class="paqUsa">🧽 Borrar objeto…</button>`:x.id==="sam2"?`<button class="paqSam">✂ Recorte por clic…</button>`:x.id==="triposr"?`<button class="paqTri">🧊 Crear 3D desde una imagen…</button>`:""):`<button class="paqUno">⬇ Descargar</button>`}</div>`}).join("");
    for(const c of LP.querySelectorAll(".paqBi"))c.onchange=()=>{try{localStorage.atr_birefnet=c.checked?"1":"0";}catch(e){}dicho(c.checked?"Recorte fino activado. Si tu equipo se queda sin memoria, desactívalo: pide más de 8 GB.":"Recorte fino desactivado.",true);};
    for(const b of LP.querySelectorAll(".paqUsa"))b.onclick=()=>window.IAM&&IAM.abrirBorrar();
    for(const b of LP.querySelectorAll(".paqTri"))b.onclick=()=>window.TripoSRUI&&TripoSRUI.abrir();
    for(const b of LP.querySelectorAll(".paqSam"))b.onclick=()=>window.IAM&&IAM.abrirRecorte();
    for(const b of LP.querySelectorAll(".paqUno"))b.onclick=()=>bajar(b.closest(".paqIt").dataset.id);
  }
  let un=null;
  async function conBarra(f){
    bar.hidden=false;bin.style.width="0";
    if(T.event)un=await T.event.listen("paq-progreso",ev=>{const p=ev.payload||{};bin.style.width=(p.total?p.n/p.total*100:50)+"%";msg.style.color="#ffb347";msg.textContent="Descargando "+(p.archivo||"")+(p.total?" · "+mb(p.n)+" de "+mb(p.total):"");});
    try{return await f();}finally{if(un)un();bar.hidden=true;}
  }
  async function bajar(id){
    for(const b of S.querySelectorAll("button"))b.disabled=true;
    try{const r=await conBarra(()=>inv("paquetes_descargar",{id}));
      fallos=fallos.filter(f=>!r.some(n=>n.url===f.url)).concat(r);
      dicho(r.length?"Terminó con "+r.length+" enlace"+(r.length>1?"s":"")+" fallido"+(r.length>1?"s":"")+": míralos abajo.":"Todo descargado.",!r.length);}
    catch(e){dicho("No pude descargar: "+e);}
    for(const b of S.querySelectorAll("button"))b.disabled=false;pintaFallos();await pintaLista();
  }
  Q(".paqTodo",S).onclick=()=>bajar("todos");
  Q(".paqRel",S).onclick=async()=>{try{const n=await conBarra(()=>inv("paquetes_desde_release"));dicho("Pack instalado: "+n+" archivos.",true);await pintaLista();}catch(e){dicho("No pude bajar el pack de GitHub: "+e+". Aún no existe el Release «modelos-ia», o no hay conexión.");}};
  Q(".paqExp",S).onclick=async()=>{try{const r=await inv("paquetes_exportar");if(!r)return;dicho("Pack guardado ("+r[1]+" archivos): "+r[0]+". Súbelo en GitHub → Releases con la etiqueta «modelos-ia».",true);inv("mostrar_en_carpeta",{ruta:r[0]}).catch(()=>{});}catch(e){dicho("No pude exportar: "+e);}};
  Q(".paqImp",S).onclick=async()=>{try{const n=await inv("paquetes_importar");if(n==null)return;dicho("Importados "+n+" archivos.",true);await pintaLista();}catch(e){dicho("No pude importar: "+e);}};
  pintaLista();
}
async function abrir(){
  const m=ventana(`<h2>🧠 Módulos de IA</h2><p>Descárgalos solo si los necesitas: se guardan en este computador, funcionan sin internet y ningún dibujo se sube a un servidor.</p><div id="iaLista">Cargando…</div><div style="margin-top:12px"><button id="iaCer" class="go">Cerrar</button></div>`);
  Q("#iaCer",m).onclick=()=>m.remove();
  const L=Q("#iaLista",m);
  if(!inv){L.innerHTML=`<p style="color:#ffb347">Los módulos de IA se descargan en la aplicación de escritorio, no en la versión web.</p>`;return;}
  async function pintar(){
    let lista;try{lista=await inv("ia_lista");}catch(e){L.textContent="No pude leer los módulos: "+e;return;}
    L.innerHTML=lista.map(x=>`<div class="iaMod" data-id="${esc(x.id)}" style="border:1px solid #3a3d63;border-radius:10px;padding:10px;margin:8px 0">
      <b>${esc(x.nombre)}</b><div style="opacity:.85;margin:4px 0">${esc(x.detalle)}</div>
      <div style="opacity:.7;font-size:12px">Descarga: unos ${x.mb} MB · Licencia ${esc(x.licencia)} · ${x.instalado?"<span style='color:#7ee787'>✔ Descargado en este equipo</span>":"No descargado"}</div>
      <div class="iaBar" hidden style="height:8px;background:#2a2d4a;border-radius:4px;margin:8px 0"><div class="iaBarIn" style="height:8px;width:0;background:#6c8cff;border-radius:4px"></div></div>
      <div class="iaMsg" style="margin:6px 0;color:#ffb347;font-size:13px"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${x.instalado?`${x.id==="vtracer"?`<label style="display:flex;align-items:center;gap:6px;font-size:13px"><input type="checkbox" class="iaFiel"> Conservar más colores (archivo más pesado)</label>`:""}<button class="iaUsar go">${esc(x.accion||"Usar…")}</button><button class="iaQuitar">🗑 Quitar del equipo</button>`:`<button class="iaBajar go">⬇ Descargar (${x.mb} MB)</button>`}</div></div>`).join("");
    for(const c of L.querySelectorAll(".iaMod"))enlazar(c);
  }
  function enlazar(c){
    const id=c.dataset.id,msg=Q(".iaMsg",c),bar=Q(".iaBar",c),barIn=Q(".iaBarIn",c);
    const bajar=Q(".iaBajar",c),usar=Q(".iaUsar",c),quitar=Q(".iaQuitar",c);
    if(bajar)bajar.onclick=async()=>{
      bajar.disabled=true;bar.hidden=false;msg.style.color="#ffb347";msg.textContent="Descargando… no cierres la ventana.";
      let un=null;if(T.event)un=await T.event.listen("ia-progreso",ev=>{const p=ev.payload||{};if(p.id!==id)return;barIn.style.width=(p.total?p.n/p.total*100:50)+"%";msg.textContent="Descargando… "+mb(p.n)+(p.total?" de "+mb(p.total):"");});
      try{await inv("ia_instalar",{id});if(un)un();await pintar();const c2=L.querySelector(`.iaMod[data-id="${id}"] .iaMsg`);if(c2){c2.style.color="#7ee787";c2.textContent="Listo: ya puedes usarlo.";}}
      catch(e){if(un)un();msg.textContent="No pude descargarlo: "+e;bajar.disabled=false;bar.hidden=true;}
    };
    if(usar)usar.onclick=async()=>{
      let ruta;try{ruta=await inv("ia_elegir_imagen");}catch(e){msg.textContent=String(e);return;}
      if(!ruta)return;usar.disabled=true;msg.style.color="#ffb347";msg.textContent=id==="vtracer"?"Convirtiendo a vector…":"Mejorando la imagen… puede tardar un minuto.";
      try{const fiel=!!(Q(".iaFiel",c)&&Q(".iaFiel",c).checked);const sal=id==="vtracer"?await inv("ia_vectorizar",{entrada:ruta,fiel}):await inv("ia_mejorar",{entrada:ruta});msg.style.color="#7ee787";msg.innerHTML=`Listo. Guardada junto a la original: <code>${esc(sal.split(/[\\/]/).pop())}</code> <button class="iaVer">Mostrar en la carpeta</button>`;
        const v=Q(".iaVer",c);if(v)v.onclick=()=>inv("mostrar_en_carpeta",{ruta:sal}).catch(()=>{});}
      catch(e){msg.style.color="#ffb347";msg.textContent="No pude procesarla: "+e;}
      usar.disabled=false;
    };
    if(quitar)quitar.onclick=async()=>{if(!confirm("¿Quitar este módulo del equipo? Puedes volver a descargarlo cuando quieras."))return;
      try{await inv("ia_borrar",{id});await pintar();}catch(e){msg.textContent="No pude quitarlo: "+e;}};
  }
  pintar();paquetes(m);
}
window.ModulosIA={abrir};
})();

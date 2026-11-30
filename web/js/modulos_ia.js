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
  pintar();
}
window.ModulosIA={abrir};
})();

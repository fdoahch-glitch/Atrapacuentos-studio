/* Ventana «Personaje 2D con malla»: tipo → imagen → esqueleto editable → modelo procedural → usar en el proyecto. */
(function(){
"use strict";
let dlg=null,ini=false;
const say=m=>{try{window.Studio&&Studio.say&&Studio.say(m);}catch(e){}const n=document.getElementById("m2dMsg");if(n)n.textContent=m;};
const CSS=`.m2dw{max-width:1180px;width:96vw;height:90vh;display:flex;flex-direction:column}.m2d{flex:1;display:grid;grid-template-columns:280px minmax(0,1fr);min-height:0;gap:10px}.m2d-side{overflow:auto;display:flex;flex-direction:column;gap:7px;padding-right:6px}.m2d-side h4{margin:10px 0 2px;font-size:11px;color:#4ecdc4}.m2d-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:11px}.m2d-row input[type=range]{flex:1}.m2d-note{font-size:11px;opacity:.75;line-height:1.45}.m2d-stage{display:grid;place-items:center;background:#0e1016;border-radius:10px;position:relative;min-width:0}.m2d-stage canvas{max-width:100%;max-height:100%;touch-action:none}.m2d-vacio{position:absolute;opacity:.6;font-size:13px;pointer-events:none}.m2d-vacio[hidden]{display:none}.m2d .control,.m2d .select,.m2d .primary{padding:8px 10px;border-radius:8px;border:1px solid #3a4160;background:#232740;color:#eee;font:inherit;font-size:12px;cursor:pointer}.m2d .primary{background:#6c5ce7;border-color:#6c5ce7;font-weight:700}.m2d .control.selected{border-color:#4ecdc4;color:#4ecdc4}.m2d .primary:disabled{opacity:.45}`;
function recortar(m){
  const b=m.a.box,pad=4,w=b.w+pad*2,h=b.h+pad*2,c=document.createElement("canvas");c.width=w;c.height=h;
  c.getContext("2d").drawImage(m.img,b.x,b.y,b.w,b.h,pad,pad,b.w,b.h);
  const juntas=m.juntas.map(j=>({...j,x:j.x-b.x+pad,y:j.y-b.y+pad}));
  let abierta=null;if(m.abierta){const c2=document.createElement("canvas");c2.width=w;c2.height=h;c2.getContext("2d").drawImage(m.abierta,b.x,b.y,b.w,b.h,pad,pad,b.w,b.h);abierta=c2.toDataURL("image/png");}
  return {c,w,h,juntas,abierta};
}
function usar(m){
  const r=recortar(m),url=r.c.toDataURL("image/png"),esc=Math.min(1.2,640/Math.max(r.w,r.h*1.2));
  const def={id:"m"+Date.now().toString(36),n:"Personaje 2D",w:r.w,h:r.h,feet:[r.w/2,r.h-4],esc,bob:0,
    piezas:[{n:"cuerpo",x:0,y:0,w:r.w,h:r.h,pv:[r.w/2,r.h/2],img:url,m:{},rol:"cuerpo"}],
    mesh2d:{abierta:r.abierta,img:url,juntas:r.juntas,dir:m.dir,tipo:m.tipo,suav:m.suavidad}};
  window.Serie.addActorDef(def);cerrar();say("Listo: el personaje con malla está en tu proyecto. Arrástralo a la escena y ponle «Caminar».");
}
function abrir(){
  dlg=document.getElementById("m2dDlg");
  if(!dlg){dlg=document.createElement("div");dlg.id="m2dDlg";dlg.className="modal";document.body.appendChild(dlg);const st=document.createElement("style");st.textContent=CSS;document.head.appendChild(st);}
  dlg.hidden=false;
  if(!ini){
    dlg.innerHTML=`<div class="mbox m2dw"><h2>🦴 Personaje 2D con malla <button id="m2dX" style="float:right">✕</button><button id="m2dProc" style="float:right;margin-right:8px" title="Mide tu imagen y arma un personaje procedural editable (y en 3D) con sus proporciones y colores">🧬 Generar procedural desde esta imagen</button></h2><div id="m2dMsg" style="font-size:12px;opacity:.8;min-height:18px;margin-bottom:6px"></div><div id="m2dRoot" style="flex:1;min-height:0;display:flex"></div></div>`;
    dlg.querySelector("#m2dX").onclick=cerrar;
    dlg.querySelector("#m2dProc").onclick=()=>{
      const S=window.__mesh2d;if(!S||!S.a||!S.juntas){say("Primero sube la imagen y deja el esqueleto bien puesto.");return;}
      try{const r=window.AjusteProc.desdeMalla(S);window.Serie.addActor("cr:"+r.tipo,"Personaje procedural",r.pal);cerrar();
        say("Listo: armé un personaje procedural con las medidas de tu imagen. Edítalo en «Editar en el creador»."+(r.notas.length?" "+r.notas.join(" "):""));window.__ajusteProc=r;}
      catch(e){say(e.message||String(e));}};
    const root=dlg.querySelector("#m2dRoot");root.firstChild||0;
    window.Mesh2DPanel.initMesh2D({root:root,status:say,onUsar:usar});ini=true;
    root.firstElementChild.style.flex="1";
    if(window.Mesh2DHerr)window.Mesh2DHerr.instalar(root);
  }
}
function cerrar(){if(dlg)dlg.hidden=true;}
window.Mesh2DUI={abrir,cerrar};
})();

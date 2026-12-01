/* Ventana «3D desde una imagen»: elige un dibujo → (si no tiene fondo transparente se recorta solo) → malla 3D con color → al proyecto o .glb */
(function(){
"use strict";
if(window.__RENDER)return;
let res=null;
function abrir(){
  const m=document.createElement("div");m.className="ia-modal";m.style.zIndex=9600;
  m.innerHTML=`<div class="ia-box" style="max-width:560px"><h2>🧊 3D desde una imagen <button class="tX" style="float:right">✕</button></h2>
  <p style="font-size:13px;opacity:.85;margin:4px 0 10px">Sube un dibujo de <b>un solo personaje</b>, de lado o de frente. Se crea una malla 3D con color; la parte de atrás la inventa la IA. Todo pasa en tu PC.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="tImg">🖼 Elegir imagen…</button>
  <label style="font-size:12px">Detalle <select class="tRes"><option value="64">Rápido (64)</option><option value="96" selected>Normal (96)</option><option value="128">Fino (128, lento)</option></select></label>
  <label style="font-size:12px">Grosor <input type="range" class="tUm" min="5" max="60" value="25" style="width:90px"></label></div>
  <div class="tBar" hidden style="height:8px;background:#2a2d4a;border-radius:4px;margin:10px 0"><div class="tIn" style="height:8px;width:0;background:#6c8cff;border-radius:4px"></div></div>
  <div class="tMsg" style="margin:10px 0;font-size:13px;min-height:18px"></div>
  <div class="tAcc" hidden style="display:none;gap:8px;flex-wrap:wrap"><button class="tAdd">➕ Agregar al proyecto</button><button class="tDes">⬇ Descargar .glb</button></div>
  <input type="file" class="tF" accept="image/*" hidden></div>`;
  document.body.appendChild(m);
  const Q=s=>m.querySelector(s),msg=Q(".tMsg"),bar=Q(".tBar"),bin=Q(".tIn");let ocupado=false;
  const dice=(t,ok)=>{msg.style.color=ok===false?"#ffb347":ok?"#7ee787":"";msg.textContent=t;};
  Q(".tX").onclick=()=>m.remove();m.addEventListener("pointerdown",e=>{if(e.target===m)m.remove();});
  Q(".tImg").onclick=()=>Q(".tF").click();
  Q(".tF").onchange=async e=>{
    const f=e.target.files[0];e.target.value="";if(!f||ocupado)return;ocupado=true;Q(".tAcc").style.display="none";bar.hidden=false;
    try{
      const url=URL.createObjectURL(f),img=new Image();img.src=url;await img.decode();let fuente=img;
      if(window.IA&&!IA.tieneAlfa(img)){dice("Quitando el fondo…");const r=await IA.quitarFondo(img,t=>dice(t));if(r)fuente=r;}
      const out=await TripoSR.generar(fuente,{res:+Q(".tRes").value,umbral:+Q(".tUm").value,nombre:f.name.replace(/\.[^.]+$/,"")},(t,p)=>{dice(t);bin.style.width=Math.round((p||0)*100)+"%";});
      res={glb:out.glb,nombre:f.name.replace(/\.[^.]+$/,"").slice(0,40)||"3D"};
      dice("Listo: "+out.vertices+" puntos y "+out.caras+" caras. Si se ve muy delgado o muy grueso, mueve «Grosor» y vuelve a generar.",true);
      Q(".tAcc").style.display="flex";
    }catch(err){dice(String(err&&err.message||err),false);}
    bar.hidden=true;ocupado=false;
  };
  Q(".tDes").onclick=()=>{if(!res)return;const u=URL.createObjectURL(new Blob([res.glb],{type:"model/gltf-binary"})),a=document.createElement("a");a.href=u;a.download=res.nombre+".glb";a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);};
  Q(".tAdd").onclick=()=>{if(!res||!window.Serie||!Serie.addModeloGlb){dice("Abre un proyecto primero.",false);return;}
    const r=new FileReader();r.onload=()=>{Serie.addModeloGlb(res.nombre,r.result);m.remove();};r.readAsDataURL(new Blob([res.glb],{type:"model/gltf-binary"}));};
}
window.TripoSRUI={abrir};
})();

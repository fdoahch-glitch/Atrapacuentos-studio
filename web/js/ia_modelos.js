/* IA con modelos descargados (paquetes): recorte fino (BiRefNet lite) y borrar objetos (LaMa).
   Si el paquete no está descargado, todo sigue como antes (recorte ISNet incluido). */
(function(){
const T=window.__TAURI__,inv=T&&T.core&&T.core.invoke;
const BASEM=(()=>{const s=document.currentScript;return s?new URL("../vendor/ia/modelos/",s.src).href:"vendor/ia/modelos/";})();
const BIREF=["birefnet","onnx/model.onnx"],LAMA=["lama","lama_fp32.onnx"];
const cv=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c;};
const sesiones=new Map();
async function bytes(id,f){
  if(inv)return new Uint8Array(await inv("paquetes_leer",{id,archivo:f}));
  const r=await fetch(BASEM+id+"/"+f);if(!r.ok)throw new Error("Falta el modelo "+id);return new Uint8Array(await r.arrayBuffer());
}
async function listo(id){
  try{if(inv){const l=await inv("paquetes_lista");const p=l.find(x=>x.id===id);return !!p&&p.listos===p.total;}
    const r=await fetch(BASEM+id+"/"+(id==="lama"?LAMA[1]:BIREF[1]),{method:"HEAD"});return r.ok;}catch(e){return false;}
}
async function sesion([id,f],prog,msg){
  const k=id+"/"+f;
  if(!sesiones.has(k))sesiones.set(k,(async()=>{prog&&prog(msg||"Cargando el modelo…");const o=await IA.ort();return o.InferenceSession.create(await bytes(id,f),{executionProviders:["wasm"],graphOptimizationLevel:"all"});})());
  try{return await sesiones.get(k);}catch(e){sesiones.delete(k);throw e;}
}
/* motor nativo (rápido, usa la GPU): tensores = {nombre:{dims,datos:Float32Array|BigInt64Array}} → {nombre:{dims,datos:Float32Array}} */
async function correrNativo(clave,tens){
  const te=new TextEncoder(),k=te.encode(clave),partes=[],u32=n=>{const a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,n,true);return a;};
  partes.push(u32(k.length),k,u32(Object.keys(tens).length));
  for(const [nom,t] of Object.entries(tens)){const nb=te.encode(nom),i64=t.datos instanceof BigInt64Array;
    partes.push(u32(nb.length),nb,new Uint8Array([i64?1:0]),u32(t.dims.length),...t.dims.map(u32),new Uint8Array(t.datos.buffer,t.datos.byteOffset,t.datos.byteLength));}
  let tot=0;for(const p of partes)tot+=p.length;const cuerpo=new Uint8Array(tot);let o=0;for(const p of partes){cuerpo.set(p,o);o+=p.length;}
  const r=new Uint8Array(await inv("paquetes_onnx",cuerpo)),dv=new DataView(r.buffer,r.byteOffset,r.byteLength),td=new TextDecoder();
  let p=0;const n=dv.getUint32(p,true);p+=4;const out={};
  for(let i=0;i<n;i++){const ln=dv.getUint32(p,true);p+=4;const nom=td.decode(r.subarray(p,p+ln));p+=ln;const rk=dv.getUint32(p,true);p+=4;const dims=[];for(let j=0;j<rk;j++){dims.push(dv.getUint32(p,true));p+=4;}
    const c=dims.reduce((a,b)=>a*b,1),datos=new Float32Array(c);for(let j=0;j<c;j++)datos[j]=dv.getFloat32(p+j*4,true);p+=c*4;out[nom]={dims,datos};}
  return out;
}
/* recorte fino con BiRefNet: devuelve un canvas RGBA, o null si el paquete no está */
async function recorteFino(img,prog){
  /* experimental: con 1024×1024 el modelo pide más de 8 GB de memoria; solo se usa si la persona lo activa */
  try{if(localStorage.atr_birefnet!=="1")return null;}catch(e){return null;}
  if(!(await listo(BIREF[0])))return null;
  const S=await sesion(BIREF,prog,"Cargando el recorte fino (BiRefNet)…"),o=window.ort,w=img.width||img.naturalWidth,h=img.height||img.naturalHeight,R=1024,n=R*R;
  prog&&prog("Recortando con detalle fino… puede tardar un minuto.");
  const c=cv(R,R),g=c.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(img,0,0,R,R);const px=g.getImageData(0,0,R,R).data,f=new Float32Array(3*n),M=[.485,.456,.406],D=[.229,.224,.225];
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)f[i+k*n]=(px[i*4+k]/255-M[k])/D[k];
  const out=await S.run({[S.inputNames[0]]:new o.Tensor("float32",f,[1,3,R,R])}),m=out[S.outputNames[S.outputNames.length-1]].data;
  const mk=cv(R,R),mg=mk.getContext("2d"),mi=mg.createImageData(R,R);
  for(let i=0;i<n;i++){const v=Math.round(255/(1+Math.exp(-m[i])));mi.data[i*4]=mi.data[i*4+1]=mi.data[i*4+2]=v;mi.data[i*4+3]=255;}
  mg.putImageData(mi,0,0);
  const res=cv(w,h),rg=res.getContext("2d"),mm=cv(w,h),mmg=mm.getContext("2d");mmg.imageSmoothingQuality="high";mmg.drawImage(mk,0,0,w,h);
  rg.drawImage(img,0,0,w,h);const id=rg.getImageData(0,0,w,h),md=mmg.getImageData(0,0,w,h).data;
  for(let i=0;i<w*h;i++)id.data[i*4+3]=Math.round(id.data[i*4+3]*md[i*4]/255);
  rg.putImageData(id,0,0);return res;
}
/* borrar objeto con LaMa: `mascara` es un canvas del mismo tamaño que la imagen, con lo que se borra pintado en blanco */
async function borrarObjeto(img,mascara,prog){
  if(!(await listo(LAMA[0])))throw new Error("Primero descarga «Borrar objetos (LaMa)» en Módulos de IA.");
  const S=inv?null:await sesion(LAMA,prog,"Cargando LaMa…"),o=window.ort,w=img.width||img.naturalWidth,h=img.height||img.naturalHeight,R=512,n=R*R;
  prog&&prog("Borrando y rellenando el fondo…");
  const c=cv(R,R),g=c.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(img,0,0,R,R);const px=g.getImageData(0,0,R,R).data;
  const mc=cv(R,R),mgx=mc.getContext("2d");mgx.drawImage(mascara,0,0,R,R);const mp=mgx.getImageData(0,0,R,R).data;
  const fi=new Float32Array(3*n),fm=new Float32Array(n);
  for(let i=0;i<n;i++){for(let k=0;k<3;k++)fi[i+k*n]=px[i*4+k]/255;fm[i]=mp[i*4]>127&&mp[i*4+3]>0?1:0;}
  let out;
  if(inv){const r=await correrNativo(LAMA.join("|"),{image:{dims:[1,3,R,R],datos:fi},mask:{dims:[1,1,R,R],datos:fm}});out=r.output.datos;}
  else{const [ni,nm]=S.inputNames[0].toLowerCase().includes("mask")?[S.inputNames[1],S.inputNames[0]]:[S.inputNames[0],S.inputNames[1]];
    out=(await S.run({[ni]:new o.Tensor("float32",fi,[1,3,R,R]),[nm]:new o.Tensor("float32",fm,[1,1,R,R])}))[S.outputNames[0]].data;}
  let mx=0;for(let i=0;i<out.length;i+=97)if(out[i]>mx)mx=out[i];const k=mx<=1.5?255:1;
  const rc=cv(R,R),rg=rc.getContext("2d"),ri=rg.createImageData(R,R);
  for(let i=0;i<n;i++){for(let q=0;q<3;q++)ri.data[i*4+q]=Math.max(0,Math.min(255,Math.round(out[i+q*n]*k)));ri.data[i*4+3]=255;}
  rg.putImageData(ri,0,0);
  /* se conserva la nitidez original: lo rellenado se pega solo dentro de la zona pintada (un poco ensanchada) */
  const res=cv(w,h),sg=res.getContext("2d");sg.drawImage(img,0,0,w,h);
  const rel=cv(w,h),relg=rel.getContext("2d");relg.imageSmoothingQuality="high";relg.drawImage(rc,0,0,w,h);
  const zona=cv(w,h),zg=zona.getContext("2d");zg.filter="blur("+Math.max(2,Math.round(Math.max(w,h)/200))+"px)";zg.drawImage(mascara,0,0,w,h);zg.filter="none";
  const a=sg.getImageData(0,0,w,h),b=relg.getImageData(0,0,w,h).data,z=zg.getImageData(0,0,w,h).data;
  for(let i=0;i<w*h;i++){const t=Math.min(1,z[i*4]/255*2.2);if(t>0)for(let q=0;q<3;q++)a.data[i*4+q]=Math.round(a.data[i*4+q]*(1-t)+b[i*4+q]*t);}
  sg.putImageData(a,0,0);return res;
}
/* ventana «Borrar objeto»: eliges una imagen, pintas lo que sobra y listo */
function abrirBorrar(){
  const m=document.createElement("div");m.className="ia-modal";m.style.zIndex=9600;
  m.innerHTML=`<div class="ia-box" style="max-width:760px;max-height:92vh;overflow:auto"><h2>🧽 Borrar objeto</h2><p style="font-size:13px;opacity:.85">Elige una imagen y pinta con el dedo o el mouse lo que quieres borrar. La IA rellena el fondo.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0"><input type="file" accept="image/*" class="bI"><label style="font-size:13px">Pincel <input type="range" class="bP" min="4" max="80" value="24"></label><button class="bB" disabled>🧽 Borrar</button><button class="bL" disabled>Limpiar</button></div>
  <div class="bM" style="margin:6px 0;font-size:13px;color:#ffb347"></div><div style="position:relative;display:inline-block;max-width:100%"><canvas class="bC" style="max-width:100%;touch-action:none;border:1px solid #3a3d63;border-radius:8px;display:none"></canvas></div>
  <div class="bR" style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"></div><div style="margin-top:10px"><button class="bX">Cerrar</button></div></div>`;
  document.body.appendChild(m);m.addEventListener("pointerdown",e=>{if(e.target===m)m.remove();});
  const Q=s=>m.querySelector(s),C=Q(".bC"),msg=Q(".bM");let img=null,mask=null,dib=false,last=null;
  Q(".bX").onclick=()=>m.remove();
  Q(".bI").onchange=async e=>{const f=e.target.files[0];if(!f)return;const im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=URL.createObjectURL(f);});
    img=im;const s=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));C.width=Math.round(im.naturalWidth*s);C.height=Math.round(im.naturalHeight*s);img=cv(C.width,C.height);img.getContext("2d").drawImage(im,0,0,C.width,C.height);
    mask=cv(C.width,C.height);C.style.display="block";pinta();Q(".bB").disabled=false;Q(".bL").disabled=false;};
  function pinta(){const g=C.getContext("2d");g.clearRect(0,0,C.width,C.height);g.drawImage(img,0,0);g.globalAlpha=.55;g.drawImage(tinte(),0,0);g.globalAlpha=1;}
  function tinte(){const t=cv(C.width,C.height),g=t.getContext("2d");g.drawImage(mask,0,0);g.globalCompositeOperation="source-in";g.fillStyle="#ff2d6f";g.fillRect(0,0,t.width,t.height);return t;}
  const pos=e=>{const r=C.getBoundingClientRect();return [(e.clientX-r.left)*C.width/r.width,(e.clientY-r.top)*C.height/r.height];};
  function trazo(a,b){const g=mask.getContext("2d");g.strokeStyle="#fff";g.fillStyle="#fff";g.lineCap="round";g.lineJoin="round";g.lineWidth=+Q(".bP").value*(C.width/C.getBoundingClientRect().width);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();pinta();}
  C.onpointerdown=e=>{dib=true;C.setPointerCapture(e.pointerId);last=pos(e);trazo(last,last);};
  C.onpointermove=e=>{if(!dib)return;const p=pos(e);trazo(last,p);last=p;};C.onpointerup=()=>{dib=false;};
  Q(".bL").onclick=()=>{mask=cv(C.width,C.height);pinta();Q(".bR").innerHTML="";};
  Q(".bB").onclick=async()=>{Q(".bB").disabled=true;msg.style.color="#ffb347";
    try{const r=await borrarObjeto(img,mask,t=>{msg.textContent=t;});img=r;mask=cv(C.width,C.height);pinta();msg.style.color="#7ee787";msg.textContent="Listo. Puedes pintar más o guardar el resultado.";
      Q(".bR").innerHTML=`<button class="bG">➕ Agregar a mis imágenes</button><button class="bD">⬇ Descargar PNG</button>`;
      Q(".bG").onclick=()=>{if(window.Serie&&Serie.subirUrl)Serie.subirUrl("sin objeto",img.toDataURL("image/png"),"elemento");m.remove();};
      Q(".bD").onclick=()=>{const a=document.createElement("a");a.href=img.toDataURL("image/png");a.download="sin_objeto.png";a.click();};}
    catch(e){msg.textContent="No pude borrarlo: "+(e&&e.message||e);}
    Q(".bB").disabled=false;};
}
window.IAM={correrNativo,listo,recorteFino,borrarObjeto,abrirBorrar};
})();

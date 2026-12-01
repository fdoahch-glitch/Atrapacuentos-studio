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
/* ===== Recorte por clic (SAM 2.1 tiny, solo motor nativo) ===== */
const SAMZ="sam2.1_hiera_tiny_20260221.zip",SAMENC="sam2|"+SAMZ+"!sam2.1_hiera_tiny.encoder.onnx",SAMDEC="sam2|"+SAMZ+"!sam2.1_hiera_tiny.decoder.onnx";
/* la imagen se entiende una sola vez; después cada clic solo corre el decodificador */
async function samEntender(img,prog){
  if(!inv)throw new Error("El recorte por clic necesita el programa instalado (no funciona en el navegador).");
  prog&&prog("Entendiendo la imagen… (la primera vez tarda)");
  const R=1024,n=R*R,c=cv(R,R),g=c.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(img,0,0,R,R);const px=g.getImageData(0,0,R,R).data,f=new Float32Array(3*n),M=[.485,.456,.406],D=[.229,.224,.225];
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)f[i+k*n]=(px[i*4+k]/255-M[k])/D[k];
  const e=await correrNativo(SAMENC,{image:{dims:[1,3,R,R],datos:f}});
  if(!e.image_embed||!e.high_res_feats_0||!e.high_res_feats_1)throw new Error("El modelo SAM 2 no devolvió lo esperado.");
  return e;
}
/* puntos = [{x,y,pos}] en píxeles de la imagen (w×h). Devuelve canvas w×h con la máscara en el canal alfa. */
async function samMascara(e,puntos,w,h){
  const N=puntos.length,pc=new Float32Array(N*2),pl=new Float32Array(N);
  puntos.forEach((p,i)=>{pc[i*2]=p.x/w*1024;pc[i*2+1]=p.y/h*1024;pl[i]=p.pos?1:0;});
  const o=await correrNativo(SAMDEC,{image_embed:e.image_embed,high_res_feats_0:e.high_res_feats_0,high_res_feats_1:e.high_res_feats_1,
    point_coords:{dims:[1,N,2],datos:pc},point_labels:{dims:[1,N],datos:pl},mask_input:{dims:[1,1,256,256],datos:new Float32Array(65536)},has_mask_input:{dims:[1],datos:new Float32Array(1)}});
  const m=o.masks,q=o.iou_predictions.datos,hh=m.dims[2],ww=m.dims[3];let mj=0;for(let i=1;i<q.length;i++)if(q[i]>q[mj])mj=i;
  const gc=cv(ww,hh),gg=gc.getContext("2d"),gi=gg.createImageData(ww,hh);
  for(let i=0;i<ww*hh;i++){const v=Math.max(0,Math.min(255,Math.round(128+m.datos[mj*ww*hh+i]*16)));gi.data[i*4]=gi.data[i*4+1]=gi.data[i*4+2]=v;gi.data[i*4+3]=255;}
  gg.putImageData(gi,0,0);
  const big=cv(w,h),bg=big.getContext("2d");bg.imageSmoothingEnabled=true;bg.imageSmoothingQuality="high";bg.drawImage(gc,0,0,w,h);
  const d=bg.getImageData(0,0,w,h);for(let i=0;i<w*h;i++){const a=d.data[i*4]>=128?255:0;d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=255;d.data[i*4+3]=a;}
  bg.putImageData(d,0,0);return big;
}
/* recorta la imagen con la máscara y la ajusta al borde del objeto */
function samRecortar(img,mask){
  const w=img.width,h=img.height,c=cv(w,h),g=c.getContext("2d");g.drawImage(img,0,0);g.globalCompositeOperation="destination-in";g.drawImage(mask,0,0);
  const d=g.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>0){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(x1<0)return null;const o=cv(x1-x0+1,y1-y0+1);o.getContext("2d").drawImage(c,-x0,-y0);return o;
}
function abrirRecorte(){
  const m=document.createElement("div");m.className="ia-modal";m.style.zIndex=9600;
  m.innerHTML=`<div class="ia-box" style="max-width:760px;max-height:92vh;overflow:auto"><h2>✂ Recorte por clic</h2><p style="font-size:13px;opacity:.85">Elige una imagen y haz clic sobre lo que quieres recortar. Para quitar un pedazo que sobra: clic derecho (o mantén Shift y haz clic).</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0"><input type="file" accept="image/*" class="sI"><button class="sU" disabled>↶ Deshacer clic</button><button class="sL" disabled>Limpiar</button><button class="sB" disabled>✂ Recortar</button></div>
  <div class="sM" style="margin:6px 0;font-size:13px;color:#ffb347"></div><canvas class="sC" style="max-width:100%;touch-action:none;border:1px solid #3a3d63;border-radius:8px;display:none;cursor:crosshair"></canvas>
  <div class="sR" style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;align-items:center"></div><div style="margin-top:10px"><button class="sX">Cerrar</button></div></div>`;
  document.body.appendChild(m);m.addEventListener("pointerdown",e=>{if(e.target===m)m.remove();});
  const Q=s=>m.querySelector(s),C=Q(".sC"),msg=Q(".sM");let img=null,emb=null,pts=[],mask=null,ocupado=false;
  Q(".sX").onclick=()=>m.remove();
  const botones=()=>{Q(".sU").disabled=Q(".sL").disabled=!pts.length;Q(".sB").disabled=!mask;};
  function pinta(){const g=C.getContext("2d");g.clearRect(0,0,C.width,C.height);g.drawImage(img,0,0);
    if(mask){const t=cv(C.width,C.height),tg=t.getContext("2d");tg.drawImage(mask,0,0);tg.globalCompositeOperation="source-in";tg.fillStyle="#2d8cff";tg.fillRect(0,0,t.width,t.height);g.globalAlpha=.5;g.drawImage(t,0,0);g.globalAlpha=1;}
    const r=Math.max(5,C.width/110);for(const p of pts){g.beginPath();g.arc(p.x,p.y,r,0,7);g.fillStyle=p.pos?"#2ecc71":"#ff3b3b";g.fill();g.lineWidth=2;g.strokeStyle="#fff";g.stroke();}}
  async function calcula(){if(!pts.length){mask=null;pinta();botones();return;}
    ocupado=true;try{mask=await samMascara(emb,pts,C.width,C.height);msg.style.color="#7ee787";msg.textContent="Listo. Suma clics para afinar o pulsa Recortar.";}catch(e){msg.style.color="#ffb347";msg.textContent="No pude recortar: "+(e&&e.message||e);}
    ocupado=false;pinta();botones();}
  Q(".sI").onchange=async ev=>{const f=ev.target.files[0];if(!f)return;const im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=URL.createObjectURL(f);});
    const s=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));C.width=Math.round(im.naturalWidth*s);C.height=Math.round(im.naturalHeight*s);img=cv(C.width,C.height);img.getContext("2d").drawImage(im,0,0,C.width,C.height);
    pts=[];mask=null;emb=null;Q(".sR").innerHTML="";C.style.display="block";pinta();botones();msg.style.color="#ffb347";
    try{ocupado=true;emb=await samEntender(img,t=>{msg.textContent=t;});msg.style.color="#7ee787";msg.textContent="Lista. Haz clic sobre lo que quieres recortar.";}catch(e){emb=null;msg.textContent="No pude preparar la imagen: "+(e&&e.message||e);}ocupado=false;};
  const pos=ev=>{const r=C.getBoundingClientRect();return {x:(ev.clientX-r.left)*C.width/r.width,y:(ev.clientY-r.top)*C.height/r.height};};
  C.onpointerdown=ev=>{ev.preventDefault();if(!emb||ocupado)return;const p=pos(ev);p.pos=!(ev.button===2||ev.shiftKey);pts.push(p);msg.style.color="#ffb347";msg.textContent="Recortando…";calcula();};
  C.oncontextmenu=ev=>ev.preventDefault();
  Q(".sU").onclick=()=>{if(ocupado)return;pts.pop();calcula();};Q(".sL").onclick=()=>{if(ocupado)return;pts=[];calcula();Q(".sR").innerHTML="";};
  Q(".sB").onclick=()=>{const r=samRecortar(img,mask);if(!r){msg.textContent="La selección quedó vacía.";return;}
    Q(".sR").innerHTML=`<button class="sG">➕ Agregar a mis imágenes</button><button class="sD">⬇ Descargar PNG</button>`;msg.style.color="#7ee787";msg.textContent="Recortado ("+r.width+"×"+r.height+").";
    Q(".sG").onclick=()=>{if(window.Serie&&Serie.subirUrl)Serie.subirUrl("recorte",r.toDataURL("image/png"),"elemento");m.remove();};
    Q(".sD").onclick=()=>{const a=document.createElement("a");a.href=r.toDataURL("image/png");a.download="recorte.png";a.click();};};
}
window.IAM={abrirRecorte,samEntender,samMascara,samRecortar,correrNativo,listo,recorteFino,borrarObjeto,abrirBorrar};
})();

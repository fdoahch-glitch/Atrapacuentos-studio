/* Agregar personaje (modo A): subes una imagen y el programa, por código y sin IA pesada, hace esto:
   1) separa el personaje del fondo (transparencia o color de los bordes),
   2) saca sus colores dominantes,
   3) mide su forma (largo/alto y cuántas patas toca el suelo) para sugerir el tipo de esqueleto,
   4) sugiere las especies del catálogo que más se le parecen.
   Tú confirmas o cambias tipo, especie y colores, y se abre el Creador con esa plantilla ya pintada.
   Es una sugerencia por reglas simples: puede equivocarse, por eso todo se puede corregir antes de crear. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
const hex=(r,g,b)=>"#"+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0")).join("");
const rgb=h=>{h=String(h||"#888888").replace("#","");if(h.length===3)h=h.replace(/./g,"$&$&");return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)||0);};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const lum=c=>.299*c[0]+.587*c[1]+.114*c[2];
const mezcla=(c,o,k)=>c.map((v,i)=>v+(o[i]-v)*k);

/* ---------- análisis de la imagen (ImageData ya reducida) ---------- */
function analizarPixeles(id){
  const w=id.width,h=id.height,d=id.data,N=w*h,mask=new Uint8Array(N);
  let semi=0;for(let i=0;i<N;i++)if(d[i*4+3]<250)semi++;
  if(semi>N*.04){for(let i=0;i<N;i++)mask[i]=d[i*4+3]>40?1:0;}
  else{ /* sin transparencia: el fondo es el color más repetido en los bordes */
    const b=[];for(let x=0;x<w;x++){b.push((x)*4);b.push(((h-1)*w+x)*4);}for(let y=0;y<h;y++){b.push((y*w)*4);b.push((y*w+w-1)*4);}
    const med=k=>{const v=b.map(p=>d[p+k]).sort((a,c)=>a-c);return v[v.length>>1];},bg=[med(0),med(1),med(2)];
    for(let i=0;i<N;i++)mask[i]=dist([d[i*4],d[i*4+1],d[i*4+2]],bg)>42?1:0;
  }
  let area=0,x0=w,x1=-1,y0=h,y1=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mask[y*w+x]){area++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(area<N*.01)return{vacio:true,area,colores:[],tipo:"sinhuesos",patas:0,aspecto:1};
  const bw=x1-x0+1,bh=y1-y0+1,aspecto=bw/bh;
  /* colores dominantes: histograma de 4 bits por canal, se juntan los parecidos */
  const H=new Map();
  for(let i=0;i<N;i++)if(mask[i]){const r=d[i*4],g=d[i*4+1],b=d[i*4+2],k=(r>>4)<<8|(g>>4)<<4|(b>>4);const e=H.get(k)||[0,0,0,0];e[0]++;e[1]+=r;e[2]+=g;e[3]+=b;H.set(k,e);}
  const bins=[...H.values()].map(e=>({n:e[0],c:[e[1]/e[0],e[2]/e[0],e[3]/e[0]]})).sort((a,b)=>b.n-a.n);
  const grupos=[];
  for(const b of bins){let g=grupos.find(q=>dist(q.c,b.c)<64);if(g){const t=g.n+b.n;g.c=g.c.map((v,i)=>(v*g.n+b.c[i]*b.n)/t);g.n=t;}else if(grupos.length<5)grupos.push({n:b.n,c:b.c.slice()});}
  grupos.sort((a,b)=>b.n-a.n);
  const colores=grupos.map(g=>({hex:hex(...g.c),rgb:g.c,f:g.n/area}));
  /* patas: tramos de masa en la franja baja del personaje */
  const franja=Math.max(2,Math.round(bh*.12)),perfil=new Uint8Array(bw);
  for(let y=y1-franja+1;y<=y1;y++)for(let x=x0;x<=x1;x++)if(mask[y*w+x])perfil[x-x0]++;
  let patas=0,en=false,hueco=0;
  for(let x=0;x<bw;x++){const lleno=perfil[x]>franja*.5;if(lleno){if(!en){patas++;en=true;}hueco=0;}else{hueco++;if(hueco>=Math.max(2,bw*.025))en=false;}}
  const relleno=area/(bw*bh);
  let tipo;
  if(aspecto>2.4&&patas<=1)tipo="serpiente";
  else if(patas>=3)tipo=aspecto>2.1?"reptil":"cuadrupedo";
  else if(patas===2)tipo=aspecto<.8?"humanoide":"bipedo";
  else if(aspecto<.7&&relleno>.35)tipo="humanoide";
  else tipo="sinhuesos";
  return{vacio:false,area,bbox:[x0,y0,bw,bh],aspecto,relleno,patas,tipo,colores};
}

/* ---------- sugerir especie del catálogo ---------- */
function sugerir(an,max){
  const L=(window.Catalogo&&window.Catalogo.LISTA)||[];if(!an||an.vacio||!an.colores.length)return[];
  const c1=an.colores[0].rgb,c2=an.colores[1]?an.colores[1].rgb:null;
  const pt=L.map(c=>{const p=c.pal||{},a=rgb(p.c1),b=rgb(p.c2);
    let s=dist(c1,a)+(c2?.5*dist(c2,b):0);
    if(c.tipo!==an.tipo)s+=140;
    if(c.pal&&c.pal.cuerpo_largo&&an.tipo!=="humanoide")s+=Math.abs(an.aspecto-(c.pal.cuerpo_largo*1.25))*18;
    return{c,s};}).sort((a,b)=>a.s-b.s);
  return pt.slice(0,max||3).map(x=>x.c);
}

/* ---------- plantilla final (qué se manda al Creador) ---------- */
function plantilla(tipo,cat,cols){
  const base=cat&&cat.tipo===tipo?JSON.parse(JSON.stringify(cat.pal)):{};
  if(tipo==="humanoide"){return Object.assign({},base,{camisa:cols.c1,pantalon:cols.c3,pelo:cols.c3,piel:"#f3c9a0"});}
  if(tipo==="sinhuesos")return{};
  return Object.assign(base,{c1:cols.c1,c2:cols.c2,c3:cols.c3});
}
function coloresDe(an){
  const cs=an.colores;if(!cs.length)return{c1:"#8a8a8a",c2:"#cfcfcf",c3:"#444444"};
  const c1=cs[0].rgb,resto=cs.slice(1).map(c=>c.rgb);
  const claro=resto.slice().sort((a,b)=>lum(b)-lum(a))[0]||mezcla(c1,[255,255,255],.5);
  const oscuro=resto.slice().sort((a,b)=>lum(a)-lum(b))[0]||mezcla(c1,[0,0,0],.5);
  return{c1:cs[0].hex,c2:hex(...(lum(claro)>lum(c1)?claro:mezcla(c1,[255,255,255],.5))),c3:hex(...(lum(oscuro)<lum(c1)?oscuro:mezcla(c1,[0,0,0],.5)))};
}

/* ---------- carga y reducción ---------- */
function reducir(img){
  const m=96,k=Math.min(1,m/Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height));
  const w=Math.max(8,Math.round((img.naturalWidth||img.width)*k)),h=Math.max(8,Math.round((img.naturalHeight||img.height)*k));
  const cv=document.createElement("canvas");cv.width=w;cv.height=h;const g=cv.getContext("2d",{willReadFrequently:true});g.drawImage(img,0,0,w,h);return g.getImageData(0,0,w,h);
}
function cargar(file){return new Promise((ok,mal)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>ok({im,url:u});im.onerror=()=>{URL.revokeObjectURL(u);mal(new Error("No se pudo leer la imagen."));};im.src=u;});}
async function analizar(file){const{im,url}=await cargar(file);const an=analizarPixeles(reducir(im));an.url=url;return an;}

/* ---------- diálogo ---------- */
const NOMBRE_TIPO={humanoide:"Humanoide",cuadrupedo:"Cuadrúpedo",bipedo:"Bípedo",reptil:"Reptil",serpiente:"Serpiente",sinhuesos:"Sin huesos"};
function abrir(){
  const old=$("crDlg");if(old)old.remove();
  const d=el("div","modal");d.id="crDlg";
  d.innerHTML=`<div class="mbox" style="max-width:560px"><div class="crHead"><h2>📷 Agregar personaje</h2><p>Sube una imagen de tu personaje. El programa mira sus colores y su forma, te sugiere el esqueleto y la especie más parecida, y te lo deja pintado en el Creador. Tú corriges lo que no acierte.</p></div>
  <div id="apCuerpo" style="padding:8px 18px;display:flex;flex-direction:column;gap:10px"><button id="apSubir" class="pri">📁 Elegir imagen (PNG sin fondo funciona mejor)</button><input type="file" id="apFile" accept="image/*" style="display:none"><div id="apMsg" style="font-size:12px;opacity:.75"></div></div>
  <div class="crFoot"><span style="flex:1"></span><button id="apOk" class="pri" disabled>Abrir en el Creador</button><button id="apX">Cancelar</button></div></div>`;
  document.body.appendChild(d);d.addEventListener("pointerdown",e=>{if(e.target===d)d.remove();});
  d.querySelector("#apX").onclick=()=>d.remove();
  const inp=d.querySelector("#apFile");d.querySelector("#apSubir").onclick=()=>inp.click();
  inp.onchange=async()=>{
    const f=inp.files&&inp.files[0];if(!f)return;const msg=d.querySelector("#apMsg");msg.textContent="Analizando…";
    let an;try{an=await analizar(f);}catch(e){msg.textContent=e.message;return;}
    if(an.vacio){msg.textContent="No encontré un personaje en la imagen. Prueba con una imagen con el personaje bien visible.";return;}
    msg.textContent="";resultado(d,an);
  };
}
function resultado(d,an){
  const sug=sugerir(an,3),cols=coloresDe(an),cuerpo=d.querySelector("#apCuerpo"),L=(window.Catalogo&&window.Catalogo.LISTA)||[];
  const S={tipo:an.tipo,cat:sug[0]||null,cols:Object.assign({},cols)};
  const optTipos=Object.keys(NOMBRE_TIPO).map(k=>`<option value="${k}">${NOMBRE_TIPO[k]}</option>`).join("");
  cuerpo.innerHTML=`<div style="display:flex;gap:12px;align-items:flex-start"><img src="${an.url}" id="apImg" style="width:120px;height:120px;object-fit:contain;background:#fff;border-radius:10px;border:1px solid #3a4064">
   <div style="flex:1;display:flex;flex-direction:column;gap:8px;font-size:12.5px">
    <div id="apInfo" style="opacity:.8">Forma: ${an.aspecto>=1?"más ancho que alto":"más alto que ancho"} · patas que tocan el suelo: ${an.patas}</div>
    <label>Esqueleto <select id="apTipo">${optTipos}</select></label>
    <label>Especie parecida <select id="apEsp"></select></label>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span>Colores:</span><label>principal <input type="color" id="apC1" value="${cols.c1}"></label><label>claro <input type="color" id="apC2" value="${cols.c2}"></label><label>oscuro <input type="color" id="apC3" value="${cols.c3}"></label></div>
    <div style="opacity:.6">Es una sugerencia por reglas simples: cámbiala si no acertó.</div></div></div>`;
  const sT=cuerpo.querySelector("#apTipo"),sE=cuerpo.querySelector("#apEsp");sT.value=S.tipo;
  const llenarEsp=()=>{
    const lista=S.tipo==="humanoide"||S.tipo==="sinhuesos"?[]:L.filter(c=>c.tipo===S.tipo);
    const orden=sug.filter(c=>c.tipo===S.tipo).concat(lista.filter(c=>!sug.includes(c)));
    sE.innerHTML=orden.map(c=>`<option value="${c.id}">${c.n}${sug.includes(c)?" ★":""}</option>`).join("")||`<option value="">(ninguna)</option>`;
    S.cat=orden[0]||null;sE.disabled=!orden.length;};
  llenarEsp();
  sT.onchange=()=>{S.tipo=sT.value;llenarEsp();};
  sE.onchange=()=>{S.cat=L.find(c=>c.id===sE.value)||null;};
  for(const k of["c1","c2","c3"])cuerpo.querySelector("#ap"+k.toUpperCase()).oninput=e=>{S.cols[k]=e.target.value;};
  const ok=d.querySelector("#apOk");ok.disabled=false;
  ok.onclick=()=>{
    d.remove();const C=window.Creador;
    if(S.tipo==="sinhuesos"){C._sinHuesos&&C._sinHuesos();return;}
    C._editor({tipo:S.tipo,pal:plantilla(S.tipo,S.cat,S.cols),nombre:S.cat?S.cat.n:undefined});
  };
}

window.AgregarPersonaje={abrir,analizar,analizarPixeles,sugerir,plantilla,coloresDe};
})();

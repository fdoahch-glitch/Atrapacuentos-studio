/* 📥 Personaje desde hoja de piezas.
   Subes UNA imagen con las piezas del personaje separadas (cabeza, cuello, cuerpo, cola, patas…) sobre fondo blanco o transparente.
   1) El programa recorta cada pieza sola y adivina qué es por su forma (aprende de tus correcciones).
   2) Si subes también una imagen del personaje ya armado (referencia), acomoda cada pieza en su lugar comparando colores, bordes y silueta.
      Sin referencia las arma en una posición típica y tú las mueves con el mouse.
   3) Busca dónde se tocan las piezas y las une ahí (punto donde se dobla cada una).
   4) «Rellenar uniones»: debajo de cada pata y de la cola queda un parche hecho con su propio dibujo, así al moverse no se ve el corte.
   El resultado es un personaje del motor de piezas (SerieRig): camina, habla y se guarda en «Mis personajes».
   Basado en el «Creador procedural» (HTML) de la persona; sin IA ni internet. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const cvs=(w,h)=>{const c=document.createElement("canvas");c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
const ctx=c=>c.getContext("2d",{willReadFrequently:true});
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const TAU=Math.PI*2;
const espera=()=>new Promise(r=>setTimeout(r,0));

/* ---------- papeles de cada pieza ---------- */
const ROLES=[["cuerpo","Cuerpo"],["cabeza","Cabeza"],["mandibula","Mandíbula (boca que se abre)"],["cuello","Cuello"],["cola","Cola"],
  ["pdc","Pata delantera (cerca)"],["pdl","Pata delantera (lejos)"],["ptc","Pata trasera (cerca)"],["ptl","Pata trasera (lejos)"],
  ["espinas","Espinas o cresta (sigue al cuerpo)"],["oreja","Oreja"],["ala","Ala"],["otro","Otra parte (sigue al cuerpo)"],["","— no usar —"]];
const ROLES_BI={pdc:"Brazo (cerca)",pdl:"Brazo (lejos)",ptc:"Pierna (cerca)",ptl:"Pierna (lejos)"};
const UNICOS=new Set(["cuerpo","cabeza","mandibula","cuello","cola","pdc","pdl","ptc","ptl","espinas"]);
const PATAS=["pdc","pdl","ptc","ptl"];
const nomRol=r=>(S&&S.tipo==="bipedo"&&ROLES_BI[r])||(ROLES.find(x=>x[0]===r)||[0,r])[1];
/* proporciones típicas: [ancho/alto, área comparada con el cuerpo] */
const PRI={cuerpo:[1.5,1],cola:[2.6,.4],cabeza:[1.3,.35],cuello:[.8,.22],mandibula:[2.2,.1],espinas:[3.2,.08],ptc:[.65,.25],ptl:[.65,.23],pdc:[.6,.15],pdl:[.6,.14],oreja:[.6,.04]};
/* para encajar con la referencia se usan los nombres del creador original */
const K={cuerpo:"body",cabeza:"head",cola:"tail",cuello:"neck",espinas:"spikes",mandibula:"jaw",pdc:"legNearF",pdl:"legFarF",ptc:"hindNear",ptl:"hindFar"};
const R_DE_K=Object.fromEntries(Object.entries(K).map(([a,b])=>[b,a]));
const PADRE=r=>r==="mandibula"||r==="oreja"?"cabeza":r==="cabeza"?"cuello":r==="cuerpo"||!r?null:"cuerpo";
/* orden de dibujo: atrás → adelante */
const ORDEN=["ptl","pdl","cola","ala","cuerpo","espinas","otro","ptc","pdc","cuello","oreja","mandibula","cabeza"];

let S=null,pvRaf=0;
function fresco(){return {hoja:null,piezas:[],cortes:[],corte:null,tipo:"cuadrupedo",mira:-1,pos:{},piv:{},ref:null,refT:null,rellenar:true,nombre:"Mi personaje",vista:"hoja",def:null,intentos:0,pvModo:"walk",msg:""};}

/* ---------- 1. recortar las piezas ---------- */
function quitarFondo(src){
  const W=src.width,H=src.height,c=cvs(W,H),x=ctx(c);x.drawImage(src,0,0);
  const id=x.getImageData(0,0,W,H),d=id.data,N=W*H;
  if(d[3]<200)return c; /* ya tiene fondo transparente */
  const cs=[0,W-1,(H-1)*W,N-1].map(i=>[d[i*4],d[i*4+1],d[i*4+2]]),bg=[0,1,2].map(k=>cs.reduce((a,q)=>a+q[k],0)/4);
  const parejo=!cs.some(q=>Math.hypot(q[0]-bg[0],q[1]-bg[1],q[2]-bg[2])>40);
  const esFondo=parejo?(i=>Math.hypot(d[i*4]-bg[0],d[i*4+1]-bg[1],d[i*4+2]-bg[2])<42):(i=>d[i*4]>226&&d[i*4+1]>226&&d[i*4+2]>226);
  const visto=new Uint8Array(N),pila=new Int32Array(N);let sp=0;const add=i=>{if(!visto[i]&&esFondo(i)){visto[i]=1;pila[sp++]=i;}};
  for(let i=0;i<W;i++){add(i);add(N-1-i);}for(let j=0;j<H;j++){add(j*W);add(j*W+W-1);}
  while(sp){const i=pila[--sp];d[i*4+3]=0;const px=i%W;if(px>0)add(i-1);if(px<W-1)add(i+1);if(i>=W)add(i-W);if(i<N-W)add(i+W);}
  x.putImageData(id,0,0);return c;
}
/* quita el halo claro que deja el fondo en el borde de cada pieza */
function sinHalo(c){
  const W=c.width,H=c.height,x=ctx(c),id=x.getImageData(0,0,W,H),d=id.data,A=(X,Y)=>X<0||Y<0||X>=W||Y>=H?0:d[(Y*W+X)*4+3],cl2=i=>d[i]>205&&d[i+1]>205&&d[i+2]>205;
  for(let pase=0;pase<2;pase++){const o=new Uint8ClampedArray(d);
    for(let y=0;y<H;y++)for(let X=0;X<W;X++){const i=(y*W+X)*4;if(!d[i+3]||!(A(X-1,y)<40||A(X+1,y)<40||A(X,y-1)<40||A(X,y+1)<40))continue;if(!cl2(i)&&d[i+3]>=250)continue;
      let r=0,g=0,b=0,n=0;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const X2=X+dx,Y2=y+dy;if(X2<0||Y2<0||X2>=W||Y2>=H)continue;const j=(Y2*W+X2)*4;if(d[j+3]>=250&&!cl2(j)){r+=d[j];g+=d[j+1];b+=d[j+2];n++;}}
      if(n){o[i]=r/n;o[i+1]=g/n;o[i+2]=b/n;}}
    d.set(o);}
  x.putImageData(id,0,0);return c;
}
/* separa las manchas de la hoja; los cortes (líneas que dibujó la persona) separan piezas que se tocan */
function detectar(hoja,cortes){
  const c=quitarFondo(hoja),W=c.width,H=c.height,d=ctx(c).getImageData(0,0,W,H).data,N=W*H,m=new Uint8Array(N);
  for(let i=0;i<N;i++)m[i]=d[i*4+3]>20?1:0;
  const RD=2,t=new Uint8Array(N),m2=new Uint8Array(N);
  for(let y=0;y<H;y++)for(let X=0;X<W;X++){let v=0;for(let q=-RD;q<=RD&&!v;q++){const z=X+q;if(z>=0&&z<W&&m[y*W+z])v=1;}t[y*W+X]=v;}
  for(let y=0;y<H;y++)for(let X=0;X<W;X++){let v=0;for(let q=-RD;q<=RD&&!v;q++){const z=y+q;if(z>=0&&z<H&&t[z*W+X])v=1;}m2[y*W+X]=v;}
  if(cortes&&cortes.length){const lc=cvs(W,H),lg=ctx(lc);lg.strokeStyle="#000";lg.lineWidth=RD*2+3;lg.lineCap="round";lg.lineJoin="round";
    for(const L of cortes){if(L.length<2)continue;lg.beginPath();L.forEach((p,i)=>i?lg.lineTo(p[0],p[1]):lg.moveTo(p[0],p[1]));lg.stroke();}
    const ld=lg.getImageData(0,0,W,H).data;for(let i=0;i<N;i++)if(ld[i*4+3]>60)m2[i]=0;}
  const lab=new Int32Array(N),pila=new Int32Array(N),cs=[];let L=0;
  for(let s0=0;s0<N;s0++){if(!m2[s0]||lab[s0])continue;L++;let sp=0,a=0,x0=W,x1=0,y0=H,y1=0;pila[sp++]=s0;lab[s0]=L;
    while(sp){const i=pila[--sp],px=i%W,py=(i/W)|0;if(m[i])a++;if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;
      if(px>0&&m2[i-1]&&!lab[i-1]){lab[i-1]=L;pila[sp++]=i-1;}if(px<W-1&&m2[i+1]&&!lab[i+1]){lab[i+1]=L;pila[sp++]=i+1;}
      if(py>0&&m2[i-W]&&!lab[i-W]){lab[i-W]=L;pila[sp++]=i-W;}if(py<H-1&&m2[i+W]&&!lab[i+W]){lab[i+W]=L;pila[sp++]=i+W;}}
    cs.push({L,a,x0,x1,y0,y1});}
  /* los píxeles que quedaron bajo la línea de corte van con la pieza más cercana */
  if(cortes&&cortes.length){const R=RD*2+4,nl=Int32Array.from(lab);
    for(let i=0;i<N;i++){if(!m[i]||lab[i])continue;const px=i%W,py=(i/W)|0;let bd=1e9,bl=0;
      for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){const X=px+dx,Y=py+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const l=lab[Y*W+X];if(l){const dd=dx*dx+dy*dy;if(dd<bd){bd=dd;bl=l;}}}
      if(bl){nl[i]=bl;const q=cs[bl-1];q.a++;if(px<q.x0)q.x0=px;if(px>q.x1)q.x1=px;if(py<q.y0)q.y0=py;if(py>q.y1)q.y1=py;}}
    lab.set(nl);}
  if(!cs.length)return [];
  const orden=cs.slice().sort((p,q)=>q.a-p.a),min=Math.max(150,orden[0].a*.01);
  return orden.filter(q=>q.a>=min).slice(0,30).map((q,k)=>{const w=q.x1-q.x0+1,h=q.y1-q.y0+1,o=cvs(w,h),x=ctx(o),od=x.createImageData(w,h);
    for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const i=(q.y0+yy)*W+q.x0+xx;if(lab[i]===q.L&&m[i]){const p=(yy*w+xx)*4,s=i*4;od.data[p]=d[s];od.data[p+1]=d[s+1];od.data[p+2]=d[s+2];od.data[p+3]=d[s+3];}}
    x.putImageData(od,0,0);return {id:"h"+k,cv:sinHalo(o),bx:q.x0,by:q.y0,role:""};});
}
function rasgos(p){const c=p.cv,w=c.width,h=c.height,d=ctx(c).getImageData(0,0,w,h).data;let n=0,l=0;for(let i=0;i<w*h;i+=3)if(d[i*4+3]>200){n++;l+=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;}p.asp=w/h;p.ar=n*3;p.lu=n?l/n:0;}

/* ---------- adivinar qué pieza es cada una (y aprender de las correcciones) ---------- */
const CLAVE_AP="atr_hoja_aprende";
const aprendido=()=>{try{return JSON.parse(localStorage.getItem(CLAVE_AP)||"[]");}catch(e){return [];}};
function aprender(p){if(!p.role||!S||!S.piezas.length)return;const big=Math.max(...S.piezas.map(q=>q.ar||1));
  try{localStorage.setItem(CLAVE_AP,JSON.stringify([...aprendido(),[S.tipo,p.role,p.asp,p.ar/big,p.lu]].slice(-400)));}catch(e){}}
function adivinar(piezas,tipo){
  piezas.forEach(p=>{p.role="";rasgos(p);});if(!piezas.length)return;
  const big=Math.max(...piezas.map(q=>q.ar)),mem=aprendido().filter(m=>m[0]===tipo),pares=[];
  for(const p of piezas)for(const r in PRI){
    const costo=(a,v)=>Math.abs(Math.log(p.asp/a))+.8*Math.abs(Math.log(Math.max(1e-4,p.ar/big)/v));
    let c=costo(PRI[r][0],PRI[r][1]);for(const m of mem)if(m[1]===r)c=Math.min(c,costo(m[2],m[3])*.7+Math.abs(p.lu-m[4])/400-.1);pares.push([c,p,r]);}
  const usado={},poner=(p,r)=>{if(p&&!p.role&&!(UNICOS.has(r)&&usado[r])){p.role=r;usado[r]=p;}};
  poner(piezas.slice().sort((a,b)=>b.ar-a.ar)[0],"cuerpo");
  for(const [c,p,r] of pares.sort((a,b)=>a[0]-b[0]))if(c<2.2||r!=="oreja")poner(p,r);
  /* si faltan patas, las piezas altas y delgadas que quedaron como oreja u otra parte pasan a ser patas */
  {const libres=PATAS.filter(r=>!usado[r]);const cand=piezas.filter(p=>(p.role==="oreja"||p.role==="otro"||!p.role)&&p.asp<.75&&p.ar/big>.02).sort((a,b)=>b.ar-a.ar);
   for(const r of libres){const p=cand.shift();if(!p)break;p.role=r;usado[r]=p;}}
  /* patas: las dos más grandes son las traseras; de cada par, la más clara es la de cerca */
  const pt=PATAS.map(r=>usado[r]).filter(Boolean).sort((a,b)=>b.ar-a.ar);
  if(pt.length>=2&&!mem.length){const tras=pt.slice(0,2),del=pt.slice(2);
    const asigna=(L,cerca,lejos)=>{L.sort((a,b)=>b.lu-a.lu);if(L[0])L[0].role=cerca;if(L[1])L[1].role=lejos;};
    asigna(tras,"ptc","ptl");asigna(del,"pdc","pdl");}
  else{for(const [n,f] of [["ptc","ptl"],["pdc","pdl"]]){const a=usado[n],b=usado[f];if(a&&b&&b.lu>a.lu&&a.role===n&&b.role===f){a.role=f;b.role=n;}}}
  for(const p of piezas)if(!p.role)p.role=p.ar/big>.01?"otro":"";
}
const porRol=()=>{const o={};for(const p of S.piezas)if(p.role&&!o[p.role])o[p.role]=p;return o;};

/* ---------- 2a. armado típico (sin referencia) ---------- */
/* posiciones relativas al cuerpo (su esquina en 0,0), para un animal que mira a la IZQUIERDA; se refleja si mira a la derecha */
function armadoTipico(cv,tipo,mira){
  const b=cv.cuerpo;if(!b)return {};const bw=b.width,bh=b.height,pos={cuerpo:[0,0]},bi=tipo==="bipedo";
  const A=bi?[bw*.18,bh*.25]:[bw*.1,bh*.3];let nt=A;
  if(cv.cuello){const n=cv.cuello;pos.cuello=[A[0]-n.width/2,A[1]-n.height*.9];nt=[A[0],pos.cuello[1]+n.height*.08];}
  if(cv.cabeza){const h=cv.cabeza;pos.cabeza=[nt[0]-h.width*.78,nt[1]-h.height*.72];
    if(cv.mandibula)pos.mandibula=[pos.cabeza[0]+h.width*.08,pos.cabeza[1]+h.height*.72];
    if(cv.oreja)pos.oreja=[pos.cabeza[0]+h.width*.6-cv.oreja.width/2,pos.cabeza[1]-cv.oreja.height*.75];}
  if(cv.cola)pos.cola=[bw*.94,bh*.55-cv.cola.height/2];
  if(cv.espinas)pos.espinas=[bw/2-cv.espinas.width/2+bw*.03,-cv.espinas.height*.68];
  if(cv.ala)pos.ala=[bw*.4-cv.ala.width/2,-cv.ala.height*.6];
  if(cv.otro)pos.otro=[bw/2-cv.otro.width/2,bh*.2-cv.otro.height/2];
  const P=bi?{pdl:[bw*.22,bh*.35],pdc:[bw*.32,bh*.35],ptl:[bw*.55,bh*.75],ptc:[bw*.68,bh*.75]}:{pdl:[bw*.2,bh*.72],pdc:[bw*.38,bh*.72],ptl:[bw*.7,bh*.72],ptc:[bw*.84,bh*.72]};
  for(const k in P)if(cv[k])pos[k]=[P[k][0]-cv[k].width/2,P[k][1]-cv[k].height*.1];
  if(mira===1)for(const k in pos){const w=k==="cuerpo"?bw:cv[k].width;pos[k]=[bw-(pos[k][0]+w),pos[k][1]];}
  return pos;
}
function armarTipico(){
  const R=porRol(),cv={};for(const r in R)cv[r]=R[r].cv;const pos=armadoTipico(cv,S.tipo,S.mira);
  S.pos={};for(const p of S.piezas){if(!p.role)continue;const q=pos[p.role];
    if(q&&R[p.role]===p)S.pos[p.id]={x:q[0],y:q[1],s:1};
    else{const b=cv.cuerpo;S.pos[p.id]={x:b?b.width/2-p.cv.width/2:0,y:b?-p.cv.height*.5:0,s:1};}}
  S.refT=null;
}

/* ---------- 2b. acomodar las piezas con la imagen de referencia ---------- */
/* compara colores y bordes de cada pieza contra la referencia, con posiciones típicas como guía y lo que tapa cada pieza;
   al final mueve cada pieza para que el conjunto calce con la silueta (IoU). Devuelve posiciones en píxeles de la referencia reducida. */
async function encajarRef(ref,parts,onp,opt){
  opt=opt||{};const WK=opt.wk||480,ST=opt.step||3,CAP=70;
  const k=Math.min(1,WK/Math.max(ref.width,ref.height)),W=Math.round(ref.width*k),H=Math.round(ref.height*k),rc=cvs(W,H);ctx(rc).drawImage(ref,0,0,W,H);
  const rd=ctx(rc).getImageData(0,0,W,H).data;
  let BM=null,ATT=0;
  const DT=(()=>{const d=new Float32Array(W*H).fill(1e4),A=(x,y)=>rd[(Math.min(H-1,y)*W+Math.min(W-1,x))*4+3]>128,G=(i,j)=>{const a=(j*W+i)*4,b=(Math.min(H-1,j+1)*W+Math.min(W-1,i+1))*4;return(Math.abs(rd[a]-rd[b])+Math.abs(rd[a+1]-rd[b+1])+Math.abs(rd[a+2]-rd[b+2]))/3;};
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(A(x,y)&&(!A(x+1,y)||!A(x,y+1)||!(x&&A(x-1,y))||!(y&&A(x,y-1))||G(x,y)>38))d[y*W+x]=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(x)d[i]=Math.min(d[i],d[i-1]+1);if(y){d[i]=Math.min(d[i],d[i-W]+1);if(x)d[i]=Math.min(d[i],d[i-W-1]+1.4);if(x<W-1)d[i]=Math.min(d[i],d[i-W+1]+1.4);}}
    for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;if(x<W-1)d[i]=Math.min(d[i],d[i+1]+1);if(y<H-1){d[i]=Math.min(d[i],d[i+W]+1);if(x<W-1)d[i]=Math.min(d[i],d[i+W+1]+1.4);if(x)d[i]=Math.min(d[i],d[i+W-1]+1.4);}}return d;})();
  const raster=(c,s)=>{const w=Math.max(4,Math.round(c.width*s)),h=Math.max(4,Math.round(c.height*s)),t=cvs(w,h),x=ctx(t);x.drawImage(c,0,0,w,h);return {w,h,d:x.getImageData(0,0,w,h).data};};
  const muestra=(c,s)=>{const {w,h,d}=raster(c,s),ix=[];for(let i=0;i<w*h;i++)if(d[i*4+3]>200)ix.push(i);const st=Math.max(1,Math.floor(ix.length/260)),Sm=[];
    for(let q=0;q<ix.length;q+=st){const i=ix[q];Sm.push(i%w,(i/w)|0,d[i*4],d[i*4+1],d[i*4+2]);}
    const E=[],al=(i,j)=>i<0||j<0||i>=w||j>=h?0:d[(j*w+i)*4+3];for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(d[(j*w+i)*4+3]>200&&(al(i+1,j)<50||al(i-1,j)<50||al(i,j+1)<50||al(i,j-1)<50))E.push(i,j);
    const se=Math.max(1,Math.floor(E.length/360)*2),EE=[];for(let q=0;q<E.length;q+=se)EE.push(E[q],E[q+1]);return {w,h,S:Float32Array.from(Sm),E:Int16Array.from(EE)};};
  let OCC=null;
  const puntaje=(sm,px,py)=>{const Sm=sm.S,n=Sm.length/5;let t=0,ins=0;for(let q=0;q<n;q++){const o=q*5,i=((py+Sm[o+1])*W+px+Sm[o])*4;if(ATT&&BM&&BM[i>>2])ins++;let e;if(OCC&&OCC[i>>2])e=12;else if(rd[i+3]<128)e=CAP;else{e=(Math.abs(rd[i]-Sm[o+2])+Math.abs(rd[i+1]-Sm[o+3])+Math.abs(rd[i+2]-Sm[o+4]))/3;if(e>CAP)e=CAP;}t+=e;}
    let v=t/Math.max(1,n);if(ATT&&BM)v+=ATT*Math.max(0,ins/Math.max(1,n)-.4);
    if(sm.E&&sm.E.length){const E=sm.E,m=E.length/2;let q2=0;for(let q=0;q<m;q++){const j=(py+E[q*2+1])*W+px+E[q*2];if(OCC&&OCC[j])continue;q2+=Math.min(DT[j],10);}v+=1.6*q2/m;}return v;};
  const mejor=(c,s,box,step,evita,occ,guia)=>{OCC=occ||null;const sm=muestra(c,s);let bs=1e9,bx=0,by=0;const xa=Math.max(0,box[0]),xb=Math.min(W-sm.w,box[1]),ya=Math.max(0,box[2]),yb=Math.min(H-sm.h,box[3]);
    for(let py=ya;py<=yb;py+=step)for(let px=xa;px<=xb;px+=step){if(evita&&evita(px+sm.w/2,py+sm.h/2,sm))continue;const v=puntaje(sm,px,py)+(guia?guia(px,py,sm):0);if(v<bs){bs=v;bx=px;by=py;}}
    return {v:bs,x:bx,y:by,s,sm};};
  const todo=[0,W,0,H],m={},malas=[],b=parts.body,patas=["legNearF","hindNear","legFarF","hindFar"];
  if(!b)throw new Error("sin cuerpo");
  /* 1) cuerpo: escala esperada por áreas + mejor coincidencia */
  const cnt=c=>{const d=ctx(c).getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=16)if(d[i]>200)n++;return n*4;};
  let Ar=0;for(let i=3;i<rd.length;i+=4)if(rd[i]>128)Ar++;let Ap=0;for(const r in parts)Ap+=cnt(parts[r]);
  const s0=Math.sqrt(Ar/Math.max(1,Ap))*1.08,rs=[];for(let i=0;i<14;i++){const s=s0*(.72+.62*i/13);if(b.height*s>H||b.width*s>W)continue;rs.push(mejor(b,s,todo,ST));}
  if(!rs.length)throw new Error("escala");const pen=r=>r.v+35*Math.abs(Math.log(r.s/s0));let bb=rs.sort((p,q)=>pen(p)-pen(q))[0];
  for(const f of [.95,1.05,.98,1.02]){const r=mejor(b,bb.s*f,[bb.x-4,bb.x+4,bb.y-4,bb.y+4],1);if(r.v<bb.v)bb=r;}
  if(bb.v>76)throw new Error("cuerpo");
  let sB=bb.s;m.body={x:bb.x,y:bb.y,s:sB,v:bb.v,w:bb.sm.w,h:bb.sm.h};
  const bm=raster(b,sB),occ=new Uint8Array(W*H);for(let y=0;y<bm.h;y++)for(let x=0;x<bm.w;x++)if(bm.d[(y*bm.w+x)*4+3]>128&&bb.y+y<H&&bb.x+x<W)occ[(bb.y+y)*W+bb.x+x]=1;
  BM=occ;
  /* 2) posiciones típicas como guía (también en espejo) */
  const D=opt.tipicas||{},bwr=b.width*sB,mbx=bb.x,mby=bb.y;
  const guiaDe=r=>{const d0=D[r];if(!d0)return null;const dx=d0[0]*sB,dy=d0[1]*sB;return (px,py,sm)=>{const d1=Math.hypot(px-mbx-dx,py-mby-dy),d2=Math.hypot(px-(mbx+bwr-dx-sm.w),py-mby-dy);return 14*Math.min(d1,d2)/bwr;};};
  const penPata=(px,py,sm,rl)=>{const dv=m.head&&m.tail?Math.sign(m.tail.x-m.head.x):0,cx=px+sm.w/2,sd=(cx-(mbx+bwr/2))*dv,sp=dv?(rl.startsWith("hind")?Math.max(0,-sd-.05*bwr):Math.max(0,sd-.05*bwr))*120/bwr:0,dx=Math.max(0,mbx-cx,cx-(mbx+bwr)),ty=py-mby,dy=Math.max(0,.25*bm.h-ty,ty-.95*bm.h);return 140*dx/bwr+140*dy/bm.h+sp;};
  /* 3) resto de piezas, de las visibles a las ocultas */
  const seq=["head","tail","neck","spikes","jaw","legNearF","hindNear","legFarF","hindFar"].filter(r=>parts[r]),puestas=[];let n=0;
  for(const r of seq){onp&&onp(++n,seq.length+1);await espera();ATT=["head","tail","neck"].includes(r)?60:0;
    const PM={jaw:"head",legFarF:"legNearF",hindFar:"hindNear"}[r],pp=PM&&m[PM],bS=pp?pp.s:sB;
    const bBox=(!pp?todo:r==="jaw"?[pp.x-.25*pp.w,pp.x+1.25*pp.w,pp.y-.1*pp.h,pp.y+1.3*pp.h]:[pp.x-1.3*pp.w,pp.x+1.3*pp.w,pp.y-.25*pp.h,pp.y+.25*pp.h]).map(Math.round);
    const c=parts[r],esPata=patas.includes(r),oc=["legFarF","hindFar","tail"].includes(r)?occ:null,g0=guiaDe(r),gu=esPata?(a,b2,c2)=>(g0?g0(a,b2,c2):0)+penPata(a,b2,c2,r):g0;
    const par=({legFarF:"legNearF",hindFar:"hindNear"})[r],pt=par&&m[par]?{cx:m[par].x+m[par].w/2,by:m[par].y+m[par].h}:null;
    /* la cola va al lado contrario de la cabeza y el cuello del mismo lado */
    const lado=m.head?Math.sign(m.head.x+m.head.w/2-(mbx+bwr/2)):0,evLado=lado&&(r==="tail"||r==="neck")?(cx=>r==="tail"?(cx-(mbx+bwr/2))*lado>0:(cx-(mbx+bwr/2))*lado<-.1*bwr):null;
    const evita0=esPata?(cx,cy,sm)=>puestas.some(q=>Math.hypot(q[0]-cx,q[1]-cy)<.35*Math.min(sm.w,sm.h))||(pt&&(Math.abs(cy+sm.h/2-pt.by)>.3*sm.h||Math.abs(cx-pt.cx)>1.4*sm.w)):null,evita=evLado?(cx,cy,sm)=>evLado(cx)||(evita0?evita0(cx,cy,sm):false):evita0;let bt=null;
    for(const f of [.88,.94,1,1.06,1.12]){const q=mejor(c,bS*f,bBox,ST,evita,oc,gu);q.v+=30*Math.abs(Math.log(f));if(!bt||q.v<bt.v)bt=q;}
    for(const f of [.97,1.03]){const q=mejor(c,bt.s*f,[bt.x-4,bt.x+4,bt.y-4,bt.y+4],1,evita,oc,gu);if(q.v<bt.v)bt=q;}
    const q=mejor(c,bt.s,[bt.x-3,bt.x+3,bt.y-3,bt.y+3],1,evita,oc,gu);if(q.v<bt.v)bt=q;
    if(bt.v>72){malas.push(r);continue;}m[r]={x:bt.x,y:bt.y,s:bt.s,v:bt.v,w:bt.sm.w,h:bt.sm.h};if(esPata)puestas.push([bt.x+bt.sm.w/2,bt.y+bt.sm.h/2]);}
  ATT=0;
  /* 4) segunda pasada: cada pieza se afina ignorando lo que otras le tapan */
  const ZO=["hindFar","legFarF","tail","body","spikes","hindNear","legNearF","neck","jaw","head"];onp&&onp(seq.length+1,seq.length+1);await espera();
  const delante=r=>{const mk=new Uint8Array(W*H);for(const q of ZO.slice(ZO.indexOf(r)+1)){const mq=m[q];if(!mq||!parts[q])continue;const a=raster(parts[q],mq.s);for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++)if(a.d[(y*a.w+x)*4+3]>128&&mq.y+y<H&&mq.x+x<W&&mq.y+y>=0&&mq.x+x>=0)mk[(mq.y+y)*W+mq.x+x]=1;}return mk;};
  for(const r of ["body",...seq]){const mq=m[r];if(!mq)continue;const c=parts[r],oc=delante(r),gu=r==="body"?null:guiaDe(r),esPata=patas.includes(r),
    ev=esPata?(cx,cy,sm)=>patas.some(q=>q!==r&&m[q]&&Math.hypot(m[q].x+m[q].w/2-cx,m[q].y+m[q].h/2-cy)<.35*Math.min(sm.w,sm.h)):null;
    let bt=mejor(c,mq.s,[mq.x,mq.x,mq.y,mq.y],1,null,oc,gu);
    for(const f of [.96,1,1.04]){const q=mejor(c,mq.s*f,[mq.x-6,mq.x+6,mq.y-6,mq.y+6],1,ev,oc,gu);if(q.v<bt.v-.3)bt=q;}
    m[r]={x:bt.x,y:bt.y,s:bt.s,v:bt.v,w:bt.sm.w,h:bt.sm.h};}
  /* 5) la escala debe hacer que el conjunto ocupe justo la referencia */
  let sBf=m.body.s;const ids=Object.keys(m),resolver=(p,z,Lm)=>{let lo=.05,hi=3;for(let it=0;it<40;it++){const mid=(lo+hi)/2;let mx=-1e9;for(const r of ids)mx=Math.max(mx,m[r][p]+parts[r][z]*mid);mx>Lm?hi=mid:lo=mid;}return (lo+hi)/2;};
  const sx=resolver("x","width",W),sy=resolver("y","height",H),sN=(sx+sy)/2;
  if(Math.abs(sx-sy)/sN<.25&&sN>sBf*.7&&sN<sBf*1.5){const g=sN/sBf;for(const r of ids)m[r].s*=g;sBf=sN;}
  /* 6) ajuste fino por silueta: mueve cada pieza para que el conjunto se superponga mejor con la referencia (IoU) */
  const RM=new Uint8Array(W*H);for(let i=0;i<W*H;i++)RM[i]=rd[i*4+3]>128?1:0;const RS={},cov=new Uint16Array(W*H);for(const r of ids)RS[r]=raster(parts[r],m[r].s);
  const pinta=(r,g)=>{const a=RS[r],q=m[r];for(let y=0;y<a.h;y++){const Y=q.y+y;if(Y<0||Y>=H)continue;for(let x=0;x<a.w;x++){const X=q.x+x;if(X>=0&&X<W&&a.d[(y*a.w+x)*4+3]>128)cov[Y*W+X]+=g;}}};
  ids.forEach(r=>pinta(r,1));const iou=()=>{let i=0,u=0;for(let q=0;q<W*H;q++){const c=cov[q]>0;if(c&&RM[q])i++;if(c||RM[q])u++;}return u?i/u:0;};let cur=iou();
  for(let it=0;it<3;it++){await espera();for(const r of ids){if(r==="body")continue;for(const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,-1]]){pinta(r,-1);m[r].x+=dx;m[r].y+=dy;pinta(r,1);const v=iou();if(v>cur+1e-4)cur=v;else{pinta(r,-1);m[r].x-=dx;m[r].y-=dy;pinta(r,1);}}}}
  const cx=q=>m[q]&&m[q].x+m[q].w/2,bx=cx("body"),cuerda=!m.head||!m.tail||(cx("head")-bx)*(cx("tail")-bx)<0,B=m.body,
    patasOk=patas.every(r=>{const q=m[r];return !q||(q.y+q.h>B.y+B.h*.95&&q.y<B.y+B.h*.85&&cx(r)>B.x-B.w*.1&&cx(r)<B.x+B.w*1.1);}),
    vert=["head","neck","tail"].every(r=>!m[r]||m[r].y+m[r].h/2<B.y+B.h*.85);
  const ok=cur>=.5&&cuerda&&patasOk&&vert&&malas.length<=Math.ceil(Object.keys(parts).length/3);
  return {m,sB:sBf,malas,iou:cur,W,H,k,ok};
}
async function encajar(onp){
  const R=porRol(),parts={};for(const r in K)if(R[r])parts[K[r]]=R[r].cv;
  if(!parts.body)throw new Error("Falta marcar cuál pieza es el cuerpo.");
  const cv={};for(const r in R)cv[r]=R[r].cv;const tip=armadoTipico(cv,S.tipo,-1),tipicas={};for(const r in tip)if(K[r])tipicas[K[r]]=tip[r];
  S.intentos++;const n=S.intentos;
  const M=await encajarRef(S.ref,parts,onp,{wk:480+80*(n%3),step:n%2?3:2,tipicas});
  /* mira hacia donde está la cabeza */
  const mb=M.m.body;if(M.m.head)S.mira=(M.m.head.x+M.m.head.w/2)<(mb.x+mb.w/2)?-1:1;
  armarTipico();/* lo que no se pudo encajar queda en su lugar típico */
  for(const kk in M.m){const r=R_DE_K[kk],p=R[r];if(!p)continue;const q=M.m[kk];S.pos[p.id]={x:(q.x-mb.x)/M.sB,y:(q.y-mb.y)/M.sB,s:q.s/M.sB};}
  S.refT={k:M.k,ox:mb.x,oy:mb.y,sB:M.sB};
  return M;
}

/* ---------- 3. uniones: dónde se tocan las piezas ---------- */
function puntos(p,pos){const c=p.cv,d=ctx(c).getImageData(0,0,c.width,c.height).data,o=[];
  for(let j=0;j<=36;j++)for(let i=0;i<=36;i++){const X=Math.round(i/36*(c.width-1)),Y=Math.round(j/36*(c.height-1));if(d[(Y*c.width+X)*4+3]>60)o.push([pos.x+X*pos.s,pos.y+Y*pos.s]);}return o;}
function unir(){
  const R=porRol(),cuerpo=R.cuerpo;S.piv={};if(!cuerpo)return 0;const pc=S.pos[cuerpo.id],bw=cuerpo.cv.width*pc.s,bh=cuerpo.cv.height*pc.s;let n=0;
  S.piv[cuerpo.id]=[pc.x+bw/2,pc.y+bh*.6];
  for(const p of S.piezas){if(!p.role||p===cuerpo||!S.pos[p.id])continue;const pos=S.pos[p.id],w=p.cv.width*pos.s,h=p.cv.height*pos.s;
    if(p.role==="espinas"||p.role==="otro"||R[p.role]!==p&&!["oreja"].includes(p.role)){S.piv[p.id]=S.piv[cuerpo.id];continue;}
    let par=R[PADRE(p.role)]||cuerpo;if(par===p)par=cuerpo;const pp=S.pos[par.id];if(!pp){S.piv[p.id]=[pos.x+w/2,pos.y];continue;}
    const A=puntos(p,pos),B=puntos(par,pp),tol=Math.max(4,bw*.015);let sx=0,sy=0,k=0,bd=1e9,bq=null,lejos=null,lv=-1e9;
    for(const a of A)for(const b of B){const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d<tol){const q=[(a[0]+b[0])/2,(a[1]+b[1])/2];sx+=q[0];sy+=q[1];k++;
        /* la mandíbula se dobla en su extremo de atrás (el más lejos de la punta del hocico) */
        const v=-S.mira*q[0];if(v>lv){lv=v;lejos=q;}}
      if(d<bd){bd=d;bq=[(a[0]+b[0])/2,(a[1]+b[1])/2];}}
    let pv;
    if(p.role==="mandibula")pv=lejos||[S.mira<0?pos.x+w*.9:pos.x+w*.1,pos.y+h*.15];
    else if(k){pv=[sx/k,sy/k];n++;}
    else if(bd<bw*.12){pv=bq;n++;}
    else pv=PATAS.includes(p.role)?[pos.x+w/2,pos.y+h*.1]:p.role==="cola"?[S.mira<0?pos.x+w*.05:pos.x+w*.95,pos.y+h/2]:[pos.x+w/2,pos.y+h*.9];
    /* en patas, el pivote no puede quedar muy abajo (sería la rodilla) */
    if(PATAS.includes(p.role))pv=[pv[0],Math.min(pv[1],pos.y+h*.3)];
    S.piv[p.id]=pv;}
  return n;
}

/* ---------- 4. armar el personaje para el motor ---------- */
function escalada(p,s){if(Math.abs(s-1)<.01)return p.cv;const c=cvs(p.cv.width*s,p.cv.height*s),g=ctx(c);g.imageSmoothingQuality="high";g.drawImage(p.cv,0,0,c.width,c.height);return c;}
function parche(img,pvLocal,r){
  const c=cvs(r*2,r*2),g=ctx(c);g.drawImage(img,r-pvLocal[0],r-pvLocal[1]);
  const gr=g.createRadialGradient(r,r,r*.55,r,r,r);gr.addColorStop(0,"#000");gr.addColorStop(1,"rgba(0,0,0,0)");
  g.globalCompositeOperation="destination-in";g.fillStyle=gr;g.fillRect(0,0,r*2,r*2);return c;}
/* «malla única»: cada pieza se estira unos píxeles hacia donde está la pieza vecina (solo ahí, el borde de afuera no cambia),
   así las piezas se traslapan un poco y no queda una rayita clara entre ellas */
function sellar(lista,pad){
  const out=[];
  for(const A of lista){const w=A.img.width+pad*2,h=A.img.height+pad*2,c=cvs(w,h),g=ctx(c);g.drawImage(A.img,pad,pad);
    const o=cvs(w,h),og=ctx(o);/* zona de la pieza vecina, un poco agrandada: también cierra rendijas pequeñas entre piezas */
    for(const B of lista)if(B!==A){og.drawImage(B.img,B.X-A.X+pad,B.Y-A.Y+pad);for(let r=2;r<=pad;r+=2)for(let k=0;k<8;k++)og.drawImage(B.img,B.X-A.X+pad+Math.round(r*Math.cos(k*TAU/8)),B.Y-A.Y+pad+Math.round(r*Math.sin(k*TAU/8)));}
    const id=g.getImageData(0,0,w,h),d=id.data,od=og.getImageData(0,0,w,h).data;
    for(let it=0;it<pad;it++){const src=new Uint8ClampedArray(d);
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(src[i*4+3]>=250||od[i*4+3]<40)continue;
        let r=0,gg=0,bb=0,n=0;for(const j of [i-1,i+1,i-w,i+w]){if(src[j*4+3]>=250){r+=src[j*4];gg+=src[j*4+1];bb+=src[j*4+2];n++;}}
        if(n){d[i*4]=r/n;d[i*4+1]=gg/n;d[i*4+2]=bb/n;d[i*4+3]=255;}}}
    g.putImageData(id,0,0);out.push({img:c,X:A.X-pad,Y:A.Y-pad});}
  return out;
}
function armarDef(){
  const R=porRol(),cuerpo=R.cuerpo;if(!cuerpo||!S.pos[cuerpo.id])return null;
  const usadas=S.piezas.filter(p=>p.role&&S.pos[p.id]);
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of usadas){const q=S.pos[p.id];x0=Math.min(x0,q.x);y0=Math.min(y0,q.y);x1=Math.max(x1,q.x+p.cv.width*q.s);y1=Math.max(y1,q.y+p.cv.height*q.s);}
  const pad=12,ox=pad-x0,oy=pad-y0,W=Math.ceil(x1-x0+pad*2),H=Math.ceil(y1-y0+pad*2),mira=S.mira;
  const nombre={},cuenta={};for(const p of usadas){const base={pdc:"pata_dc",pdl:"pata_dl",ptc:"pata_tc",ptl:"pata_tl"}[p.role]||p.role;cuenta[base]=(cuenta[base]||0)+1;nombre[p.id]=base+(cuenta[base]>1?"_"+cuenta[base]:"");}
  const pvDe=p=>{const v=S.piv[p.id]||[S.pos[p.id].x,S.pos[p.id].y];return [Math.round(v[0]+ox),Math.round(v[1]+oy)];};
  const lejos=p=>{const q=S.pos[p.id],pv=pvDe(p),w=p.cv.width*q.s,h=p.cv.height*q.s,X=q.x+ox,Y=q.y+oy;return Math.max(Math.hypot(X-pv[0],Y-pv[1]),Math.hypot(X+w-pv[0],Y-pv[1]),Math.hypot(X-pv[0],Y+h-pv[1]),Math.hypot(X+w-pv[0],Y+h-pv[1]));};
  /* cuello, cabeza, mandíbula y orejas se curvan juntos desde la base del cuello: así la cabeza nunca se despega */
  let curva=null;if(R.cuello){const pv=pvDe(R.cuello);curva={x:pv[0],y:pv[1],amp:.1,mx:Math.max(90,lejos(R.cuello)*.9),ph:.6};}
  const bi=S.tipo==="bipedo",cab=R.cabeza?nombre[R.cabeza.id]:null;let orejas=0;
  const mov=p=>{const r=p.role,q=S.pos[p.id],h=p.cv.height*q.s,pv=pvDe(p),L=lejos(p);
    switch(r){
      case "cuerpo":return {ai:.01};
      case "cabeza":return Object.assign({aw:.02,pw:.6,ta:.045},curva?{bend:curva}:{ai:.02});
      case "mandibula":return Object.assign({ta:mira<0?-.45:.45,jaw:1},cab?{par:cab}:{},curva?{bend:curva}:{});
      case "cuello":return {bend:curva,aw:.02,pw:.5,ai:.015};
      case "cola":return {wave:{x:pv[0],y:pv[1],amp:.2,len:Math.max(80,L*.55),mx:Math.max(120,L*1.05),ph:1.1},aw:.05,pw:-1,ai:.03};
      case "pdc":case "pdl":case "ptc":case "ptl":{
        const fase={pdc:0,pdl:Math.PI,ptc:Math.PI,ptl:0}[r];
        if(bi&&(r==="pdc"||r==="pdl"))return {aw:.14,pw:fase,ai:.04};
        if(bi)return {aw:.32,pw:r==="ptc"?0:Math.PI,lift:[Math.max(8,h*.06),(r==="ptc"?0:Math.PI)+Math.PI]};
        return {aw:.3,pw:fase,lift:[Math.max(8,h*.06),fase+Math.PI]};}
      case "oreja":{const m={osc:[0,.1,1.4,orejas++]};if(curva)m.bend=curva;return m;}
      case "ala":return {osc:[0,.45,2.4]};
      default:return {par:nombre[cuerpo.id]};
    }};
  const rolMotor=r=>PATAS.includes(r)?(bi&&r[1]==="d"?"brazo":"pata"):r==="espinas"||r==="otro"?"otro":r;
  const piezas=[];
  const orden=usadas.slice().sort((a,b)=>ORDEN.indexOf(a.role)-ORDEN.indexOf(b.role));
  let imgs=orden.map(p=>{const q=S.pos[p.id];return {img:escalada(p,q.s),X:Math.round(q.x+ox),Y:Math.round(q.y+oy)};});
  if(S.rellenar)imgs=sellar(imgs,6);
  orden.forEach((p,i)=>{const {img,X,Y}=imgs[i],pv=pvDe(p),n=nombre[p.id];
    /* parche de unión: un disco del propio dibujo de la pata (o cola) que se queda pegado al cuerpo */
    if(S.rellenar&&(PATAS.includes(p.role)||p.role==="cola")){const r=Math.round(cl(Math.min(img.width,img.height)*.3,8,70));
      piezas.push({n:"union_"+n,x:pv[0]-r,y:pv[1]-r,w:r*2,h:r*2,pv:[pv[0],pv[1]],img:parche(img,[pv[0]-X,pv[1]-Y],r).toDataURL("image/png"),rol:"union",m:{par:nombre[cuerpo.id]}});}
    const pz={n,x:X,y:Y,w:img.width,h:img.height,pv,img:img.toDataURL("image/png"),rol:rolMotor(p.role),m:mov(p)};
    if(PATAS.includes(p.role))pz.lado=p.role[2]==="c"?"d":"i";
    piezas.push(pz);});
  for(const p of piezas)if(p.m&&p.m.par&&!piezas.some(q=>q.n===p.m.par))delete p.m.par;
  /* dónde pisa: lo más bajo de las patas (o del dibujo) */
  let pie=0;for(const p of piezas)if(p.rol==="pata"||p.rol==="cuerpo"||p.rol==="brazo"&&!bi)pie=Math.max(pie,p.y+p.h);if(!pie)pie=H-pad;
  const pc=piezas.find(p=>p.rol==="cuerpo"),alto=pie-Math.min(...piezas.map(p=>p.y));
  return {id:"c"+Date.now().toString(36),n:S.nombre||"Mi personaje",face:mira,w:W,h:H,feet:[Math.round(pc.x+pc.w/2),Math.round(pie)],esc:Math.min(1.2,480/Math.max(60,alto)),bob:Math.max(4,alto*.012),root:{pv:[Math.round(pc.x+pc.w/2),Math.round(pie)-20]},hoja:1,piezas};
}

/* ---------- interfaz ---------- */
function abrir(){let m=$("hojaDlg");if(!m){m=document.createElement("div");m.id="hojaDlg";m.className="modal";document.body.appendChild(m);}m.hidden=false;if(!S)S=fresco();render();}
function cerrar(){pararPrueba();const m=$("hojaDlg");if(m)m.hidden=true;}
function msg(h){S.msg=h;const e=$("hMsg");if(e)e.innerHTML=h;}
function render(){
  const m=$("hojaDlg"),hay=!!S.hoja,armado=hay&&Object.keys(S.pos).length>0;
  m.innerHTML=`<div class="mbox" style="max-width:1180px;max-height:94vh;overflow:auto"><h2>📥 Personaje desde hoja de piezas</h2>
  <p style="margin-top:0">Sube <b>una imagen con las piezas separadas</b> (cabeza, cuello, cuerpo, cola, patas…) sobre fondo blanco o transparente. El programa las recorta, adivina qué es cada una, las arma y las une solas.</p>
  <div style="display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px">
   <div>
    <div class="btns" style="margin-bottom:8px;align-items:center">
     <button id="hHoja" class="pri">🖼 1. Subir hoja de piezas</button>
     <button id="hRef" ${hay?"":"disabled"} title="Una imagen del personaje ya armado: el programa pone cada pieza en su lugar">🎯 2. Imagen de referencia (recomendado)</button>
     <button id="hReint" ${S.ref?"":"disabled"} title="Cada intento prueba otra resolución">🔁 Reintentar</button>
     <button id="hTip" ${hay?"":"disabled"} title="Arma las piezas en una posición típica, sin referencia">🧩 Armado típico</button>
     <button id="hCorte" ${hay?"":"disabled"} title="Si dos piezas se tocan en la hoja, dibuja una línea entre ellas para separarlas">✂ Separar piezas pegadas</button>
    </div>
    <div class="btns" style="margin-bottom:8px;align-items:center;font-size:12.5px">
     <select id="hTipo"><option value="cuadrupedo" ${S.tipo==="cuadrupedo"?"selected":""}>Cuadrúpedo (4 patas)</option><option value="bipedo" ${S.tipo==="bipedo"?"selected":""}>Bípedo (2 patas y brazos)</option></select>
     <span>Mira hacia:</span><button data-mira="-1" class="${S.mira<0?"on":""}">← izquierda</button><button data-mira="1" class="${S.mira>0?"on":""}">derecha →</button>
     <span style="margin-left:auto">Ver:</span><button data-vista="hoja" class="${S.vista==="hoja"?"on":""}" ${hay?"":"disabled"}>Hoja</button><button data-vista="armado" class="${S.vista==="armado"?"on":""}" ${armado?"":"disabled"}>Armado</button>
     <label ${S.ref&&S.vista==="armado"?"":"hidden"}><input type="checkbox" id="hCeb" ${S.cebolla?"checked":""}> 🧅 Referencia</label>
    </div>
    <div id="hMsg" style="min-height:34px;background:#232740;border-radius:9px;padding:8px 10px;margin-bottom:8px;font-size:12.5px"></div>
    <div style="background:#0e1016;border-radius:10px;padding:6px;text-align:center"><canvas id="hCv" style="max-width:100%;background:repeating-conic-gradient(#2a2f45 0% 25%,#232740 0% 50%) 0 0/20px 20px;border-radius:6px;touch-action:none"></canvas></div>
   </div>
   <div>
    <div class="card"><h4>🧩 Piezas encontradas</h4><div id="hList" style="max-height:300px;overflow:auto"></div><div class="sub" style="font-size:11px;opacity:.7">Si una quedó mal, cámbiala en su lista: el programa aprende para la próxima.</div></div>
    <div class="card"><h4>🔗 Uniones</h4><div class="btns"><button id="hUnir" ${armado?"":"disabled"}>🔗 Unir automático</button><label title="Debajo de cada pata y de la cola queda un parche con su propio dibujo: al moverse no se ve el corte"><input type="checkbox" id="hRell" ${S.rellenar?"checked":""}> 🩹 Rellenar uniones</label></div>
     <div class="sub" style="font-size:11px;opacity:.7;margin-top:4px">En «Armado»: arrastra una pieza para moverla, o el punto blanco para cambiar dónde se dobla.</div></div>
    <div class="card"><h4>▶ Probar</h4><canvas id="hPv" width="320" height="230" style="width:100%;background:#cfe9f7;border-radius:8px"></canvas>
     <div class="btns" style="margin-top:6px"><button id="hWalk" class="${S.pvModo!=="talk"?"on":""}">🚶 Caminar</button><button id="hTalk" class="${S.pvModo==="talk"?"on":""}">🗣 Hablar</button></div></div>
    <div class="card"><h4>💾 Guardar</h4><input id="hNom" type="text" value="${esc(S.nombre)}" style="width:100%;margin-bottom:6px"><button id="hSave" class="pri" ${armado?"":"disabled"}>💾 Guardar en «Mis personajes»</button></div>
   </div>
  </div>
  <div class="wnav"><span style="opacity:.6;font-size:12px">Consejo: piezas bien separadas y del mismo tamaño que en el personaje armado. La referencia debe ser el mismo personaje, de lado.</span><button id="hExit">Cerrar</button></div></div>`;
  $("hExit").onclick=cerrar;
  $("hHoja").onclick=()=>elegir(c=>cargarHoja(c));
  $("hRef").onclick=()=>elegir(c=>cargarRef(c));
  $("hReint").onclick=()=>correrEncaje();
  $("hTip").onclick=()=>{armarTipico();unir();S.vista="armado";S.def=null;render();msg("🧩 Armado típico. Arrastra las piezas que no calcen.");};
  $("hCorte").onclick=()=>{S.vista="hoja";S.corte=[];render();msg("✂ Haz clic varias veces <b>entre las dos piezas pegadas</b> para dibujar la línea que las separa. <button id='hCorteOk' class='pri'>Cortar</button> <button id='hCorteX'>Cancelar</button>");
    $("hCorteOk").onclick=()=>{if(S.corte&&S.corte.length>=2){S.cortes.push(S.corte);S.corte=null;redetectar();}else msg("Marca al menos dos puntos.");};
    $("hCorteX").onclick=()=>{S.corte=null;render();};};
  $("hTipo").onchange=e=>{S.tipo=e.target.value;if(S.piezas.length){S.def=null;render();}};
  m.querySelectorAll("[data-mira]").forEach(b=>b.onclick=()=>{const v=+b.dataset.mira;if(v===S.mira)return;S.mira=v;if(Object.keys(S.pos).length&&!S.refT){armarTipico();unir();}S.def=null;render();});
  m.querySelectorAll("[data-vista]").forEach(b=>b.onclick=()=>{S.vista=b.dataset.vista;render();});
  const ceb=$("hCeb");if(ceb)ceb.onchange=e=>{S.cebolla=e.target.checked;pintar();};
  $("hUnir").onclick=()=>{const n=unir();S.def=null;render();msg("🔗 Uniones automáticas: "+n+" piezas unidas donde se tocan.");};
  $("hRell").onchange=e=>{S.rellenar=e.target.checked;S.def=null;iniciarPrueba();};
  $("hWalk").onclick=()=>{S.pvModo="walk";render();};$("hTalk").onclick=()=>{S.pvModo="talk";render();};
  $("hNom").onchange=e=>{S.nombre=e.target.value||"Mi personaje";};
  $("hSave").onclick=guardar;
  lista();prepararCv();msg(S.msg||"Empieza subiendo la hoja con las piezas de tu personaje.");iniciarPrueba();
}
function elegir(cb){
  const f=$("fUp");f.accept="image/*";f.multiple=false;
  f.onchange=()=>{const file=f.files[0];if(!file)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{
    const MAXD=2200,k=Math.min(1,MAXD/Math.max(im.width,im.height)),c=cvs(im.width*k,im.height*k);ctx(c).drawImage(im,0,0,c.width,c.height);c._nombre=file.name;cb(c);};im.src=r.result;};r.readAsDataURL(file);f.value="";};
  f.click();
}
function cargarHoja(c){
  const nom=S.nombre;S=fresco();S.hoja=c;S.nombre=(c._nombre||"").replace(/\.[^.]+$/,"").slice(0,24)||nom||"Mi personaje";
  redetectar();
}
function redetectar(){
  S.piezas=detectar(S.hoja,S.cortes);adivinar(S.piezas,S.tipo);S.pos={};S.piv={};S.def=null;S.vista="hoja";
  const n=S.piezas.length;
  if(n){armarTipico();unir();}
  render();
  msg(n?`🧩 Encontré <b>${n} piezas</b>. Revisa en la lista qué es cada una. Luego sube la <b>🎯 imagen de referencia</b> (el personaje armado) para que las acomode, o mira «Armado».`:"😕 No encontré piezas. La hoja debe tener fondo blanco, de un color parejo o transparente.");
}
async function cargarRef(c){S.ref=quitarFondo(c);S.intentos=0;S.cebolla=true;await correrEncaje();}
async function correrEncaje(){
  if(!S.ref)return;msg("⏳ Acomodando las piezas con la referencia…");const b=$("hReint");if(b)b.disabled=true;
  try{const M=await encajar((i,t)=>msg("⏳ Acomodando las piezas con la referencia… "+i+"/"+t));unir();S.def=null;S.vista="armado";render();
    msg((M.ok?"🎯 Listo":"⚠ Quedó dudoso")+`: coincide un <b>${Math.round(M.iou*100)}%</b> con la referencia (intento ${S.intentos}).`+(M.malas.length?" No pude ubicar: "+M.malas.map(k=>nomRol(R_DE_K[k])).join(", ")+" (quedaron en su lugar típico).":"")+(M.ok?" Arrastra lo que falte ajustar.":" Prueba «🔁 Reintentar», revisa qué es cada pieza, o arrástralas a mano."));}
  catch(e){console.warn(e);render();msg("😕 No pude acomodar las piezas con esa referencia ("+esc(e.message||e)+"). Revisa que la pieza «Cuerpo» esté bien marcada y que la referencia sea el mismo personaje.");}
}
function lista(){
  const L=$("hList");if(!L)return;L.innerHTML="";
  if(!S.piezas.length){L.innerHTML="<div style='opacity:.6;font-size:12px'>Aún no hay piezas.</div>";return;}
  S.piezas.forEach((p,i)=>{const d=document.createElement("div");d.style.cssText="display:flex;gap:6px;align-items:center;padding:3px 0;border-bottom:1px solid #2a2f45";
    const im=new Image();im.src=p.cv.toDataURL();im.style.cssText="width:48px;height:36px;object-fit:contain;background:#ffffff22;border-radius:5px";d.appendChild(im);
    const s=document.createElement("select");s.style.cssText="flex:1;min-width:0";s.dataset.pieza=p.id;s.innerHTML=ROLES.map(([v])=>`<option value="${v}" ${p.role===v?"selected":""}>${esc(v?nomRol(v):"— no usar —")}</option>`).join("");
    s.onchange=()=>{const r=s.value;if(r&&UNICOS.has(r))for(const q of S.piezas)if(q!==p&&q.role===r)q.role="";p.role=r;aprender(p);
      if(!S.refT)armarTipico();else if(!S.pos[p.id]){const b=porRol().cuerpo;S.pos[p.id]={x:b&&S.pos[b.id]?S.pos[b.id].x:0,y:-p.cv.height*.5,s:1};}
      unir();S.def=null;render();};
    d.appendChild(s);L.appendChild(d);});
}
/* lienzo: hoja (con número de cada pieza) o armado (para mover piezas y pivotes) */
let V={k:1,ox:0,oy:0};
function prepararCv(){
  const cv=$("hCv");if(!cv)return;const maxW=Math.min(780,window.innerWidth-440),maxH=Math.max(300,window.innerHeight-360);
  if(!S.hoja){cv.width=640;cv.height=360;const g=cv.getContext("2d");g.fillStyle="#9aa";g.font="16px sans-serif";g.textAlign="center";g.fillText("Aquí aparecerá tu hoja de piezas",320,180);return;}
  if(S.vista==="hoja"){V.k=Math.min(maxW/S.hoja.width,maxH/S.hoja.height,1.2);V.ox=0;V.oy=0;cv.width=Math.round(S.hoja.width*V.k);cv.height=Math.round(S.hoja.height*V.k);}
  else{const b=caja();const pad=40;V.k=Math.min(maxW/(b.w+pad*2),maxH/(b.h+pad*2),1.2);V.ox=pad-b.x;V.oy=pad-b.y;cv.width=Math.round((b.w+pad*2)*V.k);cv.height=Math.round((b.h+pad*2)*V.k);}
  punteros(cv);pintar();
}
function caja(){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of S.piezas){const q=S.pos[p.id];if(!p.role||!q)continue;x0=Math.min(x0,q.x);y0=Math.min(y0,q.y);x1=Math.max(x1,q.x+p.cv.width*q.s);y1=Math.max(y1,q.y+p.cv.height*q.s);}
  if(x1<x0)return {x:0,y:0,w:400,h:300};return {x:x0,y:y0,w:x1-x0,h:y1-y0};}
const COLS=["#ff6b6b","#4ecdc4","#ffd93d","#a78bfa","#6bcB77","#ff9f43","#54a0ff","#f368e0","#00d2d3","#feca57"];
function pintar(){
  const cv=$("hCv");if(!cv||!S.hoja)return;const g=cv.getContext("2d"),k=V.k;g.clearRect(0,0,cv.width,cv.height);
  if(S.vista==="hoja"){g.drawImage(S.hoja,0,0,cv.width,cv.height);
    S.piezas.forEach((p,i)=>{const c=COLS[i%COLS.length];g.strokeStyle=c;g.lineWidth=2;g.strokeRect(p.bx*k,p.by*k,p.cv.width*k,p.cv.height*k);
      g.fillStyle=c;g.font="bold 12px sans-serif";const t=p.role?nomRol(p.role):"no usar";const w=g.measureText(t).width+8;g.fillRect(p.bx*k,p.by*k-16,w,16);g.fillStyle="#111";g.fillText(t,p.bx*k+4,p.by*k-4);});
    for(const L of S.cortes.concat(S.corte?[S.corte]:[])){g.strokeStyle="#ff3b3b";g.lineWidth=3;g.beginPath();L.forEach((p,i)=>i?g.lineTo(p[0]*k,p[1]*k):g.moveTo(p[0]*k,p[1]*k));g.stroke();L.forEach(p=>{g.fillStyle="#fff";g.beginPath();g.arc(p[0]*k,p[1]*k,4,0,TAU);g.fill();});}
    return;}
  const T=(x,y)=>[(x+V.ox)*k,(y+V.oy)*k];
  if(S.ref&&S.refT&&S.cebolla){const r=S.refT,s=r.k/r.sB,p=T(-r.ox/r.sB,-r.oy/r.sB);g.globalAlpha=.4;g.drawImage(S.ref,p[0],p[1],S.ref.width*s*k,S.ref.height*s*k);g.globalAlpha=1;}
  const ord=S.piezas.filter(p=>p.role&&S.pos[p.id]).sort((a,b)=>ORDEN.indexOf(a.role)-ORDEN.indexOf(b.role));
  for(const p of ord){const q=S.pos[p.id],a=T(q.x,q.y);g.drawImage(p.cv,a[0],a[1],p.cv.width*q.s*k,p.cv.height*q.s*k);}
  for(const p of ord){const v=S.piv[p.id];if(!v||p.role==="cuerpo"||p.role==="espinas"||p.role==="otro")continue;const a=T(v[0],v[1]);g.fillStyle="#fff";g.strokeStyle="#000";g.lineWidth=2;g.beginPath();g.arc(a[0],a[1],6,0,TAU);g.fill();g.stroke();}
  if(S.sel){const p=S.piezas.find(x=>x.id===S.sel),q=p&&S.pos[p.id];if(q){const a=T(q.x,q.y);g.strokeStyle="#ffd93d";g.setLineDash([5,4]);g.lineWidth=2;g.strokeRect(a[0],a[1],p.cv.width*q.s*k,p.cv.height*q.s*k);g.setLineDash([]);}}
}
function punteros(cv){
  let arr=null;const P=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/r.width*cv.width/V.k-V.ox,(e.clientY-r.top)/r.height*cv.height/V.k-V.oy];};
  cv.onpointerdown=e=>{
    if(S.vista==="hoja"){if(S.corte){const p=P(e);S.corte.push([p[0],p[1]]);pintar();}return;}
    const p=P(e),tol=10/V.k;
    for(const q of S.piezas){const v=S.piv[q.id];if(v&&q.role&&q.role!=="cuerpo"&&q.role!=="espinas"&&q.role!=="otro"&&Math.hypot(v[0]-p[0],v[1]-p[1])<tol){arr={m:"pv",q,o:p};cv.setPointerCapture(e.pointerId);return;}}
    const ord=S.piezas.filter(x=>x.role&&S.pos[x.id]).sort((a,b)=>ORDEN.indexOf(b.role)-ORDEN.indexOf(a.role));
    for(const q of ord){const s=S.pos[q.id],ix=Math.floor((p[0]-s.x)/s.s),iy=Math.floor((p[1]-s.y)/s.s);if(ix<0||iy<0||ix>=q.cv.width||iy>=q.cv.height)continue;
      if(ctx(q.cv).getImageData(ix,iy,1,1).data[3]>40){arr={m:"pz",q,o:p};S.sel=q.id;cv.setPointerCapture(e.pointerId);pintar();return;}}};
  cv.onpointermove=e=>{if(!arr)return;const p=P(e),dx=p[0]-arr.o[0],dy=p[1]-arr.o[1];arr.o=p;
    if(arr.m==="pv"){const v=S.piv[arr.q.id];S.piv[arr.q.id]=[v[0]+dx,v[1]+dy];}
    else{const s=S.pos[arr.q.id];s.x+=dx;s.y+=dy;const v=S.piv[arr.q.id];if(v&&arr.q.role!=="espinas"&&arr.q.role!=="otro"&&arr.q.role!=="cuerpo")S.piv[arr.q.id]=[v[0]+dx,v[1]+dy];
      if(arr.q.role==="cuerpo"&&v)S.piv[arr.q.id]=[v[0]+dx,v[1]+dy];}
    pintar();};
  cv.onpointerup=cv.onpointercancel=()=>{if(arr){arr=null;S.def=null;iniciarPrueba();}};
}
window.addEventListener("keydown",e=>{const m=$("hojaDlg");if(!m||m.hidden||!S||!S.corte)return;if(e.key==="Enter"&&S.corte.length>=2){S.cortes.push(S.corte);S.corte=null;redetectar();}else if(e.key==="Escape"){S.corte=null;render();}});

/* ---------- prueba de movimiento ---------- */
function pararPrueba(){cancelAnimationFrame(pvRaf);pvRaf=0;}
async function iniciarPrueba(){
  pararPrueba();const cv=$("hPv");if(!cv)return;const g=cv.getContext("2d");
  const vacio=t=>{g.fillStyle="#cfe9f7";g.fillRect(0,0,cv.width,cv.height);g.fillStyle="#789";g.font="13px sans-serif";g.textAlign="center";g.fillText(t,cv.width/2,cv.height/2);};
  if(!S.hoja||!Object.keys(S.pos).length){vacio("Aquí lo verás moverse");return;}
  if(!S.def){const viejo=S._defPrev;try{S.def=armarDef();}catch(e){console.error(e);vacio("No pude armarlo");return;}if(viejo&&window.SerieRig&&SerieRig.liberar)SerieRig.liberar(viejo);S._defPrev=S.def;}
  const def=S.def;if(!def){vacio("Marca cuál pieza es el cuerpo");return;}
  await window.SerieRig.prep(def);if(S.def!==def)return;const t0=performance.now();
  const loop=now=>{const c=$("hPv");if(!c||$("hojaDlg").hidden||S.def!==def)return;const t=(now-t0)/1000;
    g.fillStyle="#cfe9f7";g.fillRect(0,0,c.width,c.height);g.fillStyle="#9fd37a";g.fillRect(0,c.height-36,c.width,36);
    const k=Math.min((c.height-60)/def.h,(c.width-20)/def.w),talk=S.pvModo==="talk"?(.5+.5*Math.sin(t*14))*(.55+.45*Math.sin(t*5.3)):0;
    window.SerieRig.draw(g,def,{ax:c.width/2+(def.feet[0]-def.w/2)*k,ay:c.height-22,s:k,flip:def.face,t,walk:S.pvModo==="talk"?0:1,speak:talk,vis:talk>.12?1+Math.floor(t*6)%4:0,hz:1});
    pvRaf=requestAnimationFrame(loop);};
  pvRaf=requestAnimationFrame(loop);
}
function guardar(){
  const def=armarDef();if(!def){msg("Marca cuál pieza es el cuerpo antes de guardar.");return;}def.n=S.nombre||def.n;
  window.Serie.addActorDef(def);cerrar();S=null;
}
window.HojaPiezas={abrir,cerrar,_S:()=>S,_cargarHoja:c=>{if(!S)S=fresco();cargarHoja(c);},_cargarRef:c=>cargarRef(c),_def:()=>armarDef(),_detectar:detectar,_adivinar:adivinar,_unir:()=>unir(),_cortar:L=>{S.cortes.push(L);redetectar();},_vista:()=>({k:V.k,ox:V.ox,oy:V.oy}),_roles:f=>{S.piezas.forEach(p=>{const r=f(p);if(r!=null){p.role=r;aprender(p);}});armarTipico();unir();S.def=null;render();}};
})();

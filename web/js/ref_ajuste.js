/* 🖼 Imagen de referencia («tela de cebolla») y «Regenerar»: el personaje procedural toma la forma de la imagen que está detrás.
   Se compara la silueta del procedural con la de la imagen (IoU) y se van moviendo los controles (cuello, patas, cola, cabeza…) hasta que calcen.
   No usa IA ni internet: es optimización de la silueta. La imagen debe ser de lado y mirando a un costado. */
(function(){
"use strict";
const CA=()=>window.CreadorArte,K=.25; /* escala de comparación */
const cv=(w,h)=>{const c=document.createElement("canvas");c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
/* parámetros que se pueden mover por tipo: [clave, mínimo, máximo] */
const PARAMS={
  cuadrupedo:[["cuerpo_largo",.75,1.35],["grosor",.7,1.4],["patas",.6,1.4],["cuello_largo",.3,2.4],["cuello_base",.4,2],["cuello_cabeza",.4,2],["cabeza_tam",.5,1.8],["hocico_largo",.4,2],["hocico_alto",.5,1.8],["muslo_g",.5,2],["canilla_g",.5,2],["cola_largo",.4,2],["cola_g",.4,2]],
  reptil:[["cuerpo_largo",.75,1.35],["grosor",.7,1.4],["patas",.6,1.5],["cuello_largo",.3,2.4],["cuello_base",.4,2],["cuello_cabeza",.4,2],["cabeza_tam",.5,1.8],["hocico_largo",.4,2],["hocico_alto",.5,1.8],["muslo_g",.5,2],["canilla_g",.5,2],["cola_largo",.4,2],["cola_g",.4,2]],
  bipedo:[["cuerpo_largo",.75,1.35],["grosor",.7,1.4],["patas",.7,1.4],["cuello_largo",.3,2.4],["cabeza_tam",.5,1.8],["hocico_largo",.4,2],["cola_largo",.4,2]]
};
/* ---------- imagen → máscara ---------- */
function quitarFondoSimple(c){
  const w=c.width,h=c.height,g=c.getContext("2d"),im=g.getImageData(0,0,w,h),d=im.data;
  let transp=0;for(let i=3;i<d.length;i+=4*97)if(d[i]<200)transp++;if(transp>3)return c; /* ya tiene fondo transparente */
  const esq=[[0,0],[w-1,0],[0,h-1],[w-1,h-1]].map(([x,y])=>{const i=(y*w+x)*4;return [d[i],d[i+1],d[i+2]];}),bg=[0,1,2].map(k=>esq.map(e=>e[k]).sort((a,b)=>a-b)[1]);
  const lejos=i=>Math.hypot(d[i]-bg[0],d[i+1]-bg[1],d[i+2]-bg[2])>46,vis=new Uint8Array(w*h),q=[];
  const push=(x,y)=>{const k=y*w+x;if(!vis[k]&&!lejos(k*4)){vis[k]=1;q.push(k);}};
  for(let x=0;x<w;x++){push(x,0);push(x,h-1);}for(let y=0;y<h;y++){push(0,y);push(w-1,y);}
  while(q.length){const k=q.pop(),x=k%w,y=(k/w)|0;if(x>0)push(x-1,y);if(x<w-1)push(x+1,y);if(y>0)push(x,y-1);if(y<h-1)push(x,y+1);}
  for(let k=0;k<w*h;k++)if(vis[k])d[k*4+3]=0;g.putImageData(im,0,0);return c;
}
function desdeImagen(img){
  const m=Math.min(1,900/Math.max(img.width||img.naturalWidth,img.height||img.naturalHeight)),c=cv((img.width||img.naturalWidth)*m,(img.height||img.naturalHeight)*m);
  c.getContext("2d").drawImage(img,0,0,c.width,c.height);quitarFondoSimple(c);
  const b=cajaDe(c);if(!b)throw new Error("No encontré un sujeto en la imagen: usa un PNG con fondo transparente o liso.");
  /* recortada al sujeto */
  const r=cv(b.w,b.h);r.getContext("2d").drawImage(c,b.x,b.y,b.w,b.h,0,0,b.w,b.h);return r;
}
function cajaDe(c){
  const w=c.width,h=c.height,d=c.getContext("2d").getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  return x1<0?null:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
}
/* ---------- silueta del procedural (pose de reposo) en el espacio del dibujo, a escala K ---------- */
function silueta(def){
  const c=cv(def.w*K,def.h*K),g=c.getContext("2d");
  for(const p of def.piezas){if(/^sombra/.test(p.n)||!p.img||typeof p.img==="string")continue;g.drawImage(p.img,p.x*K,p.y*K,p.w*K,p.h*K);}
  return c;
}
function cajaSil(c){const b=cajaDe(c);return b&&{x:b.x/K,y:b.y/K,w:b.w/K,h:b.h/K};}
/* rectángulo inicial de la imagen: mismo ancho que el personaje, apoyada en el suelo y centrada */
function rectInicial(ref,def){
  const b=cajaSil(silueta(def)),k=b.w/ref.width;return {x:b.x,y:b.y+b.h-ref.height*k,w:ref.width*k,h:ref.height*k};
}
/* máscara de la imagen colocada en `rect` (con volteo), a escala K, en el espacio del dibujo */
function mascara(ref,rect,flip,def){
  const c=cv(def.w*K,def.h*K),g=c.getContext("2d");g.save();
  if(flip){g.translate((rect.x*2+rect.w)*K,0);g.scale(-1,1);}
  g.drawImage(ref,rect.x*K,rect.y*K,rect.w*K,rect.h*K);g.restore();return c;
}
function iou(a,b){
  const w=a.width,h=a.height,da=a.getContext("2d").getImageData(0,0,w,h).data,db=b.getContext("2d").getImageData(0,0,w,h).data;let i=0,u=0;
  for(let k=3;k<da.length;k+=4){const x=da[k]>40,y=db[k]>40;if(x&&y)i++;if(x||y)u++;}return u?i/u:0;
}
/* ---------- regenerar: descenso por coordenadas sobre la IoU (controles del personaje + colocación de la imagen) ---------- */
const ESPECIES={cuadrupedo:["","vaca","caballo","cerdo","oveja","cabra","sauro","trice","stego","diplo","anqui"],reptil:["","lagarto","cocodrilo","iguana"]};
const pausa=()=>new Promise(r=>setTimeout(r,0));
function puntaje(tipo,P,ref,rect,flip,lista){
  const d=CA().criatura(tipo,P);let s=0;for(const [k] of lista){const v=P[k]==null?1:P[k];s+=Math.abs(Math.log(v));}
  return iou(silueta(d),mascara(ref,rect,flip,d))-.02*s/lista.length;
}
async function optimizar(tipo,P0,ref,rect0,flip,rondas,prog,libre){
  const lista=PARAMS[tipo]||PARAMS.cuadrupedo,P=Object.assign({},P0);let rect=Object.assign({},rect0),mejor=puntaje(tipo,P,ref,rect,flip,lista),paso=.4,n=0;const tot=(lista.length+(libre?3:0))*rondas;
  for(let r=0;r<rondas;r++){
    for(const [k,lo,hi] of lista){
      const v0=P[k]==null?1:P[k];let mv=v0,ms=mejor;
      for(const dir of [1,-1]){const v=Math.max(lo,Math.min(hi,+(v0*(1+dir*paso)).toFixed(3)));if(v===v0)continue;const sc=puntaje(tipo,Object.assign({},P,{[k]:v}),ref,rect,flip,lista);if(sc>ms+1e-4){ms=sc;mv=v;}}
      if(mv!==v0){P[k]=mv;mejor=ms;}
      n++;if(prog)prog(Math.min(1,n/tot),mejor);await pausa();
    }
    if(libre){ /* la imagen también se acomoda: tamaño y posición */
      for(const mod of [rc=>{const w=rc.w*(1+paso*.5);return {x:rc.x+rc.w/2-w/2,y:rc.y+rc.h-rc.h*w/rc.w,w,h:rc.h*w/rc.w};},rc=>{const w=rc.w/(1+paso*.5);return {x:rc.x+rc.w/2-w/2,y:rc.y+rc.h-rc.h*w/rc.w,w,h:rc.h*w/rc.w};},
        rc=>Object.assign({},rc,{x:rc.x+rc.w*paso*.15}),rc=>Object.assign({},rc,{x:rc.x-rc.w*paso*.15}),rc=>Object.assign({},rc,{y:rc.y+rc.h*paso*.15}),rc=>Object.assign({},rc,{y:rc.y-rc.h*paso*.15})]){
        const t=mod(rect),sc=puntaje(tipo,P,ref,t,flip,lista);if(sc>mejor+1e-4){mejor=sc;rect=t;}}
      n+=3;if(prog)prog(Math.min(1,n/tot),mejor);await pausa();
    }
    paso=Math.max(.02,paso*.6);
  }
  return {P,rect,iou:mejor};
}
/* regenerar completo: prueba varias especies base, deja la mejor y la afina. opciones.fijo = no mover la imagen */
async function ajustar(tipo,P0,ref,rect,flip0,prog,op){
  op=op||{};const lista=PARAMS[tipo]||PARAMS.cuadrupedo,inicial=puntaje(tipo,P0,ref,rect,flip0,lista);
  let cand=[P0.esp==null?"":P0.esp];
  if(op.especie!==false){cand=(ESPECIES[tipo]||(tipo==="bipedo"?Object.keys(CA().TABLAS.EB):[])).slice();if(!cand.includes(P0.esp||""))cand.unshift(P0.esp||"");}
  const libre=op.fijo!==true,flips=op.fijo===true?[flip0]:[flip0,!flip0],pts=[];
  /* 1) cada especie y cada sentido de la imagen, con la colocación tanteada en una rejilla */
  for(let i=0;i<cand.length;i++){
    const P=Object.assign({},P0,{esp:cand[i]});let mj=-1,rj=rect,fj=flip0;
    for(const fl of flips)for(const e of libre?[.8,1,1.25]:[1])for(const dx of libre?[-.12,0,.12]:[0])for(const dy of libre?[-.12,0,.12]:[0]){
      const w=rect.w*e,h=rect.h*e,rc={x:rect.x+rect.w/2-w/2+dx*rect.w,y:rect.y+rect.h-h+dy*rect.h,w,h},sc=puntaje(tipo,P,ref,rc,fl,lista);if(sc>mj){mj=sc;rj=rc;fj=fl;}}
    pts.push({esp:cand[i],P,rect:rj,flip:fj,sc:mj});if(prog)prog(.25*(i+1)/cand.length,mj);await pausa();
  }
  pts.sort((a,b)=>b.sc-a.sc);const top=pts.slice(0,op.especie===false?1:2);let mejor=null;
  for(let i=0;i<top.length;i++){
    const r=await optimizar(tipo,top[i].P,ref,top[i].rect,top[i].flip,6,(p,m)=>{if(prog)prog(.25+.75*((i+p)/top.length),m);},libre);r.flip=top[i].flip;
    if(!mejor||r.iou>mejor.iou)mejor=r;
  }
  return {P:mejor.P,rect:mejor.rect,flip:mejor.flip,iou:mejor.iou,inicial,esp:mejor.P.esp||""};
}
window.RefAjuste={desdeImagen,quitarFondoSimple,silueta,rectInicial,mascara,iou,ajustar,cajaDe,PARAMS};
})();

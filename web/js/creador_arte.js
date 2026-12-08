/* Atrapacuentos Studio · criaturas con huesos listos (cuadrúpedo, reptil, bípedo, serpiente).
   Cada tipo se dibuja por piezas de perfil (mirando a la derecha) con todo el rig ya puesto: patas con rodilla (IK) que no patinan,
   cola que ondula, cabeza con boca que habla, ojos que parpadean y orejas con física. Los parámetros cambian colores, patrón,
   forma de cabeza, cola, patas y más; el esqueleto siempre queda bien puesto. */
(function(){
"use strict";
const A=window.SerieArt,TAU=Math.PI*2;
const {pieza,rr,ell,circ,shade,bocas,relleno}=A;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

const BASE={
  cuadrupedo:{c1:"#c98f5a",c2:"#f3dcb8",c3:"#7a4a22",patron:"liso",hocico:"medio",orejas:"puntiagudas",cola:"larga",cuerpo_largo:1,patas:1,grosor:1,ojo_color:"#2a1a10",ojo_tam:1,pupila:"redonda",nariz:"#2a1a1a"},
  reptil:{c1:"#6aa84f",c2:"#d9ea9a",c3:"#2f6a3a",patron:"escamas",hocico:"medio",orejas:"ninguna",cola:"larga",cuerpo_largo:1,patas:1,grosor:1,cresta:"espinas",ojo_color:"#e8b400",ojo_tam:1,pupila:"rendija",nariz:"#254a2a"},
  bipedo:{c1:"#4aa36a",c2:"#d8ecb0",c3:"#1f6a3a",patron:"rayas",hocico:"largo",orejas:"ninguna",cola:"larga",cuerpo_largo:1,patas:1,grosor:1,cresta:"ninguna",brazos:true,pico:false,ojo_color:"#f0a000",ojo_tam:1,pupila:"redonda",nariz:"#1f3a24"},
  serpiente:{c1:"#8fbf3a",c2:"#f4f0a0",c3:"#3d6a1a",patron:"rombos",hocico:"corto",orejas:"ninguna",cola:"larga",cuerpo_largo:1,patas:1,grosor:1,ojo_color:"#222",ojo_tam:1,pupila:"rendija",nariz:"#2a3a10"}
};
const NOMBRES={humanoide:"Humanoide",cuadrupedo:"Cuadrúpedo",bipedo:"Bípedo",reptil:"Reptil",serpiente:"Serpiente",sinhuesos:"Sin huesos"};

/* volumen: luz desde arriba a la izquierda y sombra abajo, solo sobre lo ya dibujado de cada pieza (los ojos no) */
function vol(cv,sin){
  if(sin)return cv;const w=cv.width,h=cv.height,g=cv.getContext("2d");g.save();g.globalCompositeOperation="source-atop";
  let gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,"rgba(255,255,255,.30)");gr.addColorStop(.42,"rgba(255,255,255,0)");gr.addColorStop(1,"rgba(30,16,40,.34)");g.fillStyle=gr;g.fillRect(0,0,w,h);
  gr=g.createRadialGradient(w*.34,h*.28,0,w*.34,h*.28,Math.max(w,h)*.62);gr.addColorStop(0,"rgba(255,255,255,.22)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.restore();return cv;
}
/* relleno con patrón propio de criaturas */
let ZONA="";
const zonaDe=n=>n==="cuerpo"?"cuerpo":/^(cabeza|mandibula|oreja|ojo|boca)/.test(n)?"cabeza":/^(muslo|canilla|pata|brazo)/.test(n)?"patas":n==="cola"?"cola":"";
function fill(g,P0,base,esc){
  let P=P0;const Z=ZONA;
  if(Z&&(P0["patron_"+Z]||P0["c3_"+Z]||P0["c_"+Z])){P=Object.assign({},P0);if(P0["patron_"+Z])P.patron=P0["patron_"+Z];if(P0["c3_"+Z])P.c3=P0["c3_"+Z];if(P0["c_"+Z]&&base===P0.c1)base=P0["c_"+Z];}
  const t=P.patron;if(!t||t==="liso")return base;
  const tex=t==="franjas"?{t:"franjas",c2:P.c3,e:esc||1.5}:t==="rombos"?{t:"cuadros",c2:P.c3,e:esc||1}:t==="manchas"?{t:"manchas",c2:P.c3,e:esc||1.3}:t==="rayas"?{t:"zigzag",c2:P.c3,e:esc||1.4}:t==="puntos"?{t:"puntos",c2:P.c3,e:esc||1}:t==="escamas"?{t:"escamas",c2:P.c3,e:esc||.9}:{t:t,c2:P.c3,e:esc||1};
  return relleno(g,tex,base);
}
/* cápsula cónica de (x1,y1) a (x2,y2) con radios r1 y r2 */
function capsula(g,x1,y1,x2,y2,r1,r2,col){
  const a=Math.atan2(y2-y1,x2-x1),nx=-Math.sin(a),ny=Math.cos(a);
  g.fillStyle=col;g.beginPath();g.moveTo(x1+nx*r1,y1+ny*r1);g.lineTo(x2+nx*r2,y2+ny*r2);g.arc(x2,y2,r2,a+Math.PI/2,a-Math.PI/2,true);g.lineTo(x1-nx*r1,y1-ny*r1);g.arc(x1,y1,r1,a-Math.PI/2,a+Math.PI/2,true);g.closePath();g.fill();
}
function ojoPieza(add,P,cx,cy,K){
  const ok=clamp(P.ojo_tam||1,.6,1.4)*K;
  add("ojo",cx-22,cy-24,44,48,[cx,cy],{blink:1,exp:{feliz:{sy:.5},sorpresa:{sy:1.2,sx:1.1},triste:{sy:.85},enojo:{sy:.75},dormido:{sy:.12}},par:"cabeza"},g=>{
    ell(g,cx,cy,13*ok,15*ok,"#fff");
    if(P.pupila==="horizontal"){circ(g,cx+1,cy+1,9*ok,P.ojo_color);g.fillStyle="#111";g.beginPath();g.ellipse(cx+1,cy+1,9*ok,3*ok,0,0,TAU);g.fill();}
    else if(P.pupila==="rendija"){circ(g,cx+1,cy+1,9*ok,P.ojo_color);g.fillStyle="#111";g.beginPath();g.ellipse(cx+1,cy+1,3*ok,9*ok,0,0,TAU);g.fill();}
    else{circ(g,cx+2,cy+2,9*ok,P.ojo_color);circ(g,cx+3,cy+2,4.5*ok,"#111");}
    circ(g,cx+5*ok,cy-3*ok,3*ok,"#fff");},{rol:"ojo",lado:"d"});
}
function bocaPieza(pcs,cx,cy,par){
  const al=bocas(cx-30,cy,cx,cy),bo=Object.assign({},al);delete bo.rest;
  pcs.push({n:"boca",x:cx-30,y:cy,w:60,h:36,pv:par,img:al.rest,alts:bo,rol:"boca",m:{par:"cabeza"}});
}


/* ======================= anatomía por especie =======================
   Cada especie ajusta la silueta del cuadrúpedo (cuello, cabeza, hocico, orejas, cuernos, cola, pezuñas) sin tocar el esqueleto:
   las patas, el balanceo y la boca que habla son los mismos de siempre. Se activa con el parámetro «esp» de la receta. */
const ESP={
  vaca:{hr:47,sn:38,snAlto:1.3,cuello:.72,pezuna:1,orejas:"horiz",cuernos:"corto",ubre:1,cola:"latigo",escPat:2.4,pata:1.08},
  caballo:{hr:39,sn:70,snAlto:.9,cuello:1.7,cuelloX:1.2,cuelloG:.95,pezuna:1,orejas:"caballo",melena:1,cola:"crin",pata:.82},
  cerdo:{hr:51,sn:14,chato:1,cuello:.5,pezuna:1,orejas:"cerdo",cola:"rulo",pata:1.12},
  oveja:{hr:33,sn:24,cuello:.62,pezuna:1,orejas:"oveja",lana:1,cara:"c2",patasCol:"c2",cola:"lana",pata:.7,cuelloG:.8},
  cabra:{hr:35,sn:44,snAlto:.8,cuello:1.05,pezuna:1,orejas:"cabra",cuernos:"largo",barba:1,cola:"arriba",pata:.78},
  perro:{hr:45,sn:56,snAlto:.95,orejas:"perro",cola:"alta",nariz_g:1},
  gato:{hr:49,sn:10,snAlto:.6,orejas:"gato",bigotes:1,cola:"alta",pata:.8},
  conejo:{hr:38,sn:13,snAlto:.7,cuello:.55,orejas:"larga",cola:"pompon",muslo:1.8,pata:.8},
  toro:{hr:49,sn:36,snAlto:1.25,cuello:.6,pezuna:1,orejas:"horiz",cuernos:"largo",cola:"latigo",pata:1.12,joroba:1},
  burro:{hr:38,sn:54,snAlto:.95,cuello:1.15,cuelloX:1.1,pezuna:1,orejas:"burro",cola:"latigo",pata:.78},
  lobo:{hr:42,sn:66,snAlto:.8,orejas:"puntiagudas",cola:"esponjosa",golilla:1,pata:.95},
  zorro:{hr:37,sn:62,snAlto:.66,orejas:"zorro",cola:"zorra",golilla:1,calcetin:1,pata:.78},
  oso:{hr:50,sn:30,snAlto:1,cuello:.42,orejas:"redonda",oTam:.8,cola:"pompon0",joroba:1,garras:1,pata:1.3},
  ciervo:{hr:33,sn:52,snAlto:.7,cuello:1.55,cuelloG:.78,pezuna:1,orejas:"ciervo",cuernos:"astas",cola:"arriba",pata:.8},
  jabali:{hr:46,sn:44,snAlto:.78,cuello:.45,pezuna:1,orejas:"puntiagudas",colmillos:1,cerdas:1,joroba:1,cola:"arriba",pata:1.05},
  raton:{hr:34,sn:42,snAlto:.5,cuello:.7,orejas:"raton",cola:"alambre",bigotes:1,pata:.7},
  leon:{hr:44,sn:34,snAlto:1,orejas:"redonda",oTam:.7,melenaL:1,cola:"borla",garras:1,pata:1.05},
  tigre:{hr:45,sn:36,snAlto:1,orejas:"redonda",oTam:.75,golilla:1,cola:"alta",garras:1,bigotes:1,pata:1},
  cebra:{hr:36,sn:66,snAlto:.82,cuello:1.45,cuelloX:1.15,cuelloG:.88,pezuna:1,orejas:"caballo",melena:1,melenaCorta:1,cola:"latigo",pata:.85},
  jirafa:{hr:29,sn:34,snAlto:.8,cuello:2.5,cuelloX:.7,cuelloG:.52,pezuna:1,orejas:"cabra",cuernos:"osicono",melena:1,melenaCorta:1,cola:"latigo",pata:.7},
  elefante:{hr:53,sn:18,snAlto:1,cuello:.45,orejas:"elefante",trompa:1,colmillos:2,cola:"latigo",pata:1.38,uñas:1},
  sauro:{hr:32,sn:40,snAlto:1,mandibula:1,franjasM:1,pieS:1,patasLisas:1,cuello:2.6,cuelloX:1.9,cuelloG:.66,cuelloF:.42,cuelloS:1,pata:1.35,uñas:1,pie:.62,colaG:1.45,sinPunta:1},
  hipopotamo:{hr:50,sn:34,snAlto:1.55,chato:1,cuello:.38,orejas:"redonda",oTam:.42,cola:"pompon0",pata:1.3,uñas:1}
};
function trazoHoja(g,x,y,len,ancho,ang,col,col2){
  g.save();g.translate(x,y);g.rotate(ang);
  g.fillStyle=col;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(len*.45,-ancho,len,0);g.quadraticCurveTo(len*.45,ancho,0,0);g.fill();
  if(col2){g.fillStyle=col2;g.beginPath();g.moveTo(len*.06,0);g.quadraticCurveTo(len*.45,-ancho*.55,len*.88,0);g.quadraticCurveTo(len*.45,ancho*.55,len*.06,0);g.fill();}
  g.restore();
}
function cuerno(g,x,y,len,curv,col,ancho){
  const a=ancho||9;g.fillStyle=col;g.beginPath();g.moveTo(x-a,y);g.quadraticCurveTo(x-a+curv*.25,y-len*.72,x+curv,y-len);g.quadraticCurveTo(x+a+curv*.25,y-len*.62,x+a,y);g.closePath();g.fill();
  g.strokeStyle="rgba(60,40,20,.28)";g.lineWidth=1.6;for(let i=1;i<4;i++){const t=i*.22;g.beginPath();g.moveTo(x-a*(1-t)+curv*t*t*.3,y-len*t*.9);g.lineTo(x+a*(1-t)+curv*t*t*.3,y-len*t*.9);g.stroke();}
}

/* ======================= cuadrúpedo y reptil ======================= */
const ER={
  trice:{hr:38,sn:36,snAlto:.8,frill:1,cuernosT:1,pata:1.25},
  stego:{hr:26,sn:40,snAlto:.7,placasG:1,puasCola:1,pata:1.1},
  diplo:{hr:24,sn:30,snAlto:.7,cuelloL:150,cuelloLX:80,cuelloG:.85,cuelloF:.5,pata:1.35},
  anqui:{hr:36,sn:28,snAlto:.8,placas:1,maza:1,pata:1.25,crestaH:1.2},
  lagarto:{hr:27,sn:46,snAlto:.8,dedos:1,pata:.8},
  cocodrilo:{hr:30,sn:122,snAlto:.62,placas:1,dientes:1,ojosAlto:1,pata:.9},
  iguana:{hr:32,sn:28,snAlto:.8,crestaH:2.2,papada:1,mejilla:1,dedos:1,pata:.8},
  tortuga:{hr:30,sn:16,snAlto:.85,caparazon:1,pata:1.25,cuelloL:6,cuelloLX:10,cuelloG:.85}
};
/* partes intercambiables entre especies: la cabeza y el cuello, las patas y la cola pueden venir de otra especie (pal.parte_cabeza / parte_patas / parte_cola) */
const GRUPOS_ESP={
  cabeza:["hr","sn","snAlto","cuello","cuelloX","cuelloG","cuelloF","cuelloS","cuelloL","cuelloLX","orejas","oTam","cuernos","cuernosT","melena","melenaL","golilla","frill","mandibula","chato","trompa","colmillos","barba","dientes","bigotes","cara","ojosAlto","mejilla","papada","nariz_g","crestaH","lana"],
  patas:["pata","muslo","pezuna","garras","uñas","pie","pieS","patasLisas","patasCol","calcetin","dedos"],
  cola:["cola","colaG","sinPunta"]
};
/* ajustes finos de la persona sobre la especie (todos opcionales; 1 = no cambia): cabeza, hocico, cuello, cola */
function afinar(E,P,reptil){
  const k=(v,a,b)=>clamp(v==null?1:v,a,b);
  if(P.cabeza_tam!=null||P.hocico_largo!=null||P.hocico_alto!=null){
    const hr0=E.hr||(P.hocico==="redondo"?52:(reptil?34:44)),sn0=E.sn!=null?E.sn:P.hocico==="corto"?30:P.hocico==="largo"?(reptil?78:74):P.hocico==="redondo"?18:50;
    E.hr=hr0*k(P.cabeza_tam,.5,1.8);E.sn=sn0*k(P.hocico_largo,.4,2);E.snAlto=(E.snAlto||1)*k(P.hocico_alto,.5,1.8);}
  if(P.cuello_largo!=null){const c=k(P.cuello_largo,.3,2.4);
    E.cuello=(E.cuello||1)*c;E.cuelloX=(E.cuelloX||1)*Math.pow(c,.6);
    if(reptil){E.cuelloL=(20+(E.cuelloL||0))*c-20;E.cuelloLX=(E.cuelloLX||0)*c;}}
  if(P.cuello_base!=null)E.cuelloG=(E.cuelloG||1)*k(P.cuello_base,.4,2);
  if(P.cuello_cabeza!=null)E.cuelloF=(E.cuelloF||.9)*k(P.cuello_cabeza,.4,2);
  if(P.cola_g!=null)E.colaG=(E.colaG||1)*k(P.cola_g,.4,2);
  return E;
}
function mezclar(tab,P){
  const E=Object.assign({},tab[P.esp]||{});
  for(const g in GRUPOS_ESP){const e=P["parte_"+g];if(!e||e===P.esp)continue;const S=ESP[e]||ER[e];if(!S)continue;
    for(const k of GRUPOS_ESP[g]){if(k in S)E[k]=S[k];else delete E[k];}}
  return E;
}
const ESS={cobra:{capucha:1},piton:{ancha:1,fosetas:1},serpiente:{}};
function cuadrupedo(P,reptil){
  const kL=clamp(P.cuerpo_largo||1,.75,1.35),kP=clamp(P.patas||1,.6,1.4),kG=clamp(P.grosor||1,.7,1.4);
  const E=afinar(mezclar(reptil?ER:ESP,P),P,reptil);
  const W=820,H=470,GY=440,pcs=[];
  const add=(n,x,y,w,h,pv,m,fn,ex)=>pcs.push(Object.assign({n,x,y,w,h,pv,m:m||{},img:pieza(w,h,g=>{g.translate(-x,-y);ZONA=zonaDe(n);try{fn(g);}finally{ZONA="";}},false)},ex||{}));
  const L=(reptil?70:122)*kP,hipY=GY-L,rx=(reptil?138:122)*kL,ry=(reptil?44:62)*kG,bx=420,by=hipY-(reptil?-6:16);
  const hipH=bx-rx*.6,hipF=bx+rx*.62,sombra=-.22;
  const nPata=reptil?1:1;void nPata;
  /* patas de dos huesos: caderas y pisadas se calculan solas, sin patinar */
  const patas=[["trasera_lejos",hipH-10,0.5,true,1],["delantera_lejos",hipF-10,0.75,true,-1],["trasera",hipH,0,false,1],["delantera",hipF,.25,false,-1]];
  const pataDraw=(hx,lejos,delante)=>{
    const c0=E.patasCol?P[E.patasCol]:P.c1,col=lejos?shade(c0,sombra):c0,fg=E.pata||1,w1=(reptil?17:22)*kG*fg*(!delante&&E.muslo?E.muslo:1)*clamp(P.muslo_g||1,.5,2),w2=(reptil?11:14)*kG*fg*clamp(P.canilla_g||1,.5,2),l1=L*.5,l2=L*.5;
    return {
      muslo:g=>{g.fillStyle=E.patasLisas?col:fill(g,P,col);capsula(g,hx,hipY,hx,hipY+l1,w1,w1*.78,g.fillStyle);},
      canilla:g=>{g.fillStyle=E.patasLisas?col:fill(g,P,col);capsula(g,hx,hipY+l1,hx,hipY+l1+l2-4,w1*.78,w2,g.fillStyle);
        if(E.pezuna){const hc=lejos?"#241c16":"#33261c",ww=w2*1.05;g.fillStyle=hc;g.beginPath();g.moveTo(hx-ww,GY-17);g.lineTo(hx+ww,GY-17);g.lineTo(hx+ww*1.35,GY-2);g.lineTo(hx-ww*1.2,GY-2);g.closePath();g.fill();
          g.strokeStyle="rgba(255,255,255,.16)";g.lineWidth=1.6;g.beginPath();g.moveTo(hx+ww*.1,GY-15);g.lineTo(hx+ww*.2,GY-3);g.stroke();
          if(E.cuernos==="corto"||E.pata>1)void 0;}
        else if(E.pieS){g.fillStyle=col;g.beginPath();g.moveTo(hx-w2*1.02,GY-w2*1.7);g.bezierCurveTo(hx-w2*1.55,GY-w2*.5,hx-w2*1.5,GY,hx-w2*.7,GY);g.lineTo(hx+w2*1.5,GY);g.bezierCurveTo(hx+w2*2.3,GY,hx+w2*2.3,GY-w2*1.05,hx+w2*1.35,GY-w2*1.45);g.lineTo(hx+w2*1.02,GY-w2*1.8);g.closePath();g.fill();
          g.fillStyle=lejos?shade("#efe7d2",sombra):"#efe7d2";for(let i=0;i<3;i++){g.beginPath();g.ellipse(hx+w2*1.95-i*1.5,GY-3.5-i*w2*.46,3.6,2.7,0,0,TAU);g.fill();}}
        else{g.fillStyle=lejos?shade(P.c2,sombra):P.c2;g.beginPath();g.ellipse(hx+(delante?9:7),GY-6,w2*1.9*(E.pie||1),w2*.95*(E.pie||1),0,0,TAU);g.fill();
          if(E.garras){g.fillStyle="#f4efe4";for(let i=0;i<3;i++){g.beginPath();g.moveTo(hx+w2*1.4+i*3,GY-12+i*5);g.lineTo(hx+w2*1.4+11+i*3,GY-9+i*5);g.lineTo(hx+w2*1.4+i*3,GY-6+i*5);g.fill();}}
          if(E.uñas){g.fillStyle="#d8d2c4";for(let i=0;i<3;i++){g.beginPath();g.ellipse(hx+w2*1.5+i*4,GY-9+i*3,4,3,0,0,TAU);g.fill();}}}
        if(E.calcetin){g.fillStyle=P.c3;g.beginPath();g.moveTo(hx-w2*1.1,GY-L*.34);g.lineTo(hx+w2*1.1,GY-L*.34);g.lineTo(hx+w2*1.6,GY-3);g.lineTo(hx-w2*1.4,GY-3);g.closePath();g.fill();}
        if(reptil){g.fillStyle=shade(P.c3,-.1);for(let i=0;i<3;i++){g.beginPath();g.arc(hx+14+i*7,GY-5,3,0,TAU);g.fill();}if(E.dedos){g.strokeStyle=col;g.lineWidth=5;g.lineCap="round";for(const a of[-.55,0,.55]){g.beginPath();g.moveTo(hx+6,GY-7);g.lineTo(hx+6+Math.cos(a)*28,GY-7+Math.sin(a)*13);g.stroke();}}}}
    };
  };
  const fase=Math.PI*2;

  /* piezas de atrás hacia adelante */
  const cola=()=>{
    const bxT=bx-rx+10,byT=by-6,tl=(P.cola==="corta"?70:P.cola==="esponjosa"?95:reptil?220:150)*kL*clamp(P.cola_largo||1,.4,2);
    const tc=E.cola,tlE=({latigo:70,crin:120,rulo:30,lana:38,arriba:40,alta:150,pompon:22,zorra:130,borla:90,alambre:110,pompon0:20}[tc]||tl);
    add("cola",bxT-Math.max(tl,tlE)-70,byT-150,Math.max(tl,tlE)+140,360,[bxT,byT],{wave:{x:bxT,y:byT,amp:reptil?.34:(tc==="rulo"||tc==="pompon"?.12:.28),len:reptil?150:110,mx:Math.max(tl,tlE)+40,ph:1.1},aw:.06,pw:-1,ai:.04},g=>{
      const pelo=tc==="crin"?P.c3:P.c1;
      if(tc==="latigo"){g.strokeStyle=fill(g,P,P.c1);g.lineWidth=9;g.lineCap="round";g.beginPath();g.moveTo(bxT+6,byT-8);g.quadraticCurveTo(bxT-14,byT+40,bxT-8,byT+tlE+36);g.stroke();
        g.fillStyle=P.c3;g.beginPath();g.ellipse(bxT-8,byT+tlE+52,12,26,.05,0,TAU);g.fill();}
      else if(tc==="crin"){g.fillStyle=pelo;for(let k=0;k<5;k++){const o=(k-2)*9;g.beginPath();g.moveTo(bxT+8,byT-14+k*2);g.bezierCurveTo(bxT-34+o,byT+20,bxT-26+o*1.6,byT+110,bxT-40+o*1.8,byT+170+k*5);g.bezierCurveTo(bxT-8+o,byT+120,bxT+4,byT+40,bxT+14,byT+6+k*2);g.closePath();g.fill();}
        g.fillStyle=shade(pelo,.18);g.beginPath();g.moveTo(bxT+6,byT-8);g.bezierCurveTo(bxT-20,byT+40,bxT-24,byT+110,bxT-30,byT+160);g.bezierCurveTo(bxT-4,byT+100,bxT+4,byT+40,bxT+10,byT-2);g.closePath();g.fill();}
      else if(tc==="zorra"){g.fillStyle=fill(g,P,P.c1);g.beginPath();g.ellipse(bxT-52,byT-8,70,30,-.14,0,TAU);g.fill();g.fillStyle=P.c2;g.beginPath();g.ellipse(bxT-110,byT-16,26,24,-.14,0,TAU);g.fill();}
      else if(tc==="borla"){g.strokeStyle=P.c1;g.lineWidth=9;g.lineCap="round";g.beginPath();g.moveTo(bxT+8,byT-6);g.quadraticCurveTo(bxT-40,byT+4,bxT-76,byT+34);g.stroke();g.fillStyle=P.c3;g.beginPath();g.ellipse(bxT-84,byT+42,13,22,-.7,0,TAU);g.fill();}
      else if(tc==="alambre"){g.strokeStyle="#e8a9a4";g.lineWidth=5;g.lineCap="round";g.beginPath();g.moveTo(bxT+8,byT-4);g.bezierCurveTo(bxT-40,byT+30,bxT-70,byT-30,bxT-110,byT+10);g.stroke();}
      else if(tc==="pompon0"){g.fillStyle=P.c1;g.beginPath();g.ellipse(bxT-6,byT-8,16,13,0,0,TAU);g.fill();}
      else if(tc==="rulo"){g.strokeStyle=P.c1;g.lineWidth=9;g.lineCap="round";g.beginPath();g.moveTo(bxT+8,byT-4);g.bezierCurveTo(bxT-18,byT-10,bxT-24,byT-40,bxT-6,byT-46);g.bezierCurveTo(bxT+10,byT-48,bxT+10,byT-28,bxT-2,byT-28);g.stroke();}
      else if(tc==="lana"){g.fillStyle=P.c1;for(let k=0;k<4;k++){g.beginPath();g.arc(bxT-8-k*7,byT-8+k*4,15-k*2,0,TAU);g.fill();}}
      else if(tc==="pompon"){circ(g,bxT-8,byT-8,22,P.c2);circ(g,bxT-4,byT-12,12,"#ffffff55");}
      else if(tc==="arriba"){g.fillStyle=fill(g,P,P.c1);g.beginPath();g.moveTo(bxT+8,byT-10);g.quadraticCurveTo(bxT-16,byT-20,bxT-30,byT-52);g.quadraticCurveTo(bxT-14,byT-24,bxT+10,byT+8);g.closePath();g.fill();}
      else if(P.cola==="esponjosa"&&!reptil){g.fillStyle=fill(g,P,P.c1);g.beginPath();g.ellipse(bxT-tl*.55,byT-30,tl*.6,34*kG,-.35,0,TAU);g.fill();g.fillStyle=P.c2;g.beginPath();g.ellipse(bxT-tl*.95,byT-52,tl*.2,17,-.35,0,TAU);g.fill();}
      else{g.fillStyle=fill(g,P,P.c1);g.beginPath();g.moveTo(bxT+10,byT-18*kG*(E.colaG||1));g.quadraticCurveTo(bxT-tl*.55,byT-8-(reptil?0:40),bxT-tl,byT-(reptil?10:70));g.quadraticCurveTo(bxT-tl*.55,byT+14-(reptil?0:30),bxT+10,byT+18*kG*(E.colaG||1));g.closePath();g.fill();
        if(P.cola==="larga"&&!reptil&&!E.sinPunta){g.fillStyle=P.c2;g.beginPath();g.arc(bxT-tl+4,byT-68,10,0,TAU);g.fill();}
        if(E.puasCola){g.fillStyle="#efe6cf";for(let i=0;i<4;i++){const x=bxT-tl*(.55+i*.12),y=byT-10;g.beginPath();g.moveTo(x-6,y-2);g.lineTo(x-(i%2?30:18),y-(i%2?46:52));g.lineTo(x+8,y-2);g.closePath();g.fill();}}
        if(E.maza){circ(g,bxT-tl-4,byT-8,30*kG,shade(P.c1,-.1));g.fillStyle=P.c3;for(let i=0;i<5;i++){const a=-1.2+i*.6;g.beginPath();g.arc(bxT-tl-4+Math.cos(a)*30*kG,byT-8+Math.sin(a)*30*kG,6,0,TAU);g.fill();}}}},{rol:"cola"});
  };
  cola();
  for(const [nom,hx,ph,lejos,bend] of patas.slice(0,2)){const d=pataDraw(hx,lejos,nom.startsWith("del"));
    add("muslo_"+nom,hx-34,hipY-26,70,L*.5+34,[hx,hipY],{ik:{shin:"canilla_"+nom,foot:[hx,GY-6],phase:ph*fase,bend:reptil?-1:bend>0?1:-1}},d.muslo,{rol:"pata",lado:"i"});
    add("canilla_"+nom,hx-34,hipY+L*.5-8,112,L*.5+22,[hx,hipY+L*.5],{par:"muslo_"+nom},d.canilla);}
  /* cuerpo */
  add("cuerpo",bx-rx-60,by-ry-80,2*rx+120,2*ry+160,[bx,by],{},g=>{
    if(E.lana){ /* lana esponjosa: nube de rizos alrededor del cuerpo */
      const n=22;g.fillStyle=shade(P.c1,-.1);for(let i=0;i<n;i++){const a=i/n*TAU;circ(g,bx+Math.cos(a)*rx*.98,by+Math.sin(a)*ry*1.0+4,ry*.5,g.fillStyle);}
      g.fillStyle=P.c1;for(let i=0;i<n;i++){const a=i/n*TAU+.14;circ(g,bx+Math.cos(a)*rx*.9,by+Math.sin(a)*ry*.92-2,ry*.46,P.c1);}
      g.beginPath();g.ellipse(bx,by,rx*.9,ry*.9,0,0,TAU);g.fill();
      for(let i=0;i<9;i++){const a=(i/9)*TAU+.6;circ(g,bx+Math.cos(a)*rx*.55,by+Math.sin(a)*ry*.5,ry*.26,"rgba(180,170,150,.28)");}
    }else{
    g.fillStyle=E.franjasM?P.c1:fill(g,P,P.c1,E.escPat);g.beginPath();g.ellipse(bx,by,rx,ry,0,0,TAU);g.fill();
    if(E.franjasM){ /* franjas verticales que se afinan hacia la panza, recortadas al cuerpo (no se repiten en mosaico) */
      g.save();g.beginPath();g.ellipse(bx,by,rx,ry,0,0,TAU);g.clip();g.fillStyle=P.c3;const nF=9;
      for(let i=0;i<nF;i++){const x=bx-rx*.8+i*rx*1.6/(nF-1),w0=12-Math.abs(i-4)*.5;g.beginPath();g.moveTo(x-w0/2,by-ry-3);g.lineTo(x+w0/2,by-ry-3);g.quadraticCurveTo(x+w0*.3+3,by-ry*.1,x+5,by+ry*.55);g.quadraticCurveTo(x-w0*.3+1,by-ry*.1,x-w0/2,by-ry-3);g.fill();}
      g.restore();}
    if(E.ubre){g.fillStyle="#f2b8b0";g.beginPath();g.ellipse(bx-rx*.46,by+ry*.95,rx*.2,ry*.3,0,0,TAU);g.fill();g.fillStyle="#e69a94";for(let i=0;i<2;i++){g.beginPath();g.ellipse(bx-rx*.54+i*rx*.14,by+ry*1.2,4,8,0,0,TAU);g.fill();}}
    if(E.joroba){g.fillStyle=fill(g,P,P.c1);g.beginPath();g.ellipse(bx+rx*.38,by-ry*.78,rx*.34,ry*.46,-.2,0,TAU);g.fill();}
    if(E.cerdas){g.fillStyle=P.c3;for(let i=0;i<14;i++){const x=bx-rx*.8+i*rx*1.5/13,y=by-ry*(.98-Math.pow((x-bx)/rx,2)*.3)-(i>8?ry*.3:0);g.beginPath();g.moveTo(x-6,y+4);g.lineTo(x-1,y-16);g.lineTo(x+7,y+4);g.closePath();g.fill();}}
    g.fillStyle=P.c2;g.beginPath();g.ellipse(bx,by+ry*.38,rx*.86,ry*.52,0,0,Math.PI);g.fill();}
    if(E.placasG){for(let i=0;i<7;i++){const x=bx-rx*.72+i*rx*.24,h=44+(i<4?i*9:(6-i)*10);g.fillStyle=P.c3;g.beginPath();g.moveTo(x-17,by-ry+6);g.lineTo(x-3,by-ry-h);g.lineTo(x+17,by-ry+6);g.closePath();g.fill();g.fillStyle=shade(P.c3,.18);g.beginPath();g.moveTo(x-6,by-ry+6);g.lineTo(x-1,by-ry-h*.7);g.lineTo(x+8,by-ry+6);g.closePath();g.fill();}}
    if(E.placas){g.fillStyle=shade(P.c1,-.16);for(let i=0;i<8;i++)for(let j=0;j<2;j++)rr(g,bx-rx*.85+i*rx*.22,by-ry*.78+j*ry*.38,rx*.17,ry*.28,5),g.fill();}
    if(E.caparazon){ /* caparazón de tortuga: cúpula con placas y borde claro, encima del cuerpo */
      const cx=bx-rx*.04,top=by-ry*2.15,base=by+ry*.42,ax=rx*1.06;
      g.fillStyle=P.c2;g.beginPath();g.ellipse(cx,base-4,ax*1.02,ry*.34,0,0,TAU);g.fill();
      g.fillStyle=P.c3;g.beginPath();g.moveTo(cx-ax,base);g.bezierCurveTo(cx-ax,top+ry*.25,cx-ax*.45,top,cx,top);g.bezierCurveTo(cx+ax*.45,top,cx+ax,top+ry*.25,cx+ax,base);g.closePath();g.fill();
      g.save();g.clip();g.strokeStyle=shade(P.c3,-.32);g.lineWidth=4;g.fillStyle=shade(P.c3,.14);
      const filas=[[top+ry*.62,3,.3],[top+ry*1.55,4,.27]];
      for(const [yy,n,rw] of filas)for(let i=0;i<n;i++){const x=cx-ax*.72+i*ax*1.44/(n-1),w=ax*rw,h=ry*.5;g.beginPath();for(let k=0;k<6;k++){const an=k/6*TAU;g.lineTo(x+Math.cos(an)*w,yy+Math.sin(an)*h);}g.closePath();g.fill();g.stroke();}
      g.restore();
      g.strokeStyle=shade(P.c3,-.38);g.lineWidth=5;g.beginPath();g.moveTo(cx-ax,base);g.lineTo(cx+ax,base);g.stroke();}
    if(reptil&&P.cresta!=="ninguna"){g.fillStyle=P.c3;const n=Math.round(9*kL);for(let i=0;i<n;i++){const x=bx-rx+14+i*(2*rx-28)/(n-1),h=(P.cresta==="cuernos"?22:15+Math.sin(i*1.3)*4)*(E.crestaH||1);g.beginPath();g.moveTo(x-9,by-ry+3);g.lineTo(x,by-ry-h);g.lineTo(x+9,by-ry+3);g.closePath();g.fill();}}
  },{rol:"cuerpo"});
  for(const [nom,hx,ph,lejos,bend] of patas.slice(2)){const d=pataDraw(hx,lejos,nom.startsWith("del"));
    add("muslo_"+nom,hx-34,hipY-26,70,L*.5+34,[hx,hipY],{ik:{shin:"canilla_"+nom,foot:[hx,GY-6],phase:ph*fase,bend:reptil?-1:bend>0?1:-1}},d.muslo,{rol:"pata",lado:"d"});
    add("canilla_"+nom,hx-34,hipY+L*.5-8,112,L*.5+22,[hx,hipY+L*.5],{par:"muslo_"+nom},d.canilla);}
  /* cabeza con cuello */
  const nx=bx+rx*.78,ny=by-ry*(reptil?.2:.5),sn=E.sn!=null?E.sn:P.hocico==="corto"?30:P.hocico==="largo"?(reptil?78:74):P.hocico==="redondo"?18:50;
  const hcx=nx+(reptil?46+(E.cuelloLX||0):56*(E.cuelloX||1)),hcy=ny-(reptil?20+(E.cuelloL||0):58*(E.cuello||1)),hr=E.hr||(P.hocico==="redondo"?52:(reptil?34:44));
  const hxL=hcx-hr-130,hyT=hcy-hr-150,hw=hr*2+sn+250,hh=Math.max(hr*2+310,ny+80-hyT);
  const cabC=E.cara?P[E.cara]:P.c1,cuG=(reptil?24:30)*kG*(E.cuelloG||1);
  add("cabeza",hxL,hyT,hw,hh,[nx,ny],{ai:.02,pi:1,ta:.035,bend:{x:nx,y:ny,amp:.05,mx:90,hz:.33}},g=>{
    if(E.melena){ /* crin del caballo: detrás del cuello, de la nuca a la cruz */
      g.fillStyle=P.c3;for(let i=0;i<9;i++){const t=i/8,mx=hcx-hr*.5+(nx-34-(hcx-hr*.5))*t,my=hcy-hr*.78+(ny-30-(hcy-hr*.78))*t;g.beginPath();g.moveTo(mx+10,my-4);g.quadraticCurveTo(mx-6,my-4,mx-20-t*6,my+22+t*6);g.quadraticCurveTo(mx-2,my+14,mx+14,my+10);g.closePath();g.fill();}}
    if(E.melenaL){const mx=hcx-hr*.18,my=hcy+hr*.12;g.fillStyle=P.c3;for(let i=0;i<16;i++){const a=i/16*TAU;g.beginPath();g.ellipse(mx+Math.cos(a)*hr*1.25,my+Math.sin(a)*hr*1.22,hr*.42,hr*.3,a,0,TAU);g.fill();}g.beginPath();g.arc(mx,my,hr*1.25,0,TAU);g.fill();g.fillStyle=shade(P.c3,.16);g.beginPath();g.arc(mx-hr*.1,my-hr*.1,hr*.95,0,TAU);g.fill();}
    if(E.golilla){g.fillStyle=P.c2;for(let i=0;i<4;i++){const y=hcy+hr*.3+i*hr*.17;g.beginPath();g.moveTo(hcx-hr*.2,y-10);g.lineTo(hcx-hr*1.25-i*3,y+12);g.lineTo(hcx-hr*.3,y+14);g.closePath();g.fill();}}
    if(E.frill){const fx=hcx-hr*.7,fy=hcy-hr*.1,rx2=hr*1.2,ry2=hr*1.55;g.fillStyle=P.c3;g.beginPath();g.ellipse(fx,fy,rx2,ry2,0,0,TAU);g.fill();g.fillStyle=P.c2;g.beginPath();g.ellipse(fx,fy,rx2*.78,ry2*.78,0,0,TAU);g.fill();for(let i=0;i<13;i++){const a=Math.PI*.3+i/12*Math.PI*1.4;circ(g,fx+rx2*Math.cos(a),fy+ry2*Math.sin(a),hr*.15,shade(P.c3,.1));}}
    g.fillStyle=fill(g,P,cabC);
    if(E.cuelloS){ /* cuello largo en S, más grueso en la base: dinosaurios de cuello largo */
      const x0=nx,y0=ny,x3=hcx-6,y3=hcy+6,p1=[x0+(x3-x0)*.04,y0+(y3-y0)*.62],p2=[x3-(x3-x0)*.7,y3-(y3-y0)*.2];
      for(let i=0;i<=48;i++){const t=i/48,u=1-t,x=u*u*u*x0+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*x3,y=u*u*u*y0+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*y3;
        g.beginPath();g.arc(x,y,cuG*(1-t)+cuG*(E.cuelloF||.5)*t,0,TAU);g.fill();}
    }else capsula(g,nx,ny,hcx-6,hcy+6,cuG,cuG*(E.cuelloF||.9),g.fillStyle);
    if(E.lana){g.fillStyle=P.c1;for(let k=0;k<5;k++)g.beginPath(),g.arc(nx-8+k*(hcx-nx)/5*1.0,ny-20-k*(ny-hcy)/5*-1,26-k*2,0,TAU),g.fill();}
    if(!E.mandibula){g.fillStyle=E.cara?cabC:fill(g,P,P.c1);g.beginPath();g.ellipse(hcx,hcy,hr,hr*(reptil?.78:.92),0,0,TAU);g.fill();}
    if(E.cuernos==="astas"){g.lineCap="round";for(const [d,k] of[[14,-.2],[0,0]]){g.strokeStyle=k?shade("#8a6a44",k):"#8a6a44";g.lineWidth=7;const x=hcx-hr*.12+d,y=hcy-hr*.82;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-20,y-54,x-6,y-100);g.stroke();g.lineWidth=5;g.beginPath();g.moveTo(x-12,y-40);g.lineTo(x+12,y-62);g.moveTo(x-14,y-66);g.lineTo(x-38,y-86);g.moveTo(x-8,y-90);g.lineTo(x+14,y-110);g.stroke();}}
    else if(E.cuernos==="osicono"){for(const d of[-6,16]){g.strokeStyle=shade(P.c1,-.1);g.lineWidth=9;g.lineCap="round";g.beginPath();g.moveTo(hcx-hr*.1+d,hcy-hr*.8);g.lineTo(hcx-hr*.1+d-4,hcy-hr*.8-38);g.stroke();circ(g,hcx-hr*.1+d-4,hcy-hr*.8-42,8,P.c3);}}
    else if(E.cuernos){const cl=E.cuernos==="largo",cc=cl?"#d9cdb0":"#efe6cf";cuerno(g,hcx-hr*.12,hcy-hr*.8,cl?64:34,cl?-46:26,cc,cl?8:9);if(cl)cuerno(g,hcx+hr*.12,hcy-hr*.78,cl?56:30,cl?-38:20,shade(cc,-.12),7);}
    const sy=hcy+hr*(reptil?.12:.26),sh=hr*(reptil?.62:.72)*(E.snAlto||1);
    if(!E.mandibula){g.fillStyle=E.cara?shade(P.c2,.12):P.c2;rr(g,hcx+hr*.35,sy-sh*.5,sn+hr*.55,sh,sh*.42);g.fill();
    g.fillStyle=E.cara?cabC:fill(g,P,P.c1);rr(g,hcx+hr*.2,sy-sh*.62,sn+hr*.45,sh*.55,sh*.25);g.fill();}
    const tipX=hcx+hr*.9+sn;
    if(E.mandibula){ /* cráneo de una pieza: nuca, frente y hocico romo con la mandíbula aparte */
      const lip=sy+sh*.22,top=hcy-hr*.8;g.fillStyle=cabC;g.beginPath();g.moveTo(hcx-hr*.9,hcy+hr*.1);
      g.bezierCurveTo(hcx-hr*.9,hcy-hr*.55,hcx-hr*.55,top,hcx-hr*.05,top);g.bezierCurveTo(hcx+hr*.5,top-2,hcx+hr*.9,sy-sh*.78,tipX-14,sy-sh*.68);
      g.bezierCurveTo(tipX-2,sy-sh*.64,tipX+7,sy-sh*.2,tipX+3,lip-1);g.lineTo(hcx+hr*.05,lip);g.bezierCurveTo(hcx-hr*.45,lip+3,hcx-hr*.9,hcy+hr*.62,hcx-hr*.9,hcy+hr*.1);g.closePath();g.fill();
      g.fillStyle=shade(P.c1,-.38);g.beginPath();g.ellipse(tipX-20,sy-sh*.52,4.6,2.8,-.45,0,TAU);g.fill();
      g.strokeStyle="rgba(70,30,34,.6)";g.lineWidth=2.2;g.lineCap="round";g.beginPath();g.moveTo(tipX+1,lip-.5);g.quadraticCurveTo(hcx+hr*.5,lip+2.5,hcx+hr*.02,lip-3);g.stroke();}
    if(E.cuernosT){g.fillStyle="#efe6cf";for(const d of[0,18]){g.beginPath();g.moveTo(hcx-hr*.1+d*.3,hcy-hr*.5);g.lineTo(hcx+hr*1.3+d*.3,hcy-hr*1.35-d*.2);g.lineTo(hcx+hr*.35+d*.3,hcy-hr*.38);g.closePath();g.fill();}
      g.beginPath();g.moveTo(tipX-34,sy-sh*.5);g.lineTo(tipX-8,sy-sh*.5-34);g.lineTo(tipX-6,sy-sh*.45);g.closePath();g.fill();
      g.fillStyle=P.c3;g.beginPath();g.moveTo(tipX-14,sy-sh*.5);g.quadraticCurveTo(tipX+14,sy-sh*.45,tipX+10,sy+sh*.3);g.lineTo(tipX-10,sy+sh*.1);g.closePath();g.fill();}
    if(E.dientes){g.fillStyle="#f6f1e2";const x0=hcx+hr*.3,x1=tipX-6;for(let i=0;i<12;i++){const x=x0+(x1-x0)*i/11,y=sy-sh*.04;g.beginPath();g.moveTo(x-4,y);g.lineTo(x+(i%2?1:-1),y+(i%2?11:7));g.lineTo(x+4,y);g.closePath();g.fill();}}
    if(E.trompa){const S0=[hcx+hr*.5,hcy+hr*.1],C0=[hcx+hr*1.05+24,hcy+hr*1.15],T0=[hcx+hr*.78+46,hcy+hr*2.3];
      for(let i=0;i<=24;i++){const t=i/24,a=(1-t)*(1-t),b=2*t*(1-t),c=t*t,x=a*S0[0]+b*C0[0]+c*T0[0],y=a*S0[1]+b*C0[1]+c*T0[1];circ(g,x,y,26-t*13,i%2?shade(P.c1,-.03):P.c1);}
      g.strokeStyle="rgba(60,60,70,.3)";g.lineWidth=2;for(let i=3;i<22;i+=3){const t=i/24,a=(1-t)*(1-t),b=2*t*(1-t),c=t*t,x=a*S0[0]+b*C0[0]+c*T0[0],y=a*S0[1]+b*C0[1]+c*T0[1],w=24-t*12;g.beginPath();g.moveTo(x-w*.6,y-2);g.quadraticCurveTo(x,y+5,x+w*.6,y-2);g.stroke();}
      g.fillStyle=shade(P.c3,-.1);g.beginPath();g.ellipse(T0[0]+4,T0[1]+8,7,4,.4,0,TAU);g.fill();}
    if(E.colmillos){const gr=E.colmillos===2;g.fillStyle="#f3ecd8";g.beginPath();if(gr){g.moveTo(hcx+hr*.5,hcy+hr*.5);g.quadraticCurveTo(hcx+hr*.5+60,hcy+hr*.7,hcx+hr*.5+74,hcy+hr*.2);g.quadraticCurveTo(hcx+hr*.5+44,hcy+hr*.9,hcx+hr*.5-6,hcy+hr*.72);}
      else{g.moveTo(tipX-26,sy+sh*.3);g.quadraticCurveTo(tipX-10,sy+sh*.3-6,tipX-8,sy-sh*.5);g.quadraticCurveTo(tipX-22,sy-sh*.1,tipX-34,sy+sh*.36);}g.closePath();g.fill();}
    if(E.chato){g.fillStyle=shade(P.c2,-.06);g.beginPath();g.ellipse(tipX+4,sy-sh*.06,17,sh*.62,0,0,TAU);g.fill();g.fillStyle=shade(P.c3,-.2);for(const dy of[-.28,.2]){g.beginPath();g.ellipse(tipX+9,sy+sh*dy,3.6,6.2,0,0,TAU);g.fill();}}
    else if(!E.trompa&&!E.mandibula){g.fillStyle=P.nariz;g.beginPath();g.ellipse(hcx+hr*.35+sn+hr*.5,sy-sh*.22,E.nariz_g?10:8,E.nariz_g?7.5:6,0,0,TAU);g.fill();}
    if(E.barba){g.fillStyle=shade(P.c2,-.02);g.beginPath();g.moveTo(tipX-26,sy+sh*.38);g.quadraticCurveTo(tipX-20,sy+sh*.38+44,tipX-34,sy+sh*.38+54);g.quadraticCurveTo(tipX-44,sy+sh*.38+22,tipX-44,sy+sh*.3);g.closePath();g.fill();}
    if(E.bigotes){g.strokeStyle="rgba(255,255,255,.92)";g.lineWidth=1.8;g.lineCap="round";for(const dy of[-8,0,8]){g.beginPath();g.moveTo(tipX-8,sy-sh*.1+dy*.4);g.lineTo(tipX+30,sy-sh*.1+dy*1.5-4);g.stroke();}g.strokeStyle="rgba(60,40,30,.45)";for(const dy of[-8,0,8]){g.beginPath();g.moveTo(tipX-6,sy-sh*.1+dy*.4+1);g.lineTo(tipX+26,sy-sh*.1+dy*1.5-2);g.stroke();}}
    if(E.lana){g.fillStyle=P.c1;for(let k=0;k<4;k++){g.beginPath();g.arc(hcx-hr*.35+k*11,hcy-hr*.88+Math.abs(k-1.5)*3,13,0,TAU);g.fill();}}
    if(reptil&&P.cresta==="espinas"||reptil&&P.cresta==="cuernos"){g.fillStyle=P.c3;for(let i=0;i<3;i++){g.beginPath();g.moveTo(hcx-hr*.6+i*14,hcy-hr*.72);g.lineTo(hcx-hr*.55+i*14-6,hcy-hr*.72-(P.cresta==="cuernos"?24:14));g.lineTo(hcx-hr*.3+i*14,hcy-hr*.62);g.closePath();g.fill();}}
    if(E.ojosAlto)circ(g,hcx+hr*.28,hcy-hr*.2,hr*.36,cabC);
    if(E.mejilla)circ(g,hcx-hr*.05,hcy+hr*.3,hr*.34,shade(P.c1,.12));
    if(E.papada){g.fillStyle=shade(P.c1,-.14);g.beginPath();g.moveTo(hcx+hr*.55,hcy+hr*.5);g.quadraticCurveTo(hcx+hr*.3,hcy+hr*2,hcx-hr*.6,hcy+hr*1.2);g.quadraticCurveTo(hcx-hr*.2,hcy+hr*.8,hcx-hr*.3,hcy+hr*.5);g.closePath();g.fill();}
    if(!reptil&&!E.mandibula)circ(g,hcx-hr*.1,hcy+hr*.4,hr*.28,"#ff8c8c55");
  },{rol:"cabeza"});
  ojoPieza(add,P,hcx+hr*.28,hcy-hr*.18,reptil?.9:1);
  /* orejas con física: cada especie tiene la suya */
  const ore=E.orejas||P.orejas;
  if(ore&&ore!=="ninguna"&&!reptil){
    const ox=hcx-hr*.42,oy=hcy-hr*.78,ro="#f6a8b8",osc=shade(P.c1,-.14);
    add("oreja",ox-100,oy-170,200,340,[ox,oy],{par:"cabeza",phys:{r:[0,-1],k:ore==="larga"?32:46,c:4.2,g:.7,max:.55,w:.3}},g=>{
      if(ore==="puntiagudas"){g.fillStyle=fill(g,P,P.c1);g.beginPath();g.moveTo(ox-18,oy+8);g.lineTo(ox-4,oy-56);g.lineTo(ox+22,oy+6);g.closePath();g.fill();g.fillStyle=ro;g.beginPath();g.moveTo(ox-8,oy+2);g.lineTo(ox-2,oy-38);g.lineTo(ox+12,oy+2);g.closePath();g.fill();}
      else if(ore==="caidas"){g.fillStyle=shade(P.c1,-.12);g.beginPath();g.ellipse(ox-4,oy+22,18,34,.18,0,TAU);g.fill();}
      else if(ore==="horiz"){trazoHoja(g,ox-6,oy+8,60,15,Math.PI+.22,fill(g,P,P.c1),ro);}
      else if(ore==="cabra"){trazoHoja(g,ox-4,oy+10,54,13,Math.PI-.3,P.c1,ro);}
      else if(ore==="caballo"){g.fillStyle=P.c1;g.beginPath();g.moveTo(ox-14,oy+10);g.quadraticCurveTo(ox-14,oy-30,ox+2,oy-62);g.quadraticCurveTo(ox+18,oy-30,ox+14,oy+10);g.closePath();g.fill();g.fillStyle=shade(P.c1,-.25);g.beginPath();g.moveTo(ox-6,oy+6);g.quadraticCurveTo(ox-6,oy-26,ox+2,oy-48);g.quadraticCurveTo(ox+9,oy-26,ox+8,oy+6);g.closePath();g.fill();}
      else if(ore==="cerdo"){g.fillStyle=shade(P.c1,-.1);g.beginPath();g.moveTo(ox-22,oy+10);g.quadraticCurveTo(ox+8,oy-26,ox+34,oy+6);g.quadraticCurveTo(ox+30,oy+30,ox+10,oy+52);g.quadraticCurveTo(ox-4,oy+24,ox-22,oy+10);g.closePath();g.fill();g.fillStyle=ro;g.beginPath();g.moveTo(ox-6,oy+10);g.quadraticCurveTo(ox+10,oy-6,ox+22,oy+8);g.quadraticCurveTo(ox+16,oy+28,ox+8,oy+36);g.closePath();g.fill();}
      else if(ore==="zorro"){g.fillStyle=P.c1;g.beginPath();g.moveTo(ox-20,oy+10);g.lineTo(ox-6,oy-70);g.lineTo(ox+24,oy+8);g.closePath();g.fill();g.fillStyle=P.c3;g.beginPath();g.moveTo(ox-14,oy-30);g.lineTo(ox-6,oy-70);g.lineTo(ox+10,oy-34);g.closePath();g.fill();g.fillStyle=P.c2;g.beginPath();g.moveTo(ox-8,oy+4);g.lineTo(ox-2,oy-34);g.lineTo(ox+12,oy+4);g.closePath();g.fill();}
      else if(ore==="ciervo"){g.save();g.translate(ox-4,oy+6);g.rotate(-.5);g.fillStyle=P.c1;g.beginPath();g.ellipse(-18,-8,34,16,0,0,TAU);g.fill();g.fillStyle=ro;g.beginPath();g.ellipse(-16,-8,24,9,0,0,TAU);g.fill();g.restore();}
      else if(ore==="elefante"){g.fillStyle=shade(P.c1,-.1);g.beginPath();g.ellipse(ox-8,oy+62,48,66,.12,0,TAU);g.fill();g.fillStyle="#d9aeb2";g.beginPath();g.ellipse(ox-6,oy+64,34,50,.12,0,TAU);g.fill();g.strokeStyle="rgba(70,70,80,.25)";g.lineWidth=2;g.beginPath();g.moveTo(ox-30,oy+30);g.quadraticCurveTo(ox-14,oy+70,ox-26,oy+104);g.stroke();}
      else if(ore==="burro"){g.save();g.translate(ox,oy+8);g.rotate(.18);g.fillStyle=P.c1;g.beginPath();g.ellipse(0,-50,15,56,0,0,TAU);g.fill();g.fillStyle=P.c2;g.beginPath();g.ellipse(0,-46,8,42,0,0,TAU);g.fill();g.fillStyle=P.c3;g.beginPath();g.ellipse(0,-98,12,12,0,0,TAU);g.fill();g.restore();}
      else if(ore==="raton"){circ(g,ox-4,oy-14,34,P.c1);circ(g,ox-4,oy-14,23,ro);}
      else if(ore==="redonda"){const k=E.oTam||1;circ(g,ox,oy-6*k,24*k,P.c1);circ(g,ox,oy-6*k,13*k,ro);}
      else if(ore==="oveja"){trazoHoja(g,ox-8,oy+20,50,14,Math.PI-.62,P.c2,shade(P.c2,.18));}
      else if(ore==="perro"){g.fillStyle=P.patron==="liso"||P.patron==="manchas"?shade(P.c3,0):osc;g.beginPath();g.moveTo(ox-14,oy-4);g.quadraticCurveTo(ox+14,oy-14,ox+22,oy+14);g.quadraticCurveTo(ox+24,oy+56,ox-2,oy+70);g.quadraticCurveTo(ox-24,oy+44,ox-14,oy-4);g.closePath();g.fill();g.fillStyle="rgba(255,255,255,.14)";g.beginPath();g.ellipse(ox-2,oy+12,6,22,.1,0,TAU);g.fill();}
      else if(ore==="gato"){for(const [dx,k] of[[-18,-.16],[8,0]]){g.fillStyle=k?shade(P.c1,k):P.c1;g.beginPath();g.moveTo(ox+dx-16,oy+12);g.lineTo(ox+dx-2,oy-58);g.lineTo(ox+dx+22,oy+10);g.closePath();g.fill();g.fillStyle=ro;g.beginPath();g.moveTo(ox+dx-8,oy+6);g.lineTo(ox+dx,oy-38);g.lineTo(ox+dx+12,oy+6);g.closePath();g.fill();}}
      else if(ore==="larga"){for(const [dx,ang,k] of[[-16,-.32,-.14],[6,.06,0]]){g.save();g.translate(ox+dx,oy+6);g.rotate(ang);g.fillStyle=k?shade(P.c1,k):P.c1;g.beginPath();g.ellipse(0,-52,16,58,0,0,TAU);g.fill();g.fillStyle=ro;g.beginPath();g.ellipse(0,-50,8,46,0,0,TAU);g.fill();g.restore();}}
      else{circ(g,ox,oy-6,24,P.c1);circ(g,ox,oy-6,13,ro);}},{rol:"oreja"});
  }
  if(E.mandibula){const sy=hcy+hr*.26,sh=hr*.72*(E.snAlto||1),tipX=hcx+hr*.9+sn,hx=hcx+hr*.05,hy=sy+sh*.22,Lj=tipX-hx,jh=sh*.7;
    add("mandibula",hx-26,hy-60,Lj+70,jh+120,[hx,hy],{par:"cabeza",ta:.34,jaw:1,bend:{x:nx,y:ny,amp:.05,mx:90,hz:.33}},g=>{
      g.fillStyle="#7a2432";g.beginPath();g.moveTo(hx-3,hy+3);g.lineTo(hx+Lj-6,hy-Math.min(sh*.9,Lj*.5));g.lineTo(hx+Lj-6,hy+4);g.closePath();g.fill();
      g.fillStyle="#e8788a";g.beginPath();g.ellipse(hx+Lj*.5,hy+1,Lj*.36,4.2,0,0,TAU);g.fill();
      g.fillStyle=E.cara?shade(P.c2,.12):P.c2;g.beginPath();g.moveTo(hx-10,hy-2);g.lineTo(tipX-1,hy-1);g.bezierCurveTo(tipX+5,hy+2,tipX+4,hy+jh*.9,tipX-10,hy+jh);
      g.bezierCurveTo(hx+Lj*.5,hy+jh*1.06,hx+8,hy+jh*.95,hx-10,hy+jh*.55);g.closePath();g.fill();},{rol:"mandibula"});
  }else bocaPieza(pcs,hcx+hr*.35+sn*.5,hcy+hr*.34,[nx,ny]);
  const order=["cola","muslo_trasera_lejos","canilla_trasera_lejos","muslo_delantera_lejos","canilla_delantera_lejos","cuerpo","muslo_trasera","canilla_trasera","muslo_delantera","canilla_delantera","mandibula","cabeza","oreja","ojo","boca"];
  pcs.sort((a,b)=>order.indexOf(a.n)-order.indexOf(b.n));
  return {w:W,h:H,feet:[bx,GY],esc:.56,piezas:pcs,bob:reptil?5:9,root:{pv:[bx,by],a:reptil?.004:.008},criatura:reptil?"reptil":"cuadrupedo"};
}

/* ======================= gallo dibujado con detalle (dibujo animado infantil) =======================
   Mismas piezas, pivotes y movimientos que el bípedo (cola, patas con rodilla IK, cuerpo, ala, cabeza, ojo, boca),
   pero con anatomía de gallo de verdad: cresta de varias puntas, barbillas, pico ganchudo que abre y cierra (la «boca»
   es la mitad de abajo del pico), cara roja, plumas del cuello, ala plegada con plumas separadas, cola de hoces largas
   de varios colores, muslos con plumas y patas con escamas, espolón y cuatro dedos. Contorno parejo y sombra plana. */
const OLG="#3b2016";
/* traza la curva de una pluma: ancha en el medio, en punta al final */
function plumaG(g,p0,p1,p2,p3,w0,col,lw,veta){
  const n=18,L=[],R=[];
  for(let i=0;i<=n;i++){const t=i/n,u=1-t;
    const x=u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],y=u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1];
    const dx=3*u*u*(p1[0]-p0[0])+6*u*t*(p2[0]-p1[0])+3*t*t*(p3[0]-p2[0]),dy=3*u*u*(p1[1]-p0[1])+6*u*t*(p2[1]-p1[1])+3*t*t*(p3[1]-p2[1]),d=Math.hypot(dx,dy)||1;
    const w=w0*Math.sin(Math.PI*(.12+.88*t))*(t>.9?1-(t-.9)*4:1);L.push([x-dy/d*w,y+dx/d*w]);R.push([x+dy/d*w,y-dx/d*w]);}
  g.beginPath();g.moveTo(L[0][0],L[0][1]);for(const q of L)g.lineTo(q[0],q[1]);for(let i=R.length-1;i>=0;i--)g.lineTo(R[i][0],R[i][1]);g.closePath();
  g.fillStyle=col;g.fill();if(lw){g.strokeStyle=OLG;g.lineWidth=lw;g.lineJoin="round";g.stroke();}
  if(veta){g.strokeStyle=veta;g.lineWidth=Math.max(1.5,w0*.12);g.lineCap="round";g.beginPath();g.moveTo(p0[0],p0[1]);g.bezierCurveTo(p1[0],p1[1],p2[0],p2[1],p0[0]+(p3[0]-p0[0])*.97,p0[1]+(p3[1]-p0[1])*.97);g.stroke();}
}
/* gota: punta redonda atrás y punta fina adelante (cresta, barbillas, plumas cortas) */
function gotaG(g,x,y,len,w,ang){g.save();g.translate(x,y);g.rotate(ang);g.moveTo(0,0);g.restore();
  const c=Math.cos(ang),s=Math.sin(ang),T=(a,b)=>[x+a*c-b*s,y+a*s+b*c];
  const P=[T(0,w),T(-w*1.35,w),T(-w*1.35,-w),T(0,-w),T(len*.5,-w),T(len*.88,-w*.35),T(len,0),T(len*.88,w*.35),T(len*.5,w),T(0,w)];
  g.moveTo(P[0][0],P[0][1]);g.bezierCurveTo(P[1][0],P[1][1],P[2][0],P[2][1],P[3][0],P[3][1]);g.bezierCurveTo(P[4][0],P[4][1],P[5][0],P[5][1],P[6][0],P[6][1]);g.bezierCurveTo(P[7][0],P[7][1],P[8][0],P[8][1],P[9][0],P[9][1]);}
/* varias formas pegadas con un solo contorno: primero todos los bordes gruesos, después todos los rellenos */
function unionG(g,formas,col,lw){g.lineJoin="round";g.lineCap="round";g.strokeStyle=OLG;g.lineWidth=lw*2;for(const f of formas){g.beginPath();f(g);g.stroke();}g.fillStyle=col;for(const f of formas){g.beginPath();f(g);g.fill();}}
function galloArte(P){
  const kL=clamp(P.cuerpo_largo||1,.75,1.35),kP=clamp(P.patas||1,.7,1.4),kG=clamp(P.grosor||1,.7,1.4),kH=clamp(P.cabeza_tam||1,.6,1.6),kN=clamp(P.cuello_largo||1,.4,2);
  const W=820,H=560,GY=530,pcs=[];
  const add=(n,x,y,w,h,pv,m,fn,ex)=>pcs.push(Object.assign({n,x,y,w,h,pv,m:m||{},img:pieza(w,h,g=>{g.translate(-x,-y);g.lineJoin="round";g.lineCap="round";ZONA=zonaDe(n);try{fn(g);}finally{ZONA="";}},false)},ex||{}));
  const C=P.c1,C2=P.c2,CR=P.c3,OSC=shade(C,-.28),PECHO=shade(C,-.5),AM="#f0b429",AMo=shade(AM,-.25),LW=3.5;
  const COLA=["#1d5a4c",shade(C,-.12),"#27406e","#174a3e",shade(CR,-.05),"#2e6a58"];
  const L=158*kP,hipY=GY-L,hx=470,bx=hx-24,by=hipY-40*kG,rx=114*kL,ry=80*kG;
  /* ---- cola: hoces largas que suben y caen, de varios colores, con plumas cortas doradas en la base ---- */
  const tx=bx-rx*.82,ty=by-ry*.42;
  add("cola",tx-330,ty-330,430,470,[tx,ty],{wave:{x:tx,y:ty,amp:.08,len:150,mx:260,ph:1},aw:.04,pw:-1,ai:.03},g=>{
    const ex=k=>k;/* hoces de atrás hacia adelante */
    const H5=[[-.15,240,215,22],[.25,265,240,25],[.6,258,245,26],[1,232,215,24],[1.45,200,172,21],[1.9,170,132,19]];
    H5.forEach(([d,al,lg,w],i)=>{const sx=tx+10,sy=ty+4+d*6;
      plumaG(g,[sx,sy],[sx-30-d*10,sy-al*.95],[sx-lg*.85,sy-al*1.02+d*18],[sx-lg,sy-al*.25+d*42+40],w*kL,COLA[i%COLA.length],LW*.8,"rgba(255,255,255,.22)");});
    /* plumas medianas de la base, más claras */
    for(let i=0;i<5;i++){const sx=tx+14,sy=ty+12+i*5;plumaG(g,[sx,sy],[sx-30,sy-60+i*10],[sx-80,sy-70+i*16],[sx-105-i*4,sy-20+i*18],12,i%2?shade(C2,-.15):C2,LW*.7,shade(C2,-.35));}
  },{rol:"cola"});
  /* ---- patas: muslo con plumas (pantalón) y canilla amarilla con escamas, espolón y 4 dedos ---- */
  const pata=(nom,off,ph,lejos)=>{
    const sombra=c=>lejos?shade(c,-.22):c,hxx=hx+off,l1=L*.36,l2=L-l1,kx=hxx-8,ky=hipY+l1,w1=30*kG;
    add("muslo_"+nom,hxx-50,hipY-40,100,l1+64,[hxx,hipY],{ik:{shin:"canilla_"+nom,foot:[hxx,GY-8],phase:ph*TAU,bend:1}},g=>{
      const c=sombra(OSC);g.beginPath();g.moveTo(hxx-w1,hipY-24);g.quadraticCurveTo(hxx+w1*1.15,hipY-30,hxx+w1*.9,hipY+l1*.55);
      /* borde de abajo con plumitas */
      const n=4;for(let i=0;i<n;i++){const x0=hxx+w1*.9-(i+.5)*(w1*1.75/n),y0=ky+10-Math.abs(i-1.5)*3;g.quadraticCurveTo(x0+w1*.22,y0+12,x0-w1*.22,y0);}
      g.quadraticCurveTo(hxx-w1*1.2,hipY+l1*.4,hxx-w1,hipY-24);g.closePath();g.fillStyle=c;g.fill();g.strokeStyle=OLG;g.lineWidth=LW;g.stroke();
      g.strokeStyle=shade(c,-.25);g.lineWidth=2;for(let i=0;i<3;i++){g.beginPath();g.arc(hxx-w1*.4+i*w1*.4,hipY+l1*.25+i%2*8,7,.2,Math.PI-.2);g.stroke();}
    },{rol:"pata",lado:lejos?"i":"d"});
    add("canilla_"+nom,hxx-62,ky-14,124,l2+36,[kx,ky],{par:"muslo_"+nom},g=>{
      const a=sombra(AM),ao=sombra(AMo),fy=GY-12;
      /* dedos: tres adelante y uno atrás, con uñas */
      const dedos=[[hxx+46,GY-2],[hxx+34,GY+6],[hxx+22,GY+3],[hxx-26,GY+1]];
      g.lineCap="round";g.strokeStyle=OLG;g.lineWidth=12;for(const [x,y] of dedos){g.beginPath();g.moveTo(hxx,fy);g.quadraticCurveTo((hxx+x)/2,y-6,x,y);g.stroke();}
      g.beginPath();g.moveTo(kx,ky);g.lineTo(hxx,fy);g.lineWidth=13*kG+LW*2;g.stroke();
      /* espolón */
      g.fillStyle=ao;g.beginPath();const sy=fy-l2*.32;g.moveTo(hxx-4,sy-6);g.quadraticCurveTo(hxx-20,sy,hxx-25,sy+10);g.quadraticCurveTo(hxx-14,sy+6,hxx-3,sy+6);g.closePath();g.fill();g.lineWidth=2.5;g.stroke();
      g.strokeStyle=a;g.lineWidth=13*kG;g.beginPath();g.moveTo(kx,ky);g.lineTo(hxx,fy);g.stroke();
      g.lineWidth=6.5;for(const [x,y] of dedos){g.beginPath();g.moveTo(hxx,fy);g.quadraticCurveTo((hxx+x)/2,y-6,x,y);g.stroke();}
      g.fillStyle="#5a4030";for(const [x,y] of dedos){const s=x>hxx?1:-1;g.beginPath();g.ellipse(x+s*3,y+1,4,2.6,s>0?.3:-.3,0,TAU);g.fill();}
      /* escamas */
      g.strokeStyle=ao;g.lineWidth=2;for(let i=1;i<6;i++){const t=i/6,x=kx+(hxx-kx)*t,y=ky+(fy-ky)*t;g.beginPath();g.moveTo(x-5*kG,y-2);g.quadraticCurveTo(x,y+3,x+5*kG,y-2);g.stroke();}
    },{rol:"pata",lado:lejos?"i":"d"});
  };
  pata("lejos",-18,.5,true);
  /* ---- cuerpo: forma de gota inclinada, pecho oscuro abultado, montura de plumas doradas ---- */
  const cuerpoPath=g=>{g.beginPath();g.moveTo(bx+rx*.5,by-ry*.95);
    g.bezierCurveTo(bx+rx*1.05,by-ry*.75,bx+rx*1.12,by+ry*.35,bx+rx*.55,by+ry*.85);
    g.bezierCurveTo(bx+rx*.1,by+ry*1.12,bx-rx*.55,by+ry*.95,bx-rx*.85,by+ry*.35);
    g.bezierCurveTo(bx-rx*1.05,by-ry*.05,bx-rx*.95,by-ry*.55,bx-rx*.72,by-ry*.62);
    g.bezierCurveTo(bx-rx*.3,by-ry*.82,bx+rx*.1,by-ry*1.05,bx+rx*.5,by-ry*.95);g.closePath();};
  add("cuerpo",bx-rx-40,by-ry-60,2*rx+90,2*ry+110,[bx,by],{},g=>{
    cuerpoPath(g);g.fillStyle=fill(g,P,C);g.fill();
    g.save();cuerpoPath(g);g.clip();
    g.fillStyle=PECHO;g.beginPath();g.ellipse(bx+rx*.62,by+ry*.25,rx*.5,ry*.82,-.35,0,TAU);g.fill();
    g.fillStyle="rgba(40,15,10,.22)";g.beginPath();g.ellipse(bx-rx*.05,by+ry*1.05,rx*1.1,ry*.48,0,0,TAU);g.fill();
    g.fillStyle="rgba(255,255,255,.16)";g.beginPath();g.ellipse(bx-rx*.15,by-ry*.55,rx*.5,ry*.2,-.1,0,TAU);g.fill();
    g.restore();
    /* montura: plumas en punta que caen sobre la cadera, hacia la cola */
    for(let i=0;i<7;i++){const x=bx-rx*.8+i*rx*.13,y=by-ry*.5+Math.abs(i-3)*2;plumaG(g,[x+8,y-12],[x,y+10],[x-14,y+30],[x-26,y+48-i*2],8,i%2?C2:shade(C2,-.12),2,shade(C2,-.35));}
    cuerpoPath(g);g.strokeStyle=OLG;g.lineWidth=LW;g.stroke();
  },{rol:"cuerpo"});
  pata("cerca",16,0,false);
  /* ---- ala plegada: cobertoras arriba, franja dorada y primarias separadas en la punta ---- */
  const sx=bx+rx*.25,sy=by-ry*.38;
  add("ala",bx-rx-70,by-ry-50,2*rx+80,2*ry+100,[sx,sy],{aw:.1,pw:0,ai:.03,pi:-1},g=>{
    /* primarias: plumas largas con la punta redondeada, una al lado de la otra */
    for(let i=4;i>=0;i--){const x0=sx-rx*.2,y0=sy+ry*.35+i*6;plumaG(g,[x0,y0],[x0-rx*.4,y0+ry*.18],[x0-rx*.75,y0+ry*.12+i*4],[x0-rx*1.02+i*8,y0+i*7-ry*.05],13,i%2?shade(PECHO,.1):PECHO,LW*.75,"rgba(255,255,255,.18)");}
    const ala=g=>{g.beginPath();g.moveTo(sx+rx*.28,sy-ry*.25);g.bezierCurveTo(sx+rx*.38,sy+ry*.35,sx+rx*.05,sy+ry*.72,sx-rx*.45,sy+ry*.62);
      g.bezierCurveTo(sx-rx*.75,sy+ry*.55,sx-rx*.82,sy+ry*.28,sx-rx*.62,sy+ry*.12);g.bezierCurveTo(sx-rx*.3,sy-ry*.2,sx,sy-ry*.42,sx+rx*.28,sy-ry*.25);g.closePath();};
    ala(g);g.fillStyle=shade(C,-.06);g.fill();
    g.save();ala(g);g.clip();
    /* franja dorada (secundarias) */
    g.fillStyle=C2;g.beginPath();g.ellipse(sx-rx*.3,sy+ry*.52,rx*.55,ry*.2,-.12,0,TAU);g.fill();
    for(let i=0;i<5;i++){g.strokeStyle=shade(C2,-.35);g.lineWidth=2;g.beginPath();const x=sx-rx*(.65-i*.14);g.moveTo(x,sy+ry*.38);g.lineTo(x-6,sy+ry*.7);g.stroke();}
    /* hileras de cobertoras en escama */
    g.strokeStyle=shade(C,-.3);g.lineWidth=2.2;for(let r=0;r<2;r++)for(let c=0;c<5;c++){const x=sx+rx*.15-c*rx*.17-r*rx*.08,y=sy+ry*(.02+r*.2);g.beginPath();g.arc(x,y,10,.25,Math.PI-.25);g.stroke();}
    g.fillStyle="rgba(255,255,255,.15)";g.beginPath();g.ellipse(sx-rx*.05,sy-ry*.12,rx*.3,ry*.1,-.3,0,TAU);g.fill();
    g.restore();ala(g);g.strokeStyle=OLG;g.lineWidth=LW;g.stroke();
  },{rol:"brazo",lado:"d"});
  /* ---- cabeza con cuello de plumas (esclavina), cara roja, cresta, barbillas y la parte de arriba del pico ---- */
  const nx=bx+rx*.6,ny=by-ry*.7,hr=42*kH,hcx=nx+30,hcy=ny-92*kN,bX=hcx+hr*.72,bY=hcy+2;
  const pico={x0:bX,y0:bY,tx:bX+34*kH,ty:bY+12*kH};
  add("cabeza",nx-130,hcy-hr-90,hcx+hr+80-(nx-130),ny+110-(hcy-hr-90),[nx,ny],{ai:.02,pi:1,ta:.035,bend:{x:nx,y:ny,amp:.05,mx:90,hz:.3}},g=>{
    /* cuello */
    g.fillStyle=C2;g.strokeStyle=OLG;g.lineWidth=LW;
    g.beginPath();g.moveTo(nx-30*kG,ny+14);g.bezierCurveTo(nx-26,ny-50,hcx-hr*1.2,hcy+30,hcx-hr*.7,hcy);g.lineTo(hcx+hr*.5,hcy+hr*.5);g.bezierCurveTo(hcx+10,hcy+60,nx+40,ny-30,nx+34*kG,ny+20);g.closePath();g.fill();g.stroke();
    /* plumas del cuello: en punta, caen hacia atrás sobre los hombros */
    const filas=4;for(let j=0;j<filas;j++){const t=j/(filas-1),cx=hcx-hr*.25+(nx-hcx+hr*.25)*t*.8,cy=hcy+hr*.55+(ny-hcy-hr*.55)*t*.8;
      for(let k=-1;k<=1;k++){const x=cx+k*16,y=cy+Math.abs(k)*5,len=(30+j*9)*kG;
        plumaG(g,[x+6,y-8],[x-2,y+len*.3],[x-10-len*.15,y+len*.65],[x-18-len*.3,y+len],12+j,(j+k)%2?C2:shade(C2,-.13),2.2,shade(C2,-.38));}}
    /* cabeza */
    g.fillStyle=shade(C2,-.04);g.beginPath();g.ellipse(hcx,hcy,hr,hr*.9,0,0,TAU);g.fill();g.lineWidth=LW;g.stroke();
    /* cresta: varias puntas, un solo contorno */
    const cb=[];const nP=5;for(let i=0;i<nP;i++){const u=i/(nP-1),a=Math.PI*(1.18+u*.62),x=hcx+Math.cos(a)*hr*.72+hr*.12,y=hcy+Math.sin(a)*hr*.72,h=(22+Math.sin(u*Math.PI)*18)*kH,w=(9+Math.sin(u*Math.PI)*3)*kH;
      cb.push(gg=>gotaG(gg,x,y,h,w,a-.35*(1-u)+.1));}
    cb.push(gg=>{gg.ellipse(hcx+hr*.08,hcy-hr*.7,hr*.78,hr*.28,.12,0,TAU);});
    unionG(g,cb,CR,LW);
    g.fillStyle="rgba(255,255,255,.28)";g.beginPath();g.ellipse(hcx-hr*.1,hcy-hr*1.05,hr*.35,hr*.1,-.3,0,TAU);g.fill();
    /* barbillas (dos, una detrás de la otra) */
    unionG(g,[gg=>gotaG(gg,bX-4,bY+hr*.55,30*kH,9*kH,Math.PI/2+.12)],shade(CR,-.18),LW*.9);
    unionG(g,[gg=>gotaG(gg,bX+3,bY+hr*.5,34*kH,11*kH,Math.PI/2-.05)],CR,LW);
    g.fillStyle="rgba(255,255,255,.25)";g.beginPath();g.ellipse(bX+6,bY+hr*1.05,3,7,-.1,0,TAU);g.fill();
    /* cara roja */
    g.fillStyle=CR;g.beginPath();g.ellipse(hcx+hr*.35,hcy+hr*.12,hr*.55,hr*.46,-.2,0,TAU);g.fill();
    /* pico de arriba: ganchudo, con orificio de la nariz */
    g.fillStyle=AM;g.beginPath();g.moveTo(pico.x0-4,pico.y0-12*kH);g.bezierCurveTo(pico.x0+14*kH,pico.y0-14*kH,pico.tx,pico.y0-6*kH,pico.tx,pico.ty);
    g.bezierCurveTo(pico.tx-8*kH,pico.ty-4*kH,pico.x0+10*kH,pico.y0+2,pico.x0-4,pico.y0+4);g.closePath();g.fill();g.lineWidth=LW*.85;g.stroke();
    g.fillStyle=AMo;g.beginPath();g.ellipse(pico.x0+8*kH,pico.y0-6*kH,3,1.6,-.2,0,TAU);g.fill();
    g.fillStyle="rgba(255,255,255,.35)";g.beginPath();g.ellipse(pico.x0+14*kH,pico.y0-9*kH,6*kH,1.8,-.15,0,TAU);g.fill();
  },{rol:"cabeza"});
  /* ---- ojo grande y expresivo ---- */
  const ex=hcx+hr*.28,ey=hcy-hr*.12,ok=clamp(P.ojo_tam||1,.6,1.4)*kH;
  add("ojo",ex-24,ey-26,48,52,[ex,ey],{blink:1,exp:{feliz:{sy:.5},sorpresa:{sy:1.2,sx:1.1},triste:{sy:.85},enojo:{sy:.75},dormido:{sy:.12}},par:"cabeza"},g=>{
    g.fillStyle="#fff";g.beginPath();g.ellipse(ex,ey,12*ok,14*ok,0,0,TAU);g.fill();g.strokeStyle=OLG;g.lineWidth=2.6;g.stroke();
    const iris=P.ojo_color&&P.ojo_color!=="#2a1a10"?P.ojo_color:"#d9861e";circ(g,ex+3*ok,ey+1*ok,8.5*ok,iris);circ(g,ex+4*ok,ey+1*ok,5*ok,"#1a1010");
    circ(g,ex+6.5*ok,ey-2.5*ok,2.6*ok,"#fff");circ(g,ex+2*ok,ey+4*ok,1.2*ok,"rgba(255,255,255,.8)");
  },{rol:"ojo",lado:"d"});
  /* ---- boca = parte de abajo del pico: cerrada en reposo, se abre con las vocales ---- */
  const hx0=pico.x0-2,hy0=pico.y0+3,bw=60*kH,bxx=hx0-16,byy=hy0-30*kH,bh=80*kH;
  const picoAbajo=(g,a,conArriba)=>{
    const R=(x,y)=>{const dx=x-hx0,dy=y-hy0,c=Math.cos(a),s=Math.sin(a);return [hx0+dx*c-dy*s,hy0+dx*s+dy*c];};
    const pt=R(pico.tx-5*kH,pico.ty+3*kH),c1=R(pico.x0+16*kH,pico.y0+2),b1=R(pico.x0+12*kH,pico.y0+12*kH),b0=R(pico.x0-4,pico.y0+11*kH);
    if(a>.02){/* interior de la boca y lengua */
      g.fillStyle="#7a1f2a";g.beginPath();g.moveTo(hx0-2,hy0);g.bezierCurveTo(pico.x0+10*kH,pico.y0+2,pico.tx-8*kH,pico.ty-4*kH,pico.tx-2,pico.ty);g.lineTo(pt[0],pt[1]);g.quadraticCurveTo(c1[0],c1[1],hx0-2,hy0+2);g.closePath();g.fill();
      const lg=R(pico.x0+12*kH,pico.y0+4);g.fillStyle="#ff8a98";g.beginPath();g.ellipse(lg[0],lg[1]-2,9*kH,4*kH,a,0,TAU);g.fill();}
    g.fillStyle=AMo;g.strokeStyle=OLG;g.lineWidth=LW*.85;g.beginPath();g.moveTo(b0[0],b0[1]-8*kH);const t0=R(pico.x0-4,pico.y0+3);g.lineTo(t0[0],t0[1]);
    g.quadraticCurveTo(c1[0],c1[1],pt[0],pt[1]);g.quadraticCurveTo(b1[0],b1[1],b0[0],b0[1]);g.closePath();g.fill();g.stroke();
    if(conArriba){g.fillStyle=AM;g.beginPath();g.moveTo(pico.x0-4,pico.y0-12*kH);g.bezierCurveTo(pico.x0+14*kH,pico.y0-14*kH,pico.tx,pico.y0-6*kH,pico.tx,pico.ty);
      g.bezierCurveTo(pico.tx-8*kH,pico.ty-4*kH,pico.x0+10*kH,pico.y0+2,pico.x0-4,pico.y0+4);g.closePath();g.fill();g.stroke();
      g.fillStyle=shade(AM,-.25);g.beginPath();g.ellipse(pico.x0+8*kH,pico.y0-6*kH,3,1.6,-.2,0,TAU);g.fill();
      g.fillStyle="rgba(255,255,255,.35)";g.beginPath();g.ellipse(pico.x0+14*kH,pico.y0-9*kH,6*kH,1.8,-.15,0,TAU);g.fill();}
  };
  const mk=(a,up)=>pieza(bw,bh,g=>{g.translate(-bxx,-byy);g.lineJoin="round";g.lineCap="round";picoAbajo(g,a,up);},false);
  pcs.push({n:"boca",x:bxx,y:byy,w:bw,h:bh,pv:[nx,ny],img:mk(0,false),rol:"boca",m:{par:"cabeza"},
    alts:{v1:mk(.52,true),v2:mk(.36,true),v3:mk(.26,true),v4:mk(.12,true),e_feliz:mk(.08,true),e_triste:mk(0,false),e_sorpresa:mk(.45,true),e_enojo:mk(0,false)}});
  const order=["cola","muslo_lejos","canilla_lejos","cuerpo","muslo_cerca","canilla_cerca","ala","cabeza","ojo","boca"];
  pcs.sort((a,b)=>order.indexOf(a.n)-order.indexOf(b.n));
  return {w:W,h:H,feet:[hx,GY],esc:.5,piezas:pcs,bob:10,root:{pv:[hx,hipY],a:.012},criatura:"bipedo"};
}

/* ======================= bípedo (dinosaurio, ave, canguro) ======================= */
const EB={
  trex:{hr:50,sn:84,muslo:40},
  raptor:{hr:34,sn:78,garra:1,muslo:26},
  para:{bill:"ancho",tubo:1,muslo:32},
  gallina:{cresta:"cresta",papada:1,cola:"gallina",ala:1,pico:"corto",plumas:1,muslo:20,patasCol:"#e0a82a"},
  gallo:{cuello:34,cuelloX:8,cresta:"cresta_g",papada:1,cola:"gallo",ala:1,pico:"corto",plumas:1,cuelloR:19,muslo:22,patasCol:"#d9a020"},
  pato:{cuello:14,cuelloR:20,cola:"pato",ala:1,pico:"ancho",muslo:20,patasCol:"#f0902a"},
  cisne:{cuello:175,cuelloX:-8,sx:-85,cuelloR:14,cola:"cisne",ala:"alta",pico:"cisne",muslo:18,patasCol:"#2a2a30",plumas:1},
  pavo:{cuello:70,cuelloX:6,cuelloR:15,cabCol:"#7f9cb8",cola:"abanico",ala:1,pico:"corto",papada:2,corona:1,muslo:22,patasCol:"#b89a86",plumas:1},
  avestruz:{cuello:200,cuelloX:4,sx:-18,cuelloR:11,cabCol:"#d9b9a8",cola:"avestruz",ala:"avestruz",pico:"plano",muslo:40,patasCol:"#d9b9a8"}
};
function bipedo(P){
  if(P.esp==="gallo"&&!P.gallo_simple)return galloArte(P);
  const B=Object.assign({},EB[P.esp]||{});
  if(P.cabeza_tam!=null||P.hocico_largo!=null){B.hr=(B.hr||38)*clamp(P.cabeza_tam||1,.5,1.8);B.sn=(B.sn||(P.hocico==="corto"?30:P.hocico==="medio"?48:70))*clamp(P.hocico_largo||1,.4,2);}
  if(P.cuello_largo!=null)B.cuello=((B.cuello||0)+46)*clamp(P.cuello_largo,.3,2.4)-46;
  const kL=clamp(P.cuerpo_largo||1,.75,1.35),kP=clamp(P.patas||1,.7,1.4),kG=clamp(P.grosor||1,.7,1.4);
  const W=820,H=560,GY=530,pcs=[];
  const add=(n,x,y,w,h,pv,m,fn,ex)=>pcs.push(Object.assign({n,x,y,w,h,pv,m:m||{},img:pieza(w,h,g=>{g.translate(-x,-y);ZONA=zonaDe(n);try{fn(g);}finally{ZONA="";}},false)},ex||{}));
  const L=190*kP,hipY=GY-L,hx=470,bx=hx-6,by=hipY-52*kG,rx=96*kL,ry=70*kG;
  const col=P.c1;
  const pata=(nom,off,ph,lejos)=>{
    const c=lejos?shade(col,-.22):col,w1=(B.muslo||30)*kG,w2=(B.pico?8:17)*kG,l1=L*(B.pico?.32:.48),l2=L*(B.pico?.68:.52),hxx=hx+off;
    add("muslo_"+nom,hxx-44,hipY-30,92,l1+40,[hxx,hipY],{ik:{shin:"canilla_"+nom,foot:[hxx,GY-8],phase:ph*TAU,bend:1}},g=>{g.fillStyle=fill(g,P,c);capsula(g,hxx,hipY,hxx-8,hipY+l1,w1,w1*.7,g.fillStyle);},{rol:"pata",lado:lejos?"i":"d"});
    add("canilla_"+nom,hxx-60,hipY+l1-10,120,l2+30,[hxx-8,hipY+l1],{par:"muslo_"+nom},g=>{
      g.fillStyle=B.pico?(lejos?shade(B.patasCol,-.2):B.patasCol):fill(g,P,c);capsula(g,hxx-8,hipY+l1,hxx,GY-14,B.pico?w2*1.2:w1*.7,w2,g.fillStyle);
      if(B.pico){g.strokeStyle=lejos?shade(B.patasCol,-.2):B.patasCol;g.lineWidth=7*kG;g.lineCap="round";for(const [dx,dy] of[[44,-4],[36,-18],[34,6]]){g.beginPath();g.moveTo(hxx+2,GY-12);g.lineTo(hxx+dx,GY+dy);g.stroke();}}else{
      g.fillStyle=lejos?shade(P.c2,-.2):P.c2;g.beginPath();g.ellipse(hxx+16,GY-8,34,12,0,0,TAU);g.fill();
      g.fillStyle="#fff";for(let i=0;i<3;i++){g.beginPath();g.moveTo(hxx+38+i*3,GY-12+i*4);g.lineTo(hxx+50+i*2,GY-9+i*4);g.lineTo(hxx+38+i*3,GY-6+i*4);g.fill();}
      if(B.garra){g.fillStyle="#f4efe4";g.beginPath();g.moveTo(hxx+8,GY-12);g.quadraticCurveTo(hxx+38,GY-30,hxx+28,GY-62);g.quadraticCurveTo(hxx+22,GY-34,hxx+2,GY-20);g.closePath();g.fill();}}});
  };
  const tl=(P.cola==="corta"?90:P.cola==="esponjosa"?130:240)*kL*clamp(P.cola_largo||1,.4,2),tx=bx-rx+14,ty=by+4;
  if(B.cola)add("cola",tx-300,ty-330,390,430,[tx,ty],{wave:{x:tx,y:ty,amp:.1,len:130,mx:tl+30,ph:1},aw:.04,pw:-1,ai:.03},g=>{
    const ox=tx+8,oy=ty-6,t=B.cola;
    const pl=(len,k,w,c,c2)=>{g.save();g.translate(ox,oy);g.rotate(Math.PI+k);g.fillStyle=c;g.beginPath();g.ellipse(len/2,0,len/2,w,0,0,TAU);g.fill();if(c2){g.fillStyle=c2;g.beginPath();g.ellipse(len*.78,0,len*.2,w*.7,0,0,TAU);g.fill();}g.restore();};
    if(t==="gallina"){for(let i=0;i<5;i++)pl(86,.15+i*.24,15,i%2?shade(col,-.1):col);}
    else if(t==="gallo"){g.lineCap="round";for(let i=0;i<4;i++){g.strokeStyle=i%2?P.c3:shade(P.c1,-.25);g.lineWidth=17-i*2;g.beginPath();g.moveTo(ox,oy-6);g.bezierCurveTo(ox-50,oy-120-i*18,ox-120-i*18,oy-130-i*10,ox-150-i*10,oy-40+i*20);g.stroke();}g.strokeStyle=P.c2;g.lineWidth=4;g.beginPath();g.moveTo(ox-10,oy-20);g.bezierCurveTo(ox-60,oy-130,ox-125,oy-135,ox-155,oy-45);g.stroke();}
    else if(t==="pato"){for(let i=0;i<3;i++)pl(54,.55+i*.22,11,col);}
    else if(t==="cisne"){pl(80,.2,16,col);pl(64,.45,12,col);}
    else if(t==="abanico"){for(let i=0;i<13;i++){const k=.25+i*.2;pl(185,k,17,shade(P.c1,i%2?-.08:0),P.c2);const a=Math.PI+k;circ(g,ox+Math.cos(a)*172,oy+Math.sin(a)*172,6,P.c3);}}
    else{for(let i=0;i<8;i++)pl(74,.05+i*.17,17,i%2?P.c2:"#f4f4f4");}
  },{rol:"cola"});
  else add("cola",tx-tl-30,ty-70,tl+70,170,[tx,ty],{wave:{x:tx,y:ty,amp:.22,len:130,mx:tl+30,ph:1},aw:.05,pw:-1,ai:.03},g=>{
    g.fillStyle=fill(g,P,col);g.beginPath();g.moveTo(tx+10,ty-34*kG);g.quadraticCurveTo(tx-tl*.5,ty-18,tx-tl,ty+8);g.quadraticCurveTo(tx-tl*.5,ty+30,tx+10,ty+38*kG);g.closePath();g.fill();
    if(P.cresta==="espinas"){g.fillStyle=P.c3;for(let i=0;i<6;i++){const x=tx-i*tl/6;g.beginPath();g.moveTo(x-8,ty-22+i*4);g.lineTo(x-14,ty-40+i*5);g.lineTo(x+4,ty-26+i*4);g.closePath();g.fill();}}},{rol:"cola"});
  pata("lejos",-16,.5,true);
  if(P.brazos!==false)add("brazo_lejos",bx+rx*.5-30,by-30,70,100,[bx+rx*.45,by-18],{aw:.45,pw:Math.PI,ai:.05,pi:1},g=>{g.fillStyle=shade(col,-.2);capsula(g,bx+rx*.45,by-18,bx+rx*.45+22,by+30,11,8,g.fillStyle);},{rol:"brazo",lado:"i"});
  add("cuerpo",bx-rx-20,by-ry-70,2*rx+40,2*ry+110,[bx,by],{},g=>{
    g.save();g.translate(bx,by);g.rotate(-.28);g.translate(-bx,-by);
    g.fillStyle=fill(g,P,col);g.beginPath();g.ellipse(bx,by,rx,ry,0,0,TAU);g.fill();
    g.fillStyle=P.c2;g.beginPath();g.ellipse(bx+10,by+ry*.42,rx*.82,ry*.5,0,0,Math.PI);g.fill();
    if(P.cresta==="espinas"){g.fillStyle=P.c3;for(let i=0;i<6;i++){const x=bx-rx*.7+i*rx*.28;g.beginPath();g.moveTo(x-10,by-ry+4);g.lineTo(x,by-ry-22);g.lineTo(x+10,by-ry+4);g.closePath();g.fill();}}
    if(B.plumas){g.strokeStyle=shade(col,-.13);g.lineWidth=3;g.lineCap="round";for(let r=0;r<4;r++)for(let c=0;c<6;c++){const x=bx-rx*.65+c*rx*.26+(r%2)*rx*.13,y=by-ry*.5+r*ry*.3;if(Math.pow((x-bx)/rx,2)+Math.pow((y-by)/ry,2)<.55){g.beginPath();g.arc(x,y,9,.15,Math.PI-.15);g.stroke();}}}
    g.restore();},{rol:"cuerpo"});
  if(B.ala){const sx=bx+rx*.15,sy=by-ry*.35,alta=B.ala==="alta",av=B.ala==="avestruz";
    add("ala",bx-rx-60,by-ry*2.2-40,2*rx+120,ry*4+90,[sx,sy],{aw:.1,pw:0,ai:.03,pi:-1},g=>{
      const tx2=sx-rx*(av?1.1:alta?.95:1),ty2=alta?sy-ry:sy+ry*(av?.9:.7);
      g.fillStyle=shade(col,-.1);g.beginPath();g.moveTo(sx+rx*.3,sy-ry*.55);g.quadraticCurveTo(sx-rx*.3,sy-ry*(alta?1.25:.7),tx2,ty2);g.quadraticCurveTo(sx-rx*.2,sy+ry*(alta?-.1:.5),sx+rx*.25,sy+ry*.35);g.closePath();g.fill();
      g.fillStyle=av?P.c2:col;for(let i=0;i<5;i++){const u=i/4,x=sx+rx*.25+(tx2-sx-rx*.25)*(.25+.75*u),y=sy+ry*.3+(ty2-sy-ry*.3)*(.3+.7*u);g.beginPath();g.ellipse(x,y,rx*.2,ry*.17,.6,0,TAU);g.fill();}
      g.strokeStyle="rgba(60,50,40,.22)";g.lineWidth=2;g.beginPath();g.moveTo(sx+rx*.2,sy-ry*.35);g.quadraticCurveTo(sx-rx*.3,sy-ry*.2,tx2+8,ty2-4);g.stroke();},{rol:"brazo",lado:"d"});}
  pata("cerca",18,0,false);
  if(P.brazos!==false)add("brazo_cerca",bx+rx*.5-30,by-30,70,100,[bx+rx*.45,by-18],{aw:.45,pw:0,ai:.05,pi:-1},g=>{g.fillStyle=col;capsula(g,bx+rx*.45,by-18,bx+rx*.45+22,by+30,12,8,g.fillStyle);g.fillStyle=P.c2;circ(g,bx+rx*.45+24,by+34,9,P.c2);g.fillStyle="#fff";for(let i=0;i<3;i++){g.beginPath();g.moveTo(bx+rx*.45+28+i*4,by+36+i*3);g.lineTo(bx+rx*.45+36+i*4,by+40+i*3);g.lineTo(bx+rx*.45+26+i*4,by+42+i*3);g.fill();}},{rol:"brazo",lado:"d"});
  /* cabeza adelantada */
  const nx=bx+rx*.72,ny=by-ry*.55,hcx=nx+46+(B.cuelloX||0),hcy=ny-46-(B.cuello||0),hr=B.hr||38,sn=B.sn||(P.hocico==="corto"?30:P.hocico==="medio"?48:70);
  const hxL=Math.min(hcx-hr-64,nx-110),hyT=hcy-hr-110,hwB=hcx+hr+sn+66-hxL,hhB=Math.max(hr*2+230,ny+60-hyT),cabC=B.cabCol||col;
  add("cabeza",hxL,hyT,hwB,hhB,[nx,ny],{ai:.02,pi:1,ta:.035,bend:{x:nx,y:ny,amp:.05,mx:90,hz:.3}},g=>{
    if(B.cuello>20){const sx=B.sx||0,p0=[nx,ny],p1=[nx+sx,ny-B.cuello*.45],p2=[hcx-sx*.75,hcy+B.cuello*.45],p3=[hcx-8,hcy+6],cr=B.cuelloR||15;
      for(let i=0;i<=30;i++){const t=i/30,u=1-t,x=u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],y=u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1];circ(g,x,y,26*kG+(cr-26*kG)*t,cabC);}}
    else{g.fillStyle=fill(g,P,cabC);capsula(g,nx,ny,hcx-8,hcy+6,26*kG,B.cuelloR?B.cuelloR*kG:22*kG,g.fillStyle);}
    g.fillStyle=fill(g,P,cabC);g.beginPath();g.ellipse(hcx,hcy,hr,hr*.86,0,0,TAU);g.fill();
    if(B.pico||B.bill){const bt=B.pico||B.bill;
      if(bt==="corto"){g.fillStyle="#eab030";g.beginPath();g.moveTo(hcx+hr*.55,hcy-12);g.lineTo(hcx+hr+24,hcy+6);g.lineTo(hcx+hr*.55,hcy+16);g.closePath();g.fill();}
      else if(bt==="ancho"){g.fillStyle="#f0a024";rr(g,hcx+hr*.35,hcy-6,sn+hr*.75,20,10);g.fill();g.fillStyle="#c87a18";g.beginPath();g.ellipse(hcx+hr+sn*.78,hcy,5,3,0,0,TAU);g.fill();}
      else if(bt==="cisne"){g.fillStyle="#ea7a2a";rr(g,hcx+hr*.35,hcy-6,sn+hr*.7,19,9);g.fill();g.fillStyle="#1e1e24";g.beginPath();g.ellipse(hcx+hr*.55,hcy-2,15,11,.2,0,TAU);g.fill();circ(g,hcx+hr*.75,hcy-12,7,"#1e1e24");}
      else{g.fillStyle="#d9a890";rr(g,hcx+hr*.4,hcy-4,sn*.6+hr*.4,15,7);g.fill();}}
    else if(P.pico){g.fillStyle="#f0b030";g.beginPath();g.moveTo(hcx+hr*.5,hcy-14);g.quadraticCurveTo(hcx+hr+sn*.9,hcy-6,hcx+hr+sn,hcy+10);g.quadraticCurveTo(hcx+hr+sn*.5,hcy+26,hcx+hr*.5,hcy+22);g.closePath();g.fill();}
    else{g.fillStyle=P.c2;rr(g,hcx+hr*.3,hcy-2,sn+hr*.7,hr*.7,hr*.3);g.fill();g.fillStyle=fill(g,P,col);rr(g,hcx+hr*.2,hcy-hr*.55,sn+hr*.7,hr*.55,hr*.25);g.fill();
      g.fillStyle="#fff";for(let i=0;i<4;i++){g.beginPath();g.moveTo(hcx+hr*.6+i*10,hcy+hr*.64);g.lineTo(hcx+hr*.6+i*10+5,hcy+hr*.64+9);g.lineTo(hcx+hr*.6+i*10+10,hcy+hr*.64);g.fill();}}
    if(!B.pico){g.fillStyle=P.nariz;g.beginPath();g.ellipse(hcx+hr+sn*.7,hcy-hr*.3,5,4,0,0,TAU);g.fill();}
    if(B.cresta==="cresta"){for(let i=0;i<3;i++)circ(g,hcx-4+i*11,hcy-hr*.86-4-(i===1?5:0),i===1?11:9,"#d83a2a");}
    if(B.cresta==="cresta_g"){for(let i=0;i<5;i++){const sn2=Math.sin(i/4*Math.PI);circ(g,hcx-14+i*12,hcy-hr*.84-8-sn2*12,11+sn2*5,"#d02a22");}}
    if(B.papada){g.fillStyle="#d83a2a";g.beginPath();g.ellipse(hcx+hr*.62,hcy+hr*.74,8,B.papada===2?20:14,.15,0,TAU);g.fill();}
    if(B.tubo){g.lineCap="round";g.strokeStyle=P.c3;g.lineWidth=16;g.beginPath();g.moveTo(hcx+hr*.5,hcy-hr*.55);g.quadraticCurveTo(hcx+hr*.1,hcy-hr*1.9,hcx-hr*1.9,hcy-hr*1.3);g.stroke();g.strokeStyle=P.c2;g.lineWidth=5;g.beginPath();g.moveTo(hcx+hr*.45,hcy-hr*.6);g.quadraticCurveTo(hcx+hr*.1,hcy-hr*1.85,hcx-hr*1.85,hcy-hr*1.3);g.stroke();}
    if(B.corona){g.strokeStyle=P.c3;g.lineWidth=2.5;for(let i=-2;i<=2;i++){const a=-Math.PI/2+i*.28,x0=hcx-4,y0=hcy-hr*.8;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0+Math.cos(a)*30,y0+Math.sin(a)*30);g.stroke();circ(g,x0+Math.cos(a)*31,y0+Math.sin(a)*31,4,P.c2);}}
  },{rol:"cabeza"});
  ojoPieza(add,P,hcx+hr*.3,hcy-hr*.26,.9);
  bocaPieza(pcs,hcx+hr*.5+sn*.4,hcy+hr*.5,[nx,ny]);
  const order=["cola","muslo_lejos","canilla_lejos","brazo_lejos","cuerpo","muslo_cerca","canilla_cerca","ala","brazo_cerca","cabeza","ojo","boca"];
  pcs.sort((a,b)=>order.indexOf(a.n)-order.indexOf(b.n));
  return {w:W,h:H,feet:[hx,GY],esc:.5,piezas:pcs,bob:12,root:{pv:[hx,hipY],a:.012},criatura:"bipedo"};
}

/* ======================= serpiente ======================= */
function serpiente(P){
  const S=ESS[P.esp]||{};
  const kL=clamp(P.cuerpo_largo||1,.7,1.4),kG=clamp(P.grosor||1,.6,1.5);
  const W=880,H=300,GY=250,pcs=[];
  const add=(n,x,y,w,h,pv,m,fn,ex)=>pcs.push(Object.assign({n,x,y,w,h,pv,m:m||{},img:pieza(w,h,g=>{g.translate(-x,-y);ZONA=zonaDe(n);try{fn(g);}finally{ZONA="";}},false)},ex||{}));
  const hx=650,hy=GY-60*kG,len=400*kL,th=34*kG;
  add("cuerpo",hx-len-30,hy-th-60,len+70,th*2+130,[hx,hy],{wave:{x:hx,y:hy,amp:.15,len:130,mx:len+10,ph:.4},aw:.04,pw:0,ai:.05},g=>{
    const x0=hx-len;g.fillStyle=fill(g,P,P.c1);g.beginPath();g.moveTo(hx+10,hy-th);g.bezierCurveTo(hx-len*.4,hy-th*1.05,x0+len*.3,hy-th*.5,x0,hy-3);g.bezierCurveTo(x0+len*.3,hy+th*.5,hx-len*.4,hy+th*1.05,hx+10,hy+th);g.closePath();g.fill();
    g.fillStyle=P.c2;g.beginPath();g.moveTo(hx+8,hy+th*.35);g.bezierCurveTo(hx-len*.4,hy+th*.45,x0+len*.3,hy+th*.22,x0+len*.04,hy+2);g.bezierCurveTo(x0+len*.3,hy+th*.5,hx-len*.4,hy+th*1.0,hx+8,hy+th*.95);g.closePath();g.fill();
    g.strokeStyle="rgba(120,100,60,.28)";g.lineWidth=2;for(let i=0;i<24;i++){const x=hx-6-i*len*.04,t=1-i*.04,tt=th*(.15+.85*t);g.beginPath();g.moveTo(x,hy+tt*.42);g.lineTo(x+3,hy+tt*.95);g.stroke();}},
    {rol:"cuerpo",warps:[0,1,2,3].map(i=>({cx:hx-len*(.18+.24*i),cy:hy,r:len*.26,px:hx-len*(.18+.24*i),py:hy,rot:(i%2?-1:1)*.26,ph:i*1.7}))});
  const hr=38*kG*(S.ancha?1.15:1),sn=P.hocico==="largo"?44:P.hocico==="corto"?18:30,hcx=hx+hr*.9,hcy=hy-4;
  add("cabeza",hcx-hr-40,hcy-hr-50,hr*2+sn+110,hr*2+110,[hx,hy],{ai:.02,pi:1,ta:.04},g=>{
    if(S.capucha){g.fillStyle=fill(g,P,P.c1);g.beginPath();g.ellipse(hcx-hr*.45,hcy+hr*.1,hr*.95,hr*1.7,0,0,TAU);g.fill();g.fillStyle=P.c2;g.beginPath();g.ellipse(hcx-hr*.3,hcy+hr*.3,hr*.55,hr*1.2,0,0,TAU);g.fill();
      g.strokeStyle=P.c3;g.lineWidth=4;g.lineCap="round";for(const dy of[-.05,.5]){g.beginPath();g.arc(hcx-hr*.62,hcy+hr*dy,9,0,TAU);g.stroke();}g.beginPath();g.moveTo(hcx-hr*.62,hcy+hr*.45);g.quadraticCurveTo(hcx-hr*.9,hcy+hr*.85,hcx-hr*.55,hcy+hr*1.2);g.stroke();}
    g.fillStyle=fill(g,P,P.c1);g.beginPath();g.ellipse(hcx,hcy,hr*1.05,hr*.82,0,0,TAU);g.fill();rr(g,hcx+hr*.3,hcy-hr*.5,sn+hr*.7,hr*.9,hr*.4);g.fill();
    g.fillStyle=P.c2;g.beginPath();g.ellipse(hcx+hr*.15,hcy+hr*.5,hr*.9,hr*.3,0,0,Math.PI);g.fill();
    if(S.ancha){g.strokeStyle=P.c3;g.lineWidth=5;g.lineCap="round";g.beginPath();g.moveTo(hcx+hr*.35,hcy-hr*.2);g.lineTo(hcx-hr*.6,hcy+hr*.4);g.stroke();}
    if(S.fosetas){g.fillStyle=P.c3;for(let i=0;i<5;i++)circ(g,hcx+hr*.5+i*(sn+hr*.3)/5,hcy+hr*.3,2.2,P.c3);}
    g.fillStyle=P.nariz;circ(g,hcx+hr*.7+sn,hcy-hr*.2,3.5,P.nariz);
    g.strokeStyle="#e0304a";g.lineWidth=4;g.lineCap="round";g.beginPath();g.moveTo(hcx+hr*.9+sn,hcy+hr*.16);g.lineTo(hcx+hr*.9+sn+26,hcy+hr*.16);g.moveTo(hcx+hr*.9+sn+26,hcy+hr*.16);g.lineTo(hcx+hr*.9+sn+36,hcy+hr*.06);g.moveTo(hcx+hr*.9+sn+26,hcy+hr*.16);g.lineTo(hcx+hr*.9+sn+36,hcy+hr*.26);g.stroke();
  },{rol:"cabeza"});
  ojoPieza(add,P,hcx+hr*.2,hcy-hr*.24,.85);
  bocaPieza(pcs,hcx+hr*.5+sn*.4,hcy+hr*.18,[hx,hy]);
  const order=["cuerpo","cabeza","ojo","boca"];pcs.sort((a,b)=>order.indexOf(a.n)-order.indexOf(b.n));
  return {w:W,h:H,feet:[hx-60,GY],esc:.55,piezas:pcs,bob:3,root:{pv:[hx,hy],a:.004},criatura:"serpiente"};
}

/* «Editar partes»: reemplaza el dibujo de una pieza por una imagen del usuario (R[nombre]={img,ar,s,dx,dy}); conserva giro, IK y movimiento. */
function reemplazar(def,R){
  if(!R||!def||!def.piezas)return def;
  for(const p of def.piezas){const r=R[p.n];if(!r||!r.img)continue;
    const ar=r.ar||1,fw=Math.min(p.w,p.h*ar),w=fw*(r.s||1),h=w/ar,cx=p.x+p.w/2+(r.dx||0),cy=p.y+p.h/2+(r.dy||0);
    p.x=cx-w/2;p.y=cy-h/2;p.w=w;p.h=h;p.img=r.img;delete p.alt;delete p.alts;}
  return def;
}
function criatura(tipo,pal){
  const P=Object.assign({},BASE[tipo]||BASE.cuadrupedo,pal||{});
  let d;
  if(tipo==="reptil")d=cuadrupedo(P,true);
  else if(tipo==="bipedo")d=bipedo(P);
  else if(tipo==="serpiente")d=serpiente(P);
  else d=cuadrupedo(P,false);
  return reemplazar(d,P.reemplazos);
}
window.CreadorArte={criatura,BASE,NOMBRES,alCargarTex:null,TABLAS:{ESP,ER,EB,ESS},mezclar,afinar};
})();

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
function fill(g,P,base,esc){
  const t=P.patron;if(!t||t==="liso")return base;
  const tex=t==="rombos"?{t:"cuadros",c2:P.c3,e:esc||1}:t==="manchas"?{t:"manchas",c2:P.c3,e:esc||1.3}:t==="rayas"?{t:"zigzag",c2:P.c3,e:esc||1.4}:t==="puntos"?{t:"puntos",c2:P.c3,e:esc||1}:t==="escamas"?{t:"escamas",c2:P.c3,e:esc||.9}:{t:t,c2:P.c3,e:esc||1};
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
  conejo:{hr:38,sn:13,snAlto:.7,cuello:.55,orejas:"larga",cola:"pompon",muslo:1.8,pata:.8}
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
function cuadrupedo(P,reptil){
  const kL=clamp(P.cuerpo_largo||1,.75,1.35),kP=clamp(P.patas||1,.6,1.4),kG=clamp(P.grosor||1,.7,1.4);
  const E=reptil?{}:(ESP[P.esp]||{});
  const W=820,H=470,GY=440,pcs=[];
  const add=(n,x,y,w,h,pv,m,fn,ex)=>pcs.push(Object.assign({n,x,y,w,h,pv,m:m||{},img:vol(pieza(w,h,g=>{g.translate(-x,-y);fn(g);},!(ex&&(ex.rol==="ojo"))),ex&&ex.rol==="ojo")},ex||{}));
  const L=(reptil?70:122)*kP,hipY=GY-L,rx=(reptil?138:122)*kL,ry=(reptil?44:62)*kG,bx=420,by=hipY-(reptil?-6:16);
  const hipH=bx-rx*.6,hipF=bx+rx*.62,sombra=-.22;
  const nPata=reptil?1:1;void nPata;
  /* patas de dos huesos: caderas y pisadas se calculan solas, sin patinar */
  const patas=[["trasera_lejos",hipH-10,0.5,true,1],["delantera_lejos",hipF-10,0.75,true,-1],["trasera",hipH,0,false,1],["delantera",hipF,.25,false,-1]];
  const pataDraw=(hx,lejos,delante)=>{
    const c0=E.patasCol?P[E.patasCol]:P.c1,col=lejos?shade(c0,sombra):c0,fg=E.pata||1,w1=(reptil?17:22)*kG*fg*(!delante&&E.muslo?E.muslo:1),w2=(reptil?11:14)*kG*fg,l1=L*.5,l2=L*.5;
    return {
      muslo:g=>{g.fillStyle=fill(g,P,col);capsula(g,hx,hipY,hx,hipY+l1,w1,w1*.78,g.fillStyle);},
      canilla:g=>{g.fillStyle=fill(g,P,col);capsula(g,hx,hipY+l1,hx,hipY+l1+l2-4,w1*.78,w2,g.fillStyle);
        if(E.pezuna){const hc=lejos?"#241c16":"#33261c",ww=w2*1.05;g.fillStyle=hc;g.beginPath();g.moveTo(hx-ww,GY-17);g.lineTo(hx+ww,GY-17);g.lineTo(hx+ww*1.35,GY-2);g.lineTo(hx-ww*1.2,GY-2);g.closePath();g.fill();
          g.strokeStyle="rgba(255,255,255,.16)";g.lineWidth=1.6;g.beginPath();g.moveTo(hx+ww*.1,GY-15);g.lineTo(hx+ww*.2,GY-3);g.stroke();
          if(E.cuernos==="corto"||E.pata>1)void 0;}
        else{g.fillStyle=lejos?shade(P.c2,sombra):P.c2;g.beginPath();g.ellipse(hx+(delante?9:7),GY-6,w2*1.9,w2*.95,0,0,TAU);g.fill();}
        if(reptil){g.fillStyle=shade(P.c3,-.1);for(let i=0;i<3;i++){g.beginPath();g.arc(hx+14+i*7,GY-5,3,0,TAU);g.fill();}}}
    };
  };
  const fase=Math.PI*2;

  /* piezas de atrás hacia adelante */
  const cola=()=>{
    const bxT=bx-rx+10,byT=by-6,tl=(P.cola==="corta"?70:P.cola==="esponjosa"?95:reptil?220:150)*kL;
    const tc=E.cola,tlE=({latigo:70,crin:120,rulo:30,lana:38,arriba:40,alta:150,pompon:22}[tc]||tl);
    add("cola",bxT-Math.max(tl,tlE)-70,byT-150,Math.max(tl,tlE)+140,360,[bxT,byT],{wave:{x:bxT,y:byT,amp:reptil?.34:(tc==="rulo"||tc==="pompon"?.12:.28),len:reptil?150:110,mx:Math.max(tl,tlE)+40,ph:1.1},aw:.06,pw:-1,ai:.04},g=>{
      const pelo=tc==="crin"?P.c3:P.c1;
      if(tc==="latigo"){g.strokeStyle=fill(g,P,P.c1);g.lineWidth=9;g.lineCap="round";g.beginPath();g.moveTo(bxT+6,byT-8);g.quadraticCurveTo(bxT-14,byT+40,bxT-8,byT+tlE+36);g.stroke();
        g.fillStyle=P.c3;g.beginPath();g.ellipse(bxT-8,byT+tlE+52,12,26,.05,0,TAU);g.fill();}
      else if(tc==="crin"){g.fillStyle=pelo;for(let k=0;k<5;k++){const o=(k-2)*9;g.beginPath();g.moveTo(bxT+8,byT-14+k*2);g.bezierCurveTo(bxT-34+o,byT+20,bxT-26+o*1.6,byT+110,bxT-40+o*1.8,byT+170+k*5);g.bezierCurveTo(bxT-8+o,byT+120,bxT+4,byT+40,bxT+14,byT+6+k*2);g.closePath();g.fill();}
        g.fillStyle=shade(pelo,.18);g.beginPath();g.moveTo(bxT+6,byT-8);g.bezierCurveTo(bxT-20,byT+40,bxT-24,byT+110,bxT-30,byT+160);g.bezierCurveTo(bxT-4,byT+100,bxT+4,byT+40,bxT+10,byT-2);g.closePath();g.fill();}
      else if(tc==="rulo"){g.strokeStyle=P.c1;g.lineWidth=9;g.lineCap="round";g.beginPath();g.moveTo(bxT+8,byT-4);g.bezierCurveTo(bxT-18,byT-10,bxT-24,byT-40,bxT-6,byT-46);g.bezierCurveTo(bxT+10,byT-48,bxT+10,byT-28,bxT-2,byT-28);g.stroke();}
      else if(tc==="lana"){g.fillStyle=P.c1;for(let k=0;k<4;k++){g.beginPath();g.arc(bxT-8-k*7,byT-8+k*4,15-k*2,0,TAU);g.fill();}}
      else if(tc==="pompon"){circ(g,bxT-8,byT-8,22,P.c2);circ(g,bxT-4,byT-12,12,"#ffffff55");}
      else if(tc==="arriba"){g.fillStyle=fill(g,P,P.c1);g.beginPath();g.moveTo(bxT+8,byT-10);g.quadraticCurveTo(bxT-16,byT-20,bxT-30,byT-52);g.quadraticCurveTo(bxT-14,byT-24,bxT+10,byT+8);g.closePath();g.fill();}
      else if(P.cola==="esponjosa"&&!reptil){g.fillStyle=fill(g,P,P.c1);g.beginPath();g.ellipse(bxT-tl*.55,byT-30,tl*.6,34*kG,-.35,0,TAU);g.fill();g.fillStyle=P.c2;g.beginPath();g.ellipse(bxT-tl*.95,byT-52,tl*.2,17,-.35,0,TAU);g.fill();}
      else{g.fillStyle=fill(g,P,P.c1);g.beginPath();g.moveTo(bxT+10,byT-18*kG);g.quadraticCurveTo(bxT-tl*.55,byT-8-(reptil?0:40),bxT-tl,byT-(reptil?10:70));g.quadraticCurveTo(bxT-tl*.55,byT+14-(reptil?0:30),bxT+10,byT+18*kG);g.closePath();g.fill();
        if(P.cola==="larga"&&!reptil){g.fillStyle=P.c2;g.beginPath();g.arc(bxT-tl+4,byT-68,10,0,TAU);g.fill();}}},{rol:"cola"});
  };
  cola();
  for(const [nom,hx,ph,lejos,bend] of patas.slice(0,2)){const d=pataDraw(hx,lejos,nom.startsWith("del"));
    add("muslo_"+nom,hx-34,hipY-26,70,L*.5+34,[hx,hipY],{ik:{shin:"canilla_"+nom,foot:[hx,GY-6],phase:ph*fase,bend:reptil?-1:bend>0?1:-1}},d.muslo,{rol:"pata",lado:"i"});
    add("canilla_"+nom,hx-34,hipY+L*.5-8,84,L*.5+22,[hx,hipY+L*.5],{par:"muslo_"+nom},d.canilla);}
  /* cuerpo */
  add("cuerpo",bx-rx-60,by-ry-80,2*rx+120,2*ry+160,[bx,by],{},g=>{
    if(E.lana){ /* lana esponjosa: nube de rizos alrededor del cuerpo */
      const n=22;g.fillStyle=shade(P.c1,-.1);for(let i=0;i<n;i++){const a=i/n*TAU;circ(g,bx+Math.cos(a)*rx*.98,by+Math.sin(a)*ry*1.0+4,ry*.5,g.fillStyle);}
      g.fillStyle=P.c1;for(let i=0;i<n;i++){const a=i/n*TAU+.14;circ(g,bx+Math.cos(a)*rx*.9,by+Math.sin(a)*ry*.92-2,ry*.46,P.c1);}
      g.beginPath();g.ellipse(bx,by,rx*.9,ry*.9,0,0,TAU);g.fill();
      for(let i=0;i<9;i++){const a=(i/9)*TAU+.6;circ(g,bx+Math.cos(a)*rx*.55,by+Math.sin(a)*ry*.5,ry*.26,"rgba(180,170,150,.28)");}
    }else{
    g.fillStyle=fill(g,P,P.c1,E.escPat);g.beginPath();g.ellipse(bx,by,rx,ry,0,0,TAU);g.fill();
    if(E.ubre){g.fillStyle="#f2b8b0";g.beginPath();g.ellipse(bx-rx*.46,by+ry*.95,rx*.2,ry*.3,0,0,TAU);g.fill();g.fillStyle="#e69a94";for(let i=0;i<2;i++){g.beginPath();g.ellipse(bx-rx*.54+i*rx*.14,by+ry*1.2,4,8,0,0,TAU);g.fill();}}
    g.fillStyle=P.c2;g.beginPath();g.ellipse(bx,by+ry*.38,rx*.86,ry*.52,0,0,Math.PI);g.fill();}
    if(reptil&&P.cresta!=="ninguna"){g.fillStyle=P.c3;const n=Math.round(9*kL);for(let i=0;i<n;i++){const x=bx-rx+14+i*(2*rx-28)/(n-1),h=P.cresta==="cuernos"?22:15+Math.sin(i*1.3)*4;g.beginPath();g.moveTo(x-9,by-ry+3);g.lineTo(x,by-ry-h);g.lineTo(x+9,by-ry+3);g.closePath();g.fill();}}
  },{rol:"cuerpo"});
  for(const [nom,hx,ph,lejos,bend] of patas.slice(2)){const d=pataDraw(hx,lejos,nom.startsWith("del"));
    add("muslo_"+nom,hx-34,hipY-26,70,L*.5+34,[hx,hipY],{ik:{shin:"canilla_"+nom,foot:[hx,GY-6],phase:ph*fase,bend:reptil?-1:bend>0?1:-1}},d.muslo,{rol:"pata",lado:"d"});
    add("canilla_"+nom,hx-34,hipY+L*.5-8,84,L*.5+22,[hx,hipY+L*.5],{par:"muslo_"+nom},d.canilla);}
  /* cabeza con cuello */
  const nx=bx+rx*.78,ny=by-ry*(reptil?.2:.5),sn=E.sn!=null?E.sn:P.hocico==="corto"?30:P.hocico==="largo"?(reptil?78:74):P.hocico==="redondo"?18:50;
  const hcx=nx+(reptil?46:56*(E.cuelloX||1)),hcy=ny-(reptil?20:58*(E.cuello||1)),hr=E.hr||(P.hocico==="redondo"?52:(reptil?34:44));
  const hxL=hcx-hr-110,hyT=hcy-hr-140,hw=hr*2+sn+220,hh=hr*2+290;
  const cabC=E.cara?P[E.cara]:P.c1,cuG=(reptil?24:30)*kG*(E.cuelloG||1);
  add("cabeza",hxL,hyT,hw,hh,[nx,ny],{ai:.02,pi:1,ta:.035,bend:{x:nx,y:ny,amp:.05,mx:90,hz:.33}},g=>{
    if(E.melena){ /* crin del caballo: detrás del cuello, de la nuca a la cruz */
      g.fillStyle=P.c3;for(let i=0;i<9;i++){const t=i/8,mx=hcx-hr*.5+(nx-34-(hcx-hr*.5))*t,my=hcy-hr*.78+(ny-30-(hcy-hr*.78))*t;g.beginPath();g.moveTo(mx+10,my-4);g.quadraticCurveTo(mx-6,my-4,mx-20-t*6,my+22+t*6);g.quadraticCurveTo(mx-2,my+14,mx+14,my+10);g.closePath();g.fill();}}
    g.fillStyle=fill(g,P,cabC);capsula(g,nx,ny,hcx-6,hcy+6,cuG,cuG*.9,g.fillStyle);
    if(E.lana){g.fillStyle=P.c1;for(let k=0;k<5;k++)g.beginPath(),g.arc(nx-8+k*(hcx-nx)/5*1.0,ny-20-k*(ny-hcy)/5*-1,26-k*2,0,TAU),g.fill();}
    g.fillStyle=E.cara?cabC:fill(g,P,P.c1);g.beginPath();g.ellipse(hcx,hcy,hr,hr*(reptil?.78:.92),0,0,TAU);g.fill();
    if(E.cuernos){const cl=E.cuernos==="largo",cc=cl?"#d9cdb0":"#efe6cf";cuerno(g,hcx-hr*.12,hcy-hr*.8,cl?64:34,cl?-46:26,cc,cl?8:9);if(cl)cuerno(g,hcx+hr*.12,hcy-hr*.78,cl?56:30,cl?-38:20,shade(cc,-.12),7);}
    const sy=hcy+hr*(reptil?.12:.26),sh=hr*(reptil?.62:.72)*(E.snAlto||1);
    g.fillStyle=E.cara?shade(P.c2,.12):P.c2;rr(g,hcx+hr*.35,sy-sh*.5,sn+hr*.55,sh,sh*.42);g.fill();
    g.fillStyle=E.cara?cabC:fill(g,P,P.c1);rr(g,hcx+hr*.2,sy-sh*.62,sn+hr*.45,sh*.55,sh*.25);g.fill();
    const tipX=hcx+hr*.9+sn;
    if(E.chato){g.fillStyle=shade(P.c2,-.06);g.beginPath();g.ellipse(tipX+4,sy-sh*.06,17,sh*.62,0,0,TAU);g.fill();g.fillStyle=shade(P.c3,-.2);for(const dy of[-.28,.2]){g.beginPath();g.ellipse(tipX+9,sy+sh*dy,3.6,6.2,0,0,TAU);g.fill();}}
    else{g.fillStyle=P.nariz;g.beginPath();g.ellipse(hcx+hr*.35+sn+hr*.5,sy-sh*.22,E.nariz_g?10:8,E.nariz_g?7.5:6,0,0,TAU);g.fill();}
    if(E.barba){g.fillStyle=shade(P.c2,-.02);g.beginPath();g.moveTo(tipX-26,sy+sh*.38);g.quadraticCurveTo(tipX-20,sy+sh*.38+44,tipX-34,sy+sh*.38+54);g.quadraticCurveTo(tipX-44,sy+sh*.38+22,tipX-44,sy+sh*.3);g.closePath();g.fill();}
    if(E.bigotes){g.strokeStyle="rgba(255,255,255,.92)";g.lineWidth=1.8;g.lineCap="round";for(const dy of[-8,0,8]){g.beginPath();g.moveTo(tipX-8,sy-sh*.1+dy*.4);g.lineTo(tipX+30,sy-sh*.1+dy*1.5-4);g.stroke();}g.strokeStyle="rgba(60,40,30,.45)";for(const dy of[-8,0,8]){g.beginPath();g.moveTo(tipX-6,sy-sh*.1+dy*.4+1);g.lineTo(tipX+26,sy-sh*.1+dy*1.5-2);g.stroke();}}
    if(E.lana){g.fillStyle=P.c1;for(let k=0;k<4;k++){g.beginPath();g.arc(hcx-hr*.35+k*11,hcy-hr*.88+Math.abs(k-1.5)*3,13,0,TAU);g.fill();}}
    if(reptil&&P.cresta==="espinas"||reptil&&P.cresta==="cuernos"){g.fillStyle=P.c3;for(let i=0;i<3;i++){g.beginPath();g.moveTo(hcx-hr*.6+i*14,hcy-hr*.72);g.lineTo(hcx-hr*.55+i*14-6,hcy-hr*.72-(P.cresta==="cuernos"?24:14));g.lineTo(hcx-hr*.3+i*14,hcy-hr*.62);g.closePath();g.fill();}}
    circ(g,hcx-hr*.1,hcy+hr*.4,hr*.28,"#ff8c8c55");
  },{rol:"cabeza"});
  ojoPieza(add,P,hcx+hr*.28,hcy-hr*.18,reptil?.9:1);
  /* orejas con física: cada especie tiene la suya */
  const ore=E.orejas||P.orejas;
  if(ore&&ore!=="ninguna"&&!reptil){
    const ox=hcx-hr*.42,oy=hcy-hr*.78,ro="#f6a8b8",osc=shade(P.c1,-.14);
    add("oreja",ox-90,oy-170,180,250,[ox,oy],{par:"cabeza",phys:{r:[0,-1],k:ore==="larga"?32:46,c:4.2,g:.7,max:.55,w:.3}},g=>{
      if(ore==="puntiagudas"){g.fillStyle=fill(g,P,P.c1);g.beginPath();g.moveTo(ox-18,oy+8);g.lineTo(ox-4,oy-56);g.lineTo(ox+22,oy+6);g.closePath();g.fill();g.fillStyle=ro;g.beginPath();g.moveTo(ox-8,oy+2);g.lineTo(ox-2,oy-38);g.lineTo(ox+12,oy+2);g.closePath();g.fill();}
      else if(ore==="caidas"){g.fillStyle=shade(P.c1,-.12);g.beginPath();g.ellipse(ox-4,oy+22,18,34,.18,0,TAU);g.fill();}
      else if(ore==="horiz"){trazoHoja(g,ox-6,oy+8,60,15,Math.PI+.22,fill(g,P,P.c1),ro);}
      else if(ore==="cabra"){trazoHoja(g,ox-4,oy+10,54,13,Math.PI-.3,P.c1,ro);}
      else if(ore==="caballo"){g.fillStyle=P.c1;g.beginPath();g.moveTo(ox-14,oy+10);g.quadraticCurveTo(ox-14,oy-30,ox+2,oy-62);g.quadraticCurveTo(ox+18,oy-30,ox+14,oy+10);g.closePath();g.fill();g.fillStyle=shade(P.c1,-.25);g.beginPath();g.moveTo(ox-6,oy+6);g.quadraticCurveTo(ox-6,oy-26,ox+2,oy-48);g.quadraticCurveTo(ox+9,oy-26,ox+8,oy+6);g.closePath();g.fill();}
      else if(ore==="cerdo"){g.fillStyle=shade(P.c1,-.1);g.beginPath();g.moveTo(ox-22,oy+10);g.quadraticCurveTo(ox+8,oy-26,ox+34,oy+6);g.quadraticCurveTo(ox+30,oy+30,ox+10,oy+52);g.quadraticCurveTo(ox-4,oy+24,ox-22,oy+10);g.closePath();g.fill();g.fillStyle=ro;g.beginPath();g.moveTo(ox-6,oy+10);g.quadraticCurveTo(ox+10,oy-6,ox+22,oy+8);g.quadraticCurveTo(ox+16,oy+28,ox+8,oy+36);g.closePath();g.fill();}
      else if(ore==="oveja"){trazoHoja(g,ox-8,oy+20,50,14,Math.PI-.62,P.c2,shade(P.c2,.18));}
      else if(ore==="perro"){g.fillStyle=P.patron==="liso"||P.patron==="manchas"?shade(P.c3,0):osc;g.beginPath();g.moveTo(ox-14,oy-4);g.quadraticCurveTo(ox+14,oy-14,ox+22,oy+14);g.quadraticCurveTo(ox+24,oy+56,ox-2,oy+70);g.quadraticCurveTo(ox-24,oy+44,ox-14,oy-4);g.closePath();g.fill();g.fillStyle="rgba(255,255,255,.14)";g.beginPath();g.ellipse(ox-2,oy+12,6,22,.1,0,TAU);g.fill();}
      else if(ore==="gato"){for(const [dx,k] of[[-18,-.16],[8,0]]){g.fillStyle=k?shade(P.c1,k):P.c1;g.beginPath();g.moveTo(ox+dx-16,oy+12);g.lineTo(ox+dx-2,oy-58);g.lineTo(ox+dx+22,oy+10);g.closePath();g.fill();g.fillStyle=ro;g.beginPath();g.moveTo(ox+dx-8,oy+6);g.lineTo(ox+dx,oy-38);g.lineTo(ox+dx+12,oy+6);g.closePath();g.fill();}}
      else if(ore==="larga"){for(const [dx,ang,k] of[[-16,-.32,-.14],[6,.06,0]]){g.save();g.translate(ox+dx,oy+6);g.rotate(ang);g.fillStyle=k?shade(P.c1,k):P.c1;g.beginPath();g.ellipse(0,-52,16,58,0,0,TAU);g.fill();g.fillStyle=ro;g.beginPath();g.ellipse(0,-50,8,46,0,0,TAU);g.fill();g.restore();}}
      else{circ(g,ox,oy-6,24,P.c1);circ(g,ox,oy-6,13,ro);}},{rol:"oreja"});
  }
  bocaPieza(pcs,hcx+hr*.35+sn*.5,hcy+hr*.34,[nx,ny]);
  const order=["cola","muslo_trasera_lejos","canilla_trasera_lejos","muslo_delantera_lejos","canilla_delantera_lejos","cuerpo","muslo_trasera","canilla_trasera","muslo_delantera","canilla_delantera","cabeza","oreja","ojo","boca"];
  pcs.sort((a,b)=>order.indexOf(a.n)-order.indexOf(b.n));
  return {w:W,h:H,feet:[bx,GY],esc:.56,piezas:pcs,bob:reptil?5:9,root:{pv:[bx,by],a:reptil?.004:.008},criatura:reptil?"reptil":"cuadrupedo"};
}

/* ======================= bípedo (dinosaurio, ave, canguro) ======================= */
function bipedo(P){
  const kL=clamp(P.cuerpo_largo||1,.75,1.35),kP=clamp(P.patas||1,.7,1.4),kG=clamp(P.grosor||1,.7,1.4);
  const W=820,H=560,GY=530,pcs=[];
  const add=(n,x,y,w,h,pv,m,fn,ex)=>pcs.push(Object.assign({n,x,y,w,h,pv,m:m||{},img:vol(pieza(w,h,g=>{g.translate(-x,-y);fn(g);},!(ex&&(ex.rol==="ojo"))),ex&&ex.rol==="ojo")},ex||{}));
  const L=190*kP,hipY=GY-L,hx=470,bx=hx-6,by=hipY-52*kG,rx=96*kL,ry=70*kG;
  const col=P.c1;
  const pata=(nom,off,ph,lejos)=>{
    const c=lejos?shade(col,-.22):col,w1=30*kG,w2=17*kG,l1=L*.48,l2=L*.52,hxx=hx+off;
    add("muslo_"+nom,hxx-44,hipY-30,92,l1+40,[hxx,hipY],{ik:{shin:"canilla_"+nom,foot:[hxx,GY-8],phase:ph*TAU,bend:1}},g=>{g.fillStyle=fill(g,P,c);capsula(g,hxx,hipY,hxx-8,hipY+l1,w1,w1*.7,g.fillStyle);},{rol:"pata",lado:lejos?"i":"d"});
    add("canilla_"+nom,hxx-60,hipY+l1-10,120,l2+30,[hxx-8,hipY+l1],{par:"muslo_"+nom},g=>{
      g.fillStyle=fill(g,P,c);capsula(g,hxx-8,hipY+l1,hxx,GY-14,w1*.7,w2,g.fillStyle);
      g.fillStyle=lejos?shade(P.c2,-.2):P.c2;g.beginPath();g.ellipse(hxx+16,GY-8,34,12,0,0,TAU);g.fill();
      g.fillStyle="#fff";for(let i=0;i<3;i++){g.beginPath();g.moveTo(hxx+38+i*3,GY-12+i*4);g.lineTo(hxx+50+i*2,GY-9+i*4);g.lineTo(hxx+38+i*3,GY-6+i*4);g.fill();}});
  };
  const tl=(P.cola==="corta"?90:P.cola==="esponjosa"?130:240)*kL,tx=bx-rx+14,ty=by+4;
  add("cola",tx-tl-30,ty-70,tl+70,170,[tx,ty],{wave:{x:tx,y:ty,amp:.22,len:130,mx:tl+30,ph:1},aw:.05,pw:-1,ai:.03},g=>{
    g.fillStyle=fill(g,P,col);g.beginPath();g.moveTo(tx+10,ty-34*kG);g.quadraticCurveTo(tx-tl*.5,ty-18,tx-tl,ty+8);g.quadraticCurveTo(tx-tl*.5,ty+30,tx+10,ty+38*kG);g.closePath();g.fill();
    if(P.cresta==="espinas"){g.fillStyle=P.c3;for(let i=0;i<6;i++){const x=tx-i*tl/6;g.beginPath();g.moveTo(x-8,ty-22+i*4);g.lineTo(x-14,ty-40+i*5);g.lineTo(x+4,ty-26+i*4);g.closePath();g.fill();}}},{rol:"cola"});
  pata("lejos",-16,.5,true);
  if(P.brazos!==false)add("brazo_lejos",bx+rx*.5-30,by-30,70,100,[bx+rx*.45,by-18],{aw:.45,pw:Math.PI,ai:.05,pi:1},g=>{g.fillStyle=shade(col,-.2);capsula(g,bx+rx*.45,by-18,bx+rx*.45+22,by+30,11,8,g.fillStyle);},{rol:"brazo",lado:"i"});
  add("cuerpo",bx-rx-20,by-ry-70,2*rx+40,2*ry+110,[bx,by],{},g=>{
    g.save();g.translate(bx,by);g.rotate(-.28);g.translate(-bx,-by);
    g.fillStyle=fill(g,P,col);g.beginPath();g.ellipse(bx,by,rx,ry,0,0,TAU);g.fill();
    g.fillStyle=P.c2;g.beginPath();g.ellipse(bx+10,by+ry*.42,rx*.82,ry*.5,0,0,Math.PI);g.fill();
    if(P.cresta==="espinas"){g.fillStyle=P.c3;for(let i=0;i<6;i++){const x=bx-rx*.7+i*rx*.28;g.beginPath();g.moveTo(x-10,by-ry+4);g.lineTo(x,by-ry-22);g.lineTo(x+10,by-ry+4);g.closePath();g.fill();}}
    g.restore();},{rol:"cuerpo"});
  pata("cerca",18,0,false);
  if(P.brazos!==false)add("brazo_cerca",bx+rx*.5-30,by-30,70,100,[bx+rx*.45,by-18],{aw:.45,pw:0,ai:.05,pi:-1},g=>{g.fillStyle=col;capsula(g,bx+rx*.45,by-18,bx+rx*.45+22,by+30,12,8,g.fillStyle);g.fillStyle=P.c2;circ(g,bx+rx*.45+24,by+34,9,P.c2);g.fillStyle="#fff";for(let i=0;i<3;i++){g.beginPath();g.moveTo(bx+rx*.45+28+i*4,by+36+i*3);g.lineTo(bx+rx*.45+36+i*4,by+40+i*3);g.lineTo(bx+rx*.45+26+i*4,by+42+i*3);g.fill();}},{rol:"brazo",lado:"d"});
  /* cabeza adelantada */
  const nx=bx+rx*.72,ny=by-ry*.55,hcx=nx+46,hcy=ny-46,hr=38,sn=P.hocico==="corto"?30:P.hocico==="medio"?48:70;
  add("cabeza",hcx-hr-64,hcy-hr-84,hr*2+sn+130,hr*2+200,[nx,ny],{ai:.02,pi:1,ta:.035,bend:{x:nx,y:ny,amp:.05,mx:90,hz:.3}},g=>{
    g.fillStyle=fill(g,P,col);capsula(g,nx,ny,hcx-8,hcy+6,26*kG,22*kG,g.fillStyle);
    g.fillStyle=fill(g,P,col);g.beginPath();g.ellipse(hcx,hcy,hr,hr*.86,0,0,TAU);g.fill();
    if(P.pico){g.fillStyle="#f0b030";g.beginPath();g.moveTo(hcx+hr*.5,hcy-14);g.quadraticCurveTo(hcx+hr+sn*.9,hcy-6,hcx+hr+sn,hcy+10);g.quadraticCurveTo(hcx+hr+sn*.5,hcy+26,hcx+hr*.5,hcy+22);g.closePath();g.fill();}
    else{g.fillStyle=P.c2;rr(g,hcx+hr*.3,hcy-2,sn+hr*.7,hr*.7,hr*.3);g.fill();g.fillStyle=fill(g,P,col);rr(g,hcx+hr*.2,hcy-hr*.55,sn+hr*.7,hr*.55,hr*.25);g.fill();
      g.fillStyle="#fff";for(let i=0;i<4;i++){g.beginPath();g.moveTo(hcx+hr*.6+i*10,hcy+hr*.64);g.lineTo(hcx+hr*.6+i*10+5,hcy+hr*.64+9);g.lineTo(hcx+hr*.6+i*10+10,hcy+hr*.64);g.fill();}}
    g.fillStyle=P.nariz;g.beginPath();g.ellipse(hcx+hr+sn*.7,hcy-hr*.3,5,4,0,0,TAU);g.fill();
  },{rol:"cabeza"});
  ojoPieza(add,P,hcx+hr*.3,hcy-hr*.26,.9);
  bocaPieza(pcs,hcx+hr*.5+sn*.4,hcy+hr*.5,[nx,ny]);
  const order=["cola","muslo_lejos","canilla_lejos","brazo_lejos","cuerpo","muslo_cerca","canilla_cerca","brazo_cerca","cabeza","ojo","boca"];
  pcs.sort((a,b)=>order.indexOf(a.n)-order.indexOf(b.n));
  return {w:W,h:H,feet:[hx,GY],esc:.5,piezas:pcs,bob:12,root:{pv:[hx,hipY],a:.012},criatura:"bipedo"};
}

/* ======================= serpiente ======================= */
function serpiente(P){
  const kL=clamp(P.cuerpo_largo||1,.7,1.4),kG=clamp(P.grosor||1,.6,1.5);
  const W=880,H=300,GY=250,pcs=[];
  const add=(n,x,y,w,h,pv,m,fn,ex)=>pcs.push(Object.assign({n,x,y,w,h,pv,m:m||{},img:vol(pieza(w,h,g=>{g.translate(-x,-y);fn(g);},!(ex&&(ex.rol==="ojo"))),ex&&ex.rol==="ojo")},ex||{}));
  const hx=650,hy=GY-60*kG,len=400*kL,th=34*kG;
  add("cuerpo",hx-len-30,hy-th-60,len+70,th*2+130,[hx,hy],{wave:{x:hx,y:hy,amp:.15,len:130,mx:len+10,ph:.4},aw:.04,pw:0,ai:.05},g=>{
    const x0=hx-len;g.fillStyle=fill(g,P,P.c1);g.beginPath();g.moveTo(hx+10,hy-th);g.bezierCurveTo(hx-len*.4,hy-th*1.05,x0+len*.3,hy-th*.5,x0,hy-3);g.bezierCurveTo(x0+len*.3,hy+th*.5,hx-len*.4,hy+th*1.05,hx+10,hy+th);g.closePath();g.fill();
    g.fillStyle=P.c2;g.beginPath();g.moveTo(hx+8,hy+th*.35);g.bezierCurveTo(hx-len*.4,hy+th*.45,x0+len*.3,hy+th*.22,x0+len*.04,hy+2);g.bezierCurveTo(x0+len*.3,hy+th*.5,hx-len*.4,hy+th*1.0,hx+8,hy+th*.95);g.closePath();g.fill();},
    {rol:"cuerpo",warps:[0,1,2,3].map(i=>({cx:hx-len*(.18+.24*i),cy:hy,r:len*.26,px:hx-len*(.18+.24*i),py:hy,rot:(i%2?-1:1)*.26,ph:i*1.7}))});
  const hr=38*kG,sn=P.hocico==="largo"?44:P.hocico==="corto"?18:30,hcx=hx+hr*.9,hcy=hy-4;
  add("cabeza",hcx-hr-40,hcy-hr-50,hr*2+sn+110,hr*2+110,[hx,hy],{ai:.02,pi:1,ta:.04},g=>{
    g.fillStyle=fill(g,P,P.c1);g.beginPath();g.ellipse(hcx,hcy,hr*1.05,hr*.82,0,0,TAU);g.fill();rr(g,hcx+hr*.3,hcy-hr*.5,sn+hr*.7,hr*.9,hr*.4);g.fill();
    g.fillStyle=P.c2;g.beginPath();g.ellipse(hcx+hr*.15,hcy+hr*.5,hr*.9,hr*.3,0,0,Math.PI);g.fill();
    g.fillStyle=P.nariz;circ(g,hcx+hr*.7+sn,hcy-hr*.2,3.5,P.nariz);
    g.strokeStyle="#e0304a";g.lineWidth=4;g.lineCap="round";g.beginPath();g.moveTo(hcx+hr*.9+sn,hcy+hr*.16);g.lineTo(hcx+hr*.9+sn+26,hcy+hr*.16);g.moveTo(hcx+hr*.9+sn+26,hcy+hr*.16);g.lineTo(hcx+hr*.9+sn+36,hcy+hr*.06);g.moveTo(hcx+hr*.9+sn+26,hcy+hr*.16);g.lineTo(hcx+hr*.9+sn+36,hcy+hr*.26);g.stroke();
  },{rol:"cabeza"});
  ojoPieza(add,P,hcx+hr*.2,hcy-hr*.24,.85);
  bocaPieza(pcs,hcx+hr*.5+sn*.4,hcy+hr*.18,[hx,hy]);
  const order=["cuerpo","cabeza","ojo","boca"];pcs.sort((a,b)=>order.indexOf(a.n)-order.indexOf(b.n));
  return {w:W,h:H,feet:[hx-60,GY],esc:.55,piezas:pcs,bob:3,root:{pv:[hx,hy],a:.004},criatura:"serpiente"};
}

function criatura(tipo,pal){
  const P=Object.assign({},BASE[tipo]||BASE.cuadrupedo,pal||{});
  if(tipo==="reptil")return cuadrupedo(P,true);
  if(tipo==="bipedo")return bipedo(P);
  if(tipo==="serpiente")return serpiente(P);
  return cuadrupedo(P,false);
}
window.CreadorArte={criatura,BASE,NOMBRES,alCargarTex:null};
})();

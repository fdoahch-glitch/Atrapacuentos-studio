/* Atrapacuentos Studio · biblioteca de elementos generados por código (árboles, rocas, troncos, arbustos, flores, pasto, nubes, cielos, casas, objetos).
   Cada familia dibuja muchas formas («v») con una paleta de 3 colores y una textura; todo se puede editar y guardar en «Mis elementos».
   Se registra en SerieArt.SP (la biblioteca de Decoración) y deja una función para dibujar un elemento con la paleta de cada ítem. */
(function(){
"use strict";
const A=window.SerieArt;if(!A)return;
const {shade,mix,circ,ell,rr}=A,TAU=Math.PI*2;
const lg=(g,x0,y0,x1,y1,a,b)=>{const q=g.createLinearGradient(x0,y0,x1,y1);q.addColorStop(0,a);q.addColorStop(1,b);return q;};
const rg=(g,x,y,r,a,b)=>{const q=g.createRadialGradient(x-r*.32,y-r*.36,r*.08,x,y,r);q.addColorStop(0,a);q.addColorStop(1,b);return q;};
const sombra=(g,x,y,w)=>{const q=g.createRadialGradient(x,y,0,x,y,w);q.addColorStop(0,"rgba(15,30,15,.32)");q.addColorStop(1,"rgba(15,30,15,0)");g.save();g.translate(x,y);g.scale(1,.16);g.translate(-x,-y);g.fillStyle=q;g.beginPath();g.arc(x,y,w,0,TAU);g.fill();g.restore();};
const bola=(g,x,y,r,c1,c2,out)=>{g.fillStyle=rg(g,x,y,r,c1,c2);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();if(out!==false){g.strokeStyle="rgba(20,30,20,.18)";g.lineWidth=Math.max(1,r*.05);g.stroke();}};
const elip=(g,x,y,rx,ry,c1,c2,rot)=>{g.save();g.translate(x,y);g.rotate(rot||0);g.fillStyle=rg(g,0,0,Math.max(rx,ry),c1,c2);g.beginPath();g.ellipse(0,0,rx,ry,0,0,TAU);g.fill();g.restore();};
const grano=(g,P,r,x,y,w,h,col)=>{if(!(P.tex>0))return;g.save();g.fillStyle=col||"rgba(0,0,0,.18)";const n=Math.round(P.tex*46);for(let i=0;i<n;i++){const a=r()*TAU,d=Math.sqrt(r());g.globalAlpha=.25+r()*.5;g.beginPath();g.arc(x+Math.cos(a)*d*w,y+Math.sin(a)*d*h,.6+r()*1.6,0,TAU);g.fill();}g.restore();};
const hoja=(g,x,y,len,ang,ancho,c1,c2)=>{g.save();g.translate(x,y);g.rotate(ang);g.fillStyle=lg(g,0,0,len,0,c1,c2);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(len*.45,-ancho,len,0);g.quadraticCurveTo(len*.45,ancho,0,0);g.fill();g.restore();};
const tronco=(g,cx,by,h,w,c,curv)=>{g.fillStyle=lg(g,cx-w,0,cx+w,0,shade(c,.12),shade(c,-.22));g.beginPath();g.moveTo(cx-w,by);g.quadraticCurveTo(cx-w*.55+(curv||0)*.5,by-h*.5,cx-w*.4+(curv||0),by-h);g.lineTo(cx+w*.4+(curv||0),by-h);g.quadraticCurveTo(cx+w*.55+(curv||0)*.5,by-h*.5,cx+w,by);g.closePath();g.fill();};

/* ---------- las familias: cada una lista sus formas (nombre, ancho relativo) y sabe dibujarlas ---------- */
const FAM={};
const fam=(id,formas,fn)=>{FAM[id]={formas,dibuja:fn};};

fam("arbol",[["Roble",.95],["Pino",.62],["Abeto alto",.5],["Palmera",.9],["Sauce llorón",1.1],["Baobab",1.0],["Cerezo en flor",1.0],["Árbol seco",.9],["Frutal",.95],["Árbol redondo",.7]],(g,cx,by,h,P,r)=>{
  const v=P.v|0,c1=P.c1,c2=P.c2,c3=P.c3;sombra(g,cx,by,h*(v===5?.4:.26));
  if(v===1||v===2){const n=v===1?4:6,w0=h*(v===1?.34:.24);tronco(g,cx,by,h*.2,h*.05,c3);for(let i=0;i<n;i++){const t=i/n,y=by-h*.14-t*h*.84,w=w0*(1-t*.8);g.fillStyle=lg(g,cx-w,0,cx+w,0,shade(c1,.16-t*.1),shade(c1,-.18));g.beginPath();g.moveTo(cx-w,y);g.quadraticCurveTo(cx,y-h*.3/n*1.6,cx+w,y);g.quadraticCurveTo(cx,y+h*.05,cx-w,y);g.fill();g.beginPath();g.moveTo(cx-w,y+h*.01);g.lineTo(cx,y-h*(.9/n)*1.35);g.lineTo(cx+w,y+h*.01);g.closePath();g.fill();}grano(g,P,r,cx,by-h*.5,h*.15,h*.4);return;}
  if(v===3){tronco(g,cx,by,h*.8,h*.045,c3,h*.12);for(let i=0;i<7;i++){const a=-Math.PI*.95+i*(Math.PI*.9/6);hoja(g,cx+h*.12,by-h*.8,h*.5,a,h*.07,c1,c2);}circ(g,cx+h*.12,by-h*.79,h*.03,shade(c3,-.2));circ(g,cx+h*.1,by-h*.77,h*.026,"#8a5a2a");return;}
  if(v===7){g.strokeStyle=c3;g.lineCap="round";const ram=(x,y,l,a,d)=>{if(d>5||l<h*.03)return;const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;g.lineWidth=Math.max(1.5,l*.13);g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();ram(x2,y2,l*.72,a-.45-r()*.2,d+1);ram(x2,y2,l*.72,a+.45+r()*.2,d+1);};ram(cx,by,h*.34,-Math.PI/2,0);return;}
  const bao=v===5,tw=h*(bao?.2:.075);tronco(g,cx,by,h*(bao?.62:.46),tw,c3,0);
  if(bao){g.strokeStyle=c3;g.lineWidth=h*.03;g.lineCap="round";for(const a of[-.7,-.25,.25,.7]){g.beginPath();g.moveTo(cx,by-h*.58);g.lineTo(cx+Math.sin(a)*h*.34,by-h*.8);g.stroke();}}
  const R=h*(v===4?.46:.34),y0=by-h*(bao?.82:.66);const blobs=v===4?9:7;
  if(v===4){g.fillStyle=c1;for(let i=0;i<14;i++){const x=cx-R+i*R*2/13;g.strokeStyle=shade(c1,i%2?-.1:.05);g.lineWidth=h*.025;g.beginPath();g.moveTo(x,y0);g.quadraticCurveTo(x+(i%2?5:-5),y0+h*.2,x,y0+h*(.3+(i%3)*.05));g.stroke();}}
  for(let i=0;i<blobs;i++){const a=i/blobs*TAU+r()*.3,d=i?R*(.5+r()*.25):0,x=cx+Math.cos(a)*d*(bao?1.1:1.05),y=y0+Math.sin(a)*d*.72,rr0=R*(i?.5+r()*.2:.68)*(bao?.7:1);bola(g,x,y,rr0,v===6?"#ffd6e6":shade(c1,.16),v===6?c1:shade(c1,-.12));}
  for(let i=0;i<5;i++)bola(g,cx-R*.35+i*R*.18,y0-R*.3+(i%2)*R*.18,R*.17,c2,shade(c2,-.08),false);
  if(v===8){for(let i=0;i<9;i++){const a=r()*TAU,d=r()*R*.8;bola(g,cx+Math.cos(a)*d,y0+Math.sin(a)*d*.7,h*.028,"#ff6a5a","#c02a2a",false);}}
  if(v===6){g.fillStyle="#fff";for(let i=0;i<14;i++){const a=r()*TAU,d=r()*R*.95;g.globalAlpha=.8;g.beginPath();g.arc(cx+Math.cos(a)*d,y0+Math.sin(a)*d*.7,h*.014,0,TAU);g.fill();}g.globalAlpha=1;}
  grano(g,P,r,cx,y0,R,R*.7,"rgba(0,40,0,.22)");});

fam("roca",[["Roca redonda",1.5],["Roca angular",1.4],["Pila de rocas",1.7],["Roca plana",2.1],["Roca con musgo",1.5],["Roca grietas",1.4],["Columna de roca",.8],["Piedras pequeñas",2.2]],(g,cx,by,h,P,r)=>{
  const v=P.v|0,c1=P.c1,c2=P.c2,c3=P.c3;sombra(g,cx,by,h*.8);
  const piedra=(x,y,w,hh,ang)=>{g.save();g.translate(x,y);g.fillStyle=lg(g,-w,-hh,w*.8,hh*.2,shade(c1,.2),shade(c1,-.2));g.beginPath();
    if(ang){const pts=[[-w,0],[-w*.8,-hh*.7],[-w*.2,-hh],[w*.5,-hh*.85],[w,-hh*.2],[w*.8,0]];g.moveTo(pts[0][0],pts[0][1]);pts.forEach(p=>g.lineTo(p[0],p[1]));}else{g.moveTo(-w,0);g.bezierCurveTo(-w*1.05,-hh*1.3,w*1.05,-hh*1.3,w,0);}g.closePath();g.fill();
    g.strokeStyle="rgba(20,20,30,.22)";g.lineWidth=2;g.stroke();g.fillStyle=c2;g.globalAlpha=.55;g.beginPath();g.moveTo(-w*.55,-hh*.55);g.quadraticCurveTo(-w*.2,-hh*.95,w*.25,-hh*.78);g.quadraticCurveTo(-w*.1,-hh*.7,-w*.55,-hh*.55);g.fill();g.globalAlpha=1;g.restore();};
  if(v===0)piedra(cx,by,h*.75,h*.9,false);
  else if(v===1)piedra(cx,by,h*.7,h,true);
  else if(v===2){piedra(cx-h*.4,by,h*.55,h*.5,false);piedra(cx+h*.5,by,h*.5,h*.42,true);piedra(cx+h*.05,by-h*.28,h*.5,h*.55,false);}
  else if(v===3)piedra(cx,by,h*1.05,h*.7,false);
  else if(v===4){piedra(cx,by,h*.75,h*.9,false);g.fillStyle=c3;g.beginPath();g.moveTo(cx-h*.6,by-h*.45);for(let i=0;i<7;i++)g.quadraticCurveTo(cx-h*.6+i*h*.17+h*.06,by-h*(.95-(i%2)*.1),cx-h*.6+(i+1)*h*.17,by-h*.62);g.lineTo(cx+h*.55,by-h*.55);g.quadraticCurveTo(cx,by-h*.72,cx-h*.6,by-h*.45);g.fill();}
  else if(v===5){piedra(cx,by,h*.7,h,true);g.strokeStyle=shade(c1,-.45);g.lineWidth=2.5;g.lineCap="round";g.beginPath();g.moveTo(cx-h*.1,by-h*.95);g.lineTo(cx-h*.02,by-h*.62);g.lineTo(cx-h*.2,by-h*.4);g.lineTo(cx-h*.08,by-h*.1);g.moveTo(cx-h*.02,by-h*.62);g.lineTo(cx+h*.18,by-h*.5);g.stroke();}
  else if(v===6){g.fillStyle=lg(g,cx-h*.3,0,cx+h*.3,0,shade(c1,.2),shade(c1,-.25));g.beginPath();g.moveTo(cx-h*.34,by);g.lineTo(cx-h*.26,by-h*.6);g.lineTo(cx-h*.1,by-h);g.lineTo(cx+h*.18,by-h*.92);g.lineTo(cx+h*.28,by-h*.55);g.lineTo(cx+h*.36,by);g.closePath();g.fill();g.strokeStyle="rgba(20,20,30,.22)";g.lineWidth=2;g.stroke();g.strokeStyle=c2;g.globalAlpha=.5;g.lineWidth=h*.03;for(let i=0;i<4;i++){g.beginPath();g.moveTo(cx-h*.3+i*.02*h,by-h*.2-i*h*.2);g.lineTo(cx+h*.3,by-h*.16-i*h*.2);g.stroke();}g.globalAlpha=1;}
  else{for(let i=0;i<9;i++)piedra(cx-h*1.0+i*h*.25+(r()-.5)*h*.1,by-(i%3)*h*.06,h*(.12+r()*.12),h*(.12+r()*.1),i%2===0);}
  grano(g,P,r,cx,by-h*.4,h*.6,h*.4);});

fam("tronco",[["Tronco caído",1.7],["Tocón",.9],["Pila de ramas",1.5],["Tronco hueco",1.5],["Abedul caído",1.8],["Tronco con musgo",1.7]],(g,cx,by,h,P,r)=>{
  const v=P.v|0,c1=P.c1,c2=P.c2,c3=P.c3;sombra(g,cx,by,h*.9);
  const anillos=(x,y,rx,ry,c)=>{elip(g,x,y,rx,ry,shade(c,.3),shade(c,.05));g.strokeStyle=shade(c,-.25);g.lineWidth=1.5;for(let i=1;i<5;i++){g.beginPath();g.ellipse(x,y,rx*i/5,ry*i/5,0,0,TAU);g.stroke();}};
  if(v===1){g.fillStyle=lg(g,cx-h*.45,0,cx+h*.45,0,shade(c1,.1),shade(c1,-.25));g.beginPath();g.moveTo(cx-h*.45,by);g.quadraticCurveTo(cx-h*.4,by-h*.5,cx-h*.38,by-h*.75);g.lineTo(cx+h*.38,by-h*.75);g.quadraticCurveTo(cx+h*.4,by-h*.5,cx+h*.45,by);g.closePath();g.fill();anillos(cx,by-h*.75,h*.38,h*.12,c2);return;}
  if(v===2){g.lineCap="round";for(let i=0;i<7;i++){g.strokeStyle=shade(c1,(i%3-1)*.08);g.lineWidth=h*.13;g.beginPath();const y=by-h*.1-(i%3)*h*.18,x0=cx-h*.8+r()*h*.2;g.moveTo(x0,y+r()*h*.1);g.lineTo(x0+h*1.4,y-r()*h*.15);g.stroke();}return;}
  const w=h*1.6,hh=h*.5,y=by-hh*.5;g.fillStyle=lg(g,0,y-hh/2,0,y+hh/2,shade(v===4?"#f1efe6":c1,.18),shade(v===4?"#c9c6ba":c1,-.25));rr(g,cx-w/2,y-hh/2,w*.96,hh,hh*.4);g.fill();
  if(v===4){g.fillStyle="#2a2a2a";for(let i=0;i<8;i++){g.beginPath();g.ellipse(cx-w*.4+i*w*.11,y-hh*.2+(i%3)*hh*.2,w*.018,hh*.06,0,0,TAU);g.fill();}}
  if(v===5||v===3){g.fillStyle=v===5?c3:"#1c120a";if(v===3){g.beginPath();g.ellipse(cx-w*.05,y,hh*.28,hh*.26,0,0,TAU);g.fill();}else{for(let i=0;i<6;i++){g.beginPath();g.ellipse(cx-w*.4+i*w*.15,y-hh*.42,w*.07,hh*.16,0,0,TAU);g.fill();}}}
  anillos(cx+w*.48,y,hh*.16,hh*.5,c2);g.strokeStyle="rgba(0,0,0,.2)";g.lineWidth=2;for(let i=0;i<4;i++){g.beginPath();g.moveTo(cx-w*.45+i*w*.2,y-hh*.3);g.lineTo(cx-w*.3+i*w*.2,y+hh*.2);g.stroke();}
  grano(g,P,r,cx,y,w*.4,hh*.4);});

fam("arbusto",[["Arbusto redondo",1.9],["Arbusto con bayas",1.9],["Arbusto florido",1.9],["Arbusto espinoso",1.4],["Matorral seco",1.7],["Helecho",1.5],["Cactus",.8],["Arbusto bajo",2.4]],(g,cx,by,h,P,r)=>{
  const v=P.v|0,c1=P.c1,c2=P.c2,c3=P.c3;sombra(g,cx,by,h*.8);
  if(v===3){for(let i=0;i<13;i++){const a=-Math.PI/2+(i-6)*.17,l=h*(.7+r()*.3);g.fillStyle=lg(g,cx,by,cx,by-l,c1,shade(c1,.12));g.beginPath();g.moveTo(cx-h*.04+(i-6)*h*.03,by);g.lineTo(cx+Math.cos(a)*l,by+Math.sin(a)*l);g.lineTo(cx+h*.04+(i-6)*h*.03,by);g.fill();}return;}
  if(v===4){g.strokeStyle=c3;g.lineCap="round";for(let i=0;i<9;i++){const a=-Math.PI/2+(i-4)*.28+(r()-.5)*.2,l=h*(.6+r()*.4);g.lineWidth=h*.035;g.beginPath();g.moveTo(cx,by);g.quadraticCurveTo(cx+Math.cos(a)*l*.5,by+Math.sin(a)*l*.5,cx+Math.cos(a)*l,by+Math.sin(a)*l);g.stroke();}return;}
  if(v===5){for(let i=0;i<9;i++){const a=-Math.PI*.95+i*Math.PI*.9/8;hoja(g,cx,by,h*(.85-Math.abs(i-4)*.06),a,h*.13,shade(c1,i%2?.1:0),c2);}return;}
  if(v===6){const w=h*.17;g.fillStyle=lg(g,cx-w,0,cx+w,0,shade(c1,.16),shade(c1,-.2));rr(g,cx-w,by-h,w*2,h,w);g.fill();for(const s of[-1,1]){rr(g,cx+s*w*2.2-w*.6,by-h*.55-s*h*.12,w*1.2,h*.3,w*.6);g.fill();g.fillRect(cx+(s>0?w*.5:-w*2.8),by-h*.35-s*h*.12,w*2.4,w*1.1);}g.strokeStyle=c2;g.lineWidth=1.4;for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(cx+i*w*.55,by-h*.1);g.lineTo(cx+i*w*.55,by-h*.9);g.stroke();}circ(g,cx,by-h*1.0,w*.5,"#ff7ab0");return;}
  const n=v===7?7:5;for(let i=0;i<n;i++){const x=cx+(i-(n-1)/2)*h*(v===7?.3:.34),y=by-h*(.34+.14*Math.sin(i*1.9)),rad=h*(.34+.06*Math.cos(i*2.3));bola(g,x,y,rad,shade(c1,.14),shade(c1,-.12));}
  if(v===1)for(let i=0;i<10;i++)bola(g,cx+(r()-.5)*h*1.4,by-h*(.15+r()*.5),h*.045,"#e04a5a","#9a1f35",false);
  if(v===2)for(let i=0;i<9;i++){const x=cx+(r()-.5)*h*1.5,y=by-h*(.15+r()*.5);for(let k=0;k<5;k++)bola(g,x+Math.cos(k*1.26)*h*.04,y+Math.sin(k*1.26)*h*.04,h*.03,"#fff",c2,false);circ(g,x,y,h*.025,"#ffd23a");}
  grano(g,P,r,cx,by-h*.35,h*.7,h*.3,"rgba(0,40,0,.2)");});

fam("flores",[["Margaritas",1.3],["Tulipanes",1.2],["Girasol",.7],["Lirios",1.0],["Ramo mixto",1.5],["Lavanda",1.0],["Rosas",1.1],["Copihues",1.1]],(g,cx,by,h,P,r)=>{
  const v=P.v|0,c1=P.c1,c2=P.c2,c3=P.c3;
  const flor=(x,y,s,tipo,col,cen)=>{if(tipo==="tul"){g.fillStyle=lg(g,x-s,0,x+s,0,shade(col,.2),shade(col,-.15));g.beginPath();g.moveTo(x-s*.7,y);g.quadraticCurveTo(x-s*.8,y-s*1.5,x-s*.3,y-s*1.5);g.lineTo(x,y-s*1.0);g.lineTo(x+s*.3,y-s*1.5);g.quadraticCurveTo(x+s*.8,y-s*1.5,x+s*.7,y);g.quadraticCurveTo(x,y+s*.5,x-s*.7,y);g.fill();return;}
    if(tipo==="lav"){for(let i=0;i<7;i++){ell(g,x+(i%2?1:-1)*s*.25,y-i*s*.5,s*.32,s*.24,i%2?col:shade(col,.15),0);}return;}
    if(tipo==="cop"){g.fillStyle=lg(g,x,y,x,y+s*2,shade(col,.1),shade(col,-.2));g.beginPath();g.moveTo(x-s*.5,y);g.quadraticCurveTo(x-s*.9,y+s*1.4,x,y+s*2.1);g.quadraticCurveTo(x+s*.9,y+s*1.4,x+s*.5,y);g.closePath();g.fill();ell(g,x,y,s*.5,s*.14,shade(col,.3),0);return;}
    const n=tipo==="rosa"?7:tipo==="giro"?16:9;for(let i=0;i<n;i++){const a=i/n*TAU;ell(g,x+Math.cos(a)*s*.62,y+Math.sin(a)*s*.62,s*(tipo==="rosa"?.55:.46),s*(tipo==="giro"?.2:.22),shade(col,tipo==="rosa"?(i%2?.1:-.08):0),shade(col,-.12),a);}
    bola(g,x,y,s*(tipo==="giro"?.62:.36),cen||"#ffd23a",shade(cen||"#ffd23a",-.3),false);};
  const tipo=["mar","tul","giro","mar","mar","lav","rosa","cop"][v],cols=v===4?[c1,"#ff8aa8","#ffd23a","#9a7bff","#fff"]:[c1],n=({0:5,1:4,2:1,3:3,4:7,5:5,6:3,7:3})[v];
  for(let i=0;i<n;i++){const x=cx+(i-(n-1)/2)*h*(n>1?.22:0)+(r()-.5)*h*.06,hh=h*(.55+r()*.4)*(v===2?1.1:1),col=cols[i%cols.length];
    g.strokeStyle=c3;g.lineWidth=Math.max(2,h*.03);g.lineCap="round";g.beginPath();g.moveTo(x,by);g.quadraticCurveTo(x+(r()-.5)*h*.1,by-hh*.5,x,by-hh);g.stroke();hoja(g,x,by-hh*.25,h*.2,-.6,h*.05,c3,shade(c3,.15));hoja(g,x,by-hh*.4,h*.18,Math.PI+.6,h*.05,c3,shade(c3,.15));
    flor(x,by-hh,h*(v===2?.2:.12),tipo,col,v===2?"#6a3a1a":(v===0?"#ffd23a":c2));}});

fam("pasto",[["Pasto corto",2.0],["Pasto alto",1.5],["Pasto con flores",1.7],["Pasto seco",1.6],["Trigo",1.5],["Juncos",1.1]],(g,cx,by,h,P,r)=>{
  const v=P.v|0,c1=P.c1,c2=P.c2,c3=P.c3,n=v===5?7:v===0?22:16,w=h*(v===0?1.0:v===5?.5:.7);
  for(let i=0;i<n;i++){const x=cx-w+i*2*w/(n-1)+(r()-.5)*h*.05,l=h*(v===0?.45+r()*.4:.6+r()*.4),a=(r()-.5)*.5,col=v===3?shade("#b79a4a",(r()-.5)*.2):shade(c1,(r()-.5)*.3);
    g.strokeStyle=col;g.lineWidth=Math.max(2,h*(v===5?.035:.045));g.lineCap="round";g.beginPath();g.moveTo(x,by);g.quadraticCurveTo(x+a*l*.4,by-l*.55,x+a*l,by-l);g.stroke();
    if(v===4){g.fillStyle=c3;for(let k=0;k<5;k++){g.save();g.translate(x+a*l,by-l+k*h*.05);g.rotate(a);g.beginPath();g.ellipse(k%2?h*.03:-h*.03,0,h*.025,h*.05,0,0,TAU);g.fill();g.restore();}}
    if(v===5){g.strokeStyle=c3;g.lineWidth=h*.07;g.beginPath();g.moveTo(x+a*l,by-l);g.lineTo(x+a*l,by-l-h*.18);g.stroke();}
    if(v===2&&i%4===0)bola(g,x+a*l,by-l,h*.05,c2,shade(c2,-.15),false);}});

fam("nube",[["Nube cúmulo",2.0],["Nube alargada",2.8],["Nube de tormenta",2.0],["Nubecita",1.6],["Nube de atardecer",2.1],["Niebla",3.2]],(g,cx,by,h,P,r)=>{
  const v=P.v|0,c1=P.c1,c2=P.c2,c=by-h/2;
  const masa=(bl,col,col2)=>{for(const [dx,dy,rad] of bl)bola(g,cx+dx*h*(v===1?1.5:1),c+dy*h,rad*h,col,col2,false);};
  if(v===5){for(let i=0;i<5;i++){g.fillStyle=c1;g.globalAlpha=.35+.1*(i%2);rr(g,cx-h*1.4+i*h*.12,c-h*.3+i*h*.15,h*(2.4-i*.1),h*.1,h*.05);g.fill();}g.globalAlpha=1;return;}
  const bl=v===3?[[-.4,.1,.26],[0,-.05,.36],[.4,.08,.24]]:v===1?[[-.8,.1,.22],[-.4,-.05,.3],[0,-.1,.34],[.4,-.03,.3],[.8,.1,.22]]:[[-.7,.1,.34],[-.3,-.1,.46],[.2,-.18,.5],[.7,0,.36],[0,.16,.4]];
  masa(bl,shade(c1,.1),v===2?shade(c1,-.35):v===4?"#f6b88a":shade(c1,-.08));
  if(v===4){g.fillStyle="rgba(255,140,90,.3)";g.beginPath();g.ellipse(cx,c+h*.22,h*.9,h*.18,0,0,TAU);g.fill();}
  if(v===2){g.fillStyle="#ffe66a";g.beginPath();g.moveTo(cx+h*.05,c+h*.3);g.lineTo(cx-h*.12,c+h*.7);g.lineTo(cx,c+h*.68);g.lineTo(cx-h*.1,c+h*1.1);g.lineTo(cx+h*.2,c+h*.6);g.lineTo(cx+h*.08,c+h*.62);g.closePath();g.fill();g.strokeStyle="rgba(255,255,200,.5)";g.lineWidth=3;g.stroke();}});

fam("cielo",[["Sol",1],["Luna llena",1],["Luna creciente",1],["Estrellas",1.4],["Arcoíris",2.0],["Aurora",2.4],["Rayo",.5],["Estrella fugaz",1.6]],(g,cx,by,h,P,r)=>{
  const v=P.v|0,c1=P.c1,c2=P.c2,c=by-h/2;
  if(v===0){g.strokeStyle=c2;g.lineCap="round";g.lineWidth=h*.06;for(let i=0;i<14;i++){const a=i/14*TAU;g.beginPath();g.moveTo(cx+Math.cos(a)*h*.38,c+Math.sin(a)*h*.38);g.lineTo(cx+Math.cos(a)*h*(i%2?.5:.62),c+Math.sin(a)*h*(i%2?.5:.62));g.stroke();}const q=g.createRadialGradient(cx,c,h*.1,cx,c,h*.9);q.addColorStop(0,"rgba(255,240,170,.5)");q.addColorStop(1,"rgba(255,240,170,0)");g.fillStyle=q;g.beginPath();g.arc(cx,c,h*.9,0,TAU);g.fill();bola(g,cx,c,h*.34,shade(c1,.25),c1,false);return;}
  if(v===1||v===2){const q=g.createRadialGradient(cx,c,h*.2,cx,c,h*.8);q.addColorStop(0,"rgba(210,225,255,.4)");q.addColorStop(1,"rgba(210,225,255,0)");g.fillStyle=q;g.beginPath();g.arc(cx,c,h*.8,0,TAU);g.fill();bola(g,cx,c,h*.4,shade(c1,.2),c1,false);
    if(v===1){g.fillStyle="rgba(120,130,150,.35)";for(const [dx,dy,s] of[[-.12,-.08,.09],[.14,.1,.07],[-.05,.18,.05]]){g.beginPath();g.arc(cx+dx*h,c+dy*h,s*h,0,TAU);g.fill();}}
    else{g.save();g.globalCompositeOperation="destination-out";g.beginPath();g.arc(cx+h*.18,c-h*.05,h*.36,0,TAU);g.fill();g.restore();}return;}
  if(v===3){for(let i=0;i<9;i++){const x=cx+(r()-.5)*h*2.4,y=c+(r()-.5)*h*.9,s=h*(.05+r()*.09);g.fillStyle=i%3?c1:c2;g.beginPath();for(let k=0;k<10;k++){const a=k*TAU/10-Math.PI/2,d=k%2?s*.42:s;g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);}g.closePath();g.fill();}return;}
  if(v===4){const cols=["#ff5a5a","#ffa24a","#ffe14a","#5acb6a","#4aa8ff","#7a6aff"];g.lineWidth=h*.08;for(let i=0;i<6;i++){g.strokeStyle=cols[i];g.globalAlpha=.85;g.beginPath();g.arc(cx,by,h*(1-i*.085)*1.1,Math.PI,0);g.stroke();}g.globalAlpha=1;return;}
  if(v===5){for(let k=0;k<4;k++){const q=lg(g,0,c-h*.5,0,c+h*.6,k%2?c1:c2,"rgba(0,0,0,0)");g.globalAlpha=.4;g.fillStyle=q;g.beginPath();g.moveTo(cx-h*1.2,c+h*.6);for(let i=0;i<=24;i++)g.lineTo(cx-h*1.2+i*h*.1,c-h*(.1+.25*Math.sin(i*.5+k*1.3)+k*.08));g.lineTo(cx+h*1.2,c+h*.6);g.closePath();g.fill();}g.globalAlpha=1;return;}
  if(v===6){g.fillStyle=c1;g.beginPath();g.moveTo(cx+h*.2,by-h);g.lineTo(cx-h*.2,c+h*.05);g.lineTo(cx+h*.02,c+h*.05);g.lineTo(cx-h*.25,by);g.lineTo(cx+h*.24,c-h*.12);g.lineTo(cx,c-h*.12);g.closePath();g.fill();g.strokeStyle=c2;g.lineWidth=2;g.stroke();return;}
  g.strokeStyle=c2;g.lineCap="round";for(let i=0;i<20;i++){g.globalAlpha=i/20;g.lineWidth=h*.05*(i/20);g.beginPath();g.moveTo(cx-h*.8+i*h*.06,c-h*.35+i*h*.04);g.lineTo(cx-h*.8+(i+1)*h*.06,c-h*.35+(i+1)*h*.04);g.stroke();}g.globalAlpha=1;bola(g,cx+h*.45,c+h*.05,h*.07,c1,c2,false);});

fam("casa",[["Casita",1.4],["Cabaña de troncos",1.5],["Castillo",1.5],["Torre",.6],["Granero",1.5],["Molino",.9],["Casa de campo",1.6],["Faro",.45],["Iglesia",.9]],(g,cx,by,h,P,r)=>{
  const v=P.v|0,c1=P.c1,c2=P.c2,c3=P.c3;sombra(g,cx,by,h*.8);
  const techo=(x,y,w,hh,col)=>{g.fillStyle=lg(g,x-w,y,x+w,y,shade(col,.15),shade(col,-.2));g.beginPath();g.moveTo(x-w,y);g.lineTo(x,y-hh);g.lineTo(x+w,y);g.closePath();g.fill();g.strokeStyle="rgba(0,0,0,.2)";g.lineWidth=2;g.stroke();};
  const pared=(x,y,w,hh,col)=>{g.fillStyle=lg(g,x,y-hh,x+w,y,shade(col,.14),shade(col,-.12));g.fillRect(x,y-hh,w,hh);g.strokeStyle="rgba(0,0,0,.14)";g.lineWidth=1.5;g.strokeRect(x,y-hh,w,hh);};
  const ven=(x,y,w,hh)=>{g.fillStyle="#cfe8ff";rr(g,x,y,w,hh,w*.12);g.fill();g.strokeStyle=shade(c3,-.2);g.lineWidth=Math.max(2,w*.1);g.stroke();g.beginPath();g.moveTo(x+w/2,y);g.lineTo(x+w/2,y+hh);g.moveTo(x,y+hh/2);g.lineTo(x+w,y+hh/2);g.stroke();};
  const puerta=(x,y,w,hh)=>{g.fillStyle=shade(c3,-.1);rr(g,x,y-hh,w,hh,w*.3);g.fill();circ(g,x+w*.78,y-hh*.48,w*.07,"#ffd23a");};
  if(v===0||v===6){const w=h*(v===6?.85:.6);pared(cx-w,by,w*2,h*.5,c1);techo(cx,by-h*.5,w*1.15,h*.5,c2);ven(cx-w*.7,by-h*.38,h*.17,h*.17);ven(cx+w*.35,by-h*.38,h*.17,h*.17);puerta(cx-h*.07,by,h*.14,h*.3);g.fillStyle=shade(c2,-.3);g.fillRect(cx+w*.5,by-h*.95,h*.1,h*.32);if(v===6){g.fillStyle=shade(c1,-.1);g.fillRect(cx+w,by-h*.3,h*.35,h*.3);techo(cx+w+h*.17,by-h*.3,h*.25,h*.2,c2);}return;}
  if(v===1){const w=h*.75;for(let i=0;i<7;i++){g.fillStyle=shade(c1,(i%2?-.12:.08));rr(g,cx-w,by-(i+1)*h*.075,w*2,h*.075,h*.03);g.fill();}techo(cx,by-h*.52,w*1.15,h*.42,c2);ven(cx+w*.3,by-h*.4,h*.16,h*.16);puerta(cx-w*.5,by,h*.15,h*.3);g.fillStyle="#6a6a6a";g.fillRect(cx+w*.55,by-h*.95,h*.09,h*.3);return;}
  if(v===2){const w=h*.8;pared(cx-w,by,w*2,h*.55,c1);for(const x of[-w-h*.05,w-h*.2]){pared(x,by,h*.25,h*.85,shade(c1,-.05));techo(x+h*.125,by-h*.85,h*.18,h*.28,c2);}g.fillStyle=shade(c1,-.1);for(let i=0;i<7;i++)g.fillRect(cx-w+i*w*2/7+h*.03,by-h*.62,w*2/7*.55,h*.08);pared(cx-h*.2,by,h*.4,h*.7,shade(c1,-.12));techo(cx,by-h*.7,h*.26,h*.3,c2);puerta(cx-h*.09,by,h*.18,h*.28);return;}
  if(v===3||v===7){const w=h*(v===7?.2:.24);g.fillStyle=lg(g,cx-w,0,cx+w,0,shade(c1,.15),shade(c1,-.2));g.beginPath();g.moveTo(cx-w*(v===7?1.25:1),by);g.lineTo(cx-w*.7,by-h*.78);g.lineTo(cx+w*.7,by-h*.78);g.lineTo(cx+w*(v===7?1.25:1),by);g.closePath();g.fill();if(v===7){g.fillStyle=c2;for(let i=0;i<4;i++){g.beginPath();g.moveTo(cx-w*(1.2-i*.14),by-h*(.1+i*.2));g.lineTo(cx+w*(1.2-i*.14),by-h*(.1+i*.2));g.lineTo(cx+w*(1.1-i*.14),by-h*(.2+i*.2));g.lineTo(cx-w*(1.1-i*.14),by-h*(.2+i*.2));g.closePath();if(i%2)g.fill();}g.fillStyle="#fff3a8";g.fillRect(cx-w*.5,by-h*.88,w,h*.1);techo(cx,by-h*.88,w*.85,h*.12,c3);}else{ven(cx-h*.05,by-h*.55,h*.1,h*.12);puerta(cx-h*.06,by,h*.12,h*.2);techo(cx,by-h*.78,w*1.1,h*.22,c2);}return;}
  if(v===4){const w=h*.8;pared(cx-w,by,w*2,h*.55,c1);g.fillStyle=lg(g,cx-w,by-h*.95,cx+w,by-h*.5,shade(c2,.1),shade(c2,-.25));g.beginPath();g.moveTo(cx-w*1.08,by-h*.5);g.quadraticCurveTo(cx-w*.9,by-h*.95,cx,by-h*.98);g.quadraticCurveTo(cx+w*.9,by-h*.95,cx+w*1.08,by-h*.5);g.closePath();g.fill();g.strokeStyle="#fff";g.lineWidth=h*.03;g.strokeRect(cx-h*.2,by-h*.5,h*.4,h*.5);g.beginPath();g.moveTo(cx-h*.2,by-h*.5);g.lineTo(cx+h*.2,by);g.moveTo(cx+h*.2,by-h*.5);g.lineTo(cx-h*.2,by);g.stroke();return;}
  if(v===5){const w=h*.3;g.fillStyle=lg(g,cx-w,0,cx+w,0,shade(c1,.15),shade(c1,-.2));g.beginPath();g.moveTo(cx-w*1.2,by);g.lineTo(cx-w*.6,by-h*.65);g.lineTo(cx+w*.6,by-h*.65);g.lineTo(cx+w*1.2,by);g.closePath();g.fill();techo(cx,by-h*.65,w*.8,h*.18,c2);puerta(cx-h*.07,by,h*.14,h*.22);g.save();g.translate(cx,by-h*.66);g.strokeStyle=c3;g.lineWidth=h*.035;g.lineCap="round";for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(0,0);g.lineTo(h*.5,0);g.stroke();g.fillStyle="#f2e6c4";g.fillRect(h*.1,-h*.07,h*.34,h*.14);}g.restore();circ(g,cx,by-h*.66,h*.04,"#555");return;}
  {const w=h*.35;pared(cx-w,by,w*2,h*.5,c1);techo(cx,by-h*.5,w*1.1,h*.3,c2);pared(cx-w*.45,by-h*.5,w*.9,h*.45,shade(c1,.05));techo(cx,by-h*.95,w*.55,h*.5,c2);g.strokeStyle="#fff";g.lineWidth=h*.025;g.beginPath();g.moveTo(cx,by-h*.95-h*.5);g.lineTo(cx,by-h*1.18-h*.04);g.moveTo(cx-h*.06,by-h*1.1-h*.28);g.lineTo(cx+h*.06,by-h*1.1-h*.28);g.stroke();puerta(cx-h*.08,by,h*.16,h*.26);}});

fam("objeto",[["Farol",.4],["Fogata",1.0],["Barril",.8],["Banco",1.8],["Caja de madera",1.0],["Letrero",.8],["Balde",.9],["Cofre del tesoro",1.2],["Linterna",.5]],(g,cx,by,h,P,r)=>{
  const v=P.v|0,c1=P.c1,c2=P.c2,c3=P.c3;sombra(g,cx,by,h*.7);
  if(v===0||v===8){const w=h*.12;g.fillStyle=c3;rr(g,cx-w*.4,by-h*(v===8?.2:.9),w*.8,h*(v===8?.2:.9),w*.2);g.fill();const y=by-h*(v===8?.55:1.02);const q=g.createRadialGradient(cx,y,0,cx,y,h*.4);q.addColorStop(0,"rgba(255,230,140,.55)");q.addColorStop(1,"rgba(255,230,140,0)");g.fillStyle=q;g.beginPath();g.arc(cx,y,h*.4,0,TAU);g.fill();g.fillStyle=c1;rr(g,cx-w,y-h*.12,w*2,h*.24,w*.3);g.fill();g.fillStyle="#fff2b0";rr(g,cx-w*.65,y-h*.08,w*1.3,h*.17,w*.2);g.fill();g.fillStyle=c3;g.beginPath();g.moveTo(cx-w*1.2,y-h*.12);g.lineTo(cx,y-h*.24);g.lineTo(cx+w*1.2,y-h*.12);g.closePath();g.fill();return;}
  if(v===1){g.fillStyle="#6a6a72";for(let i=0;i<8;i++){const a=i/8*TAU;bola(g,cx+Math.cos(a)*h*.6,by-h*.08+Math.sin(a)*h*.12,h*.1,"#9a9aa6","#5a5a64",false);}g.strokeStyle=c3;g.lineWidth=h*.1;g.lineCap="round";g.beginPath();g.moveTo(cx-h*.5,by-h*.08);g.lineTo(cx+h*.5,by-h*.2);g.moveTo(cx-h*.5,by-h*.2);g.lineTo(cx+h*.5,by-h*.08);g.stroke();const q=g.createRadialGradient(cx,by-h*.4,0,cx,by-h*.4,h*.9);q.addColorStop(0,"rgba(255,170,60,.4)");q.addColorStop(1,"rgba(255,170,60,0)");g.fillStyle=q;g.beginPath();g.arc(cx,by-h*.4,h*.9,0,TAU);g.fill();
    for(const [dx,s,col] of[[-.18,.7,c1],[0,1,c2],[.18,.62,c1]]){g.fillStyle=col;g.beginPath();g.moveTo(cx+dx*h-h*.14*s,by-h*.15);g.quadraticCurveTo(cx+dx*h-h*.16*s,by-h*.55*s,cx+dx*h,by-h*.95*s);g.quadraticCurveTo(cx+dx*h+h*.16*s,by-h*.5*s,cx+dx*h+h*.14*s,by-h*.15);g.fill();}return;}
  if(v===2||v===6){const w=h*.42,top=v===6?.1:0;g.fillStyle=lg(g,cx-w,0,cx+w,0,shade(c1,.16),shade(c1,-.25));g.beginPath();g.moveTo(cx-w*(1-top),by);g.quadraticCurveTo(cx-w*1.25,by-h*.5,cx-w,by-h);g.lineTo(cx+w,by-h);g.quadraticCurveTo(cx+w*1.25,by-h*.5,cx+w*(1-top),by);g.closePath();g.fill();g.strokeStyle=c3;g.lineWidth=h*.05;for(const y of[.2,.5,.8]){g.beginPath();g.moveTo(cx-w*1.1,by-h*y);g.quadraticCurveTo(cx,by-h*y+h*.07,cx+w*1.1,by-h*y);g.stroke();}elip(g,cx,by-h,w,h*.1,shade(c1,.3),shade(c1,-.1));if(v===6){g.strokeStyle=c3;g.lineWidth=3;g.beginPath();g.arc(cx,by-h,w*.9,Math.PI,0);g.stroke();}return;}
  if(v===3){const w=h*.9;g.fillStyle=lg(g,0,by-h*.55,0,by-h*.4,shade(c1,.2),c1);rr(g,cx-w,by-h*.55,w*2,h*.14,h*.03);g.fill();g.fillStyle=shade(c1,-.1);rr(g,cx-w,by-h*.38,w*2,h*.1,h*.02);g.fill();g.fillStyle=c3;for(const s of[-1,1])g.fillRect(cx+s*w*.7-h*.05,by-h*.38,h*.1,h*.38);return;}
  if(v===4){const w=h*.5;g.fillStyle=lg(g,cx-w,by-h,cx+w,by,shade(c1,.15),shade(c1,-.2));g.fillRect(cx-w,by-h*.9,w*2,h*.9);g.strokeStyle=shade(c1,-.4);g.lineWidth=h*.04;g.strokeRect(cx-w,by-h*.9,w*2,h*.9);g.beginPath();g.moveTo(cx-w,by-h*.9);g.lineTo(cx+w,by);g.moveTo(cx+w,by-h*.9);g.lineTo(cx-w,by);g.stroke();return;}
  if(v===5){g.fillStyle=c3;g.fillRect(cx-h*.04,by-h*.9,h*.08,h*.9);g.fillStyle=lg(g,cx-h*.4,0,cx+h*.4,0,shade(c1,.15),shade(c1,-.1));rr(g,cx-h*.42,by-h,h*.84,h*.45,h*.05);g.fill();g.strokeStyle=shade(c1,-.35);g.lineWidth=h*.025;g.stroke();g.fillStyle=shade(c1,-.5);g.fillRect(cx-h*.3,by-h*.9,h*.6,h*.04);g.fillRect(cx-h*.3,by-h*.8,h*.45,h*.04);g.fillRect(cx-h*.3,by-h*.7,h*.52,h*.04);return;}
  {const w=h*.6;g.fillStyle=lg(g,0,by-h*.6,0,by,shade(c1,.1),shade(c1,-.2));rr(g,cx-w,by-h*.6,w*2,h*.6,h*.05);g.fill();g.fillStyle=lg(g,0,by-h*.9,0,by-h*.55,shade(c1,.25),shade(c1,.0));g.beginPath();g.moveTo(cx-w,by-h*.6);g.quadraticCurveTo(cx,by-h*1.25,cx+w,by-h*.6);g.closePath();g.fill();g.fillStyle=c2;g.fillRect(cx-w,by-h*.62,w*2,h*.08);g.fillRect(cx-h*.07,by-h*.72,h*.14,h*.3);}});

/* ---------- catálogo: nombre, categoría, familia, forma y colores de fábrica ---------- */
const PAL={
 arbol:[["#3f9a55","#7ad28a","#7a4f2c"],["#2f7a4a","#58b86a","#6b4423"],["#2c6a4a","#4a9a68","#5a3a22"],["#4aa85a","#8ad07a","#8a6a3a"],["#6ab04a","#a8d870","#6b4a2a"],["#5a9a3a","#9ac860","#8a6a4a"],["#e8789a","#ffc2d6","#6b4a3a"],["#8a6a4a","#a8845a","#6b4a2a"],["#3f9a55","#7ad28a","#7a4f2c"],["#d8782a","#f2b04a","#6b4423"]],
 roca:[["#8d96a3","#c5ccd6","#5a8a4a"],["#7e8794","#b8c0cc","#5a8a4a"],["#8d96a3","#c5ccd6","#5a8a4a"],["#9aa1ac","#cfd5de","#5a8a4a"],["#8d96a3","#c5ccd6","#5aa04a"],["#8a8f99","#bfc5cf","#5a8a4a"],["#9b8f82","#d2c8bb","#5a8a4a"],["#a0a6b0","#d2d7df","#5a8a4a"]],
 tronco:[["#8a5a2f","#c8a06a","#4a7a3a"],["#8a5a2f","#d8b27a","#4a7a3a"],["#7a4f2c","#c8a06a","#4a7a3a"],["#7a4f2c","#c8a06a","#4a7a3a"],["#f1efe6","#d8b27a","#4a7a3a"],["#7a4f2c","#c8a06a","#5aa04a"]],
 arbusto:[["#3f9a55","#7ad28a","#7a4f2c"],["#3f9a55","#7ad28a","#7a4f2c"],["#3f9a55","#fff0f4","#7a4f2c"],["#5a8a3a","#8ac060","#7a4f2c"],["#a8845a","#c8a870","#8a6a3a"],["#3f9a55","#7ad28a","#7a4f2c"],["#4aa860","#8ad07a","#7a4f2c"],["#5aaa5a","#98d888","#7a4f2c"]],
 flores:[["#ffffff","#ffd23a","#3f9a55"],["#ff5a7a","#ffd23a","#3f9a55"],["#ffc61a","#ffd23a","#3f9a55"],["#c58bff","#ffd23a","#3f9a55"],["#ff8aa8","#ffd23a","#3f9a55"],["#9a7bff","#ffd23a","#3f9a55"],["#e8284a","#ffd23a","#3f9a55"],["#d81a3a","#ffd23a","#3f9a55"]],
 pasto:[["#58b86a","#ffd23a","#3f9a55"],["#4aa85a","#ffd23a","#3f9a55"],["#58b86a","#ff8aa8","#3f9a55"],["#b79a4a","#ffd23a","#8a6a3a"],["#e0c060","#ffd23a","#c8a040"],["#5aa05a","#ffd23a","#6a4a2a"]],
 nube:[["#ffffff","#dfeaf5","#ffffff"],["#ffffff","#dfeaf5","#ffffff"],["#8a93a6","#5a6378","#ffffff"],["#ffffff","#dfeaf5","#ffffff"],["#ffe6d0","#ffc0a0","#ffffff"],["#ffffff","#dfeaf5","#ffffff"]],
 cielo:[["#ffd54a","#ffe9a0","#ffffff"],["#f4f1e0","#c8c4b0","#ffffff"],["#f4f1e0","#c8c4b0","#ffffff"],["#ffe9a0","#ffffff","#ffffff"],["#ff5a5a","#ffffff","#ffffff"],["#5affb0","#7a8aff","#ffffff"],["#ffe14a","#fff6b0","#ffffff"],["#ffe9a0","#ffffff","#ffffff"]],
 casa:[["#e9d2a8","#c2503c","#8a5a2f"],["#a8724a","#8a4a30","#6a3a22"],["#b8b2a6","#b04a3a","#6a4a30"],["#c8c0b0","#8a4a4a","#6a4a30"],["#c2503c","#8a8f99","#6a4a30"],["#e8dcc0","#8a5a3a","#6a4a30"],["#f0e0b8","#8a4a3a","#6a4a30"],["#f4f0ea","#c8483c","#555a66"],["#d8d2c4","#7a5a4a","#6a4a30"]],
 objeto:[["#ffd54a","#fff2b0","#4a4a52"],["#ff8a2a","#ffd23a","#6a4a2a"],["#8a5a2f","#c8a06a","#4a4a52"],["#8a5a2f","#c8a06a","#4a4a52"],["#a8723a","#c8a06a","#4a4a52"],["#c8a06a","#8a5a2f","#6a4a2a"],["#9aa0aa","#c8ccd4","#6a4a2a"],["#a8723a","#ffcf3f","#6a4a2a"],["#ffd54a","#fff2b0","#4a4a52"]]
};
/* [familia, categoría nueva, alto base, ancla, movimiento por defecto, ¿se ofrece cada forma como elemento propio?] */
const CATS_FAM={arbol:["arboles",300,"b","mecer"],roca:["rocas",150,"b",""],tronco:["troncos",110,"b",""],arbusto:["arbustos",140,"b","mecer"],flores:["flores",120,"b","mecer"],pasto:["pasto",100,"b","mecer"],nube:["nubes",120,"c","flotar"],cielo:["cielos",150,"c",""],casa:["casas",230,"b",""],objeto:["objetos",110,"b",""]};
const NUEVOS=[];
for(const [f,[cat,h,anc,mov]] of Object.entries(CATS_FAM)){FAM[f].formas.forEach(([n,a],v)=>{const pal=PAL[f][v]||PAL[f][0];
  NUEVOS.push({id:"e_"+f+"_"+v,n,cat,h:f==="arbol"&&(v===2||v===3)?h*1.25:f==="casa"&&(v===3||v===7)?h*1.4:h,a,anc,mov:f==="nube"?"flotar":(v===5&&f==="roca"?"":mov),fam:f,v,pal:{c1:pal[0],c2:pal[1],c3:pal[2],tex:.35,v},
    draw:(g,cx,by,h2,r,p)=>FAM[f].dibuja(g,cx,by,h2,Object.assign({},p&&p.pal||{c1:pal[0],c2:pal[1],c3:pal[2],tex:.35,v}),r)});});}

/* los elementos de siempre pasan a las categorías nuevas */
const MAPA={arbol:"arboles",pino:"arboles",araucaria:"arboles",palmera:"arboles",helecho:"arbustos",arbusto:"arbustos",flores:"flores",copihue:"flores",cactus:"arbustos",hongo:"objetos",pasto:"pasto",tronco:"troncos",nube:"nubes",sol:"cielos",luna:"cielos",estrella:"cielos",arcoiris:"cielos",pajaros:"cielos"};
for(const s of A.SP){if(MAPA[s.id])s.cat=MAPA[s.id];else if(s.cat==="construcciones")s.cat="casas";else if(s.cat==="plantas")s.cat="arbustos";}
A.SP.push(...NUEVOS);
A.CATS.length=0;
for(const c of [["arboles","🌳","Árboles"],["rocas","🪨","Rocas"],["troncos","🪵","Troncos"],["arbustos","🌿","Arbustos"],["flores","🌸","Flores"],["pasto","🌾","Pasto"],["nubes","☁️","Nubes"],["cielos","🌈","Cielos"],["casas","🏠","Casas"],["prehistoria","🥚","Prehistoria"],["objetos","🧭","Objetos"]])A.CATS.push(c);

/* un elemento con la paleta propia de su ítem (colores, forma y textura editados) */
let _n=0;
function paraItem(base,pal){
  if(!base||!base.fam||!pal)return base;
  const full=Object.assign({},base.pal,pal),F=FAM[base.fam],v=full.v|0,forma=F.formas[v]||F.formas[0];
  const key=base.id+"#"+JSON.stringify(full);let sp=paraItem._c.get(key);if(sp)return sp;
  sp=Object.assign({},base,{id:base.id+"#"+(++_n),a:forma[1],draw:(g,cx,by,h,r)=>F.dibuja(g,cx,by,h,full,r)});paraItem._c.set(key,sp);if(paraItem._c.size>200)paraItem._c.delete(paraItem._c.keys().next().value);return sp;
}
paraItem._c=new Map();
/* ---------- fondo editable: se arma por capas (cielo, montañas, colinas, árboles, suelo) con los mismos dibujantes de los fondos listos ---------- */
const FB={hora:"",c1:"#6ec3ee",c2:"#bfe6f7",c3:"#f4f7dc",astro:"sol",sol:"#ffe27a",sx:360,sy:140,est:0,nub:6,ccol:"#ffffffd9",monte:"#9db8c9",nieve:1,niebla:0,col1:"#9bd37a",col2:"#7ac85d",arb:9,tipoArb:"arbol",arc1:"#3f9a55",arc2:"#58b86a",suelo:"#6fc15a",suelo2:"#54a644",det:"grass",camino:"#d8c58a",semilla:1};
const HORAS={
 "":{c1:"#6ec3ee",c2:"#bfe6f7",c3:"#f4f7dc",astro:"sol",sol:"#ffe27a",sy:140,est:0,nub:6,ccol:"#ffffffd9",monte:"#9db8c9",col1:"#9bd37a",col2:"#7ac85d",arc1:"#3f9a55",arc2:"#58b86a",suelo:"#6fc15a",suelo2:"#54a644",camino:"#d8c58a"},
 tarde:{c1:"#5a5aa8",c2:"#ff9a6a",c3:"#ffd9a0",astro:"sol",sol:"#ff8a3a",sy:330,est:0,nub:5,ccol:"#ffc8a0cc",monte:"#8a6a9a",col1:"#a8a860",col2:"#8a9a4a",arc1:"#4a7a3a",arc2:"#6a9a48",suelo:"#8aa84a",suelo2:"#6a8a3a",camino:"#d8a870"},
 noche:{c1:"#0b1030",c2:"#1c2a5a",c3:"#3a4a80",astro:"luna",sol:"#f4f1e0",sy:130,est:160,nub:3,ccol:"#8a96c8aa",monte:"#2a3560",col1:"#1f3a3a",col2:"#19302f",arc1:"#14301f",arc2:"#1d4a2c",suelo:"#1d3a33",suelo2:"#14291f",camino:"#3a4a50"}
};
const hs=t=>{let h=5381;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return (h>>>0).toString(36);};
const FC=new Map();
function fondoDe(pIn){
  const p=Object.assign({},FB,pIn||{}),key=JSON.stringify(p);let bg=FC.get(key);if(bg)return bg;
  const L=[{k:"sky",pf:0,c:[p.c1,p.c2,p.c3],stars:p.est|0,clouds:p.nub|0,cc:p.ccol}];
  if(p.astro==="sol")L[0].sun={x:+p.sx,y:+p.sy,r:46,col:p.sol};else if(p.astro==="luna")L[0].moon={x:+p.sx,y:+p.sy,r:40};
  if(p.monte)L.push({k:"mount",pf:.08,y:470,amp:100,col:p.monte,seed:p.semilla|0||1,snow:p.nieve?1:0});
  if(p.niebla)L.push({k:"fog",pf:.1,y:490,h:70,col:"rgba(255,255,255,.35)"});
  L.push({k:"hills",pf:.2,y:515,amp:40,col:p.col1,seed:2});
  if((p.arb|0)>0)L.push({k:"trees",pf:.36,y:540,n:p.arb|0,size:170,type:p.tipoArb,pal:[p.arc1,p.arc2],seed:3});
  L.push({k:"hills",pf:.6,y:565,amp:24,col:p.col2,seed:4});
  L.push({k:"ground",pf:1,y:590,col:p.suelo,col2:p.suelo2,detail:p.det==="none"?"":p.det,path:p.camino||undefined});
  bg={id:"p:"+hs(key),n:"Fondo editable",tema:"dia",L};FC.set(key,bg);if(FC.size>60)FC.delete(FC.keys().next().value);return bg;
}
function aplicarHora(p,h){Object.assign(p,HORAS[h||""]||HORAS[""]);p.hora=h||"";return p;}
window.Elementos={FAM,paraItem,NUEVOS,FB,HORAS,fondoDe,aplicarHora};
})();

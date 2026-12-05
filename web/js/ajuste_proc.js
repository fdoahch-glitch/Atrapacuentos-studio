/* Atrapacuentos Studio · «Ajustar el procedural a tu imagen» (opción B).
   Toma una imagen y su esqueleto (el de «Personaje 2D con malla», ya corregido por la persona) y calcula los parámetros del personaje
   procedural: especie, proporciones (patas, grosor, cola), colores y patrón. El resultado es un personaje que se edita con los mismos
   deslizadores y que también existe en 3D. No usa IA ni internet: es medición de la silueta y de los colores. */
(function(){
"use strict";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hex=(r,g,b)=>"#"+[r,g,b].map(v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,"0")).join("");
const lum=(r,g,b)=>.299*r+.587*g+.114*b;
const sat=(r,g,b)=>{const m=Math.max(r,g,b),n=Math.min(r,g,b);return m?(m-n)/m:0;};
/* colores dominantes: se agrupan los píxeles opacos en cubos de 5 bits y se unen los parecidos */
function colores(img,a){
  const w=img.width,h=img.height,d=img.getContext("2d").getImageData(0,0,w,h).data,cub=new Map(),paso=Math.max(1,Math.floor(Math.sqrt(w*h/60000)));
  let tot=0;
  for(let y=a.box.y;y<a.box.y+a.box.h;y+=paso)for(let x=a.box.x;x<a.box.x+a.box.w;x+=paso){const i=(y*w+x)*4;if(d[i+3]<200)continue;
    const r=d[i],g=d[i+1],b=d[i+2];if(lum(r,g,b)<45)continue; /* se ignoran los contornos oscuros */
    const k=(r>>4)<<8|(g>>4)<<4|(b>>4);let c=cub.get(k);if(!c){c={n:0,r:0,g:0,b:0};cub.set(k,c);}c.n++;c.r+=r;c.g+=g;c.b+=b;tot++;}
  let L=[...cub.values()].map(c=>({n:c.n,r:c.r/c.n,g:c.g/c.n,b:c.b/c.n})).sort((p,q)=>q.n-p.n);
  const out=[];for(const c of L){const m=out.find(o=>Math.hypot(o.r-c.r,o.g-c.g,o.b-c.b)<46);if(m){const t=m.n+c.n;m.r=(m.r*m.n+c.r*c.n)/t;m.g=(m.g*m.n+c.g*c.n)/t;m.b=(m.b*m.n+c.b*c.n)/t;m.n=t;}else out.push({...c});}
  out.sort((p,q)=>q.n-p.n);return {lista:out.slice(0,6),tot};
}
/* ¿hay franjas verticales? se cuentan los cambios entre el color principal y el de las franjas a lo largo del lomo */
function franjas(img,a,c1,c3){
  const w=img.width,d=img.getContext("2d").getImageData(0,0,w,img.height).data,y=Math.round(a.box.y+a.box.h*.45);let cambios=0,ant=0;
  const cerca=(i,c)=>Math.hypot(d[i]-c.r,d[i+1]-c.g,d[i+2]-c.b)<60;
  for(let x=a.box.x;x<a.box.x+a.box.w;x++){const i=(y*w+x)*4;if(d[i+3]<200)continue;const s=cerca(i,c3)?2:cerca(i,c1)?1:0;if(s&&ant&&s!==ant)cambios++;if(s)ant=s;}
  return cambios;
}
function pt(J,id){return J.find(j=>j.id===id);}
/* S: estado del panel de malla {img,a,juntas,dir,tipo}. Devuelve {tipo,pal,notas,medidas} */
function desdeMalla(S){
  const J=S.juntas,a=S.a,dir=S.dir||1,tipo=S.tipo||"cuadrupedo",notas=[];
  const pel=pt(J,"pelvis"),tor=pt(J,"torax"),cab=pt(J,"cabeza"),c3=pt(J,"cola3"),pie=pt(J,"tc_pie")||J.find(j=>/_pie$/.test(j.id)),cad=pt(J,"tc_cad")||J.find(j=>/_cad$/.test(j.id));
  if(!pel||!tor||!cab)throw new Error("Falta el esqueleto: primero sube la imagen y deja los puntos bien puestos.");
  const suelo=a.box.y+a.box.h-1,tronco=Math.max(1,Math.abs(tor.x-pel.x));
  const cuelloV=Math.max(0,tor.y-cab.y)/tronco,cuelloH=Math.max(0,(cab.x-tor.x)*dir)/tronco;
  const cola=c3?Math.abs(c3.x-pel.x)/tronco:1;
  const pata=Math.max(10,suelo-(cad?cad.y:pel.y))/tronco;
  /* grosor del cuerpo: alto de la silueta en la columna entre pelvis y tórax, descontando las patas */
  const cx=Math.round((pel.x+tor.x)/2);let top=a.top[cx]>=0?a.top[cx]:pel.y,bajo=top;
  for(let y=top;y<=suelo;y++){if(a.m[y*a.w+cx])bajo=y;else if(y>top+tronco*.15)break;}
  const grueso=Math.max(.2,(bajo-top)/tronco);
  /* referencias del procedural base: tronco ≈149, patas 122, óvalo del cuerpo 124 de alto, cuello ≈ .39 del tronco de alto */
  const pal={};
  const largoCuello=cuelloV;
  if(largoCuello>.75){pal.esp="sauro";notas.push("Cuello muy largo: especie «cuello largo».");}
  else if(tipo==="cuadrupedo"&&cola>1.1&&pata<.9&&grueso<.55){pal.esp="lagarto";notas.push("Cuerpo bajo y cola larga: se parece a un lagarto.");}
  pal.patas=+clamp(pata*149/122,.6,1.4).toFixed(2);
  pal.grosor=+clamp(Math.max(grueso,.35)*149/124,.7,1.4).toFixed(2);
  pal.cuerpo_largo=1;
  pal.cola=cola<.55?"corta":"larga";
  const cs=colores(S.img,a).lista;
  if(cs.length){
    const c1=cs[0];pal.c1=hex(c1.r,c1.g,c1.b);
    const otros=cs.slice(1);
    const claro=otros.filter(c=>lum(c.r,c.g,c.b)>lum(c1.r,c1.g,c1.b)+25&&sat(c.r,c.g,c.b)<.35).sort((p,q)=>q.n-p.n)[0]||{r:Math.min(255,c1.r+60),g:Math.min(255,c1.g+60),b:Math.min(255,c1.b+60)};
    pal.c2=hex(claro.r,claro.g,claro.b);
    const viv=otros.filter(c=>c!==claro&&sat(c.r,c.g,c.b)>.35&&c.n>cs[0].n*.04).sort((p,q)=>q.n-p.n)[0];
    if(viv){pal.c3=hex(viv.r,viv.g,viv.b);const cam=franjas(S.img,a,c1,viv);pal.patron=cam>=6?"franjas":"manchas";notas.push(cam>=6?"Detecté franjas ("+cam+" cambios de color en el lomo).":"Detecté manchas de otro color.");}
    else{pal.c3=hex(c1.r*.6,c1.g*.6,c1.b*.6);pal.patron="liso";}
  }
  return {tipo,pal,notas,medidas:{tronco:Math.round(tronco),cuelloV:+cuelloV.toFixed(2),cuelloH:+cuelloH.toFixed(2),cola:+cola.toFixed(2),pata:+pata.toFixed(2),grueso:+grueso.toFixed(2)}};
}
/* colores y patrón de una imagen con fondo transparente (sin esqueleto): {c1,c2,c3,patron} */
function paleta(img,box){
  const a={box},out={},cs=colores(img,a).lista;if(!cs.length)return out;
  const c1=cs[0];out.c1=hex(c1.r,c1.g,c1.b);const otros=cs.slice(1);
  const claro=otros.filter(c=>lum(c.r,c.g,c.b)>lum(c1.r,c1.g,c1.b)+25&&sat(c.r,c.g,c.b)<.35).sort((p,q)=>q.n-p.n)[0]||{r:Math.min(255,c1.r+60),g:Math.min(255,c1.g+60),b:Math.min(255,c1.b+60)};
  out.c2=hex(claro.r,claro.g,claro.b);
  const viv=otros.filter(c=>c!==claro&&sat(c.r,c.g,c.b)>.35&&c.n>cs[0].n*.04).sort((p,q)=>q.n-p.n)[0];
  if(viv){out.c3=hex(viv.r,viv.g,viv.b);out.patron=franjas(img,a,c1,viv)>=6?"franjas":"manchas";}else{out.c3=hex(c1.r*.6,c1.g*.6,c1.b*.6);out.patron="liso";}
  return out;
}
window.AjusteProc={desdeMalla,colores,paleta};
})();

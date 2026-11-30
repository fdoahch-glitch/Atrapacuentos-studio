/* Personajes de dibujo por poses (estilo Chitabú): el mismo personaje dibujado desde varios ángulos.
   «Girar» cambia de dibujo (no deforma nada); camina con sus pasos; la boca se abre con el doblaje.
   Hoy: Arackar (20 poses). Si existen los dibujos con boca abierta de perfil (po08…po11, opcionales) se usan al hablar. */
(function(){
const BASE="assets/arackar/w/";
/* cada vista: c=cerrada, a=abierta, m=media, w=pasos al caminar, o=cierre de ojos. Todos los dibujos miran a la izquierda. */
const VISTAS={
  perfil:{n:"Perfil",c:"p09",a:"po09",w:["p08","p09","p10","p11"],wa:["po08","po09","po10","po11"],fps:5},
  tres_cuartos:{n:"¾ de frente",c:"p03",a:"p04"},
  frente:{n:"De frente",c:"p01",a:"p02",w:["p12","p13"],fps:3.5},
  tres_cuartos_atras:{n:"¾ de espalda",c:"p05"},
  espalda:{n:"De espalda",c:"p06"},
  arriba:{n:"Desde arriba",c:"p07"},
  cabeza_perfil:{n:"Cabeza de perfil",c:"p14",m:"p15",a:"p16",cab:true},
  cabeza_frente:{n:"Cabeza de frente",c:"p17",m:"p18",a:"p19",o:"p20",cab:true},
};
/* giro: 8 pasos alrededor del personaje; flip = espejo del dibujo */
const GIRO=[["perfil",0],["tres_cuartos",0],["frente",0],["tres_cuartos",1],["perfil",1],["tres_cuartos_atras",1],["espalda",0],["tres_cuartos_atras",0]];
const IMGS={};let alCargar=null;
function img(id){let o=IMGS[id];if(o)return o.ok?o.im:null;
  o=IMGS[id]={ok:false,fail:false,im:new Image()};o.im.onload=()=>{o.ok=true;alCargar&&alCargar();};o.im.onerror=()=>{o.fail=true;};o.im.src=BASE+id+".webp";return null;}
const existe=id=>{img(id);return !IMGS[id].fail;};
const REF=925;  /* alto (px del dibujo) que equivale a «tamaño 1» */
function elegir(it,wk,lv,t,flipDir){
  const paso=it.giro==null?0:((it.giro%8)+8)%8;
  let [vk,fl]=it.vista?[it.vista,0]:GIRO[paso];
  const V=VISTAS[vk]||VISTAS.perfil;
  const abre=lv>.3||(it.bocaAbre||0)>.3,media=lv>.12||(it.bocaAbre||0)>.12;
  let id=V.c,bob=0;
  if(wk>.12&&V.w){const lista=(abre&&V.wa&&V.wa.every(existe))?V.wa:V.w;id=lista[Math.floor(t*(V.fps||4)*(it.paso||1))%lista.length];}
  else{
    if(V.cab){id=abre&&V.a?V.a:media&&V.m?V.m:V.c;if(V.o&&!abre&&Math.sin(t*1.7)>.985)id=V.o;}
    else if(abre&&V.a&&existe(V.a))id=V.a;
    if(wk>.12&&!V.w)bob=Math.sin(t*9)*.012;else bob=Math.sin(t*1.6)*.004;
  }
  return {id,flip:(fl?1:0)^(flipDir?1:0),bob,vista:vk,abre};
}
function draw(g,it,c){
  const e=elegir(it,c.wk,c.speak||0,c.t,c.fl>0);
  let im=img(e.id);if(!im){const r=img(VISTAS.perfil.c);if(!r)return null;im=r;}
  const u=(it.h0||360)*c.k/REF,hh=im.naturalHeight*u,ww=im.naturalWidth*u;
  g.save();g.translate(c.X,c.Y-hh*e.bob);
  if(e.flip)g.scale(-1,1);
  g.drawImage(im,-ww/2,-hh,ww,hh);g.restore();
  return {x:c.X-ww/2,y:c.Y-hh,w:ww,h:hh};
}
function nuevo(x,y){return {kind:"poses",ref:"poses:arackar",x:x||720,y:y||620,s:1,d:55,h0:360,giro:0,paso:1,ficha:{nombre:"Arackar"}};}
function panel(it){
  const V=elegir(it,0,0,0,false);
  return `<div class="card"><h4>🦕 Arackar · dibujo por poses</h4>
   <div class="sub" style="font-size:12px">Vista: <b>${VISTAS[V.vista].n}</b>${V.flip?" (espejo)":""}</div>
   <div class="btns"><button id="apIz" title="Girar el personaje hacia la izquierda">↺ Girar a la izquierda</button><button id="apDe" title="Girar el personaje hacia la derecha">Girar a la derecha ↻</button></div>
   <div class="row"><span>Ir a la vista</span><select id="apV"><option value="">(según el giro)</option>${Object.entries(VISTAS).map(([k,v])=>`<option value="${k}" ${it.vista===k?"selected":""}>${v.n}</option>`).join("")}</select></div>
   <div class="row"><span>Boca abierta</span><input id="apB" type="range" min="0" max="100" value="${Math.round((it.bocaAbre||0)*100)}"></div>
   <div class="sub" style="font-size:11px;opacity:.7">Al girar cambia el dibujo, no se deforma. Camina de perfil (4 pasos) y corriendo de frente; con el doblaje abre la boca en las vistas que tienen boca dibujada.</div></div>`;
}
function enlazar(P,it,cb){
  const q=s=>P.querySelector(s);
  const giro=d=>{it.vista="";it.giro=(((it.giro||0)+d)%8+8)%8;cb.changed();cb.renderProps();};
  if(q("#apIz"))q("#apIz").onclick=()=>giro(-1);if(q("#apDe"))q("#apDe").onclick=()=>giro(1);
  if(q("#apV"))q("#apV").onchange=e=>{it.vista=e.target.value;cb.changed();cb.renderProps();};
  if(q("#apB"))q("#apB").oninput=e=>{it.bocaAbre=e.target.value/100;cb.redraw&&cb.redraw();};
}
window.ActorPoses={VISTAS,GIRO,elegir,draw,nuevo,panel,enlazar,precargar(){for(const v of Object.values(VISTAS)){img(v.c);}},set alCargar(f){alCargar=f;}};
})();

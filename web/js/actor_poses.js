/* Personajes de dibujo por poses (estilo Chitabú): el mismo personaje dibujado desde varios ángulos.
   «Girar» cambia de dibujo (no deforma nada); camina con sus pasos; la boca se abre con el doblaje:
   con dibujo de boca abierta si existe, y si no, girando la mandíbula (se marca una vez por pose: bisagra + zona de la mandíbula).
   Varias especies: ActorPoses.registrar(id,{n,base,vistas,giro,ref,icono}). Hoy: Arackar (24 poses), el lobo y el cerdito de los cuentos (36, INCLUIDOS) y los personajes propios por casillas (poses_pj.js).
   En primer plano (cámara 1.6× o más) se pone sola la cabeza con boca cerrada / a medias / abierta. */
(function(){
/* cada vista: c=cerrada, a=abierta, m=media, w=pasos al caminar, o=cierre de ojos. Todos los dibujos miran a la izquierda. */
const VISTAS_ESTANDAR={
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
const GIRO_ESTANDAR=[["perfil",0],["tres_cuartos",0],["frente",0],["tres_cuartos",1],["perfil",1],["tres_cuartos_atras",1],["espalda",0],["tres_cuartos_atras",0]];
/* casillas con nombre de cada pose (para crear un personaje nuevo por dibujos).
   en = juegos que la traen: 8 mínimo, 16 recomendado, 24 completo (como el Arackar), 36 completo con caminata de 8 cuadros (como el Gonkoken).
   ark = el dibujo del Arackar que corresponde. v = vista, r = papel en la vista (c cerrada, a abierta, m media, o ojos cerrados, w/wa pasos). g = grupo en pantalla. */
const T=[8,16,24,36],R=[16,24,36],C=[24,36],S36=[36];
const G={wc:"🚶 Caminar de perfil · boca cerrada",wa:"🗣 Caminar de perfil · boca abierta",qp:"🧍 Quieto de perfil hablando",cp:"🎥 Cabeza de perfil (primer plano)",cf:"🎥 Cabeza de frente (primer plano)",fr:"⬆ De frente",ot:"🔄 Otros ángulos"};
const CASILLAS=[
  ...[1,2,3,4,5,6,7,8].map(k=>["perfil_c"+k,"Perfil · paso "+k+" · boca cerrada",k<=4?T:S36,k<=4?"p"+String(7+k).padStart(2,"0"):"","perfil","w","wc"]),
  ...[1,2,3,4,5,6,7,8].map(k=>["perfil_a"+k,"Perfil · paso "+k+" · boca abierta",k<=4?T:S36,k<=4?"po"+String(7+k).padStart(2,"0"):"","perfil","wa","wa"]),
  ["qp_c","Perfil quieto · boca cerrada",S36,"","perfil","c","qp"],["qp_m","Perfil quieto · boca a medias",S36,"","perfil","m","qp"],
  ["qp_a","Perfil quieto · boca abierta",S36,"","perfil","a","qp"],["qp_o","Perfil quieto · ojos cerrados",S36,"","perfil","o","qp"],
  ["cabp_c","Cabeza de perfil · boca cerrada",R,"p14","cabeza_perfil","c","cp"],["cabp_m","Cabeza de perfil · boca a medias",R,"p15","cabeza_perfil","m","cp"],
  ["cabp_a","Cabeza de perfil · boca abierta",R,"p16","cabeza_perfil","a","cp"],["cabp_o","Cabeza de perfil · ojos cerrados",S36,"","cabeza_perfil","o","cp"],
  ["cabf_c","Cabeza de frente · boca cerrada",R,"p17","cabeza_frente","c","cf"],["cabf_m","Cabeza de frente · boca a medias",R,"p18","cabeza_frente","m","cf"],
  ["cabf_a","Cabeza de frente · boca abierta",R,"p19","cabeza_frente","a","cf"],["cabf_o","Cabeza de frente · ojos cerrados",C,"p20","cabeza_frente","o","cf"],
  ["frente_c","De frente · quieto, boca cerrada",R,"p01","frente","c","fr"],["frente_a","De frente · boca abierta",[16,24],"p02","frente","a","fr"],
  ["frente_w1","De frente caminando · paso 1",C,"p12","frente","w","fr"],["frente_w2","De frente caminando · paso 2",C,"p13","frente","w","fr"],
  ["tq_c","¾ de frente · boca cerrada",C,"p03","tres_cuartos","c","ot"],["tq_a","¾ de frente · boca abierta",C,"p04","tres_cuartos","a","ot"],
  ["tqe","¾ de espalda",C,"p05","tres_cuartos_atras","c","ot"],["espalda","De espalda",C,"p06","espalda","c","ot"],["arriba","Desde arriba",C,"p07","arriba","c","ot"]
].map(([id,n,en,ark,v,r,g])=>({id,n,en,nivel:Math.min(...en),ark,v,r,g,gn:G[g]}));
const casillasDe=juego=>CASILLAS.filter(c=>c.en.includes(juego));
/* arma las vistas de un personaje propio con las casillas que ya tienen dibujo (las vacías no se usan) */
function vistasDe(tiene){
  const V={},nom={perfil:"Perfil",tres_cuartos:"¾ de frente",frente:"De frente",tres_cuartos_atras:"¾ de espalda",espalda:"De espalda",arriba:"Desde arriba",cabeza_perfil:"Cabeza de perfil",cabeza_frente:"Cabeza de frente"};
  for(const c of CASILLAS){if(!tiene(c.id))continue;const v=V[c.v]=V[c.v]||{n:nom[c.v]};
    if(c.r==="w"||c.r==="wa")(v[c.r]=v[c.r]||[]).push(c.id);else v[c.r]=c.id;}
  for(const [k,v] of Object.entries(V)){
    /* perfil: quieto usa sus dibujos de «quieto» si están; si no, el primer paso. La caminata de 8 cuadros va al doble de cuadros por segundo (mismo paso). */
    if(k==="perfil"){if(!v.c)v.c=(v.w||v.wa||[])[0];if(v.wa&&!v.a)v.a=v.wa[0];if(v.w&&v.w.length<2)delete v.w;v.fps=v.w&&v.w.length>4?10:5;}
    if(k==="frente"&&v.w){if(!v.c)v.c=v.w[0];v.fps=3.5;}
    if(k.startsWith("cabeza"))v.cab=true;
    if(!v.c)delete V[k];}
  if(!V.perfil){const p=CASILLAS.find(c=>tiene(c.id));V.perfil={n:"Perfil",c:p?p.id:"perfil_c1"};}
  return V;}
const ESP={};
const urlDe=(e,id)=>(e.urls&&e.urls[id])||(e.base+id+".webp");
function registrar(id,c){const e=ESP[id]=Object.assign({id,ref:925,vistas:VISTAS_ESTANDAR,giro:GIRO_ESTANDAR,mand:{},IMGS:{}},c);
  e.base=e.base||("assets/"+id+"/w/");
  if(e.sinMand)return e;
  fetch(e.mandUrl||("assets/"+id+"/mandibula.json")).then(r=>r.ok?r.json():{}).then(j=>{e.mand=Object.assign(j||{},e.mand);alCargar&&alCargar();}).catch(()=>{});return e;}
registrar("arackar",{n:"Arackar",icono:"p03",mandUrl:"assets/arackar/mandibula.json"});
/* personaje propio por poses: ficha {id,n,imgs:{casilla:url},ref} (se guarda en el programa y una copia dentro del proyecto) */
function registrarFicha(f){const tiene=id=>!!(f.imgs&&f.imgs[id]);const ic=(CASILLAS.find(c=>c.id==="tq_c"&&tiene(c.id))||CASILLAS.find(c=>tiene(c.id))||{}).id;
  return registrar(f.id,{n:f.n,urls:Object.assign({},f.imgs||{}),vistas:vistasDe(tiene),sinMand:true,icono:ic||"perfil_c1",ref:f.ref||925,propio:true});}
/* personajes por poses que vienen con el programa (dibujos en assets/<carpeta>/w, uno por casilla): el lobo y el cerdito de los cuentos.
   faltan: casillas que la IA todavía no dibuja bien (se usa la vista más parecida). ref: todos los dibujos de cuerpo entero miden 560 px de alto, así se ven del mismo alto que el Arackar. */
const INCLUIDOS={pj_lobo:{n:"Lobo",carpeta:"lobo",ref:763,faltan:["tq_c","tq_a","tqe","arriba"]},pj_cerdo:{n:"Cerdito",carpeta:"cerdo",ref:763,faltan:["arriba"]}};
function fichaIncluida(id){const c=INCLUIDOS[id];if(!c)return null;const imgs={};for(const k of casillasDe(36))if(!(c.faltan||[]).includes(k.id))imgs[k.id]="assets/"+c.carpeta+"/w/"+k.id+".webp";
  return {id,n:c.n,nivel:36,imgs,ref:c.ref,incluido:1};}
for(const id in INCLUIDOS)registrarFicha(fichaIncluida(id));
let alCargar=null;
const E=it=>{const k=(it&&it.esp)||"arackar";if(!ESP[k]){try{const f=window.Serie&&Serie.proj&&Serie.proj.posesPj&&Serie.proj.posesPj[k];if(f)registrarFicha(f);}catch(e){}}return ESP[k]||ESP.arackar;};
function img(e,id){let o=e.IMGS[id];if(o)return o.ok?o.im:null;
  o=e.IMGS[id]={ok:false,fail:false,im:new Image()};o.im.onload=()=>{o.ok=true;alCargar&&alCargar();};o.im.onerror=()=>{o.fail=true;};o.im.src=urlDe(e,id);return null;}
const existe=(e,id)=>{img(e,id);return e.IMGS[id].ok;};
const MAXANG=.5;  /* radianes de apertura máxima de la mandíbula (~29°) */
/* camZ = acercamiento de la cámara: en primer plano (1.6 o más) muestra sola la cabeza que habla, si el personaje la tiene */
const PRIMER_PLANO=1.6;
function elegir(it,wk,lv,t,flipDir,camZ){
  const e=E(it),VS=e.vistas;
  let paso=it.giro==null?0:((Math.round(it.giro)%8)+8)%8;
  if(it.vuelta>0)paso=Math.floor(t/it.vuelta*8)%8;
  let [vk,fl]=it.vista?[it.vista,0]:e.giro[paso];
  if(!VS[vk])vk="perfil";
  if(!it.vista&&it.ppAuto!==0&&camZ>=PRIMER_PLANO&&!VS[vk].cab){
    const quiere=(vk==="frente"||vk==="tres_cuartos")?"cabeza_frente":"cabeza_perfil",otra=quiere==="cabeza_frente"?"cabeza_perfil":"cabeza_frente";
    if(VS[quiere])vk=quiere;else if(VS[otra])vk=otra;}
  const V=VS[vk]||VS.perfil;
  const apertura=Math.max(lv,it.bocaAbre||0),abre=apertura>.3,media=apertura>.12;
  let id=V.c,bob=0,jaw=0;
  if(wk>.12&&V.w){
    const conArte=abre&&V.wa&&V.wa.map(x=>existe(e,x)).every(Boolean);  /* pide todos los pasos abiertos a la vez */
    const lista=conArte?V.wa:V.w;id=lista[Math.floor(t*(V.fps||4)*(it.paso||1))%lista.length];
    if(!conArte&&apertura>.05)jaw=apertura;
  }else{
    if(V.cab){id=abre&&V.a?V.a:media&&V.m?V.m:V.c;if(V.o&&!abre&&Math.sin(t*1.7)>.985)id=V.o;}
    else if(abre&&V.a&&existe(e,V.a))id=V.a;
    else if(media&&V.m&&existe(e,V.m))id=V.m;
    else if(V.o&&apertura<=.05&&Math.sin(t*1.7)>.985&&existe(e,V.o))id=V.o;
    else if(apertura>.05)jaw=apertura;
    if(wk>.12&&!V.w)bob=Math.sin(t*9)*.012;else bob=Math.sin(t*1.6)*.004;
  }
  return {id,flip:(fl?1:0)^(flipDir?1:0),bob,vista:vk,abre,jaw:Math.min(1,jaw)};
}
const ROJO={},ULT={};  /* ULT: último dibujo usado por cada personaje (para pruebas y diagnóstico) */
function interior(e,id,im){let c=ROJO[e.id+id];if(c)return c;c=ROJO[e.id+id]=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;
  const x=c.getContext("2d");x.drawImage(im,0,0);x.globalCompositeOperation="source-in";x.fillStyle="#5a1a26";x.fillRect(0,0,c.width,c.height);return c;}
/* cabeza sin mandíbula + interior de la boca + mandíbula girada alrededor de la bisagra */
function dibujaMandibula(g,e,id,im,m,ww,hh,jaw){
  const pt=([x,y])=>[-ww/2+x*ww,-hh+y*hh],poly=m.p.map(pt),hg=pt(m.h),ruta=()=>{g.beginPath();poly.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();};
  const cx=poly.reduce((s,q)=>s+q[0],0)/poly.length,ang=(cx<hg[0]?-1:1)*jaw*MAXANG;
  g.save();g.beginPath();g.rect(-ww,-hh*1.5,ww*2,hh*3);poly.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.clip("evenodd");g.drawImage(im,-ww/2,-hh,ww,hh);g.restore();
  g.save();ruta();g.clip();g.drawImage(interior(e,id,im),-ww/2,-hh,ww,hh);g.restore();
  g.save();g.translate(hg[0],hg[1]);g.rotate(ang);g.translate(-hg[0],-hg[1]);ruta();g.clip();g.drawImage(im,-ww/2,-hh,ww,hh);g.restore();
}
function draw(g,it,c){
  const e=E(it),r=elegir(it,c.wk,c.speak||0,c.t,c.fl>0,c.camZ||1);if(it.uid)ULT[it.uid]=r.id;
  let im=img(e,r.id);if(!im){const q=img(e,e.vistas.perfil.c);if(!q)return null;im=q;}
  const u=(it.h0||360)*c.k/e.ref,hh=im.naturalHeight*u,ww=im.naturalWidth*u;
  g.save();
  if(it.sombra!==0){g.fillStyle="rgba(0,0,0,.22)";g.beginPath();g.ellipse(c.X,c.Y,ww*.38,Math.max(3,ww*.045),0,0,6.2832);g.fill();}
  g.translate(c.X,c.Y-hh*r.bob);
  if(r.flip)g.scale(-1,1);
  const m=r.jaw>0&&((it.mand&&it.mand[r.id])||e.mand[r.id]);
  if(m)dibujaMandibula(g,e,r.id,im,m,ww,hh,r.jaw);else g.drawImage(im,-ww/2,-hh,ww,hh);
  g.restore();
  return {x:c.X-ww/2,y:c.Y-hh,w:ww,h:hh};
}
function nuevo(x,y,esp){esp=esp||"arackar";return {kind:"poses",esp,ref:"poses:"+esp,x:x||720,y:y||620,s:1,d:55,h0:360,giro:0,paso:1,ficha:{nombre:E({esp}).n}};}
/* ---- editor de mandíbula: bisagra + contorno de la mandíbula inferior, una vez por pose ---- */
function editor(it,cb){
  const e=E(it),V=e.vistas,ids=[];Object.values(V).forEach(v=>{[v.c,...(v.w||[])].forEach(i=>{if(i&&!ids.includes(i))ids.push(i)})});
  const d=document.createElement("div");d.style.cssText="position:fixed;inset:0;background:#000b;z-index:99999;display:flex;align-items:center;justify-content:center;font:13px system-ui";
  d.innerHTML=`<div style="background:#1b1b24;color:#eee;padding:12px;border-radius:10px;max-width:96vw"><div style="margin-bottom:6px"><b>Marcar mandíbula</b> · pose <select id="mdI">${ids.map(i=>`<option>${i}</option>`).join("")}</select>
   <span id="mdT" style="opacity:.8;margin-left:8px">1) clic en la bisagra (donde se une la mandíbula)</span></div>
   <canvas id="mdC" style="max-width:90vw;max-height:60vh;background:#fff;cursor:crosshair;border-radius:6px"></canvas>
   <div style="margin-top:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button id="mdU">↶ Quitar último punto</button><button id="mdR">Empezar de nuevo</button><span>Probar</span><input id="mdP" type="range" min="0" max="100" value="0"><button id="mdG" style="background:#2a7;color:#fff">Guardar</button><button id="mdX">Cerrar</button></div>
   <div style="font-size:11px;opacity:.7;margin-top:4px">2) clics siguiendo el borde de la mandíbula inferior (línea de la boca y mentón; puedes pasarte un poco fuera del dibujo). 3) «Probar» mueve la boca. Se guarda en este personaje.</div></div>`;
  document.body.appendChild(d);const q=s=>d.querySelector(s),cv=q("#mdC"),g=cv.getContext("2d");
  let id=ids[0],hg=null,pts=[],im=null;
  const cur=()=>{const m=(it.mand&&it.mand[id])||e.mand[id];if(m){hg=m.h.slice();pts=m.p.map(p=>p.slice());}else{hg=null;pts=[];}};
  function pinta(){if(!im)return;cv.width=im.naturalWidth;cv.height=im.naturalHeight;g.clearRect(0,0,cv.width,cv.height);
    const W=cv.width,H=cv.height,jaw=q("#mdP").value/100;
    if(hg&&pts.length>2&&jaw>0){g.save();g.translate(W/2,H);dibujaMandibula(g,e,id,im,{h:hg,p:pts},W,H,jaw);g.restore();}else g.drawImage(im,0,0);
    if(!(jaw>0)){g.strokeStyle="#e22";g.lineWidth=Math.max(2,W/500);g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0]*W,p[1]*H):g.moveTo(p[0]*W,p[1]*H));if(pts.length>2)g.closePath();g.stroke();
      pts.forEach(p=>{g.fillStyle="#e22";g.fillRect(p[0]*W-3,p[1]*H-3,6,6)});if(hg){g.fillStyle="#26f";g.beginPath();g.arc(hg[0]*W,hg[1]*H,Math.max(5,W/200),0,6.3);g.fill();}}
    q("#mdT").textContent=!hg?"1) clic en la bisagra (donde se une la mandíbula)":pts.length<3?"2) clics alrededor de la mandíbula inferior ("+pts.length+")":"Listo: prueba con el deslizador y pulsa Guardar";}
  function carga(){cur();im=null;const o=new Image();o.onload=()=>{im=o;pinta();};o.src=urlDe(e,id);}
  q("#mdI").onchange=ev=>{id=ev.target.value;q("#mdP").value=0;carga();};
  cv.onclick=ev=>{if(+q("#mdP").value>0)return;const r=cv.getBoundingClientRect(),p=[(ev.clientX-r.left)/r.width,(ev.clientY-r.top)/r.height];if(!hg)hg=p;else pts.push(p);pinta();};
  q("#mdU").onclick=()=>{if(pts.length)pts.pop();else hg=null;pinta();};q("#mdR").onclick=()=>{hg=null;pts=[];pinta();};q("#mdP").oninput=pinta;
  q("#mdG").onclick=()=>{if(!hg||pts.length<3){q("#mdT").textContent="Faltan puntos: bisagra y al menos 3 del contorno";return;}it.mand=it.mand||{};it.mand[id]={h:hg.map(v=>+v.toFixed(4)),p:pts.map(p=>p.map(v=>+v.toFixed(4)))};cb.changed();q("#mdT").textContent="Guardado en «"+id+"»";};
  q("#mdX").onclick=()=>{d.remove();cb.redraw&&cb.redraw();};carga();
}
function panel(it){
  const e=E(it),V=elegir(it,0,0,0,false);
  return `<div class="card"><h4>🦕 ${e.n} · dibujo por poses</h4>
   <div class="sub" style="font-size:12px">Vista: <b>${e.vistas[V.vista].n}</b>${V.flip?" (espejo)":""}</div>
   <div class="btns"><button id="apIz" title="Girar el personaje hacia la izquierda">↺ Girar a la izquierda</button><button id="apDe" title="Girar el personaje hacia la derecha">Girar a la derecha ↻</button></div>
   <div class="row"><span>Ir a la vista</span><select id="apV"><option value="">(según el giro)</option>${Object.entries(e.vistas).map(([k,v])=>`<option value="${k}" ${it.vista===k?"selected":""}>${v.n}</option>`).join("")}</select></div>
   <div class="row"><span>Dar la vuelta (seg. por vuelta, 0 = no)</span><input id="apVu" type="range" min="0" max="12" step="0.5" value="${it.vuelta||0}"></div>
   <div class="row"><span>Boca abierta</span><input id="apB" type="range" min="0" max="100" value="${Math.round((it.bocaAbre||0)*100)}"></div>
   <div class="row"><label><input id="apS" type="checkbox" ${it.sombra===0?"":"checked"}> Sombra en el suelo</label></div>
   ${e.vistas.cabeza_perfil||e.vistas.cabeza_frente?`<div class="row"><label title="Con la cámara en primer plano (o más cerca) se pone sola la cabeza con boca cerrada, a medias y abierta, y reacciona a las voces"><input id="apPP" type="checkbox" ${it.ppAuto===0?"":"checked"}> Primer plano: mostrar la cabeza que habla</label></div>
   <div class="btns"><button id="apPB" title="Pone la cabeza grande en el lienzo: abre y cierra la boca con el doblaje">🗣 Poner primer plano de la cabeza</button></div>`:""}
   <div class="btns"><button id="apL" title="Ver todas las poses de este personaje y cuáles faltan">📋 Ver sus poses</button>${e.propio?"":`<button id="apM" title="Marca la bisagra y el contorno de la mandíbula para que abra la boca en las poses sin dibujo abierto">✏ Marcar mandíbula…</button>`}</div>
   <div class="sub" style="font-size:11px;opacity:.7">Al girar cambia el dibujo, no se deforma. La boca sigue el doblaje: usa el dibujo abierto si existe y si no gira la mandíbula marcada.</div></div>`;
}
function enlazar(P,it,cb){
  const q=s=>P.querySelector(s);
  const giro=d=>{it.vista="";it.vuelta=0;it.giro=(((Math.round(it.giro||0)+d)%8)+8)%8;cb.changed();cb.renderProps();};
  if(q("#apIz"))q("#apIz").onclick=()=>giro(-1);if(q("#apDe"))q("#apDe").onclick=()=>giro(1);
  if(q("#apV"))q("#apV").onchange=ev=>{it.vista=ev.target.value;it.vuelta=0;cb.changed();cb.renderProps();};
  if(q("#apB"))q("#apB").oninput=ev=>{it.bocaAbre=ev.target.value/100;cb.redraw&&cb.redraw();};
  if(q("#apVu"))q("#apVu").oninput=ev=>{it.vuelta=+ev.target.value;if(it.vuelta>0)it.vista="";cb.changed();cb.redraw&&cb.redraw();};
  if(q("#apS"))q("#apS").onchange=ev=>{it.sombra=ev.target.checked?1:0;cb.changed();cb.redraw&&cb.redraw();};
  if(q("#apM"))q("#apM").onclick=()=>editor(it,cb);
  if(q("#apPP"))q("#apPP").onchange=ev=>{it.ppAuto=ev.target.checked?1:0;cb.changed();cb.redraw&&cb.redraw();};
  if(q("#apPB"))q("#apPB").onclick=()=>{const V=E(it).vistas,f=V.cabeza_frente&&(it.vista==="frente"||it.vista==="tres_cuartos")?"cabeza_frente":V.cabeza_perfil?"cabeza_perfil":"cabeza_frente";
    it.vista=f;it.vuelta=0;it.h0=Math.max(it.h0||360,520);cb.changed();cb.renderProps();};
  if(q("#apL"))q("#apL").onclick=()=>window.PosesPJ&&PosesPJ.ver(it.esp||"arackar");
}
window.ActorPoses={registrar,registrarFicha,INCLUIDOS,fichaIncluida,CASILLAS,casillasDe,ultimo:uid=>ULT[uid],vistasDe,PRIMER_PLANO,existe:id=>!!ESP[id],especie:id=>ESP[id],url:(id,img)=>ESP[id]?urlDe(ESP[id],img):"",get VISTAS(){return ESP.arackar.vistas;},get GIRO(){return ESP.arackar.giro;},elegir,draw,nuevo,panel,enlazar,editor,
  lista:()=>Object.values(ESP).map(e=>({id:e.id,n:e.n,icono:urlDe(e,e.icono),propio:!!e.propio})),
  precargar(){for(const e of Object.values(ESP))for(const v of Object.values(e.vistas))img(e,v.c);},set alCargar(f){alCargar=f;}};
})();

/* 🧬 Creación de personajes: la puerta única. ¿Qué quieres hacer? → crear (procedural / desde imagen / dibujar), editar un personaje (con buscador), editar imagen o fondo.
   Cada camino muestra arriba las tecnologías del programa que sirven para eso. */
(function(){
"use strict";
if(window.__RENDER)return;
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const S=()=>window.Serie;
const CSS=`.hubw{max-width:880px;width:94vw;max-height:92vh;overflow:auto}.hub-mig{font-size:12px;opacity:.8;margin:0 0 8px}.hub-mig a{color:#4ecdc4;cursor:pointer;text-decoration:underline}
.hub-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;margin:10px 0}.hub-c{background:#23264a;border:1px solid #3a3d63;border-radius:12px;padding:12px;text-align:left;cursor:pointer;color:inherit;display:flex;flex-direction:column;gap:4px}
.hub-c:hover{border-color:#4ecdc4;background:#2a2e5a}.hub-c big{font-size:26px}.hub-c b{font-size:14px}.hub-c span{font-size:12px;opacity:.75}.hub-c.off{opacity:.5;cursor:not-allowed}
.hub-t{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px;padding:8px;background:#1a1d3a;border-radius:10px;align-items:center}.hub-t small{opacity:.7;margin-right:4px}.hub-t button{font-size:12px;padding:4px 9px}
.hub-r{display:flex;gap:10px;align-items:center;border:1px solid #3a3d63;border-radius:10px;padding:6px 10px;margin:5px 0}.hub-r canvas{width:54px;height:54px;border-radius:7px;flex:none;background:#dfeef8}.hub-r div{flex:1;min-width:0}.hub-r small{opacity:.65}
.hub-q{width:100%;padding:9px 12px;font-size:15px;border-radius:10px;border:1px solid #4a4e7a;background:#14162e;color:#fff;box-sizing:border-box}`;
let dlg=null,pila=[];
const pasoActual=()=>pila[pila.length-1];
function cerrar(){if(dlg){dlg.remove();dlg=null;}pila=[];}
function ir(f){pila.push(f);pintar();}
function atras(){pila.pop();if(!pila.length)cerrar();else pintar();}
function tec(lista){
  const t=$("div","hub-t","<small>🧰 Herramientas:</small>");
  for(const [txt,fn,ok] of lista){const b=$("button","",txt);if(ok===false){b.disabled=true;b.title="No disponible en esta versión";}b.onclick=()=>{try{fn();}catch(e){S().say&&S().say(String(e.message||e));}};t.appendChild(b);}
  return t;
}
function tarjeta(e,n,d,fn,off){const b=$("button","hub-c"+(off?" off":""),`<big>${e}</big><b>${n}</b><span>${d}</span>`);b.onclick=off?()=>{S().say&&S().say(off);}:fn;return b;}
function pintar(){
  if(!dlg){const st=$("style");st.textContent=CSS;document.head.appendChild(st);dlg=$("div","modal");dlg.id="hubDlg";document.body.appendChild(dlg);dlg.addEventListener("pointerdown",e=>{if(e.target===dlg)cerrar();});}
  dlg.hidden=false;const p=pasoActual();
  dlg.innerHTML=`<div class="mbox hubw"><h2>🧬 Creación de personajes <button class="hX" style="float:right">✕</button>${pila.length>1?`<button class="hB" style="float:right;margin-right:8px">← Atrás</button>`:""}</h2><div class="hCuerpo"></div></div>`;
  dlg.querySelector(".hX").onclick=cerrar;const bb=dlg.querySelector(".hB");if(bb)bb.onclick=atras;
  p(dlg.querySelector(".hCuerpo"));
}
/* ---------- 0. ¿qué quieres hacer? ---------- */
function inicio(c){
  c.innerHTML=`<p class="hub-mig">¿Qué quieres hacer?</p>`;const g=$("div","hub-g");
  g.appendChild(tarjeta("✨","Crear un personaje nuevo","Procedural, desde una imagen o dibujándolo.",()=>ir(crear)));
  g.appendChild(tarjeta("✏️","Editar un personaje","Busca uno por nombre (burro, vaca, gallina…) y edítalo.",()=>ir(editar)));
  g.appendChild(tarjeta("🖼","Editar una imagen","Recortar, borrar objetos, subir resolución, pasar a vector.",()=>ir(imagen)));
  g.appendChild(tarjeta("🏞","Editar un fondo","Fondo editable (cielo, colinas, árboles) o subir el tuyo.",()=>ir(fondo)));
  c.appendChild(g);
}
/* ---------- 1. crear ---------- */
function crear(c){
  c.innerHTML=`<p class="hub-mig">¿Cómo quieres crearlo?</p>`;const g=$("div","hub-g");
  g.appendChild(tarjeta("🦕","Personaje por poses (dibujos)","Le pones nombre y aparecen las 36 casillas con el nombre de cada pose (caminata, boca cerrada y abierta, cabeza…). Cargas tus dibujos y camina y habla.",()=>{cerrar();window.PosesPJ&&PosesPJ.crear();}));
  g.appendChild(tarjeta("🧬","Personaje procedural","Eliges el tipo (dinosaurio, animal…) y la cabeza. Nace con esqueleto: camina, habla, salta.",()=>ir(tipo)));
  g.appendChild(tarjeta("🖼","Desde una imagen","Subes tu dibujo y el programa lo convierte: malla, piezas o procedural ajustado.",()=>ir(desdeImagen)));
  g.appendChild(tarjeta("✏️","Dibujarlo","Dibujo cuadro a cuadro (esta parte la dejamos como está por ahora).",()=>{cerrar();irARail("Dibujo");}));
  c.appendChild(g);
}
function tipo(c){
  c.innerHTML=`<p class="hub-mig">¿Qué personaje vas a crear?</p>`;
  const T=(window.Creador&&Creador.TIPOS)||[];const g=$("div","hub-g");
  for(const t of T)g.appendChild(tarjeta(t.e,t.n,t.d,()=>{if(t.id==="sinhuesos"){cerrar();Creador._sinHuesos();}else if(t.id==="cuadrupedo"||t.id==="reptil")ir(cc=>cabeza(cc,t));else{cerrar();Creador._editor({tipo:t.id});}}));
  c.appendChild(g);
  c.appendChild(tec([["🧬 Mezclar especies (cabeza, patas y cola)",()=>{},false]]));
  c.lastChild.innerHTML="<small>🧰 En el editor:</small> Mezclar especies, forma del cuerpo, cuello, patas, colores y patrones, y pasar a 3D.";
}
const ESP={cuadrupedo:[["","Genérico"],["vaca","Vaca"],["caballo","Caballo"],["cerdo","Cerdo"],["oveja","Oveja"],["cabra","Cabra"],["sauro","Cuello largo"],["trice","Triceratops"],["stego","Estegosaurio"],["diplo","Diplodocus"],["anqui","Anquilosaurio"]],reptil:[["","Genérico"],["lagarto","Lagarto"],["cocodrilo","Cocodrilo"],["iguana","Iguana"]]};
function cabeza(c,t){
  const L=ESP[t.id]||[["","Genérico"]];let cuerpo="",cab="";
  c.innerHTML=`<p class="hub-mig">${t.e} ${t.n}: elige la <b>especie</b> (cuerpo) y, si quieres, otra <b>cabeza</b>.</p>
  <h4 style="margin:8px 0 2px">Especie / cuerpo</h4><div class="hub-g hE"></div><h4 style="margin:8px 0 2px">Cabeza</h4><div class="hub-g hC"></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="pri hGo">Continuar al editor →</button><button class="hSub" title="Abre el editor en «Partes»: reemplaza la cabeza (o cualquier parte) por tu imagen">📷 Subir mi propia cabeza</button></div>`;
  const pintaG=(sel,cual,cur)=>{const g=c.querySelector(sel);g.innerHTML="";for(const [k,n] of L){const b=$("button","hub-c"+(k===cur?" on":""),`<b>${esc(n)}</b>`);if(k===cur)b.style.borderColor="#4ecdc4";b.onclick=()=>{if(cual==="e")cuerpo=k;else cab=k;pintaG(sel,cual,k);};g.appendChild(b);}};
  const re=()=>{pintaG(".hE","e",cuerpo);pintaG(".hC","c",cab);};re();
  c.querySelector(".hSub").onclick=()=>{const pal={};if(cuerpo)pal.esp=cuerpo;cerrar();Creador._editor({tipo:t.id,pal,pestana:"partes"});};
  c.querySelector(".hGo").onclick=()=>{const pal={};if(cuerpo)pal.esp=cuerpo;if(cab)pal.parte_cabeza=cab;cerrar();Creador._editor({tipo:t.id,pal});};
}
function desdeImagen(c){
  c.innerHTML=`<p class="hub-mig">Elige cómo quieres usar tu imagen:</p>`;const g=$("div","hub-g");
  g.appendChild(tarjeta("🦴","Personaje 2D con malla","Sin cortes en las articulaciones. Desde ahí también puedes generar el procedural con las medidas de tu imagen.",()=>{cerrar();window.Mesh2DUI&&Mesh2DUI.abrir();}));
  g.appendChild(tarjeta("📥","Personaje desde hoja de piezas","Subes una imagen con las piezas separadas: las recorta, las arma con tu referencia y las une solas.",()=>{cerrar();window.HojaPiezas&&HojaPiezas.abrir();}));
  g.appendChild(tarjeta("✂️","Personaje por piezas (Taller)","Dibujas el contorno de cada parte y dices dónde se dobla.",()=>{cerrar();irARail("Taller");window.Taller&&Taller.abrir();}));
  g.appendChild(tarjeta("📷","Agregar personaje","El programa sugiere esqueleto, especie y colores.",()=>{cerrar();window.AgregarPersonaje&&AgregarPersonaje.abrir();}));
  g.appendChild(tarjeta("🧊","3D desde una imagen","Malla 3D con color (IA TripoSR; hay que descargarla en Módulos de IA).",()=>{cerrar();window.TripoSRUI&&TripoSRUI.abrir();}));
  c.appendChild(g);
  c.appendChild(tec([["✂ Recorte por clic",()=>{cerrar();IAM.abrirRecorte();}],["🧽 Borrar objeto",()=>{cerrar();IAM.abrirBorrar();}],["🧠 Módulos de IA",()=>{cerrar();ModulosIA.abrir();}]]));
}
/* ---------- 2. editar personaje con buscador ---------- */
function fuentes(){
  const out=[],s=S();
  try{for(const it of (s.curScene().items||[]))if(it.kind==="actor"&&it.ref&&(it.ref.startsWith("cr:")||it.ref.startsWith("hum:")))out.push({n:(s.itemName&&s.itemName(it))||it.n||it.ref,de:"En la escena",tipo:Creador.tipoDe(it.ref),ref:it.ref,pal:it.pal,item:it});}catch(e){}
  try{for(const c of (s.proj.personajes||[]))out.push({n:c.n,de:"Mis personajes",tipo:c.tipo||Creador.tipoDe(c.ref),ref:c.ref,pal:c.pal});}catch(e){}
  try{for(const c of (window.Catalogo?Catalogo.LISTA:[]))out.push({n:c.n,de:"Catálogo · "+c.cat,tipo:c.tipo,ref:"cr:"+c.tipo,pal:c.pal});}catch(e){}
  return out;
}
function editar(c){
  c.innerHTML=`<p class="hub-mig">Busca el personaje que quieres editar:</p><input class="hub-q" placeholder="🔍 Escribe: burro, vaca, gallina…" autofocus><div class="hLista"></div>`;
  const inp=c.querySelector(".hub-q"),L=c.querySelector(".hLista"),todo=fuentes();
  const norm=t=>String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
  const pinta=()=>{
    const q=norm(inp.value.trim()),r=todo.filter(x=>!q||norm(x.n).includes(q)).slice(0,30);L.innerHTML="";
    if(!r.length){L.innerHTML=`<p style="opacity:.7">No encontré «${esc(inp.value)}». Prueba con otro nombre o crea uno nuevo.</p>`;return;}
    for(const x of r){const row=$("div","hub-r",`<canvas width="54" height="54"></canvas><div><b>${esc(x.n)}</b><br><small>${esc(x.de)}</small></div><button class="pri">Editar</button>`);
      row.querySelector("button").onclick=()=>{cerrar();if(x.item)Creador.editarItem(x.item);else Creador._editor({tipo:x.tipo,pal:Object.assign({},x.pal||{}),nombre:x.n});};
      L.appendChild(row);
      Creador.miniatura({tipo:x.tipo,ref:x.ref,pal:x.pal}).then(cv=>{const k=row.querySelector("canvas");if(k)k.getContext("2d").drawImage(cv,0,0,54,54);}).catch(()=>{});}
  };
  inp.oninput=pinta;pinta();setTimeout(()=>inp.focus(),50);
  c.appendChild(tec([["🧬 Mezclar especies, cuello, patas y colores: están en el editor",()=>{},false]]));
  c.lastChild.innerHTML="<small>🧰 En el editor:</small> forma, cuello, patas, cola, colores, patrones, mezclar especies y pasar a 3D.";
}
/* ---------- 3. imagen y fondo ---------- */
function imagen(c){
  c.innerHTML=`<p class="hub-mig">¿Qué quieres hacerle a la imagen?</p>`;const g=$("div","hub-g");
  g.appendChild(tarjeta("✂","Recortar por clic","Haces clic sobre una parte y la recorta sola (SAM).",()=>{cerrar();IAM.abrirRecorte();}));
  g.appendChild(tarjeta("🧽","Borrar un objeto","Borra algo y rellena el fondo (LaMa).",()=>{cerrar();IAM.abrirBorrar();}));
  g.appendChild(tarjeta("🔎","Subir la resolución ×4 o pasar a vector","En Módulos de IA.",()=>{cerrar();ModulosIA.abrir();}));
  g.appendChild(tarjeta("🖼","Mis imágenes","Subir y ver todas tus imágenes.",()=>{cerrar();irARail("Mis imágenes");}));
  c.appendChild(g);
}
function fondo(c){
  c.innerHTML=`<p class="hub-mig">Elige:</p>`;const g=$("div","hub-g");
  g.appendChild(tarjeta("🌄","Fondo editable","Cambia cielo, colinas, suelo y árboles.",()=>{const s=S();s.curScene().fondo={id:"param",p:{}};s.changed&&s.changed();s.renderProps&&s.renderProps();cerrar();s.say&&s.say("Fondo editable puesto. Cámbialo en «Escena».");}));
  g.appendChild(tarjeta("🏞","Fondos listos y mis fondos","Ver la lista y subir el tuyo.",()=>{cerrar();irARail("Fondos");}));
  c.appendChild(g);
}
function irARail(nombre){const rb=[...document.querySelectorAll("#rail .rb")].find(b=>b.textContent.includes(nombre));if(rb)rb.click();}
function abrir(){pila=[inicio];pintar();}
window.HubPersonajes={abrir,cerrar};
})();

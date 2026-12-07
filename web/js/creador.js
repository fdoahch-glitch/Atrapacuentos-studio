/* Atrapacuentos Studio · Creador de personajes.
   «Crear personaje» → eliges el tipo (humanoide, cuadrúpedo, bípedo, reptil, serpiente, sin huesos) → lo armas por partes con una vista previa
   que camina y habla → queda con el esqueleto puesto, listo para caminar, hablar, saltar, agacharse y dormir.
   Todo lo que eliges (forma, colores, texturas, proporciones) se guarda como parámetros: se puede volver a editar en cualquier momento. */
(function(){
"use strict";
const A=window.SerieArt,CA=window.CreadorArte,Rig=new Proxy({},{get:(_,k)=>window.SerieRig[k]});   /* el motor de personajes se carga después de este archivo */
const $=id=>document.getElementById(id);
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const rid=()=>"c"+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-3);

const TIPOS=[
 {id:"humanoide",e:"🧍",n:"Humanoide",d:"Una persona: cabeza, brazos y piernas. Se ve de frente y de perfil."},
 {id:"cuadrupedo",e:"🐕",n:"Cuadrúpedo",d:"Perro, gato, caballo, oso… cuatro patas y cola."},
 {id:"bipedo",e:"🦖",n:"Bípedo",d:"Dinosaurio, ave, canguro: dos patas fuertes, cola y cabeza."},
 {id:"reptil",e:"🦎",n:"Reptil",d:"Iguana, lagarto, cocodrilo: cuatro patas cortas y cola larga."},
 {id:"serpiente",e:"🐍",n:"Serpiente",d:"Un cuerpo largo que ondula, sin patas."},
 {id:"sinhuesos",e:"🖼",n:"Sin huesos",d:"Una sola imagen (tu dibujo o foto) que respira y flota."}];
const BASE_HUM=Object.assign({},A.HUM_BASE,{piel:"#f3c9a0",pelo:"#6b4528",camisa:"#4fae64",pantalon:"#3a6ab5",zapato:"#5b3a22",pelo_estilo:"corto",gorro:null,cabeza_forma:"redonda",ojo_color:"#3a2a1c",ojo_tam:1,cabeza_tam:1,altura:1,grosor:1,piernas:1,corto:false});
const OPC={
  forma:[["redonda","Redonda"],["ovalada","Ovalada"],["cuadrada","Cuadrada"],["corazon","Corazón"]],
  pelo:[["corto","Corto"],["largo","Largo"],["coletas","Coletas"],["puntas","Puntas"],["rizado","Rizado"],["mono","Moño"],["flequillo","Flequillo"],["calvo","Sin pelo"]],
  especies:[["","La misma"],["vaca","Vaca"],["caballo","Caballo"],["cerdo","Cerdo"],["oveja","Oveja"],["cabra","Cabra"],["sauro","Cuello largo (Aracar)"],["trice","Triceratops"],["stego","Estegosaurio"],["diplo","Diplodocus"],["anqui","Anquilosaurio"],["lagarto","Lagarto"],["cocodrilo","Cocodrilo"],["iguana","Iguana"],["tortuga","Tortuga"]],
  hocico:[["corto","Corto"],["medio","Medio"],["largo","Largo"],["redondo","Redondo"]],
  hocico2:[["corto","Corto"],["medio","Medio"],["largo","Largo"]],
  orejas:[["ninguna","Sin orejas"],["puntiagudas","Puntiagudas"],["caidas","Caídas"],["redondas","Redondas"]],
  cola:[["corta","Corta"],["larga","Larga"],["esponjosa","Esponjosa"]],
  pupila:[["redonda","Redonda"],["rendija","Rendija (reptil)"],["horizontal","Horizontal (cabra)"]],
  patron:[["liso","Liso"],["manchas","Manchas"],["rayas","Rayas"],["puntos","Puntos"],["escamas","Escamas"],["rombos","Rombos"],["franjas","Franjas (dino)"]],
  patron_z:[["","Igual que el resto"],["liso","Liso"],["manchas","Manchas"],["rayas","Rayas"],["puntos","Puntos"],["escamas","Escamas"],["rombos","Rombos"],["franjas","Franjas"]],
  cresta:[["ninguna","Ninguna"],["espinas","Espinas"],["cuernos","Cuernos"]]
};
/* qué se puede cambiar de cada tipo, por pestañas */
const CTRL={
 humanoide:[
  ["Cabeza",[["cabeza_forma","Forma de la cabeza","sel",OPC.forma],["cabeza_tam","Tamaño de la cabeza","rng",.8,1.3,.01],["piel","Color de piel","col"],["ojo_color","Color de los ojos","col"],["ojo_tam","Tamaño de los ojos","rng",.7,1.25,.01],["pelo_estilo","Peinado","sel",OPC.pelo],["pelo","Color del pelo","col"],["gorro","Sombrero","opc"],["lentes","Lentes","opc"]]],
  ["Cuerpo",[["altura","Altura","rng",.8,1.25,.01],["grosor","Grosor (flaco ↔ ancho)","rng",.75,1.3,.01],["piernas","Largo de las piernas","rng",.8,1.3,.01]]],
  ["Ropa",[["camisa","Color de la polera","col"],["camisa_tex","Textura de la polera","tex","camisa"],["pantalon","Color del pantalón","col"],["pantalon_tex","Textura del pantalón","tex","pantalon"],["corto","Pantalón corto","chk"],["zapato","Color de los zapatos","col"],["capa","Capa","opc"],["mochila","Mochila","opc"],["bufanda","Bufanda","opc"]]]],
 cuadrupedo:[
  ["Cuerpo",[["cuerpo_largo","Largo del cuerpo","rng",.75,1.35,.01],["grosor","Grosor del cuerpo","rng",.7,1.4,.01],["cola","Cola","sel",OPC.cola],["cola_largo","Largo de la cola","rng",.4,2,.01],["cola_g","Grosor de la cola","rng",.4,2,.01]]],
  ["Cabeza",[["cabeza_tam","Tamaño de la cabeza","rng",.5,1.8,.01],["hocico","Tipo de hocico","sel",OPC.hocico],["hocico_largo","Largo del hocico","rng",.4,2,.01],["hocico_alto","Alto del hocico","rng",.5,1.8,.01],["orejas","Orejas","sel",OPC.orejas],["pupila","Pupila","sel",OPC.pupila],["ojo_color","Color de los ojos","col"],["ojo_tam","Tamaño de los ojos","rng",.7,1.4,.01]]],
  ["Cuello",[["cuello_largo","Largo del cuello","rng",.3,2.4,.01],["cuello_base","Grosor en la base (hombros)","rng",.4,2,.01],["cuello_cabeza","Grosor junto a la cabeza","rng",.4,2,.01]]],
  ["Patas",[["patas","Largo de las patas","rng",.6,1.4,.01],["muslo_g","Grosor arriba (muslo)","rng",.5,2,.01],["canilla_g","Grosor abajo (canilla y pie)","rng",.5,2,.01]]],
  ["Mezclar especies",[["parte_cabeza","Cabeza y cuello de…","sel",OPC.especies],["parte_patas","Patas de…","sel",OPC.especies],["parte_cola","Cola de…","sel",OPC.especies]]],
  ["Colores y piel",[["c1","Color principal","col"],["c2","Vientre y hocico","col"],["c3","Color de manchas","col"],["patron","Patrón general","sel",OPC.patron]]],
  ["Pintura por zonas",[["patron_cabeza","Dibujo en cabeza","sel",OPC.patron_z],["c3_cabeza","Color del dibujo en cabeza","opc"],["c_cabeza","Color propio de cabeza","opc"],["patron_cuerpo","Dibujo en cuerpo","sel",OPC.patron_z],["c3_cuerpo","Color del dibujo en cuerpo","opc"],["c_cuerpo","Color propio de cuerpo","opc"],["patron_patas","Dibujo en patas","sel",OPC.patron_z],["c3_patas","Color del dibujo en patas","opc"],["c_patas","Color propio de patas","opc"],["patron_cola","Dibujo en cola","sel",OPC.patron_z],["c3_cola","Color del dibujo en cola","opc"],["c_cola","Color propio de cola","opc"]]],
 ],
 reptil:[
  ["Cuerpo",[["cuerpo_largo","Largo del cuerpo","rng",.75,1.35,.01],["grosor","Grosor del cuerpo","rng",.7,1.4,.01],["cresta","Cresta del lomo","sel",OPC.cresta],["cola_largo","Largo de la cola","rng",.4,2,.01],["cola_g","Grosor de la cola","rng",.4,2,.01]]],
  ["Cabeza",[["cabeza_tam","Tamaño de la cabeza","rng",.5,1.8,.01],["hocico","Tipo de hocico","sel",OPC.hocico2],["hocico_largo","Largo del hocico","rng",.4,2,.01],["hocico_alto","Alto del hocico","rng",.5,1.8,.01],["pupila","Pupila","sel",OPC.pupila],["ojo_color","Color de los ojos","col"],["ojo_tam","Tamaño de los ojos","rng",.7,1.4,.01]]],
  ["Cuello",[["cuello_largo","Largo del cuello","rng",.3,2.4,.01],["cuello_base","Grosor en la base (hombros)","rng",.4,2,.01],["cuello_cabeza","Grosor junto a la cabeza","rng",.4,2,.01]]],
  ["Patas",[["patas","Largo de las patas","rng",.6,1.5,.01],["muslo_g","Grosor arriba (muslo)","rng",.5,2,.01],["canilla_g","Grosor abajo (canilla y pie)","rng",.5,2,.01]]],
  ["Mezclar especies",[["parte_cabeza","Cabeza y cuello de…","sel",OPC.especies],["parte_patas","Patas de…","sel",OPC.especies],["parte_cola","Cola de…","sel",OPC.especies]]],
  ["Colores y piel",[["c1","Color principal","col"],["c2","Vientre","col"],["c3","Color de escamas y cresta","col"],["patron","Patrón general","sel",OPC.patron]]],
  ["Pintura por zonas",[["patron_cabeza","Dibujo en cabeza","sel",OPC.patron_z],["c3_cabeza","Color del dibujo en cabeza","opc"],["c_cabeza","Color propio de cabeza","opc"],["patron_cuerpo","Dibujo en cuerpo","sel",OPC.patron_z],["c3_cuerpo","Color del dibujo en cuerpo","opc"],["c_cuerpo","Color propio de cuerpo","opc"],["patron_patas","Dibujo en patas","sel",OPC.patron_z],["c3_patas","Color del dibujo en patas","opc"],["c_patas","Color propio de patas","opc"],["patron_cola","Dibujo en cola","sel",OPC.patron_z],["c3_cola","Color del dibujo en cola","opc"],["c_cola","Color propio de cola","opc"]]],
 ],
 bipedo:[
  ["Cuerpo",[["cuerpo_largo","Largo del cuerpo y cola","rng",.75,1.35,.01],["grosor","Grosor","rng",.7,1.4,.01],["cola","Cola","sel",OPC.cola],["cola_largo","Largo de la cola","rng",.4,2,.01],["brazos","Tiene bracitos","chk"],["cresta","Espinas en el lomo","sel",OPC.cresta]]],
  ["Cabeza",[["cabeza_tam","Tamaño de la cabeza","rng",.5,1.8,.01],["hocico","Tipo de hocico","sel",OPC.hocico2],["hocico_largo","Largo del hocico","rng",.4,2,.01],["pico","Pico (ave)","chk"],["pupila","Pupila","sel",OPC.pupila],["ojo_color","Color de los ojos","col"],["ojo_tam","Tamaño de los ojos","rng",.7,1.4,.01]]],
  ["Cuello",[["cuello_largo","Largo del cuello","rng",.3,2.4,.01]]],
  ["Patas",[["patas","Largo de las patas","rng",.7,1.4,.01]]],
  ["Colores y piel",[["c1","Color principal","col"],["c2","Vientre y hocico","col"],["c3","Color de rayas y espinas","col"],["patron","Patrón general","sel",OPC.patron]]],
  ["Pintura por zonas",[["patron_cabeza","Dibujo en cabeza","sel",OPC.patron_z],["c3_cabeza","Color del dibujo en cabeza","opc"],["c_cabeza","Color propio de cabeza","opc"],["patron_cuerpo","Dibujo en cuerpo","sel",OPC.patron_z],["c3_cuerpo","Color del dibujo en cuerpo","opc"],["c_cuerpo","Color propio de cuerpo","opc"],["patron_patas","Dibujo en patas","sel",OPC.patron_z],["c3_patas","Color del dibujo en patas","opc"],["c_patas","Color propio de patas","opc"],["patron_cola","Dibujo en cola","sel",OPC.patron_z],["c3_cola","Color del dibujo en cola","opc"],["c_cola","Color propio de cola","opc"]]],
 ],
 serpiente:[
  ["Cuerpo",[["cuerpo_largo","Largo","rng",.7,1.4,.01],["grosor","Grosor","rng",.6,1.5,.01]]],
  ["Cabeza",[["hocico","Hocico","sel",OPC.hocico2],["pupila","Pupila","sel",OPC.pupila],["ojo_color","Color de los ojos","col"],["ojo_tam","Tamaño de los ojos","rng",.7,1.4,.01]]],
  ["Colores y piel",[["c1","Color principal","col"],["c2","Vientre","col"],["c3","Color del patrón","col"],["patron","Patrón","sel",OPC.patron]]]]
};
const OPC_DEF={gorro:"#d9b878",lentes:"#2a2a2a",capa:"#6a3fb5",mochila:"#d9602b",bufanda:"#d33f49"};
const TEXT=[["liso","Liso"],["rayas","Rayas"],["puntos","Puntos"],["cuadros","Cuadros"],["zigzag","Zigzag"],["franjas","Franjas (dinosaurio)"],["degradado","Degradado"],["escamas","Escamas"],["manchas","Manchas"],["imagen","Imagen mía"],["pintura","Pintada por mí"]];
const ACCIONES=[["quieto","Quieto"],["caminar","Caminar"],["hablar","Hablar"],["saludar","Saludar"],["saltar","Saltar"],["agacharse","Agacharse"],["dormir","Dormir"]];

/* ---------- estilo ---------- */
function css(){if($("creadorCss"))return;const s=el("style");s.id="creadorCss";s.textContent=`
#crDlg .mbox{max-width:1040px;width:100%;padding:0;overflow:hidden;display:flex;flex-direction:column;max-height:94vh}
#crDlg .crHead{padding:14px 18px 6px}#crDlg .crHead h2{margin:0}#crDlg .crHead p{margin:2px 0 0;opacity:.7;font-size:12px}
#crDlg .crBody{display:grid;grid-template-columns:380px minmax(0,1fr);gap:14px;padding:8px 18px;overflow:auto;min-height:0}
#crDlg .crPrev{display:flex;flex-direction:column;gap:8px}#crDlg canvas.pv{width:100%;aspect-ratio:380/430;background:linear-gradient(#cfe9f7,#eaf6ee 70%,#9fd27f 70%);border-radius:12px;border:1px solid #3a4064}
#crDlg .crAcc{display:flex;flex-wrap:wrap;gap:5px}#crDlg .crAcc button,#crDlg .crTabs button{padding:6px 10px;border-radius:99px;font-size:12px}
#crDlg .crAcc button.on,#crDlg .crTabs button.on{background:#7a5cff}
#crDlg .crTabs{display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap}
#crDlg .crCtl{display:flex;flex-direction:column;gap:9px}
#crDlg .crRow{display:grid;grid-template-columns:150px minmax(0,1fr);gap:8px;align-items:center}
#crDlg .crRow>span{opacity:.85;font-size:12.5px}#crDlg .crRow input[type=range]{width:100%}#crDlg .crRow input[type=color]{width:46px;height:28px;border:0;padding:0;background:none}
#crDlg select{background:#12141c;color:#fff;border:1px solid #343a58;border-radius:8px;padding:6px}
#crDlg .crTex{background:#171a2c;border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px}
#crDlg .crFoot{display:flex;gap:10px;align-items:center;padding:12px 18px;border-top:1px solid #2a2f45;flex-wrap:wrap}
#crDlg .crFoot input[type=text]{flex:1;min-width:160px;background:#12141c;color:#fff;border:1px solid #343a58;border-radius:8px;padding:8px}
#crTipos{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;padding:8px 18px 16px}
#crTipos .crT{background:#2b3050;border:2px solid transparent;border-radius:14px;padding:14px;cursor:pointer;text-align:left;color:#fff;font:inherit;display:flex;flex-direction:column;gap:4px}
#crTipos .crT:hover{border-color:#ffb347;background:#3a3560}#crTipos .crT big{font-size:34px;line-height:1}#crTipos .crT b{font-size:15px}#crTipos .crT span{font-size:12px;opacity:.75}
#crPaint .mbox{max-width:520px}#crPaint canvas{width:100%;aspect-ratio:1;background:#fff;border-radius:10px;touch-action:none;cursor:crosshair}
@media (max-width:900px){#crDlg .crBody{grid-template-columns:1fr}}`;document.head.appendChild(s);}

/* ---------- estado del editor ---------- */
let E=null;   /* {tipo,P,nombre,item,def,raf,t0,accion,vista,pestana,tmr} */
function cerrar(){
  if(!E)return;cancelAnimationFrame(E.raf);if(E.def)try{Rig.liberar(E.def);}catch(e){}
  const d=$("crDlg");if(d)d.remove();E=null;if(CA)CA.alCargarTex=null;
}
function baseDe(tipo){return tipo==="humanoide"?JSON.parse(JSON.stringify(BASE_HUM)):JSON.parse(JSON.stringify(CA.BASE[tipo]));}
function construir(tipo,P){return tipo==="humanoide"?A.humano(P):CA.criatura(tipo,P);}
function refDe(tipo){return tipo==="humanoide"?"hum:nino":"cr:"+tipo;}
function tipoDe(ref){return ref&&ref.startsWith("cr:")?ref.slice(3):"humanoide";}

/* ---------- 1) elegir qué crear ---------- */
function abrir(){
  css();cerrar();
  const d=el("div","modal");d.id="crDlg";d.innerHTML=`<div class="mbox"><div class="crHead"><h2>🧬 Crear personaje</h2><p>¿Qué quieres crear? Todos nacen con su esqueleto puesto: caminan, hablan, saltan, se agachan y duermen sin que tengas que hacer nada más.</p></div><div id="crTipos"></div><div class="crFoot"><span style="flex:1"></span><button id="crX">Cancelar</button></div></div>`;
  document.body.appendChild(d);d.addEventListener("pointerdown",e=>{if(e.target===d)d.remove();});
  const g=d.querySelector("#crTipos");
  for(const t of TIPOS){const b=el("button","crT",`<big>${t.e}</big><b>${t.n}</b><span>${t.d}</span>`);b.onclick=()=>{d.remove();if(t.id==="sinhuesos")sinHuesos();else editor({tipo:t.id});};g.appendChild(b);}
  if(window.AgregarPersonaje){const b=el("button","crT",`<big>📷</big><b>Agregar personaje</b><span>Sube una imagen: el programa sugiere esqueleto, especie y colores.</span>`);b.id="crAgregar";b.onclick=()=>{d.remove();window.AgregarPersonaje.abrir();};g.appendChild(b);}
  d.querySelector("#crX").onclick=()=>d.remove();
}
function sinHuesos(){
  const d=el("div","modal");d.id="crDlg";d.innerHTML=`<div class="mbox" style="max-width:520px"><div class="crHead"><h2>🖼 Personaje sin huesos</h2><p>Una sola imagen que se mueve, respira y flota. Sirve para objetos, fantasmas, nubes, planetas o cualquier dibujo que no necesite brazos ni piernas.</p></div><div class="crFoot" style="flex-direction:column;align-items:stretch"><button id="crSubir" class="pri">📁 Subir mi imagen (PNG sin fondo)</button><button id="crDibujar">✏️ Dibujar desde cero</button><button id="crX">Cancelar</button></div></div>`;
  document.body.appendChild(d);d.querySelector("#crX").onclick=()=>d.remove();
  const ir=txt=>{d.remove();const rb=[...document.querySelectorAll("#rail .rb")].find(b=>/imágenes/i.test(b.textContent));if(rb)rb.click();setTimeout(()=>{const t=[...document.querySelectorAll("#libBody .tile.add")].find(x=>/Elemento/i.test(x.textContent));if(t)t.click();},200);};
  d.querySelector("#crSubir").onclick=ir;
  d.querySelector("#crDibujar").onclick=()=>{d.remove();const rb=[...document.querySelectorAll("#rail .rb")].find(b=>/Dibujo/i.test(b.textContent));if(rb)rb.click();};
}

/* ---------- 2) editor ---------- */
function editor(o){
  css();cerrar();
  const tipo=o.tipo,item=o.item||null,T=TIPOS.find(t=>t.id===tipo);
  const P=Object.assign(baseDe(tipo),o.pal||{});
  E={tipo,P,item,nombre:o.nombre||(item&&item.ficha&&item.ficha.nombre)||T.n,def:null,accion:"caminar",vista:tipo==="humanoide"?"":"",pestana:o.pestana==="partes"?CTRL[tipo].length:0,t0:performance.now(),raf:0,tmr:0,listo:false};
  const d=el("div","modal");d.id="crDlg";
  d.innerHTML=`<div class="mbox"><div class="crHead"><h2>${T.e} ${item?"Editar":"Crear"} · ${T.n}</h2><p>Cambia lo que quieras: la vista previa camina y habla con el esqueleto real del programa.</p></div>
   <div class="crBody"><div class="crPrev"><canvas class="pv" id="crPv" width="380" height="430"></canvas><div class="crAcc" id="crAcc"></div>${tipo==="humanoide"?`<div class="crAcc" id="crVista"><button data-v="" class="on">De frente</button><button data-v="perfil">De perfil</button></div>`:""}</div>
   <div><div class="crTabs" id="crTabs"></div><div class="crCtl" id="crCtl"></div></div></div>
   <div class="crFoot"><input type="text" id="crNom" maxlength="30" placeholder="Nombre del personaje"><label style="display:flex;gap:6px;align-items:center;font-size:12px"><input type="checkbox" id="crGuardar" checked> Guardar en «Mis personajes»</label><button id="crOk" class="pri">${item?"Guardar cambios":"✅ Crear personaje"}</button><button id="crX">Cancelar</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector("#crNom").value=E.nombre;d.querySelector("#crNom").oninput=e=>{E.nombre=e.target.value;};
  d.querySelector("#crX").onclick=cerrar;d.querySelector("#crOk").onclick=aceptar;
  if(item)d.querySelector("#crGuardar").closest("label").style.display="none";
  const acc=d.querySelector("#crAcc");
  for(const [k,n] of ACCIONES){if(tipo==="serpiente"&&["saltar","saludar"].includes(k))continue;if(tipo!=="humanoide"&&tipo!=="bipedo"&&k==="saludar")continue;
    const b=el("button",k===E.accion?"on":"",n);b.onclick=()=>{E.accion=k;E.t0=performance.now();[...acc.children].forEach(x=>x.classList.toggle("on",x===b));};acc.appendChild(b);}
  const vb=d.querySelector("#crVista");if(vb)vb.querySelectorAll("button").forEach(b=>b.onclick=()=>{E.vista=b.dataset.v;vb.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));});
  pestanas();reconstruir(true);
  E.raf=requestAnimationFrame(bucle);
  CA.alCargarTex=()=>reconstruir(false);
}
function pestanas(){
  const tabs=$("crTabs");tabs.innerHTML="";const lista=CTRL[E.tipo];
  lista.forEach(([n],i)=>{const b=el("button",i===E.pestana?"on":"",n);b.onclick=()=>{E.pestana=i;pestanas();};tabs.appendChild(b);});
  const conPartes=E.tipo!=="humanoide";
  if(conPartes){const i=lista.length,b=el("button",i===E.pestana?"on":"","🧩 Partes");b.onclick=()=>{E.pestana=i;pestanas();};tabs.appendChild(b);
    const i2=lista.length+1,b2=el("button",i2===E.pestana?"on":"","🚶 Cómo camina");b2.onclick=()=>{E.pestana=i2;pestanas();};tabs.appendChild(b2);
    if(window.RefAjuste&&RefAjuste.PARAMS[E.tipo]){const i3=lista.length+2,b3=el("button",i3===E.pestana?"on":"","🖼 Imagen de referencia");b3.onclick=()=>{E.pestana=i3;pestanas();};tabs.appendChild(b3);}}
  const c=$("crCtl");c.innerHTML="";
  if(conPartes&&E.pestana===lista.length){partesPanel(c);return;}
  if(conPartes&&E.pestana===lista.length+1){caminarPanel(c);return;}
  if(conPartes&&E.pestana===lista.length+2){refPanel(c);return;}
  for(const ct of lista[E.pestana][1])c.appendChild(control(ct));
}
/* ---------- Imagen de referencia (tela de cebolla) + Regenerar ---------- */
function refPanel(c){
  const R=E.ref;
  c.appendChild(el("p","",`<small style="opacity:.75;line-height:1.45">Sube un dibujo del animal <b>de lado</b>. Queda detrás del personaje, en transparencia. Muévelo hasta que quede sobre el personaje y toca <b>Regenerar</b>: el cuello, las patas, la cola y la cabeza cambian para calzar con la imagen.</small>`));
  const subir=el("button","",R?"📁 Cambiar imagen":"📁 Subir imagen de referencia");
  subir.onclick=()=>{const f=el("input");f.type="file";f.accept="image/*";f.onchange=()=>{const fl=f.files[0];if(!fl)return;const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{
    try{const ref=RefAjuste.desdeImagen(im),d=E.def;if(!d)throw new Error("Espera un momento a que cargue el personaje.");
      const rc=RefAjuste.rectInicial(ref,d),sil=RefAjuste.silueta(d),a=RefAjuste.iou(sil,RefAjuste.mascara(ref,rc,false,d)),b=RefAjuste.iou(sil,RefAjuste.mascara(ref,rc,true,d));
      E.ref={img:ref,rect:rc,base:Object.assign({},rc),flip:b>a,op:.5,charAlpha:.75,show:true,dx:0,dy:0,esc:1};pestanas();}
    catch(e){alert(e.message||e);}};im.src=rd.result;};rd.readAsDataURL(fl);};f.click();};
  c.appendChild(subir);
  if(!R)return;
  const sl=(t,k,mn,mx,st,fn)=>{const w=el("div");w.style.cssText="display:flex;gap:8px;align-items:center";const i=el("input");i.type="range";i.min=mn;i.max=mx;i.step=st;i.value=R[k];const v=el("small","",(+i.value).toFixed(2));v.style.cssText="width:42px;opacity:.7";
    i.oninput=()=>{R[k]=+i.value;v.textContent=(+i.value).toFixed(2);if(fn)fn();};w.append(i,v);return fila(t,w);};
  const mueve=()=>{const b=R.base,w=b.w*R.esc,h=b.h*R.esc;R.rect={x:b.x+b.w/2-w/2+R.dx,y:b.y+b.h-h+R.dy,w,h};};
  c.append(sl("Transparencia de la imagen","op",.1,1,.05),sl("Transparencia del personaje","charAlpha",.2,1,.05),sl("Mover ← →","dx",-250,250,1,mueve),sl("Mover ↑ ↓","dy",-200,200,1,mueve),sl("Tamaño de la imagen","esc",.5,1.8,.01,mueve));
  const fl=el("button","","↔ Voltear la imagen");fl.onclick=()=>{R.flip=!R.flip;};
  const sh=el("button","",R.show?"👁 Ocultar":"👁 Mostrar");sh.onclick=()=>{R.show=!R.show;pestanas();};
  const info=el("div");info.style.cssText="margin:8px 0;font-size:13px;min-height:18px";
  const gen=el("button","pri","🔄 Regenerar: ajustar el personaje a la imagen");
  gen.onclick=async()=>{if(gen.disabled)return;gen.disabled=true;const P0=Object.assign({},E.P);
    try{const r=await RefAjuste.ajustar(E.tipo,E.P,R.img,R.rect,R.flip,(p,m)=>{info.textContent="Ajustando… "+Math.round(p*100)+"% · parecido "+Math.round(m*100)+"%";});
      Object.assign(E.P,r.P);E.P._antesRegenerar=P0;R.rect=r.rect;R.flip=r.flip;R.base=Object.assign({},r.rect);R.esc=1;R.dx=0;R.dy=0;reconstruir(true);info.style.color="#7ee787";info.textContent="Listo"+(r.esp?" (especie base: "+r.esp+")":"")+": el parecido pasó de "+Math.round(r.inicial*100)+"% a "+Math.round(r.iou*100)+"%. Puedes afinar a mano en las otras pestañas.";}
    catch(e){info.style.color="#ffb347";info.textContent=String(e.message||e);}
    gen.disabled=false;};
  const des=el("button","","↩ Deshacer regenerar");des.onclick=()=>{const a=E.P._antesRegenerar;if(!a)return;for(const k of Object.keys(E.P))if(k!=="_antesRegenerar"&&!(k in a))delete E.P[k];Object.assign(E.P,a);delete E.P._antesRegenerar;reconstruir(true);info.textContent="Volví a como estaba antes de regenerar.";};
  const col=el("button","","🎨 Tomar colores y patrón de la imagen");col.onclick=()=>{try{const b=RefAjuste.cajaDe(R.img),pal=window.AjusteProc.paleta(R.img,b);Object.assign(E.P,pal);reconstruir(true);info.style.color="#7ee787";info.textContent="Colores y patrón tomados de la imagen ("+(pal.patron||"liso")+").";}catch(e){info.textContent=String(e.message||e);}};
  const q=el("button","","🗑 Quitar la imagen");q.onclick=()=>{E.ref=null;pestanas();};
  const fila2=el("div");fila2.style.cssText="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px";fila2.append(fl,sh,col,des,q);
  c.append(el("div","",""),gen,info,fila2);
}
/* ---------- Cómo camina: ciclo base + ajustes finos (se guarda como ciclo propio del proyecto) ---------- */
const GP=[["hz","Velocidad de pasos",.4,2.2,.05,1],["aw","Balanceo de las piernas",0,2,.05,1],["bob","Rebote del cuerpo",0,3,.05,1],["lean","Inclinación hacia adelante",-.2,.3,.01,0],["lift","Altura de la pisada",0,2,.05,1],["stride","Largo del paso",.4,1.6,.05,1],["duty","Tiempo con el pie en el suelo",.5,.85,.01,.62]];
function gaitBase(ci){const S=window.Serie,G=(S&&S.GAITS)||{};return Object.assign({},(G[ci||"normal"]||{g:{}}).g);}
function gaitActual(){const c=E&&E.P.caminar;if(!c)return {};return Object.assign(gaitBase(c.ciclo),c.g||{});}
function caminarPanel(c){
  const P=E.P,S=window.Serie,G=(S&&S.GAITS)||{normal:{n:"Caminar normal"}},cam=P.caminar=P.caminar||{ciclo:"normal",g:{}};
  c.appendChild(el("p","",`<small style="opacity:.75;line-height:1.45">Elige cómo camina y ajusta cada detalle. La vista previa (botón «Caminar») lo muestra. Se guarda como un ciclo propio del proyecto.</small>`));
  const sel=el("select");for(const [k,v] of Object.entries(G)){const o=el("option","",esc(v.n));o.value=k;sel.appendChild(o);}sel.value=cam.ciclo||"normal";
  c.appendChild(fila("Forma de caminar",sel));
  const filas=el("div");filas.style.cssText="display:flex;flex-direction:column;gap:9px;margin-top:8px";c.appendChild(filas);
  const pinta=()=>{filas.innerHTML="";const base=gaitActual();
    for(const [k,l,mn,mx,st,d] of GP){const w=el("div");w.style.cssText="display:flex;gap:8px;align-items:center";const i=el("input");i.type="range";i.min=mn;i.max=mx;i.step=st;i.value=base[k]!=null?base[k]:d;
      const v=el("small","",(+i.value).toFixed(2));v.style.cssText="width:38px;opacity:.7";i.oninput=()=>{cam.g[k]=+i.value;v.textContent=(+i.value).toFixed(2);E.accion="caminar";};w.append(i,v);filas.appendChild(fila(l,w));}};
  sel.onchange=()=>{cam.ciclo=sel.value;cam.g={};E.accion="caminar";pinta();};pinta();
  const b=el("button","","▶ Probar caminando");b.onclick=()=>{E.accion="caminar";E.t0=performance.now();};c.appendChild(b);
}
/* ---------- Editar partes: reemplazar piezas por tus dibujos ---------- */
const PROMPT_PARTES=`Te paso una plantilla con las partes de un dinosaurio, cada una con su nombre, ya en su posición. Redibuja SOLO esas partes con el diseño del personaje que te indico, en el mismo estilo de mi referencia. Reglas: (1) mantén cada parte en el mismo lugar, tamaño y orientación de la plantilla; (2) cada parte separada de las demás, fondo verde plano #00FF00, sin sombras en el suelo; (3) muslo y canilla de cada pata como piezas distintas, con los extremos redondeados y largos para que se solapen al doblar la rodilla; (4) no cambies el diseño entre partes (mismos colores y textura); (5) no agregues partes nuevas ni escribas texto.`;
function plantillaPartes(){
  const d=E.def;if(!d)return;const c=el("canvas");c.width=Math.ceil(d.w);c.height=Math.ceil(d.h);const g=c.getContext("2d");
  g.fillStyle="#00ff00";g.fillRect(0,0,c.width,c.height);
  for(const p of d.piezas){if(p.img&&typeof p.img!=="string"){g.drawImage(p.img,p.x,p.y,p.w,p.h);}
    g.fillStyle="#000";g.font="bold 15px sans-serif";g.textAlign="center";g.fillText(p.n,p.x+p.w/2,p.y+p.h/2);}
  const a=el("a");a.download="plantilla-partes.png";a.href=c.toDataURL("image/png");a.click();
}
function partesPanel(c){
  const R=E.P.reemplazos=E.P.reemplazos||{};
  c.appendChild(el("p","",`<small style="opacity:.75;line-height:1.45">Cambia el dibujo de cualquier parte por una imagen tuya (PNG sin fondo). Conserva su giro, la IK de las patas y el balanceo. Descarga la plantilla, pásala a ChatGPT o Gemini con el texto de abajo y sube cada parte que te devuelvan.</small>`));
  const b=el("button","","⭳ Descargar plantilla de partes");b.onclick=plantillaPartes;c.appendChild(b);
  const ta=el("textarea");ta.readOnly=true;ta.rows=5;ta.value=PROMPT_PARTES;ta.style.cssText="width:100%;font-size:11px;background:#14161f;color:#cfd3e6;border:1px solid #3a4160;border-radius:8px;padding:6px";c.appendChild(ta);
  const cp=el("button","","📋 Copiar el texto");cp.onclick=()=>{try{navigator.clipboard.writeText(PROMPT_PARTES);}catch(e){ta.select();document.execCommand&&document.execCommand("copy");}};c.appendChild(cp);
  const lista=(E.def&&E.def.piezas||[]).filter(p=>!/^(sombra)/.test(p.n));
  for(const p of lista){
    const r=R[p.n],w=el("div","crRow");w.style.flexWrap="wrap";w.appendChild(el("span","",`<b>${esc(p.n)}</b>${r?" ✔":""}`));
    const up=el("button","",r?"📁 Cambiar":"📁 Reemplazar");
    up.onclick=()=>{const f=el("input");f.type="file";f.accept="image/*";f.onchange=()=>{const fl=f.files[0];if(!fl)return;const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{
      const k=Math.min(1,420/Math.max(im.width,im.height)),cv=el("canvas");cv.width=Math.max(1,Math.round(im.width*k));cv.height=Math.max(1,Math.round(im.height*k));cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);
      R[p.n]={img:cv.toDataURL("image/png"),ar:cv.width/cv.height,s:1,dx:0,dy:0};reconstruir(true);pestanas();};im.src=rd.result;};rd.readAsDataURL(fl);};f.click();};
    w.appendChild(up);
    if(r){
      const sl=(t,k,mn,mx,st)=>{const i=el("input");i.type="range";i.min=mn;i.max=mx;i.step=st;i.value=r[k]||(k==="s"?1:0);i.title=t;i.style.width="84px";i.oninput=()=>{r[k]=+i.value;reconstruir();};return i;};
      w.append(sl("Tamaño","s",.4,2.4,.02),sl("← →","dx",-120,120,1),sl("↑ ↓","dy",-120,120,1));
      const rs=el("button","","↺");rs.title="Volver al dibujo original";rs.onclick=()=>{delete R[p.n];reconstruir(true);pestanas();};w.appendChild(rs);
    }
    c.appendChild(w);
  }
}
const nuevo=()=>{E.nuevo=true;};
function fila(l,w){const r=el("div","crRow");r.appendChild(el("span","",esc(l)));r.appendChild(w);return r;}
function control([k,l,t,a,b,c]){
  const P=E.P;
  if(t==="col"){const i=el("input");i.type="color";i.value=P[k]||"#888888";i.oninput=()=>{P[k]=i.value;reconstruir();};return fila(l,i);}
  if(t==="rng"){const w=el("div");w.style.cssText="display:flex;gap:8px;align-items:center";const i=el("input");i.type="range";i.min=a;i.max=b;i.step=c;i.value=P[k]==null?1:P[k];const v=el("small","",(+i.value).toFixed(2));v.style.cssText="width:38px;opacity:.7";i.oninput=()=>{P[k]=+i.value;v.textContent=(+i.value).toFixed(2);reconstruir();};w.append(i,v);return fila(l,w);}
  if(t==="sel"){const s=el("select");for(const [v,n] of a){const o=el("option","",esc(n));o.value=v;s.appendChild(o);}s.value=P[k]==null?a[0][0]:P[k];s.onchange=()=>{P[k]=s.value;reconstruir();};return fila(l,s);}
  if(t==="chk"){const i=el("input");i.type="checkbox";i.checked=!!P[k];i.onchange=()=>{P[k]=i.checked;reconstruir();};return fila(l,i);}
  if(t==="opc"){const w=el("div");w.style.cssText="display:flex;gap:8px;align-items:center";const ch=el("input");ch.type="checkbox";ch.checked=!!P[k];const col=el("input");col.type="color";col.value=P[k]||OPC_DEF[k]||"#d9b878";
    ch.onchange=()=>{P[k]=ch.checked?col.value:null;reconstruir();};col.oninput=()=>{if(ch.checked){P[k]=col.value;reconstruir();}};w.append(ch,col);return fila(l,w);}
  if(t==="tex"){return fila(l,texControl(k,a));}
  return el("div");
}
function texControl(k,baseKey){
  const P=E.P,w=el("div","crTex");const sp=P[k]||{t:"liso"};
  const s=el("select");for(const [v,n] of TEXT){const o=el("option","",n);o.value=v;s.appendChild(o);}s.value=sp.t||"liso";
  const r2=el("div");r2.style.cssText="display:flex;gap:8px;align-items:center;flex-wrap:wrap";
  const c2=el("input");c2.type="color";c2.value=sp.c2||"#ffffff";c2.title="Color del dibujo de la textura";
  const e=el("input");e.type="range";e.min=.5;e.max=2.5;e.step=.05;e.value=sp.e||1;e.title="Tamaño";e.style.width="110px";
  const up=el("button","","📁 Subir imagen"),pa=el("button","","🎨 Pintar");
  const set=()=>{const t=s.value;if(t==="liso"){delete P[k];}else{P[k]=Object.assign({},P[k]||{},{t,c2:c2.value,e:+e.value});}reconstruir();};
  s.onchange=()=>{if(s.value==="imagen"&&!(P[k]&&P[k].u)){up.click();return;}if(s.value==="pintura"&&!(P[k]&&P[k].u)){pa.click();return;}set();};c2.oninput=set;e.oninput=set;
  up.onclick=()=>{const f=el("input");f.type="file";f.accept="image/*";f.onchange=()=>{const fl=f.files[0];if(!fl)return;const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const cv=el("canvas");cv.width=cv.height=128;cv.getContext("2d").drawImage(im,0,0,128,128);P[k]={t:"imagen",c2:c2.value,e:+e.value,u:cv.toDataURL("image/png")};s.value="imagen";reconstruir();};im.src=rd.result;};rd.readAsDataURL(fl);};f.click();};
  pa.onclick=()=>pintar(P[k]&&P[k].u,url=>{P[k]={t:"pintura",c2:c2.value,e:+e.value,u:url};s.value="pintura";reconstruir();});
  r2.append(c2,e,up,pa);w.append(s,r2);return w;
}

/* ---------- pintar una textura desde cero ---------- */
function pintar(previa,fin){
  const d=el("div","modal");d.id="crPaint";
  d.innerHTML=`<div class="mbox"><h2>🎨 Pintar textura</h2><p>Pinta como quieras: se repite como un estampado sobre la ropa o la piel.</p><canvas id="pnCv" width="256" height="256"></canvas>
   <div style="display:flex;gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap"><input type="color" id="pnCol" value="#e8504a" style="width:46px;height:30px;border:0;padding:0;background:none"><input type="range" id="pnTam" min="2" max="48" value="14" style="width:110px"><button id="pnPin" class="on">Pincel</button><button id="pnBor">Borrador</button><button id="pnRel">Rellenar todo</button><button id="pnLim">Limpiar</button></div>
   <div class="wnav"><button id="pnX">Cancelar</button><button id="pnOk" class="pri">Usar esta textura</button></div></div>`;
  document.body.appendChild(d);
  const cv=d.querySelector("#pnCv"),g=cv.getContext("2d");g.fillStyle="#ffffff";g.fillRect(0,0,256,256);
  if(previa){const im=new Image();im.onload=()=>g.drawImage(im,0,0,256,256);im.src=previa;}
  let modo="pin",dib=false,ult=null;
  const col=()=>d.querySelector("#pnCol").value,tam=()=>+d.querySelector("#pnTam").value;
  const pos=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/r.width*256,(e.clientY-r.top)/r.height*256];};
  const trazo=(a,b)=>{g.lineCap=g.lineJoin="round";g.lineWidth=tam();g.strokeStyle=modo==="bor"?"#ffffff":col();g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();};
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);dib=true;ult=pos(e);trazo(ult,ult);};
  cv.onpointermove=e=>{if(!dib)return;const p=pos(e);trazo(ult,p);ult=p;};cv.onpointerup=()=>{dib=false;};
  const sel=m=>{modo=m;d.querySelector("#pnPin").classList.toggle("on",m==="pin");d.querySelector("#pnBor").classList.toggle("on",m==="bor");};
  d.querySelector("#pnPin").onclick=()=>sel("pin");d.querySelector("#pnBor").onclick=()=>sel("bor");
  d.querySelector("#pnRel").onclick=()=>{g.fillStyle=col();g.fillRect(0,0,256,256);};d.querySelector("#pnLim").onclick=()=>{g.fillStyle="#fff";g.fillRect(0,0,256,256);};
  d.querySelector("#pnX").onclick=()=>d.remove();
  d.querySelector("#pnOk").onclick=()=>{const o=el("canvas");o.width=o.height=128;o.getContext("2d").drawImage(cv,0,0,128,128);const url=o.toDataURL("image/png");d.remove();fin(url);};
}

/* ---------- reconstruir y dibujar la vista previa ---------- */
function reconstruir(ahora){
  clearTimeout(E.tmr);
  const hacer=()=>{if(!E)return;const old=E.def;E.listo=false;const def=construir(E.tipo,E.P);E.def=def;Rig.prep(def).then(()=>{if(E&&E.def===def)E.listo=true;if(old&&old!==def)try{Rig.liberar(old);}catch(e){}});};
  if(ahora)hacer();else E.tmr=setTimeout(hacer,70);
}
function bucle(){
  if(!E)return;E.raf=requestAnimationFrame(bucle);
  const cv=$("crPv");if(!cv||!E.def||!E.listo)return;
  const g=cv.getContext("2d"),W=cv.width,H=cv.height,t=(performance.now()-E.t0)/1000,d=E.def;
  g.clearRect(0,0,W,H);
  const vista=E.vista==="perfil"&&d.vistas&&d.vistas.perfil?"perfil":"";
  const dd=vista?d.vistas.perfil:d;
  const s=Math.min(.9*W/dd.w,.86*H/dd.h),ax=W/2-(dd.w/2-dd.feet[0])*s,ay=H*.93;
  const a=E.accion,walk=a==="caminar"?1:0,acts=[];let speak=0,vis=0;
  const ACC=Rig.ACC||{},per=(ACC[a]&&ACC[a].d)||2.4;
  if(!["quieto","caminar","hablar"].includes(a)){const u=(t%(per+.8))/per;if(u<1)acts.push({k:a,u,fe:.16,fs:.16,w:1,tt:t});}
  if(a==="hablar"){const b=.5+.5*Math.abs(Math.sin(t*6.2+Math.sin(t*1.3)*2));speak=.7*b;vis=1+Math.floor(b*3.6)%4;}
  const gt=gaitActual(),RO={ax,ay,s,flip:1,t,walk,speak,vis,hz:gt.hz||1,gait:gt,run:false,stride:gt.stride||1,velFn:()=>0,acts,aim:null,fq:1,vient:0,expr:a==="dormir"?"dormido":"",vista,fwd:0,rot:0,seed:1,alpha:1,sec:undefined};
  const RF=E.ref;
  if(RF&&RF.show&&!vista&&E.def.feet){const r=RF.rect,x=ax+(r.x-E.def.feet[0])*s,y=ay+(r.y-E.def.feet[1])*s,w=r.w*s,h=r.h*s;
    g.save();g.globalAlpha=RF.op;if(RF.flip){g.translate(x*2+w,0);g.scale(-1,1);}g.drawImage(RF.img,x,y,w,h);g.restore();RO.alpha=RF.charAlpha;}
  try{Rig.draw(g,E.def,RO);}catch(e){console.warn("Vista previa:",e);}
}

/* ---------- aceptar: crear o guardar cambios ---------- */
function aceptar(){
  const S=window.Serie,P=E.P,tipo=E.tipo,nombre=(E.nombre||"").trim()||TIPOS.find(t=>t.id===tipo).n,ref=refDe(tipo);
  const pal=JSON.parse(JSON.stringify(P)),item=E.item;delete pal._antesRegenerar;
  const gFinal=gaitActual();
  const aplicaCiclo=it=>{const c=P.caminar;if(!it||!c)return;if(c.g&&Object.keys(c.g).length){const pr=S.proj;pr.ciclos=pr.ciclos||{};const id=(it.ciclo&&it.ciclo.startsWith("mio_"))?it.ciclo:"mio_"+rid();pr.ciclos[id]={n:nombre+" (mi forma de caminar)",g:gFinal};it.ciclo=id;}else if(c.ciclo&&c.ciclo!=="normal")it.ciclo=c.ciclo;else delete it.ciclo;};
  if(item){item.ficha=Object.assign({},item.ficha,{nombre});item.pal=pal;item._dk=null;aplicaCiclo(item);if(S.changed)S.changed();if(S.renderProps)S.renderProps();if(S.draw)S.draw();if(S.renderLib)S.renderLib();cerrar();if(S.say)S.say("Personaje actualizado.");return;}
  const guardar=$("crGuardar")&&$("crGuardar").checked;
  cerrar();
  if(guardar){const pr=S.proj;pr.personajes=pr.personajes||[];pr.personajes.push({id:rid(),n:nombre,tipo,ref,pal});}
  S.addActor(ref,nombre,pal);try{aplicaCiclo(S.curItem());if(S.changed)S.changed();}catch(e){}
  if(S.say)S.say("«"+nombre+"» creado con su esqueleto. Dale ▶ para verlo caminar.");
  if(S.renderLib)S.renderLib();
}
function editarItem(it){
  if(!it||it.kind!=="actor"||!(it.ref.startsWith("hum:")||it.ref.startsWith("cr:")))return false;
  const tipo=tipoDe(it.ref),pre=it.ref.startsWith("hum:")?(A.HUM_PRE[it.ref.slice(4)]||{}):{};
  editor({tipo,item:it,pal:Object.assign({},tipo==="humanoide"?pre:{},it.pal||{})});return true;
}
/* agrega un personaje guardado de «Mis personajes» (también al arrastrarlo) */
function agregar(id){
  const S=window.Serie,c=((S.proj.personajes)||[]).find(x=>x.id===id);if(!c)return false;S.addActor(c.ref,c.n,JSON.parse(JSON.stringify(c.pal)));return true;
}
function borrar(id){const S=window.Serie,pr=S.proj;pr.personajes=(pr.personajes||[]).filter(x=>x.id!==id);if(S.changed)S.changed();if(S.renderLib)S.renderLib();}
/* miniatura de un personaje guardado: se arma y se dibuja una vez, quieto */
async function miniatura(c){
  const def=construir(c.tipo||tipoDe(c.ref),Object.assign(c.tipo==="humanoide"||c.ref.startsWith("hum:")?Object.assign({},A.HUM_PRE.nino,{gorro:null}):{},c.pal));
  await Rig.prep(def);const cv=el("canvas");cv.width=cv.height=220;const g=cv.getContext("2d");g.fillStyle="#dfeef8";g.fillRect(0,0,220,220);
  const s=Math.min(.9*220/def.w,.88*220/def.h);
  /* se dibuja grande, se mide dónde quedó el dibujo y se encuadra para que llene la miniatura */
  const tmp=el("canvas");tmp.width=tmp.height=660;const k3=3;
  Rig.draw(tmp.getContext("2d"),def,{ax:330-(def.w/2-def.feet[0])*s*k3,ay:615,s:s*k3,flip:1,t:0,walk:0,speak:0,vis:0,hz:1,gait:{},run:false,stride:1,velFn:()=>0,acts:[],aim:null,fq:1,vient:0,expr:"",vista:"",fwd:0,rot:0,seed:1,alpha:1});
  {const d=tmp.getContext("2d").getImageData(0,0,660,660).data;let x0=660,y0=660,x1=0,y1=0;for(let y=0;y<660;y+=2)for(let x=0;x<660;x+=2)if(d[(y*660+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
   if(x1>x0&&y1>y0){const bw=x1-x0,bh=y1-y0,m=Math.max(bw,bh)*1.12,cx=(x0+x1)/2,cy=(y0+y1)/2;g.drawImage(tmp,cx-m/2,cy-m/2,m,m,0,0,220,220);}else g.drawImage(tmp,0,0,660,660,0,0,220,220);}try{Rig.liberar(def);}catch(e){}return cv;
}
window.Creador={abrir,editarItem,agregar,borrar,miniatura,TIPOS,tipoDe,_editor:editor,_sinHuesos:sinHuesos,_estado:()=>E};
})();

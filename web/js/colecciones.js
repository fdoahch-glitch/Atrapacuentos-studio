/* Atrapacuentos Studio · categorías de personajes (carpetas con estilo).
   Se guardan en el programa (no en un proyecto), así están en TODOS tus proyectos. «Genéricos» son los de siempre y no se tocan.
   Cada categoría tiene 3 grupos: procedural, 2D con malla y 3D. Se pueden exportar e importar como archivo .json.
   Item: {id,n,tipo:"cat"|"mesh2d",ref,pal,def}  (cat = criatura procedural: ref es "cr:<tipo>") */
(function(){
"use strict";
const K="atr_colecciones_v1",KS="atr_colecciones_sembrado";
const GRUPOS=[["poses","🦕 Por poses (dibujos con boca)"],["proc","🧬 Procedurales (editables)"],["malla","🧩 2D con malla (tu dibujo)"],["td","🧊 3D"]];
const rid=()=>Math.random().toString(36).slice(2,9);
let cols=null;
function cargar(){if(cols)return cols;try{cols=JSON.parse(localStorage.getItem(K)||"null");}catch(e){cols=null;}
  if(!Array.isArray(cols))cols=[];
  /* primera vez: la categoría «Huellas serie» con los personajes nuevos del estilo de la serie */
  let sem=false;try{sem=localStorage.getItem(KS)==="1";}catch(e){}
  if(!sem){cols.push({id:"huellas",n:"Huellas serie",grupos:{proc:[],malla:[],td:[]}});
    try{localStorage.setItem(KS,"1");}catch(e){}guardar();}
  /* hay un solo Arackar: el de dibujos 2D con boca («Dinosaurios chilenos · dibujo»). Se quitan los Aracar procedural y con malla que se agregaban antes. */
  const h=cols.find(c=>c.id==="huellas");
  if(h&&h.grupos){let q=false;const fuera=x=>x&&(x.id==="aracar"||x.ref==="aracar_malla");
    for(const g in h.grupos)if(Array.isArray(h.grupos[g])&&h.grupos[g].some(fuera)){h.grupos[g]=h.grupos[g].filter(x=>!fuera(x));q=true;}
    /* el Arackar de dibujos va en Huellas, en «Por poses»: así al elegirlo se ven todas sus poses */
    h.grupos.poses=h.grupos.poses||[];if(!h.grupos.poses.some(x=>x.ref==="arackar")){h.grupos.poses.unshift({id:"arackar_poses",n:"Arackar",tipo:"poses",ref:"arackar"});q=true;}
    if(q)guardar();}
  return cols;}
function guardar(){try{localStorage.setItem(K,JSON.stringify(cols));}catch(e){try{window.Serie&&window.Serie.say&&window.Serie.say("No cabe más en el almacenamiento del programa: exporta una categoría y bórrala.");}catch(_){}}}
const lista=()=>cargar();
const porId=id=>cargar().find(c=>c.id===id);
function crear(n){const c={id:rid(),n:(n||"Nueva categoría").slice(0,30),grupos:{proc:[],malla:[],td:[]}};cargar().push(c);guardar();return c;}
function renombrar(id,n){const c=porId(id);if(c&&n){c.n=n.slice(0,30);guardar();}}
function borrar(id){cols=cargar().filter(c=>c.id!==id);guardar();}
function agregar(id,grupo,item){const c=porId(id);if(!c)return false;c.grupos[grupo]=c.grupos[grupo]||[];
  const ya=c.grupos[grupo].find(x=>x.ref===item.ref&&x.n===item.n&&JSON.stringify(x.pal||0)===JSON.stringify(item.pal||0));if(ya)return false;
  c.grupos[grupo].push(Object.assign({id:rid()},item));guardar();return true;}
function quitar(id,grupo,iid){const c=porId(id);if(!c)return;c.grupos[grupo]=(c.grupos[grupo]||[]).filter(x=>x.id!==iid);guardar();}
function exportar(id){const c=porId(id);if(!c)return;const b=new Blob([JSON.stringify({atrapacuentos_categoria:1,categoria:c})],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=("categoria_"+c.n.replace(/[^\w\-]+/g,"_")+".json");document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}
function importar(file){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result),c=j.categoria;if(!j.atrapacuentos_categoria||!c||!c.grupos)throw new Error("Este archivo no es una categoría de Atrapacuentos.");
  const ex=porId(c.id)||cargar().find(x=>x.n===c.n);
  if(ex){for(const [g] of GRUPOS)for(const it of(c.grupos[g]||[]))agregar(ex.id,g,{n:it.n,tipo:it.tipo,ref:it.ref,pal:it.pal,def:it.def});ok(ex);}
  else{const n={id:rid(),n:String(c.n||"Importada").slice(0,30),grupos:{proc:[],malla:[],td:[]}};for(const [g] of GRUPOS)n.grupos[g]=(c.grupos[g]||[]).map(it=>({id:rid(),n:it.n,tipo:it.tipo,ref:it.ref,pal:it.pal,def:it.def}));cargar().push(n);guardar();ok(n);}
  }catch(e){no(e);}};r.onerror=()=>no(new Error("No pude leer el archivo."));r.readAsText(file);});}
/* guarda en una categoría el personaje que está en la escena */
function desdeItem(colId,grupo,it,proj){
  if(it.ref.startsWith("cr:")){const nm=(it.ficha&&it.ficha.nombre)||"Personaje";return agregar(colId,grupo,{n:nm,tipo:"cat",ref:it.ref,pal:JSON.parse(JSON.stringify(it.pal||{}))});}
  const d=(proj.actores||[]).find(a=>a.id===it.ref);if(d&&d.mesh2d)return agregar(colId,"malla",{n:d.n||(it.ficha&&it.ficha.nombre)||"Personaje",tipo:"mesh2d",ref:d.id,def:JSON.parse(JSON.stringify(d))});
  return false;}
/* pone el personaje de una categoría en el proyecto abierto */
function usar(it){const S=window.Serie;if(!S)return;
  if(it.tipo==="poses"){S.addPoses(it.ref);return;}
  if(it.tipo==="mesh2d"&&!it.def&&it.url){fetch(it.url).then(r=>r.json()).then(d=>{d.id="m"+Date.now();S.addActorDef(d);}).catch(()=>{window.Serie.say&&window.Serie.say("No pude cargar el personaje.");});return;}
  if(it.tipo==="mesh2d"&&it.def){const d=JSON.parse(JSON.stringify(it.def));d.id="m"+Date.now();S.addActorDef(d);return;}
  S.addActor(it.ref,it.n,JSON.parse(JSON.stringify(it.pal||{})));}
/* cambia el nombre de un personaje en todas las categorías donde está */
function renombrarRef(ref,n){let q=false;for(const c of cargar())for(const g in c.grupos)for(const it of (c.grupos[g]||[]))if(it.ref===ref){it.n=n;q=true;}if(q)guardar();}
window.Colecciones={GRUPOS,renombrarRef,lista,porId,crear,renombrar,borrar,agregar,quitar,exportar,importar,desdeItem,usar};
})();

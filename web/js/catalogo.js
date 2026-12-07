/* Catálogo de personajes por código: animales, dinosaurios, reptiles y serpientes.
   Cada uno es una receta del Creador (criatura de piezas con esqueleto, patas con rodilla, cola que ondula y boca que habla con la voz).
   Se agregan al cuadro con su tamaño (s). Se pueden editar después en 🧬 Creador. */
(function(){
"use strict";
const R=(id,n,cat,tipo,pal,s)=>({id,n,cat,tipo,pal,s:s||1});
const L=[];
/* ---- granja ---- */
const vaca={esp:"vaca",c1:"#f6f3ee",c2:"#f2c7c0",c3:"#2b2622",patron:"manchas",hocico:"medio",orejas:"caidas",cola:"corta",cuerpo_largo:1.2,patas:.95,grosor:1.3,ojo_color:"#3a2a1c",nariz:"#e8a6a6"};
L.push(R("ternero","Ternero","Granja","cuadrupedo",Object.assign({},vaca,{cuerpo_largo:.85,patas:.8,grosor:1}),.8),
 R("vaca","Vaca","Granja","cuadrupedo",vaca,1.15),
 R("vaca_cafe","Vaca café","Granja","cuadrupedo",Object.assign({},vaca,{c1:"#b9743c",c3:"#f1e6d6"}),1.15),
 R("toro","Toro","Granja","cuadrupedo",Object.assign({},vaca,{esp:"toro",c1:"#3a2a22",c2:"#6a4a3a",c3:"#2a1e18",patron:"liso",grosor:1.4,cuerpo_largo:1.2,orejas:"puntiagudas"}),1.25),
 R("caballo","Caballo","Granja","cuadrupedo",{esp:"caballo",c1:"#8a5a34",c2:"#c9a173",c3:"#3a2616",patron:"liso",hocico:"largo",orejas:"puntiagudas",cola:"esponjosa",cuerpo_largo:1.15,patas:1.35,grosor:1,ojo_color:"#2a1a10",nariz:"#3a2a22"},1.2),
 R("caballo_blanco","Caballo blanco","Granja","cuadrupedo",{esp:"caballo",c1:"#f2efe9",c2:"#e0dcd2",c3:"#b9b4a8",patron:"liso",hocico:"largo",orejas:"puntiagudas",cola:"esponjosa",cuerpo_largo:1.15,patas:1.35,grosor:1,ojo_color:"#2a1a10",nariz:"#9a8a82"},1.2),
 R("potro","Potro","Granja","cuadrupedo",{esp:"caballo",c1:"#a9743c",c2:"#d8b684",c3:"#4a3018",patron:"liso",hocico:"largo",orejas:"puntiagudas",cola:"esponjosa",cuerpo_largo:.85,patas:1.2,grosor:.85,ojo_color:"#2a1a10",nariz:"#3a2a22"},.85),
 R("oveja","Oveja","Granja","cuadrupedo",{esp:"oveja",c1:"#f4f1ea",c2:"#3a3430",c3:"#d6d0c4",patron:"puntos",hocico:"corto",orejas:"caidas",cola:"corta",cuerpo_largo:1,patas:.75,grosor:1.45,ojo_color:"#2a1a10",nariz:"#3a3430"},.9),
 R("cerdo","Cerdo","Granja","cuadrupedo",{esp:"cerdo",c1:"#f4b6c4",c2:"#f9d3dc",c3:"#e58aa4",patron:"liso",hocico:"redondo",orejas:"caidas",cola:"corta",cuerpo_largo:1.1,patas:.6,grosor:1.4,ojo_color:"#2a1a10",nariz:"#e58aa4"},.95),
 R("cabra","Cabra","Granja","cuadrupedo",{esp:"cabra",c1:"#d8d2c6",c2:"#f1ece2",c3:"#8a8478",patron:"manchas",hocico:"medio",orejas:"puntiagudas",cola:"corta",cuerpo_largo:.95,patas:1,grosor:.9,ojo_color:"#c89a20",pupila:"horizontal",nariz:"#6a6458"},.9),
 R("burro","Burro","Granja","cuadrupedo",{esp:"burro",c1:"#9c9690",c2:"#d8d2ca",c3:"#6a645e",patron:"liso",hocico:"medio",orejas:"puntiagudas",cola:"larga",cuerpo_largo:1,patas:1,grosor:1.1,ojo_color:"#2a1a10",nariz:"#4a4440"},1));
/* ---- mascotas ---- */
const perro={esp:"perro",c1:"#d8b27a",c2:"#f1dcb8",c3:"#8a5a2a",patron:"liso",hocico:"medio",orejas:"caidas",cola:"larga",cuerpo_largo:1,patas:1,grosor:1,ojo_color:"#2a1a10",nariz:"#2a1a1a"};
L.push(R("perro","Perro","Mascotas","cuadrupedo",perro,.9),
 R("perro_chico","Perro chico","Mascotas","cuadrupedo",Object.assign({},perro,{c1:"#f4efe6",c2:"#fff",c3:"#c9b99a",cuerpo_largo:.8,patas:.7,hocico:"corto",orejas:"puntiagudas"}),.6),
 R("perro_grande","Perro grande","Mascotas","cuadrupedo",Object.assign({},perro,{c1:"#4a4a52",c2:"#8a8a94",c3:"#2a2a30",cuerpo_largo:1.2,patas:1.2,grosor:1.2,hocico:"largo"}),1.15),
 R("dalmata","Dálmata","Mascotas","cuadrupedo",Object.assign({},perro,{c1:"#faf8f4",c2:"#fff",c3:"#2a2622",patron:"manchas",patas:1.1}),.95),
 R("gato","Gato","Mascotas","cuadrupedo",{esp:"gato",c1:"#e0a45a",c2:"#f6dcb4",c3:"#b8722a",patron:"rayas",hocico:"corto",orejas:"puntiagudas",cola:"larga",cuerpo_largo:.85,patas:.8,grosor:.85,ojo_color:"#5ab05a",pupila:"rendija",nariz:"#e8908a"},.65),
 R("gato_negro","Gato negro","Mascotas","cuadrupedo",{esp:"gato",c1:"#2a2a32",c2:"#4a4a54",c3:"#16161c",patron:"liso",hocico:"corto",orejas:"puntiagudas",cola:"larga",cuerpo_largo:.85,patas:.8,grosor:.85,ojo_color:"#e8c820",pupila:"rendija",nariz:"#d88a8a"},.65),
 R("conejo","Conejo","Mascotas","cuadrupedo",{esp:"conejo",c1:"#e8e2d8",c2:"#fffaf2",c3:"#b9b0a0",patron:"liso",hocico:"corto",orejas:"puntiagudas",cola:"esponjosa",cuerpo_largo:.75,patas:.7,grosor:1.1,ojo_color:"#8a2a3a",nariz:"#e8908a"},.55));
/* ---- bosque ---- */
L.push(R("lobo","Lobo","Bosque","cuadrupedo",{esp:"lobo",c1:"#8d8f9a",c2:"#d8dae2",c3:"#4a4c58",patron:"liso",hocico:"largo",orejas:"puntiagudas",cola:"esponjosa",cuerpo_largo:1.1,patas:1.1,grosor:1,ojo_color:"#d8a82a",pupila:"redonda",nariz:"#1a1a20"},1),
 R("zorro","Zorro","Bosque","cuadrupedo",{esp:"zorro",c1:"#d9702a",c2:"#fbf1e2",c3:"#6a3a18",patron:"liso",hocico:"largo",orejas:"puntiagudas",cola:"esponjosa",cuerpo_largo:.95,patas:.85,grosor:.85,ojo_color:"#8a5a18",nariz:"#2a1a1a"},.75),
 R("oso","Oso","Bosque","cuadrupedo",{esp:"oso",c1:"#7a4e2a",c2:"#a9784a",c3:"#4a2e16",patron:"liso",hocico:"redondo",orejas:"redondas",cola:"corta",cuerpo_largo:1.1,patas:.8,grosor:1.45,ojo_color:"#2a1a10",nariz:"#1a1210"},1.3),
 R("osito","Osito","Bosque","cuadrupedo",{esp:"oso",c1:"#b98656",c2:"#e0b98a",c3:"#7a4e2a",patron:"liso",hocico:"redondo",orejas:"redondas",cola:"corta",cuerpo_largo:.8,patas:.7,grosor:1.2,ojo_color:"#2a1a10",nariz:"#1a1210"},.7),
 R("ciervo","Ciervo","Bosque","cuadrupedo",{esp:"ciervo",c1:"#b9743c",c2:"#f1dcc0",c3:"#fffaf0",patron:"puntos",hocico:"medio",orejas:"puntiagudas",cola:"corta",cuerpo_largo:1,patas:1.35,grosor:.85,ojo_color:"#2a1a10",nariz:"#2a1a1a"},1.05),
 R("jabali","Jabalí","Bosque","cuadrupedo",{esp:"jabali",c1:"#5a4a3c",c2:"#8a7a68",c3:"#2a2018",patron:"liso",hocico:"largo",orejas:"puntiagudas",cola:"corta",cuerpo_largo:1.05,patas:.65,grosor:1.3,ojo_color:"#1a1210",nariz:"#2a1e18"},.9),
 R("raton","Ratoncito","Bosque","cuadrupedo",{esp:"raton",c1:"#bdb6b0",c2:"#e8e2dc",c3:"#8a847e",patron:"liso",hocico:"largo",orejas:"redondas",cola:"larga",cuerpo_largo:.75,patas:.6,grosor:.8,ojo_color:"#1a1210",nariz:"#e8908a"},.45));
/* ---- sabana ---- */
L.push(R("leon","León","Sabana","cuadrupedo",{esp:"leon",c1:"#e5b062",c2:"#f3d9a6",c3:"#8a5a1a",patron:"liso",hocico:"medio",orejas:"redondas",cola:"larga",cuerpo_largo:1.15,patas:1,grosor:1.2,ojo_color:"#8a5a18",nariz:"#6a3a28"},1.15),
 R("tigre","Tigre","Sabana","cuadrupedo",{esp:"tigre",c1:"#e08a2a",c2:"#fbf0dc",c3:"#2a1e16",patron:"rayas",hocico:"medio",orejas:"redondas",cola:"larga",cuerpo_largo:1.2,patas:.95,grosor:1.1,ojo_color:"#d8b82a",nariz:"#c87a6a"},1.1),
 R("cebra","Cebra","Sabana","cuadrupedo",{esp:"cebra",c1:"#f4f2ee",c2:"#e8e4de",c3:"#26262a",patron:"rayas",hocico:"largo",orejas:"puntiagudas",cola:"larga",cuerpo_largo:1.1,patas:1.25,grosor:1,ojo_color:"#2a1a10",nariz:"#3a3a40"},1.1),
 R("jirafa","Jirafa","Sabana","cuadrupedo",{esp:"jirafa",c1:"#e8b84a",c2:"#f6e2a6",c3:"#8a4a1a",patron:"manchas",hocico:"medio",orejas:"redondas",cola:"larga",cuerpo_largo:.95,patas:1.4,grosor:.8,ojo_color:"#2a1a10",nariz:"#6a3a18"},1.35),
 R("elefante","Elefante","Sabana","cuadrupedo",{esp:"elefante",c1:"#9aa0aa",c2:"#bfc4cc",c3:"#6a6e78",patron:"liso",hocico:"largo",orejas:"redondas",cola:"corta",cuerpo_largo:1.2,patas:.8,grosor:1.4,ojo_color:"#2a1a10",nariz:"#7a7e88"},1.5),
 R("hipopotamo","Hipopótamo","Sabana","cuadrupedo",{esp:"hipopotamo",c1:"#8a7a8e",c2:"#b9a9be",c3:"#5a4a5e",patron:"liso",hocico:"redondo",orejas:"redondas",cola:"corta",cuerpo_largo:1.1,patas:.55,grosor:1.4,ojo_color:"#2a1a10",nariz:"#5a4a5e"},1.2));
/* ---- aves (bípedos con pico) ---- */
const ave=(c1,c2,c3,x)=>Object.assign({c1,c2,c3,patron:"liso",hocico:"medio",orejas:"ninguna",cola:"corta",cuerpo_largo:.85,patas:.85,grosor:1,cresta:"ninguna",brazos:false,pico:true,ojo_color:"#2a1a10",nariz:"#c87a18"},x||{});
L.push(R("gallina","Gallina","Aves","bipedo",ave("#f6efe2","#fff","#e8c24c",{esp:"gallina",cola:"esponjosa",hocico:"corto"}),.55),
 R("gallo","Gallo","Aves","bipedo",ave("#c8501a","#e8a02a","#d83a2a",{esp:"gallo",cola:"esponjosa",hocico:"corto",patas:1}),.65),
 R("pato","Pato","Aves","bipedo",ave("#f4e27a","#fff6b8","#e9cf4a",{esp:"pato",hocico:"medio",patas:.6,cola:"corta"}),.5),
 R("cisne","Cisne","Aves","bipedo",ave("#fbfbff","#ffffff","#e2e6f6",{esp:"cisne",hocico:"largo",patas:1.1,cuerpo_largo:1}),.75),
 R("pavo","Pavo","Aves","bipedo",ave("#6a4a2e","#a9784a","#3a2a18",{esp:"pavo",cola:"esponjosa",patas:.95,grosor:1.2}),.75),
 R("avestruz","Avestruz","Aves","bipedo",ave("#3a3a42","#e8e2dc","#26262c",{esp:"avestruz",hocico:"largo",patas:1.25,cuerpo_largo:1,cola:"esponjosa"}),1.1));
/* ---- reptiles y serpientes ---- */
L.push(R("lagarto","Lagarto","Reptiles","reptil",{esp:"lagarto",c1:"#6aa84f",c2:"#d9ea9a",c3:"#2f6a3a",patron:"escamas",hocico:"medio",cola:"larga",cuerpo_largo:1,patas:1,grosor:.9,cresta:"espinas",ojo_color:"#e8b400",pupila:"rendija",nariz:"#254a2a"},.6),
 R("cocodrilo","Cocodrilo","Reptiles","reptil",{esp:"cocodrilo",c1:"#4a7a3a",c2:"#d8d89a",c3:"#2a4a22",patron:"escamas",hocico:"largo",cola:"larga",cuerpo_largo:1.3,patas:.7,grosor:1.2,cresta:"espinas",ojo_color:"#d8b82a",pupila:"rendija",nariz:"#1f3a1a"},1.1),
 R("iguana","Iguana","Reptiles","reptil",{esp:"iguana",c1:"#8fbf3a",c2:"#d8e8a0",c3:"#4a7a1a",patron:"rombos",hocico:"corto",cola:"larga",cuerpo_largo:1,patas:.85,grosor:.85,cresta:"espinas",ojo_color:"#e8a020",pupila:"rendija",nariz:"#3a5a1a"},.7),
 R("tortuga","Tortuga","Reptiles","reptil",{esp:"tortuga",c1:"#9cc07a",c2:"#e8d9a0",c3:"#7a5a2e",patron:"liso",hocico:"corto",cola:"corta",cuerpo_largo:.85,patas:.8,grosor:1.1,cresta:"ninguna",ojo_color:"#2a1a10",pupila:"redonda",nariz:"#3a5a2a"},.7),
 R("serpiente","Serpiente verde","Reptiles","serpiente",{esp:"serpiente",c1:"#8fbf3a",c2:"#f4f0a0",c3:"#3d6a1a",patron:"rombos",hocico:"corto",cuerpo_largo:1,grosor:1,ojo_color:"#222",pupila:"rendija",nariz:"#2a3a10"},1),
 R("cobra","Cobra","Reptiles","serpiente",{esp:"cobra",c1:"#c9a24a",c2:"#f1e2b0",c3:"#6a4a18",patron:"rayas",hocico:"corto",cuerpo_largo:1.1,grosor:1.1,ojo_color:"#222",pupila:"rendija",nariz:"#3a2a10"},1),
 R("piton","Pitón","Reptiles","serpiente",{esp:"piton",c1:"#b9a24a",c2:"#f4eac0",c3:"#4a3a18",patron:"manchas",hocico:"medio",cuerpo_largo:1.3,grosor:1.5,ojo_color:"#222",pupila:"rendija",nariz:"#2a2410"},1.1));
/* ---- dinosaurios ---- */
L.push(R("trex","T-Rex","Dinosaurios","bipedo",{esp:"trex",c1:"#5a7a3a",c2:"#c8d89a",c3:"#2f4a22",patron:"liso",hocico:"largo",cola:"larga",cuerpo_largo:1.25,patas:1.25,grosor:1.25,cresta:"ninguna",brazos:true,pico:false,ojo_color:"#e8b400",pupila:"rendija",nariz:"#1f2a14"},1.5),
 R("raptor","Velociraptor","Dinosaurios","bipedo",{esp:"raptor",c1:"#9a5a2a",c2:"#e8c89a",c3:"#4a2a12",patron:"rayas",hocico:"largo",cola:"larga",cuerpo_largo:.9,patas:1.1,grosor:.8,cresta:"ninguna",brazos:true,pico:false,ojo_color:"#e8b400",pupila:"rendija",nariz:"#2a1a10"},.85),
 R("aracar","Aracar (procedural)","Dinosaurios","cuadrupedo",{esp:"sauro",c1:"#8ba0b8",c2:"#f3e9d6",c3:"#a8653d",patron:"franjas",hocico:"medio",orejas:"ninguna",cola:"larga",cuerpo_largo:1.2,patas:1,grosor:1.25,ojo_color:"#2a1a30",nariz:"#2f3a4a"},1.1),
 R("para","Parasaurolofo","Dinosaurios","bipedo",{esp:"para",c1:"#d9702a",c2:"#f6dcb4",c3:"#8a3a18",patron:"rayas",hocico:"medio",cola:"larga",cuerpo_largo:1.1,patas:1.1,grosor:1.1,cresta:"cuernos",brazos:true,pico:true,ojo_color:"#d83a2a",nariz:"#6a3a18"},1.2),
 R("trice","Triceratops","Dinosaurios","reptil",{esp:"trice",c1:"#7a8a9a",c2:"#c8d2dc",c3:"#4a5a6a",patron:"liso",hocico:"corto",cola:"corta",cuerpo_largo:1.1,patas:.9,grosor:1.4,cresta:"cuernos",ojo_color:"#2a1a10",nariz:"#3a4452"},1.3),
 R("stego","Estegosaurio","Dinosaurios","reptil",{esp:"stego",c1:"#6a8a4a",c2:"#d8e2a8",c3:"#8a3a18",patron:"liso",hocico:"corto",cola:"larga",cuerpo_largo:1.2,patas:.8,grosor:1.35,cresta:"espinas",ojo_color:"#2a1a10",nariz:"#2a3a1a"},1.3),
 R("diplo","Diplodocus","Dinosaurios","reptil",{esp:"diplo",c1:"#8a9a6a",c2:"#d8dcb8",c3:"#5a6a3a",patron:"liso",hocico:"corto",cola:"larga",cuerpo_largo:1.35,patas:1.1,grosor:1.2,cresta:"ninguna",ojo_color:"#2a1a10",nariz:"#3a4a22"},1.6),
 R("anqui","Anquilosaurio","Dinosaurios","reptil",{esp:"anqui",c1:"#8a6a4a",c2:"#d8c8a0",c3:"#4a3220",patron:"rombos",hocico:"corto",cola:"corta",cuerpo_largo:1.1,patas:.65,grosor:1.45,cresta:"espinas",ojo_color:"#2a1a10",nariz:"#3a2a1a"},1.2));
window.Catalogo={LISTA:L,CATS:["Granja","Mascotas","Bosque","Sabana","Aves","Reptiles","Dinosaurios"],porId:id=>L.find(x=>x.id===id),
  agregar(id){const c=L.find(x=>x.id===id);if(!c||!window.Serie)return false;const S=window.Serie;S.addActor("cr:"+c.tipo,c.n,JSON.parse(JSON.stringify(c.pal)));
    const it=S.curItem&&S.curItem();if(it&&c.s!==1){it.s=c.s;S.changed&&S.changed();}return true;}};
})();

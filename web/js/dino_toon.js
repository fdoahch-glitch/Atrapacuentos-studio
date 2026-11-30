/* Atrapacuentos Studio · dinosaurios «de dibujos»: redondos, de colores lisos, con contorno, ojos grandes y boca propia que se abre con la voz.
   Están armados por código con una jerarquía de nodos (cuerpo, cuello, cabeza, mandíbula, cola, patas), así que giran libremente:
   perfil, frente, ¾, desde arriba y espalda salen del MISMO modelo y no se deforman.
   Uso: const m=DinoToon.construir(B,scene,"gonkoken",pal); m.holder (pies en y=0, mira a +x); m.animar(t,caminar0a1,boca0a1). */
(function(){
"use strict";
const S=.01,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ESP={
  gonkoken:{n:"Gonkoken",pal:{c1:"#e6edf6",c2:"#fff4e0",c3:"#7f9cd8",pinchos:"#43527f",cabeza:"#f3cdb6",mejilla:"#ff9fae",contorno:"#33283f",boca:"#7c2f48",lengua:"#f28b9c"}}
};
function construir(B,scene,esp,pal){
  const def=ESP[esp]||ESP.gonkoken,P=Object.assign({},def.pal,pal||{});
  const U=window.Criatura3D.util,VD=U.VDde(B),holder=new B.TransformNode("dinotoon",scene),mats=new Map();
  const col=h=>B.Color3.FromHexString((h&&/^#[0-9a-f]{6}/i.test(h))?h.slice(0,7):"#888888");
  /* material liso sin luces: el color es el del dibujo, sin brillos ni sombras de render */
  const mat=(h,fondo)=>{const k=h+(fondo?"f":"");let m=mats.get(k);if(m)return m;m=new B.StandardMaterial("dt"+k,scene);m.disableLighting=true;m.diffuseColor=new B.Color3(0,0,0);m.specularColor=new B.Color3(0,0,0);m.emissiveColor=col(h);
    m.backFaceCulling=!!fondo;mats.set(k,m);return m;};
  const V=(x,y,z)=>new B.Vector3(x*S,y*S,z*S);
  const nodo=(par,x,y,z)=>{const n=new B.TransformNode("n",scene);n.parent=par||holder;n.position=V(x||0,y||0,z||0);return n;};
  const OL=2.3,mallas=[];
  const mk=vd=>{const m=new B.Mesh("m",scene);vd.applyToMesh(m);mallas.push(m);return m;};
  /* elipsoide de radios (a,b,c) en cm; con contorno oscuro (casco invertido un poco más grande) */
  function esf(par,x,y,z,a,b,c,hex,sinCont){
    const m=mk(VD.CreateSphere({diameter:1,segments:16}));m.parent=par||holder;m.position=V(x,y,z);m.scaling=V(2*a,2*b,2*c);m.material=mat(hex);m.isPickable=false;
    if(!sinCont){const o=mk(VD.CreateSphere({diameter:1,segments:16}));o.parent=par||holder;o.position=V(x,y,z);o.scaling=V(2*(a+OL),2*(b+OL),2*(c+OL));o.material=mat(P.contorno,true);o.isPickable=false;}
    return m;}
  function cono(par,x,y,z,r,h,hex,rz){const m=mk(VD.CreateCylinder({height:1,diameterBottom:1,diameterTop:0,tessellation:10}));m.parent=par||holder;m.position=V(x,y,z);m.scaling=V(2*r,h,2*r);m.rotation.z=rz||0;m.material=mat(hex);
    const o=mk(VD.CreateCylinder({height:1,diameterBottom:1,diameterTop:0,tessellation:10}));o.parent=par||holder;o.position=V(x,y,z);o.scaling=V(2*r+OL*1.6,h+OL*1.6,2*r+OL*1.6);o.rotation.z=rz||0;o.material=mat(P.contorno,true);return m;}

  /* ---- cuerpo ---- */
  const raiz=nodo(holder,0,0,0);
  esf(raiz,0,82,0,55,40,36,P.c1);
  esf(raiz,40,86,0,38,36,31,P.c1,true);
  esf(raiz,2,62,0,45,21,28,P.c2,true);                           /* vientre claro */
  for(let i=0;i<6;i++){const x=-38+i*15,yt=82+40*Math.sqrt(Math.max(0,1-(x/55)*(x/55)));esf(raiz,x,yt-5,0,5,13,30,P.c3,true);}  /* rayas del lomo */
  for(let i=0;i<7;i++){const x=-42+i*14,yt=82+40*Math.sqrt(Math.max(0,1-(x/55)*(x/55)));cono(raiz,x,yt+7,0,5,16,P.pinchos,0);}   /* pinchos */

  /* ---- cuello y cabeza ---- */
  const n1=nodo(raiz,58,98,0);n1.rotation.z=.95;esf(n1,14,0,0,22,19,19,P.c1);
  const n2=nodo(n1,28,0,0);n2.rotation.z=-.55;esf(n2,13,0,0,20,18,18,P.c1);
  const cab=nodo(n2,26,0,0);cab.rotation.z=-.3;
  esf(cab,16,0,0,36,30,30,P.cabeza);                                   /* cabeza grande */
  esf(cab,48,-3,0,27,14,21,P.cabeza);                                  /* pico de pato */
  for(const s of[-1,1]){esf(cab,66,6,s*9,2.4,1.8,1.8,P.contorno,true);}           /* narinas */
  /* mandíbula: gira en la comisura y deja ver el interior */
  const jaw=nodo(cab,22,-12,0);
  esf(jaw,22,-3,0,25,8,17,P.c2);
  esf(jaw,20,3.5,0,22,5,14.5,P.boca,true);
  esf(jaw,14,5,0,12,3.6,8,P.lengua,true);
  /* ojos grandes con brillo */
  const ojos=[];
  for(const s of[-1,1]){const o=nodo(cab,25,15,s*17);const bl=esf(o,0,0,0,13,15,10,"#ffffff");
    const pu=nodo(o,5,-1,s*6.2);esf(pu,0,0,0,7.4,8.6,4,"#2a2030",true);esf(pu,2.4,4,s*2.6,2.8,2.8,1.6,"#ffffff",true);ojos.push({bl,pu});
    esf(cab,28,-4,s*24,7.5,5,2.6,P.mejilla,true);}                    /* mejillas */

  /* ---- cola (cadena de segmentos que ondula) ---- */
  const cola=[];let pc=raiz,px=-52,py=82;const R=[[28,23,21],[24,19,17],[20,16,14],[15,12,10],[10,8,7]];
  for(let i=0;i<R.length;i++){const n=nodo(pc,i?-R[i-1][0]*1.05:px,i?0:py,0);if(!i)n.rotation.z=.12;esf(n,-R[i][0]*.7,0,0,R[i][0],R[i][1],R[i][2],i===2||i===4?P.c3:P.c1);if(i<4)cono(n,-R[i][0]*.7,R[i][1]+5,0,3.6,10,P.pinchos,0);cola.push(n);pc=n;}

  /* ---- patas: cadera, muslo, rodilla, pie con deditos ---- */
  const patas=[];
  for(const [x,z,gr,ph] of[[36,-23,.9,0],[36,23,.9,Math.PI],[-30,-24,1.1,Math.PI],[-30,24,1.1,0]]){
    const cad=nodo(raiz,x,52,z),mus=esf(cad,0,-12,0,13*gr,19*gr,13*gr,P.c1);
    const rod=nodo(cad,0,-28,0),can=esf(rod,0,-11,0,11*gr,15*gr,11*gr,P.c1);
    const pie=nodo(rod,0,-24,0);esf(pie,8,-1,0,19*gr,8,13*gr,P.c2);
    for(const dz of[-1,0,1])esf(pie,25*gr,-1,dz*8*gr,4.5,4,4.5,P.cabeza,true);
    patas.push({cad,rod,pie,ph});}

  const alto=175;
  let ult=-1;
  function animar(t,caminar,boca){
    const w=clamp(caminar||0,0,1),ph=t*Math.PI*2*1.15,b=clamp(boca||0,0,1);
    raiz.position.y=(Math.abs(Math.sin(ph))*3.2*w+Math.sin(t*2.1)*.8*(1-w))*S;
    raiz.rotation.z=Math.sin(ph*2)*.012*w;
    for(const p of patas){const a=Math.sin(ph+p.ph);p.cad.rotation.z=a*.55*w;p.rod.rotation.z=-Math.max(0,Math.cos(ph+p.ph))*.9*w;p.pie.rotation.z=-p.cad.rotation.z*.5+Math.max(0,Math.cos(ph+p.ph))*.5*w;}
    for(let i=0;i<cola.length;i++)cola[i].rotation.y=Math.sin(t*2.3-i*.7)*.17*(.45+w);
    n1.rotation.z=.95+Math.sin(ph)*.04*w+Math.sin(t*1.3)*.015;cab.rotation.z=-.3-Math.sin(ph)*.05*w;
    jaw.rotation.z=-b*.8;
    const par=(Math.sin(t*1.7)>.985)||(Math.sin(t*.43+1)>.992)?.12:1;                              /* parpadeo */
    for(const o of ojos){o.bl.scaling.y=2*15*par*S;o.pu.scaling.y=par<1?.01:1;}
  }
  return{holder,alto,ancho:150,mallas:holder.getChildMeshes(),animar,esp:esp,nombre:def.n,cabeza:cab};
}
window.DinoToon={construir,ESP};
})();

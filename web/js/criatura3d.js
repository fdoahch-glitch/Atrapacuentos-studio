/* Atrapacuentos Studio · versión 3D de cada criatura, generada por código con los MISMOS parámetros que el dibujo 2D
   (paleta, patrón, proporciones y la tabla de especie). Gira libremente: frente, perfil, ¾ y espalda salen del mismo modelo.
   Uso: const m=Criatura3D.construir(B,scene,"cuadrupedo",pal); m.holder (TransformNode, pies en y=0, mira a +x);
        m.animar(t,vel,boca) mueve patas, cola, cabeza y mandíbula. */
(function(){
"use strict";
const S=.01,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* geometría propia: el motor gráfico del programa es una versión recortada de Babylon y no trae esferas ni cápsulas, así que se giran perfiles (torno) */
function lathe(B,prof,seg){
  const n=prof.length,pos=[],nor=[],idx=[];
  for(let k=0;k<n;k++){
    const a=prof[Math.max(0,k-1)],b=prof[Math.min(n-1,k+1)];let dr=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dr,dy)||1,nr=dy/l,ny=-dr/l;
    for(let j=0;j<seg;j++){const t=j/seg*Math.PI*2,c=Math.cos(t),s=Math.sin(t);pos.push(prof[k][0]*c,prof[k][1],prof[k][0]*s);nor.push(nr*c,ny,nr*s);}
  }
  for(let k=0;k<n-1;k++)for(let j=0;j<seg;j++){const a=k*seg+j,b=k*seg+(j+1)%seg,c=(k+1)*seg+j,d=(k+1)*seg+(j+1)%seg;idx.push(a,c,b,b,c,d);}
  const vd=new B.VertexData();vd.positions=pos;vd.normals=nor;vd.indices=idx;return vd;
}
const semi=(r,y0,a0,a1,n)=>{const o=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;o.push([Math.cos(a)*r,y0+Math.sin(a)*r]);}return o;};
function VDde(B){return{
  CreateSphere:o=>lathe(B,semi(.5*(o.diameter||1),0,-Math.PI/2,Math.PI/2,10).map(p=>[Math.max(0,p[0]),p[1]]),o.segments||14),
  CreateCapsule:o=>{const r=o.radius,h=Math.max(o.height-2*r,0)/2;return lathe(B,[...semi(r,-h,-Math.PI/2,0,5),...semi(r,h,0,Math.PI/2,5)].map(p=>[Math.max(0,p[0]),p[1]]),o.tessellation||12);},
  CreateCylinder:o=>{const h=o.height/2,rb=(o.diameterBottom||1)/2,rt=(o.diameterTop||0)/2;return lathe(B,[[0,-h],[rb,-h],[rt,h],[0,h]],o.tessellation||12);},
  CreateTorus:o=>{const R=o.diameter/2,t=o.thickness/2,pr=[];for(let i=0;i<=8;i++){const a=i/8*Math.PI*2;pr.push([R+t*Math.cos(a),t*Math.sin(a)]);}return lathe(B,pr,o.tessellation||24);}
};}
function construir(B,scene,tipo,pal){
  const VD=VDde(B);
  const CA=window.CreadorArte,T=CA.TABLAS,P=Object.assign({},CA.BASE[tipo]||CA.BASE.cuadrupedo,pal||{});
  const rep=tipo==="reptil",bip=tipo==="bipedo",ser=tipo==="serpiente";
  const E=ser?(T.ESS[P.esp]||{}):bip?(T.EB[P.esp]||{}):CA.afinar(CA.mezclar(rep?T.ER:T.ESP,P),P,rep);
  const kL=clamp(P.cuerpo_largo||1,.7,1.4),kP=clamp(P.patas||1,.55,1.45),kG=clamp(P.grosor||1,.6,1.5);
  const holder=new B.TransformNode("criatura3d",scene),cm=new Map();
  const col=h=>B.Color3.FromHexString((h&&/^#[0-9a-f]{6}/i.test(h))?h.slice(0,7):"#888888");
  const mat=h=>{let m=cm.get(h);if(m)return m;m=new B.StandardMaterial("c"+h,scene);m.diffuseColor=col(h);m.emissiveColor=col(h).scale(.1);m.specularColor=new B.Color3(.1,.1,.1);m.specularPower=24;m.backFaceCulling=false;cm.set(h,m);return m;};
  const sh=(h,k)=>{const c=col(h);const f=k>=0?(v=>v+(1-v)*k):(v=>v*(1+k));return "#"+[c.r,c.g,c.b].map(v=>Math.round(clamp(f(v),0,1)*255).toString(16).padStart(2,"0")).join("");};
  const mk=vd=>{const m=new B.Mesh("m",scene);vd.applyToMesh(m);return m;};
  const V=(x,y,z)=>new B.Vector3(x*S,y*S,z*S);
  const nodo=(par,x,y,z)=>{const n=new B.TransformNode("n",scene);n.parent=par||holder;n.position=V(x||0,y||0,z||0);return n;};
  const esf=(par,x,y,z,a,b,c,h)=>{const m=mk(VD.CreateSphere({diameter:1,segments:14}));m.parent=par||holder;m.position=V(x,y,z);m.scaling=V(a,b,c);m.material=mat(h);return m;};
  const orienta=(m,a,b)=>{const d=b.subtract(a),L=d.length(),u=d.scale(1/(L||1));m.position=a.add(b).scale(.5);
    m.rotation.z=Math.asin(clamp(-u.x,-1,1));m.rotation.x=Math.atan2(u.z,u.y);return L;};
  const cap=(par,a,b,r,h,r2)=>{const L=b.subtract(a).length(),m=mk(VD.CreateCapsule({height:Math.max(L+2*r*S,2*r*S+1e-4),radius:r*S,tessellation:12,subdivisions:2}));m.parent=par||holder;orienta(m,a,b);m.material=mat(h);return m;};
  const cono=(par,a,b,r,h,r2)=>{const L=b.subtract(a).length(),m=mk(VD.CreateCylinder({height:L,diameterBottom:2*r*S,diameterTop:2*(r2||0)*S,tessellation:12}));m.parent=par||holder;orienta(m,b,a);m.material=mat(h);return m;};
  const C1=P.c1,C2=P.c2,C3=P.c3;
  const A={holder,patas:[],cola:null,cabeza:null,mandibula:null,cuello:null,ojos:[],alto:1,largo:1};
  const parte=(v,n,x,y,z)=>v?nodo(v,x,y,z):nodo(holder,x,y,z);
  /* ---------- ojos y boca ---------- */
  function ojos(head,hr,fx,fy,dz){for(const sd of[-1,1]){const w=esf(head,fx,fy,sd*dz,hr*.34,hr*.34,hr*.3,"#ffffff"),pu=esf(head,fx+hr*.1,fy,sd*(dz+hr*.06),hr*.2,hr*.22,hr*.2,rep||E.pupila==="rendija"||P.pupila==="rendija"?"#1a1a10":(P.ojo_color||"#2a1a10"));const ib=esf(head,fx+hr*.17,fy,sd*(dz+hr*.1),hr*.1,hr*.14,hr*.1,"#05050a");A.ojos.push(w,pu,ib);}}
  /* ================= cuadrúpedo y reptil ================= */
  function cuadruped(){
    const L=(rep?70:122)*kP,rx=(rep?138:122)*kL,ry=(rep?44:62)*kG,rz=ry*(rep?1.25:.95),bx=0,by=L+(rep?8:12);
    esf(holder,bx,by,0,2*rx,2*ry,2*rz,C1);esf(holder,bx,by-ry*.42,0,2*rx*.86,ry,2*rz*.9,C2);
    if(E.lana)for(let i=0;i<26;i++){const a=i*2.4,b=Math.acos(1-2*((i*.618)%1));esf(holder,bx+Math.cos(a)*Math.sin(b)*rx*.85,by+Math.cos(b)*ry*.8,Math.sin(a)*Math.sin(b)*rz*.85,ry*.9,ry*.9,ry*.9,C1);}
    if(E.joroba)esf(holder,bx+rx*.38,by+ry*.85,0,rx*.7,ry*.9,rz*1.4,C1);
    if(E.caparazon){esf(holder,bx-rx*.04,by+ry*.55,0,2*rx*1.08,2*ry*1.7,2*rz*1.12,C3);esf(holder,bx-rx*.04,by-ry*.05,0,2*rx*1.12,ry*.5,2*rz*1.16,C2);
      for(let i=0;i<5;i++){const a=-1+i*.5;esf(holder,bx-rx*.04+Math.sin(a)*rx*.62,by+ry*.55+Math.cos(a)*ry*1.42,0,rx*.5,ry*.32,rz*.9,sh(C3,.14));}}
    if(E.cerdas)for(let i=0;i<12;i++)cono(holder,V(bx-rx*.8+i*rx*.14,by+ry*.95,0),V(bx-rx*.8+i*rx*.14+4,by+ry*.95+26,0),5,C3,0);
    if(E.ubre){esf(holder,bx-rx*.46,by-ry*.95,0,rx*.4,ry*.5,rz*.8,"#f2b8b0");}
    /* patrón */
    if(P.patron==="manchas"||P.patron==="parches"){for(let i=0;i<11;i++){const a=i*2.1,b=Math.acos(1-2*(((i*.382)+.1)%1));const px=bx+Math.cos(a)*Math.sin(b)*rx,py=by+Math.cos(b)*ry,pz=Math.sin(a)*Math.sin(b)*rz;if(py<by-ry*.1)continue;const m=esf(holder,px*.97,py*.97,pz*.97,ry*.8,ry*.7,ry*.8,C3);}}
    else if(P.patron==="rayas"){for(let i=0;i<7;i++){const x=bx-rx*.7+i*rx*.23,k=Math.sqrt(Math.max(.05,1-Math.pow((x-bx)/rx,2)));const t=mk(VD.CreateTorus({diameter:2*ry*k*1.01*S,thickness:ry*.22*S,tessellation:24}));t.parent=holder;t.position=V(x,by,0);t.rotation.z=Math.PI/2;t.scaling=new B.Vector3(1,1,rz/ry);t.material=mat(C3);}}
    /* patas */
    const hipY=by-ry*.3,l1=hipY*.5,l2=hipY*.5,fg=E.pata||1,w1=(rep?17:22)*kG*fg,w2=(rep?11:14)*kG*fg;
    for(const [px,pz,ph] of[[bx+rx*.55,rz*.55,0],[bx-rx*.55,rz*.55,Math.PI],[bx+rx*.55,-rz*.55,Math.PI],[bx-rx*.55,-rz*.55,0]]){
      const cad=nodo(holder,px,hipY,rep?pz*1.05:pz),rod=nodo(cad,0,-l1,0);
      esf(cad,0,0,0,w1*2.1,w1*2.1,w1*2.1,C1);cap(cad,V(0,0,0),V(0,-l1,0),w1*.8,C1);cap(rod,V(0,0,0),V(0,-l2+4,0),w2,E.patasCol?P[E.patasCol]:C1);
      if(E.pezuna)cono(rod,V(0,-l2+14,0),V(0,-l2,0),w2*1.05,"#2a2420",w2*1.2);else esf(rod,w2*.8,-l2+4,0,w2*3,w2*1.3,w2*2,rep?C3:C2);
      if(E.garras)for(let i=-1;i<=1;i++)cono(rod,V(w2*1.6,-l2+4,i*w2*.7),V(w2*2.6,-l2+3,i*w2*.7),2.5,"#f4efe4",0);
      A.patas.push({cad,rod,ph,rep});}
    /* cuello y cabeza */
    const nx=bx+rx*.78,ny=by+ry*(rep?.2:.5),hr=E.hr||(P.hocico==="redondo"?52:(rep?34:44));
    const hcx=nx+(rep?46+(E.cuelloLX||0):56*(E.cuelloX||1)),hcy=ny+(rep?20+(E.cuelloL||0):58*(E.cuello||1)),cuG=(rep?24:30)*kG*(E.cuelloG||1);
    if(E.melenaL)esf(holder,hcx-hr*.2,hcy,0,hr*2.7,hr*2.6,hr*2.6,C3);
    const neck=nodo(holder,nx,ny,0);A.cuello=neck;
    if(E.cuelloS){ /* cuello largo en S, más grueso en la base (misma curva que el dibujo 2D) */
      const x3=hcx-nx-6,y3=hcy-ny-6,p1=[x3*.04,y3*.62],p2=[x3-x3*.7,y3-y3*.2];
      for(let i=0;i<=72;i++){const t=i/72,u=1-t,x=3*u*t*t*p2[0]+t*t*t*x3+3*u*u*t*p1[0],y=3*u*t*t*p2[1]+t*t*t*y3+3*u*u*t*p1[1],r=cuG*(1-t)+cuG*(E.cuelloF||.5)*t;esf(neck,x,y,0,r*2,r*2,r*2,C1);}
    }else cap(neck,V(0,0,0),V(hcx-nx,hcy-ny,0),cuG,C1);
    if(E.melena)for(let i=0;i<8;i++){const t=i/7;esf(holder,hcx-hr*.5+(nx-34-(hcx-hr*.5))*t,hcy+hr*.7+(ny+20-(hcy+hr*.7))*t,0,26,40,16,C3);}
    const head=nodo(neck,hcx-nx,hcy-ny,0);A.cabeza=head;
    if(E.frill){const f=mk(VD.CreateCylinder({height:12*S,diameter:hr*3.2*S,tessellation:28}));f.parent=head;f.rotation.z=Math.PI/2*1.0;f.position=V(-hr*.7,hr*.35,0);f.rotation.z=Math.PI/2-.45;f.scaling=new B.Vector3(1,1,.9);f.material=mat(C3);const f2=f.clone("fr2");f2.parent=head;f2.scaling=new B.Vector3(1.0,1.9,.78);f2.position=V(-hr*.55,hr*.4,0);f2.material=mat(C2);}
    esf(head,0,0,0,hr*2,hr*2*(rep?.78:.92),hr*2*.92,E.cara?P[E.cara]:C1);
    const sn=E.sn!=null?E.sn:P.hocico==="corto"?30:P.hocico==="largo"?(rep?78:74):P.hocico==="redondo"?18:50,sy=-hr*(rep?-.05:.2),shh=hr*(rep?.62:.72)*(E.snAlto||1);
    esf(head,hr*.35+sn/2,sy-shh*.05,0,sn+hr*.9,shh,shh*1.6,E.cara?P[E.cara]:C1);
    const mand=nodo(head,hr*.2,sy-shh*.3,0);A.mandibula=mand;esf(mand,(sn+hr*.5)/2,-shh*.22,0,sn+hr*.6,shh*.45,shh*1.4,C2);
    if(E.chato){esf(head,hr*.95+sn,sy,0,hr*.8,shh*1.1,shh*1.5,sh(C2,-.06));}
    else esf(head,hr*.9+sn,sy+shh*.12,0,11,9,13,P.nariz||"#3a2a2a");
    if(E.trompa){let a=V(hr*.5,-hr*.1,0);for(let i=1;i<=7;i++){const t=i/7,p=V(hr*.5+t*40+Math.sin(t*2)*20,-hr*.1-t*hr*2.0,0);cap(head,a,p,26-t*12,C1);a=p;}}
    if(E.colmillos){for(const z of[-1,1]){if(E.colmillos===2){cap(head,V(hr*.5,-hr*.45,z*hr*.55),V(hr*.5+60,-hr*.85,z*hr*.7),5,"#f3ecd8");}else cono(head,V(hr*.7+sn*.6,sy-shh*.2,z*shh*.5),V(hr*.8+sn*.65,sy+shh*.3,z*shh*.55),5,"#f3ecd8",0);}}
    if(E.cuernos==="astas")for(const z of[-1,1]){cap(head,V(0,hr*.8,z*hr*.35),V(-20,hr*1.7,z*hr*.55),4,"#8a6a44");cap(head,V(-8,hr*1.35,z*hr*.46),V(14,hr*1.75,z*hr*.8),3,"#8a6a44");cap(head,V(-14,hr*1.5,z*hr*.5),V(-40,hr*1.95,z*hr*.45),3,"#8a6a44");}
    else if(E.cuernos==="osicono")for(const z of[-1,1]){cap(head,V(0,hr*.8,z*hr*.3),V(-6,hr*1.35,z*hr*.3),5,C1);esf(head,-6,hr*1.4,z*hr*.3,18,18,18,C3);}
    else if(E.cuernos)for(const z of[-1,1]){const cl=E.cuernos==="largo";cono(head,V(-hr*.1,hr*.8,z*hr*.55),V(hr*(cl?.3:.0),hr*(cl?1.9:1.5),z*hr*(cl?1.2:.85)),cl?9:8,cl?"#d9cdb0":"#efe6cf",1.5);}
    if(E.cuernosT){for(const z of[-1,1])cono(head,V(hr*.1,hr*.5,z*hr*.5),V(hr*1.3,hr*1.2,z*hr*.7),9,"#efe6cf",1);cono(head,V(hr*.7+sn,sy+shh*.3,0),V(hr*.8+sn,sy+shh*1.2,0),9,"#efe6cf",1);}
    if(E.dientes)for(let i=0;i<9;i++)for(const z of[-1,1])cono(head,V(hr*.4+i*(sn*.9)/8,sy-shh*.2,z*shh*.7),V(hr*.4+i*(sn*.9)/8,sy-shh*.2-9,z*shh*.7),3,"#f6f1e2",0);
    /* orejas */
    const ore=E.orejas||P.orejas;
    if(ore&&ore!=="ninguna"&&!rep){const k=E.oTam||1,tipoO=({horiz:"h",cabra:"h",caballo:"t",burro:"t",puntiagudas:"t",zorro:"t",larga:"l",caidas:"c",perro:"c",oveja:"h",cerdo:"c",gato:"t",redonda:"r",raton:"r",ciervo:"h",elefante:"g",redondas:"r"})[ore]||"t";
      for(const z of[-1,1]){const px=-hr*.1,py=hr*.7,pz=z*hr*.55;
        if(tipoO==="t")cono(head,V(px,py,pz),V(px-6,py+hr*.95,pz*1.05),hr*.28,C1,2);
        else if(tipoO==="l")cap(head,V(px,py,pz*.6),V(px-8,py+hr*1.9,pz*.9),hr*.18,C1);
        else if(tipoO==="c")esf(head,px-hr*.2,py-hr*.4,pz*1.5,hr*.5,hr*.9,hr*.22,C3);
        else if(tipoO==="r")esf(head,px,py+hr*.1,pz*1.1,hr*.55*k,hr*.55*k,hr*.2,C1);
        else if(tipoO==="g")esf(head,px-hr*.2,py-hr*.2,pz*2.2,hr*1.1,hr*1.4,hr*.14,sh(C1,-.08));
        else esf(head,px,py,pz*1.8,hr*.9,hr*.35,hr*.3,C1);}}
    ojos(head,hr,hr*.28,hr*.12,hr*.66);
    /* cola */
    const bxT=bx-rx+10,tc=P.cola==="corta"?"corta":(E.cola||P.cola),tl=(P.cola==="corta"?70:P.cola==="esponjosa"?95:rep?220:150)*kL*(rep?1:.8);
    const cola=nodo(holder,bxT,by+ry*.1,0);A.cola=cola;
    if(rep){let prev=cola,x=0;for(let i=0;i<6;i++){const sg=nodo(prev,i?-tl/6:0,0,0);cap(sg,V(0,0,0),V(-tl/6,0,0),ry*(.8-i*.12),C1);prev=sg;A._seg=(A._seg||[]);A._seg.push(sg);}
      if(E.maza)esf(prev,-tl/6-10,0,0,70,60,60,sh(C1,-.1));if(E.puasCola)for(let i=0;i<4;i++)cono(cola,V(-tl*(.55+i*.12),ry*.3,i%2?8:-8),V(-tl*(.55+i*.12)-14,ry*.3+48,i%2?14:-14),6,"#efe6cf",0);}
    else if(tc==="esponjosa"||tc==="zorra")esf(cola,-tl*.45,tc==="zorra"?0:25,0,tl*.9,48,52,C1);
    else if(tc==="pompon"||tc==="pompon0"||tc==="rulo"||tc==="lana")esf(cola,-10,6,0,tc==="pompon0"?30:40,34,34,tc==="pompon"?C2:C1);
    else if(tc==="alambre")cap(cola,V(0,0,0),V(-tl*.7,-20,0),3,"#e8a9a4");
    else if(tc==="arriba"||tc==="alta"){cap(cola,V(0,0,0),V(-tl*.35,tl*.6,0),9,C1);}
    else{cap(cola,V(0,0,0),V(-tl*.5,-tl*.5,0),10,C1);if(tc==="crin"||tc==="borla"||P.cola==="larga")esf(cola,-tl*.55,-tl*.55,0,34,60,34,tc==="borla"?C3:C3);}
    if(rep&&P.cresta&&P.cresta!=="ninguna")for(let i=0;i<9;i++)cono(holder,V(bx-rx+14+i*(2*rx-28)/8,by+ry*.9,0),V(bx-rx+14+i*(2*rx-28)/8-5,by+ry*.9+(E.crestaH||1)*(P.cresta==="cuernos"?22:16),0),9,C3,0);
    if(E.placasG)for(let i=0;i<7;i++){const x=bx-rx*.72+i*rx*.24,h=44+(i<4?i*9:(6-i)*10),pl=mk(VD.CreateCylinder({height:h*S,diameterTop:2*S,diameterBottom:34*S,tessellation:4}));pl.parent=holder;pl.position=V(x,by+ry+h*.4,0);pl.scaling=new B.Vector3(1,1,.18);pl.material=mat(C3);}
    A.alto=hcy+hr*1.4;A.largo=2*rx+sn+hr*2;
  }
  /* ================= bípedo ================= */
  function biped(){
    const L=190*kP,hipY=L,rx=96*kL,ry=70*kG,by=hipY+52*kG,bx=0,ave=!!E.pico,din=!ave;
    const body=esf(holder,bx,by,0,2*rx,2*ry,2*ry*.95,C1);body.rotation.z=.28;esf(holder,bx+10,by-ry*.42,0,2*rx*.82,ry,2*ry*.9,C2).rotation.z=.28;
    const w1=(E.muslo||30)*kG,w2=ave?8*kG:17*kG,l1=L*(ave?.32:.48),l2=L*(ave?.68:.52);
    for(const [z,ph] of[[ry*.45,0],[-ry*.45,Math.PI]]){const cad=nodo(holder,bx+6,hipY,z),rod=nodo(cad,0,-l1,0);cap(cad,V(0,0,0),V(0,-l1,0),w1*.85,C1);cap(rod,V(0,0,0),V(0,-l2+4,0),ave?w2*1.2:w1*.65,ave?E.patasCol:C1);
      if(ave){for(const d of[-1,0,1])cap(rod,V(0,-l2+6,0),V(40,-l2+4,d*16),3.5,E.patasCol);}else{esf(rod,16,-l2+8,0,70,24,40,C2);if(E.garra)cono(rod,V(10,-l2+10,0),V(28,-l2+60,0),6,"#f4efe4",0);}
      A.patas.push({cad,rod,ph,rep:false});}
    const nx=bx+rx*.72,ny=by+ry*.55,hr=E.hr||38,sn=E.sn||(P.hocico==="corto"?30:P.hocico==="medio"?48:70),cu=E.cuello||0;
    const hcx=nx+46+(E.cuelloX||0),hcy=ny+46+cu,cabC=E.cabCol||C1,neck=nodo(holder,nx,ny,0);A.cuello=neck;
    if(cu>20){let a=V(0,0,0);for(let i=1;i<=8;i++){const t=i/8,sx=E.sx||0,p=V((hcx-nx)*t+Math.sin(t*Math.PI)*(-sx*.5),(hcy-ny)*t,0);cap(neck,a,p,26*kG+((E.cuelloR||15)-26*kG)*t,cabC);a=p;}}else cap(neck,V(0,0,0),V(hcx-nx,hcy-ny,0),26*kG*.9,cabC);
    const head=nodo(neck,hcx-nx,hcy-ny,0);A.cabeza=head;esf(head,0,0,0,hr*2,hr*1.72,hr*1.7,cabC);
    if(E.pico||E.bill){const bt=E.pico||E.bill,bc=bt==="cisne"?"#ea7a2a":bt==="plano"?"#d9a890":bt==="ancho"?"#f0a024":"#eab030";
      if(bt==="corto")cono(head,V(hr*1.45,-hr*.1,0),V(hr*.5,-hr*.1,0),hr*.3,bc,1);else esf(head,hr*.5+sn*.5,-hr*.12,0,sn+hr*.7,hr*.35,hr*(bt==="ancho"?.8:.4),bc);}
    else{esf(head,hr*.4+sn/2,-hr*.1,0,sn+hr*.9,hr*.6,hr*1.0,C1);const mand=nodo(head,hr*.2,-hr*.35,0);A.mandibula=mand;esf(mand,(sn+hr*.5)/2,-hr*.12,0,sn+hr*.6,hr*.3,hr*.8,C2);
      for(let i=0;i<5;i++)for(const z of[-1,1])cono(head,V(hr*.5+i*sn*.17,-hr*.35,z*hr*.38),V(hr*.5+i*sn*.17,-hr*.35-10,z*hr*.38),3,"#fff",0);}
    if(E.cresta==="cresta")for(let i=0;i<3;i++)esf(head,-4+i*11,hr*.9,0,18,22,8,"#d83a2a");
    if(E.cresta==="cresta_g")for(let i=0;i<5;i++)esf(head,-14+i*12,hr*.95+Math.sin(i/4*Math.PI)*10,0,24,28,8,"#d02a22");
    if(E.papada)esf(head,hr*.62,-hr*.8,0,14,E.papada===2?40:28,10,"#d83a2a");
    if(E.tubo)cap(head,V(hr*.3,hr*.6,0),V(-hr*1.9,hr*1.1,0),8,C3);
    ojos(head,hr,hr*.3,hr*.2,hr*.6);
    const tl=(P.cola==="corta"?90:P.cola==="esponjosa"?130:240)*kL,cola=nodo(holder,bx-rx+14,by,0);A.cola=cola;
    if(E.cola==="abanico"){for(let i=0;i<13;i++){const a=.25+i*.2;cono(cola,V(0,0,0),V(-Math.cos(a)*180,Math.sin(a)*180,(i-6)*8),16,sh(C1,i%2?-.08:0),9);}}
    else if(E.cola==="gallo"){for(let i=0;i<4;i++){let a=V(0,0,(i-1.5)*6);for(let j=1;j<=5;j++){const t=j/5,p=V(-t*130-i*10,Math.sin(t*Math.PI*.9)*150+i*8,(i-1.5)*8);cap(cola,a,p,8-i,i%2?C3:sh(C1,-.25));a=p;}}}
    else if(E.cola)for(let i=0;i<6;i++){const a=.2+i*.2;cono(cola,V(0,0,0),V(-Math.cos(a)*80,Math.sin(a)*80,(i-3)*8),14,i%2?C2:C1,6);}
    else cono(cola,V(0,0,0),V(-tl*.8,-30,0),ry*.55,C1,3);
    if(E.ala){for(const z of[-1,1]){const w=esf(holder,bx-rx*.15,by-ry*.05,z*ry*.95,rx*1.5,ry*.8,ry*.22,sh(C1,-.1));w.rotation.z=E.ala==="alta"?-.5:.35;}}
    if(!E.ala&&!ave){for(const z of[-1,1])cap(holder,V(bx+rx*.45,by-ry*.2,z*ry*.9),V(bx+rx*.45+22,by-ry*.2-40,z*ry*.9),9,C1);}
    if(E.cresta==="espinas"||P.cresta==="espinas")for(let i=0;i<6;i++)cono(holder,V(bx-rx*.7+i*rx*.28,by+ry*.95,0),V(bx-rx*.7+i*rx*.28,by+ry*.95+22,0),10,C3,0);
    A.alto=hcy+hr*1.2;A.largo=2*rx+tl;
  }
  /* ================= serpiente ================= */
  function serp(){
    const len=400*kL,th=34*kG,n=26;A.segs=[];
    for(let i=0;i<n;i++){const t=i/(n-1),r=th*(.2+.8*Math.pow(Math.sin(Math.min(1,t*1.15)*Math.PI/2),.7)),sg=nodo(holder,-len+t*len,r,0);esf(sg,0,0,0,len/n*1.6,r*2,r*2,i%2&&P.patron!=="liso"?sh(C1,-.07):C1);esf(sg,0,-r*.45,0,len/n*1.5,r*.9,r*1.5,C2);A.segs.push({sg,r,t});if(P.patron==="manchas"&&i%3===0)esf(sg,0,r*.55,0,len/n*1.1,r*.7,r*1.3,C3);}
    const hr=38*kG*(E.ancha?1.15:1),sn=P.hocico==="largo"?44:P.hocico==="corto"?18:30,head=nodo(holder,hr*.9,th*.9,0);A.cabeza=head;
    if(E.capucha){const h=esf(head,-hr*.9,-hr*.1,0,hr*.5,hr*3.1,hr*2.4,C1);esf(head,-hr*.85,-hr*.2,hr*.02,hr*.3,hr*2.4,hr*1.6,C2);}
    esf(head,0,0,0,hr*2.1,hr*1.6,hr*1.7,C1);esf(head,hr*.3+sn/2,-hr*.05,0,sn+hr*.7,hr*.8,hr*1.2,C1);const mand=nodo(head,hr*.2,-hr*.4,0);A.mandibula=mand;esf(mand,(sn+hr*.5)/2,0,0,sn+hr*.6,hr*.3,hr*1.0,C2);
    ojos(head,hr,hr*.25,hr*.25,hr*.62);cap(head,V(hr*.9+sn,-hr*.25,0),V(hr*.9+sn+30,-hr*.25,0),2,"#e0304a");
    A.alto=th*2+hr*2;A.largo=len+hr*2;
  }
  if(ser)serp();else if(bip)biped();else cuadruped();
  holder.scaling=new B.Vector3(1,1,1);
  /* animación sencilla y barata: pasos en diagonal, cola que ondula, cabeza que cabecea, mandíbula que se abre */
  function animar(t,vel,boca){
    vel=vel==null?1:vel;const w=t*TAU*1.1*vel;
    for(const p of A.patas){const a=Math.sin(w+p.ph)*.5*(vel?1:0);p.cad.rotation.z=a;p.rod.rotation.z=p.rep?0:Math.max(0,-Math.sin(w+p.ph+.9))*.7*(vel?1:0);}
    if(A.cola)A.cola.rotation.y=Math.sin(w*.8)*.35;if(A._seg)A._seg.forEach((s,i)=>s.rotation.y=Math.sin(w*.9-i*.7)*.28);
    if(A.segs)A.segs.forEach(({sg,r,t:tt})=>{sg.position.z=Math.sin(w*.9-tt*8)*r*1.1*(1-tt*.2)*S;});
    if(A.cabeza)A.cabeza.rotation.z=Math.sin(w)*.04;
    if(A.mandibula)A.mandibula.rotation.z=-(boca||0)*.55;
  }
  return Object.assign(A,{animar,tipo,esp:P.esp||null});
}
/* orienta una vista: ángulos de giro (rad) para frente, perfil, ¾ y espalda; el modelo mira a +x en reposo */
const VISTAS={perfil:0,tres_cuartos:.62,frente:Math.PI/2,espalda:-Math.PI/2};
window.Criatura3D={construir,VISTAS,util:{lathe,VDde,semi}};
})();

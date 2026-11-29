/* Atrapacuentos Studio · versión 3D de cada elemento de la biblioteca (árboles, rocas, casas…), generada por código
   con los MISMOS parámetros que el dibujo 2D: forma (v), colores c1-c3 y textura. Alto natural = 1 unidad (100 px × .01).
   Uso: const m=Elemento3D.construir(B,scene,sp,pal); m.holder, m.mallas, m.animar(t). */
(function(){
"use strict";
const S=.01,TAU=Math.PI*2;
function construir(B,scene,sp,palIt){
  const U=window.Criatura3D&&window.Criatura3D.util;if(!U||!sp||!sp.fam)return null;
  const P=Object.assign({},sp.pal||{},palIt||{}),v=P.v|0,f=sp.fam;
  const VD=U.VDde(B),holder=new B.TransformNode("elem3d",scene),cm=new Map();let seed=(v+1)*7919+f.length*131;const r=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const col=h=>B.Color3.FromHexString((h&&/^#[0-9a-f]{6}/i.test(h))?h.slice(0,7):"#888888");
  const mat=(h,em)=>{const k=h+(em?"e":"");let m=cm.get(k);if(m)return m;m=new B.StandardMaterial("e"+k,scene);m.diffuseColor=col(h);m.emissiveColor=em?col(h):col(h).scale(.1);m.specularColor=new B.Color3(.08,.08,.08);m.specularPower=20;m.backFaceCulling=false;cm.set(k,m);return m;};
  const mk=vd=>{const m=new B.Mesh("m",scene);vd.applyToMesh(m);m.parent=holder;return m;};
  const esf=(x,y,z,a,b,c,h,em)=>{const m=mk(VD.CreateSphere({diameter:1,segments:12}));m.position.set(x*S,y*S,z*S);m.scaling.set(a*S,b*S,c*S);m.material=mat(h,em);return m;};
  const cil=(x,y,z,rb,rt,hh,h,em)=>{const m=mk(VD.CreateCylinder({height:hh*S,diameterBottom:2*rb*S,diameterTop:2*rt*S,tessellation:12}));m.position.set(x*S,(y+hh/2)*S,z*S);m.material=mat(h,em);return m;};
  const caja=(x,y,z,w,hh,d,h,rz)=>{const a=w/2*S,b=hh*S,c=d/2*S,pos=[],nor=[],idx=[];
    const cara=(ps,n)=>{const o=pos.length/3;for(const q of ps){pos.push(q[0],q[1],q[2]);nor.push(n[0],n[1],n[2]);}idx.push(o,o+1,o+2,o,o+2,o+3);};
    cara([[-a,0,c],[a,0,c],[a,b,c],[-a,b,c]],[0,0,1]);cara([[a,0,-c],[-a,0,-c],[-a,b,-c],[a,b,-c]],[0,0,-1]);cara([[a,0,c],[a,0,-c],[a,b,-c],[a,b,c]],[1,0,0]);cara([[-a,0,-c],[-a,0,c],[-a,b,c],[-a,b,-c]],[-1,0,0]);cara([[-a,b,c],[a,b,c],[a,b,-c],[-a,b,-c]],[0,1,0]);
    const vd=new B.VertexData();vd.positions=pos;vd.normals=nor;vd.indices=idx;const m=mk(vd);m.position.set(x*S,y*S,z*S);m.material=mat(h);if(rz)m.rotation.z=rz;return m;};
  const techo=(x,y,z,w,hh,d,h)=>{const a=w/2*S,b=hh*S,c=d/2*S,pos=[],nor=[],idx=[];
    const tri=(ps,n)=>{const o=pos.length/3;for(const q of ps){pos.push(q[0],q[1],q[2]);nor.push(n[0],n[1],n[2]);}idx.push(o,o+1,o+2);};
    const quad=(ps,n)=>{const o=pos.length/3;for(const q of ps){pos.push(q[0],q[1],q[2]);nor.push(n[0],n[1],n[2]);}idx.push(o,o+1,o+2,o,o+2,o+3);};
    const ln=Math.hypot(a,b),nx=b/ln,ny=a/ln;
    quad([[-a,0,c],[0,b,c],[0,b,-c],[-a,0,-c]],[-nx,ny,0]);quad([[0,b,c],[a,0,c],[a,0,-c],[0,b,-c]],[nx,ny,0]);tri([[-a,0,c],[a,0,c],[0,b,c]],[0,0,1]);tri([[a,0,-c],[-a,0,-c],[0,b,-c]],[0,0,-1]);
    const vd=new B.VertexData();vd.positions=pos;vd.normals=nor;vd.indices=idx;const m=mk(vd);m.position.set(x*S,y*S,z*S);m.material=mat(h);return m;};
  const tubo=(R,rad,a0,a1,h,z)=>{const n=26,m=8,pos=[],nor=[],idx=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;for(let j=0;j<m;j++){const t=j/m*TAU,cx=Math.cos(a),cy=Math.sin(a),dx=Math.cos(t),dz=Math.sin(t);
      pos.push((cx*(R+rad*dx))*S,(cy*(R+rad*dx))*S,rad*dz*S+(z||0)*S);nor.push(cx*dx,cy*dx,dz);}}
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m,c=(i+1)*m+j,d=(i+1)*m+(j+1)%m;idx.push(a,c,b,b,c,d);}
    const vd=new B.VertexData();vd.positions=pos;vd.normals=nor;vd.indices=idx;const me=mk(vd);me.material=mat(h,true);return me;};
  const C1=P.c1,C2=P.c2,C3=P.c3;
  const sh=(h,k)=>{const c=col(h),g=q=>Math.round(Math.max(0,Math.min(1,k>=0?q+(1-q)*k:q*(1+k)))*255).toString(16).padStart(2,"0");return "#"+g(c.r)+g(c.g)+g(c.b);};
  const A={holder,alto:1,mov:null};
  if(f==="arbol"){
    if(v===1||v===2){cil(0,0,0,5,4,22,C3);const n=v===1?4:6;for(let i=0;i<n;i++){const t=i/n;cil(0,18+t*70,0,(v===1?34:24)*(1-t*.8),2,(v===1?34:24)*1.1,sh(C1,.08-t*.1));}}
    else if(v===3){cil(0,0,0,5,3,78,C3);for(let i=0;i<7;i++){const a=i/7*TAU,l=34;const e=esf(Math.cos(a)*l*.5,78-Math.abs(Math.sin(a*2))*8,Math.sin(a)*l*.5,l,6,10,i%2?C1:C2);e.rotation.y=-a;e.rotation.z=.25;}}
    else if(v===7){cil(0,0,0,5,2.5,50,C3);for(let i=0;i<5;i++){const a=i/5*TAU,x=Math.cos(a)*14,z=Math.sin(a)*14;const c=cil(x,46,z,2,.8,30,C3);c.rotation.z=-Math.cos(a)*.5;c.rotation.x=Math.sin(a)*.5;}}
    else{const bao=v===5;cil(0,0,0,bao?20:7.5,bao?14:5,bao?60:46,C3);const R=bao?30:34,y0=bao?80:68;esf(0,y0,0,R*2*.9,R*1.5,R*2*.9,v===6?"#ffc2d6":C1);for(let i=0;i<6;i++){const a=i/6*TAU;esf(Math.cos(a)*R*.62,y0+Math.sin(a*2)*6,Math.sin(a)*R*.62,R*1.1,R*.95,R*1.1,i%2?sh(v===6?"#ffd6e6":C1,.12):C1);}
      for(let i=0;i<4;i++)esf((r()-.5)*R,y0+R*.45+r()*5,(r()-.5)*R,R*.4,R*.3,R*.4,C2);if(v===8)for(let i=0;i<8;i++)esf((r()-.5)*R*1.5,y0+(r()-.5)*R,R*.7*(r()>.5?1:-1)*r(),6,6,6,"#d62b2b");}
    A.mov=t=>{holder.rotation.z=.02*Math.sin(t*2.4);};
  }else if(f==="roca"){
    const g=(x,y,z,a,b,c,h)=>esf(x,y,z,a,b,c,h||C1);
    if(v===2){g(-26,10,0,26,22,24);g(28,8,6,24,18,22,sh(C1,-.08));g(2,28,0,24,26,22,sh(C1,.06));}
    else if(v===3){g(0,6,0,100,34,70);g(-30,14,10,50,30,40,sh(C1,.05));g(34,10,-8,46,26,36,sh(C1,-.06));}else if(v===6){cil(0,0,0,18,12,95,C1);esf(0,96,0,26,16,24,sh(C1,.05));}
    else if(v===7){for(let i=0;i<9;i++)g(-80+i*20,2,(r()-.5)*30,10+r()*7,8+r()*5,10+r()*6,sh(C1,(r()-.5)*.2));}
    else{const ang=v===1||v===5;g(0,10,0,ang?80:90,ang?100:84,ang?70:76);
      for(let i=0;i<4;i++){const a2=i/4*TAU+.5;g(Math.cos(a2)*34,8+(i%2)*26,Math.sin(a2)*24,34+r()*16,32+r()*18,30+r()*14,sh(C1,(r()-.5)*.16));}
      if(ang)for(let i=0;i<3;i++)g((r()-.5)*40,60+i*12,(r()-.5)*30,40-i*8,34,34,sh(C1,.06));
      if(v===4)for(let i=0;i<4;i++)esf((r()-.5)*50,74-Math.abs(i-1.5)*5,(r()-.5)*40,34,12,28,C3);}
  }else if(f==="tronco"){
    if(v===1){cil(0,0,0,40,34,70,C1);esf(0,70,0,68,12,68,C2);}
    else if(v===2){for(let i=0;i<6;i++){const c=cil(-60,(i%3)*10+8,(i<3?-1:1)*14,7,7,120,sh(C1,(i%3-1)*.08));c.rotation.z=-Math.PI/2+(i%2?.06:-.06);c.position.x=60*S;}}
    else{const c=cil(0,0,0,24,24,160,v===4?"#f1efe6":C1);c.rotation.z=Math.PI/2;c.position.set(0,24*S,0);esf(80,24,0,5,24,24,C2);if(v===5)esf(0,50,0,150,10,34,C3);if(v===3)esf(-4,24,22,30,32,8,"#1c120a");}
  }else if(f==="arbusto"){
    if(v===3){for(let i=0;i<9;i++){const a=(i-4)*.18,c=cil((i-4)*4,0,0,3,.5,70+r()*20,C1);c.rotation.z=-a;}}
    else if(v===4){for(let i=0;i<8;i++){const a=(i-3.5)*.22,c=cil(0,0,0,2,.5,60+r()*30,C3);c.rotation.z=-a;c.rotation.x=(r()-.5)*.6;}}
    else if(v===5){for(let i=0;i<8;i++){const a=i/8*TAU,c=cil(0,2,0,3,.5,70,sh(C1,i%2?.1:0));c.rotation.z=-Math.cos(a)*.9;c.rotation.x=Math.sin(a)*.9;}}
    else if(v===6){const w=17;cil(0,0,0,w,w,100,C1);esf(0,100,0,w*2,w*1.6,w*2,C1);for(const s of[-1,1]){cil(s*34,32,0,10,10,36,C1);esf(s*34,69,0,20,22,20,C1);cil(s*20,34,0,8,8,10,C1).rotation.z=Math.PI/2;}esf(0,106,0,12,12,12,"#ff7ab0");}
    else{for(let i=0;i<6;i++){const a=i/6*TAU;esf(Math.cos(a)*34,26+Math.sin(i*1.9)*8,Math.sin(a)*22,68,56,56,sh(C1,i%2?.1:0));}esf(0,34,0,78,60,64,C1);if(v===1)for(let i=0;i<9;i++)esf((r()-.5)*90,28+r()*34,22+r()*10,8,8,8,"#e04a5a");if(v===2)for(let i=0;i<9;i++)esf((r()-.5)*90,28+r()*34,24+r()*8,9,9,9,"#fff");}
  }else if(f==="flores"){
    const n=({0:5,1:4,2:1,3:3,4:7,5:5,6:3,7:3})[v]||4;
    for(let i=0;i<n;i++){const x=(i-(n-1)/2)*(n>1?16:0),hh=55+r()*35;cil(x,0,(r()-.5)*10,1.6,1.2,hh,C3);
      if(v===5){for(let k=0;k<6;k++)esf(x,hh-k*8,0,5,6,5,sh(C1,k%2?.1:0));}
      else if(v===1)cil(x,hh-2,0,8,3,18,C1);
      else{const big=v===2;if(big)esf(x,hh,0,34,34,6,"#6a3a1a");for(let k=0;k<(big?14:7);k++){const a=k/(big?14:7)*TAU,rr=big?24:8;esf(x+Math.cos(a)*rr,hh+Math.sin(a)*rr,0,big?10:9,big?7:9,3,C1);}if(!big)esf(x,hh,1,7,7,5,v===0?"#ffd23a":C2);}}
  }else if(f==="pasto"){
    const n=v===5?8:20,w=v===0?90:v===5?40:70;
    for(let i=0;i<n;i++){const x=-w+i*2*w/(n-1),c=cil(x,0,(r()-.5)*24,3,.4,(v===0?30:55)+r()*35,v===3?sh("#b79a4a",(r()-.5)*.2):sh(C1,(r()-.5)*.3));c.rotation.z=(r()-.5)*.5;}
    if(v===2)for(let i=0;i<4;i++)esf(-60+i*40,60+r()*10,0,9,9,9,C2);
  }else if(f==="nube"){
    const mats=v===2?sh(C1,-.1):C1;
    if(v===5)esf(0,40,0,300,40,160,C1);
    else{const bl=v===3?[[-40,0,26],[0,6,34],[40,0,24]]:v===1?[[-80,0,22],[-40,10,30],[0,14,34],[40,8,30],[80,0,22]]:[[-70,0,34],[-30,16,46],[20,24,50],[70,6,36],[0,-4,40]];
      for(const [x,y,rd] of bl)esf(x,50+y,0,rd*2,rd*1.5,rd*1.6,sh(mats,.08),false);if(v===2)esf(0,20,0,50,10,40,"#ffe66a",true);}
    A.mov=t=>{holder.position.x+=0;};
  }else if(f==="cielo"){
    if(v===0){esf(0,50,0,68,68,68,C1,true);for(let i=0;i<12;i++){const a=i/12*TAU,c=cil(Math.cos(a)*44,50+Math.sin(a)*44,0,4,0.5,22,C2,true);c.rotation.z=a-Math.PI/2;c.position.set(Math.cos(a)*50*S,(50+Math.sin(a)*50)*S,0);}A.mov=t=>{holder.rotation.z=t*.12;};}
    else if(v===1||v===2){esf(0,50,0,80,80,80,C1,false);esf(0,50,0,82,82,82,"#ffffff",false).visibility=.0;if(v===1)for(const [x,y,rd] of[[-14,8,10],[16,-12,8]])esf(x,50+y,38,rd*2,rd*2,rd,"#aab0be");else{const m=esf(22,56,10,70,70,70,"#10142a",false);}}
    else if(v===3){for(let i=0;i<10;i++)esf((r()-.5)*220,20+r()*70,0,8+r()*8,8+r()*8,8,i%3?C1:C2,true);}
    else if(v===4){const cols=["#ff5a5a","#ffa24a","#ffe14a","#5acb6a","#4aa8ff","#7a6aff"];cols.forEach((c,i)=>tubo(95-i*8,4.2,0,Math.PI,c,0));}
    else if(v===5){for(let k=0;k<3;k++){const e=esf((k-1)*60,60,k*-10,260,70,10,k%2?C1:C2,true);e.visibility=.45;e.rotation.z=(k-1)*.18;}}
    else if(v===6){const pts=[[8,100],[-8,62],[6,60],[-12,12]];for(let i=0;i<3;i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),c=cil((a[0]+b[0])/2,(a[1]+b[1])/2-L/2,0,3,3,L,C1,true);c.rotation.z=Math.atan2(-dx,dy)*-1+Math.PI;c.position.y=((a[1]+b[1])/2)*S;c.position.x=(a[0]+b[0])/2*S;}}
    else{for(let i=0;i<12;i++)esf(-90+i*8,70-i*3,0,16-i,5,5,C2,true).visibility=i/12;esf(20,48,0,14,14,14,C1,true);}
  }else if(f==="casa"){
    const blq=(w,h2,d,c,x,y,z)=>caja(x||0,y||0,z||0,w,h2,d,c);
    if(v===0||v===6||v===1){const w=v===6?150:v===1?130:110;blq(w,52,70,C1);techo(0,52,0,w+16,44,78,C2);blq(16,32,3,C3,-12,0,35);blq(18,18,3,"#cfe8ff",w/2-30,20,35);cil(w/4,70,0,7,7,34,sh(C2,-.3));if(v===6)blq(40,30,50,sh(C1,-.1),w/2+20,0,0);}
    else if(v===2){blq(150,70,60,C1);for(const x of[-78,78]){cil(x,0,0,20,18,110,sh(C1,-.05));cil(x,110,0,24,0.5,38,C2);}blq(40,90,50,sh(C1,-.1),0,0,6);techo(0,90,6,48,28,56,C2);blq(20,32,3,C3,-10,0,34);}
    else if(v===3||v===7){const w=v===7?24:26;cil(0,0,0,w*1.2,w*.8,v===7?100:92,C1);if(v===7){for(let i=0;i<3;i++)cil(0,10+i*32,0,w*1.1-i*3,w*1.05-i*3,14,C2);cil(0,100,0,w*.9,w*.9,12,"#fff3a8",true);cil(0,112,0,w*1.1,0.5,18,C3);}else{cil(0,92,0,w*1.4,0.5,34,C2);blq(12,22,3,C3,-6,0,w*1.2);}}
    else if(v===4){blq(160,60,90,C1);techo(0,60,0,176,44,100,C2);blq(46,50,3,"#ffffff",0,0,45);}
    else if(v===5){cil(0,0,0,32,20,70,C1);cil(0,70,0,26,0.5,22,C2);for(let i=0;i<4;i++){const a=i/4*TAU,b=blq(8,70,3,"#f2e6c4",0,0,32);b.position.y=76*S;b.rotation.z=a;}}
    else{blq(80,55,60,C1);techo(0,55,0,90,34,66,C2);blq(40,50,40,sh(C1,.05),0,55,0);techo(0,105,0,48,50,46,C2);blq(16,26,3,C3,-8,0,31);}
  }else if(f==="objeto"){
    if(v===0||v===8){const h2=v===8?30:90;cil(0,0,0,3,3,h2,C3);cil(0,h2,0,9,10,16,C1);esf(0,h2+9,0,12,14,12,"#fff2b0",true);cil(0,h2+16,0,11,0.5,10,C3);}
    else if(v===1){for(let i=0;i<8;i++){const a=i/8*TAU;esf(Math.cos(a)*50,8,Math.sin(a)*30,16,14,14,"#8a8f99");}for(const [x,s,c2] of[[-16,.6,C1],[0,1,C2],[16,.5,C1]])cil(x,10,0,12*s,0.5,80*s,c2,true);cil(-40,6,0,5,5,70,C3).rotation.z=1.3;}
    else if(v===2||v===6){const rb=v===6?36:42;cil(0,0,0,rb*.85,rb,v===6?70:90,C1);for(const y of[18,50,80])if(v!==6||y<70)cil(0,y,0,rb*1.02,rb*1.02,5,C3);}
    else if(v===3){caja(0,40,0,170,10,40,C1);caja(0,60,-16,170,36,6,C1);for(const x of[-70,70])caja(x,0,0,10,40,34,C3);}
    else if(v===4)caja(0,0,0,100,90,100,C1);
    else if(v===5){cil(0,0,0,4,4,95,C3);caja(0,52,0,84,44,6,C1);}
    else{caja(0,0,0,110,55,70,C1);const c=cil(0,55,0,35,35,110,sh(C1,.18));c.rotation.z=Math.PI/2;c.scaling.y=.7;c.scaling.x=1.55;c.scaling.z=1;c.position.set(0,55*S,0);caja(0,48,0,112,8,72,C2);}
  }
  const bb=new B.Vector3(0,0,0);return Object.assign(A,{mallas:holder.getChildMeshes(),animar(t){if(A.mov)A.mov(t);}});
}
window.Elemento3D={construir};
})();

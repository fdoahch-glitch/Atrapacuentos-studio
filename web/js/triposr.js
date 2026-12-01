/* Atrapacuentos Studio · «3D desde una imagen» (TripoSR, MIT). Opción A: máxima fidelidad.
   Imagen → recorte → codificador (triplano) → campo de densidad por puntos → malla (surface nets) → .glb con color por vértice.
   Corre en el motor nativo del programa de escritorio (el modelo viene en el paquete «triposr»). */
(function(){
"use strict";
const INV=()=>{const T=window.__TAURI__;return T&&T.core&&T.core.invoke;};
const R=.87,UMBRAL=25,ENC="triposr|triplane_q8.onnx",DEC="triposr|decoder.onnx";
const cv=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c;};
/* ---------- 1. preparar la imagen: recorte al sujeto, cuadrado, el sujeto ocupa 0.85, 512×512, sobre gris medio ---------- */
function preparar(img){
  const w=img.width||img.naturalWidth,h=img.height||img.naturalHeight,c=cv(w,h),g=c.getContext("2d");g.drawImage(img,0,0);
  const d=g.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>16){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(x1<0)throw new Error("La imagen no tiene un sujeto: necesita fondo transparente (usa «Recorte por clic» antes).");
  const bw=x1-x0+1,bh=y1-y0+1,lado=Math.max(bw,bh),S=512,esc=S*.85/lado,o=cv(S,S),og=o.getContext("2d");
  og.fillStyle="rgb(128,128,128)";og.fillRect(0,0,S,S);og.imageSmoothingQuality="high";
  og.drawImage(c,x0,y0,bw,bh,(S-bw*esc)/2,(S-bh*esc)/2,bw*esc,bh*esc);
  const px=og.getImageData(0,0,S,S).data,n=S*S,f=new Float32Array(3*n);
  for(let i=0;i<n;i++){f[i]=px[i*4]/255;f[i+n]=px[i*4+1]/255;f[i+2*n]=px[i*4+2]/255;}
  return f;
}
/* ---------- 2. motor nativo ---------- */
function paquete(clave,tens){
  const te=new TextEncoder(),k=te.encode(clave),partes=[],u32=n=>{const a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,n,true);return a;};
  partes.push(u32(k.length),k,u32(Object.keys(tens).length));
  for(const [nom,t] of Object.entries(tens)){const nb=te.encode(nom);partes.push(u32(nb.length),nb,new Uint8Array([0]),u32(t.dims.length),...t.dims.map(u32),new Uint8Array(t.datos.buffer,t.datos.byteOffset,t.datos.byteLength));}
  let tot=0;for(const p of partes)tot+=p.length;const b=new Uint8Array(tot);let o=0;for(const p of partes){b.set(p,o);o+=p.length;}return b;
}
function leer(r){
  const dv=new DataView(r.buffer,r.byteOffset,r.byteLength),td=new TextDecoder();let p=0;const n=dv.getUint32(p,true);p+=4;const out=[];
  for(let i=0;i<n;i++){const ln=dv.getUint32(p,true);p+=4;const nom=td.decode(r.subarray(p,p+ln));p+=ln;const rk=dv.getUint32(p,true);p+=4;const dims=[];for(let j=0;j<rk;j++){dims.push(dv.getUint32(p,true));p+=4;}
    const c=dims.reduce((a,b)=>a*b,1),datos=new Float32Array(c);for(let j=0;j<c;j++)datos[j]=dv.getFloat32(p+j*4,true);p+=c*4;out.push({nom,dims,datos});}
  return out;
}
/* los nombres de las entradas no vienen confirmados en la ficha del modelo: se prueban los habituales */
async function correr(clave,nombres,mk){
  let ult=null;
  for(const nom of nombres){try{return leer(new Uint8Array(await INV()("paquetes_onnx",paquete(clave,mk(nom)))));}catch(e){ult=e;}}
  throw new Error("El modelo no aceptó las entradas ("+nombres.join("/")+"): "+(ult&&ult.message||ult));
}
/* ---------- 3. muestreo del triplano (grid_sample bilineal, align_corners=false, relleno de ceros) ---------- */
function muestreo(tri,C,pts,ini,n,out){
  const H=64,W=64,plano=C*H*W;
  for(let i=0;i<n;i++){
    const x=pts[(ini+i)*3]/R,y=pts[(ini+i)*3+1]/R,z=pts[(ini+i)*3+2]/R,uv=[x,y,x,z,y,z],base=i*3*C;
    for(let p=0;p<3;p++){
      const fx=((uv[p*2]+1)*W-1)/2,fy=((uv[p*2+1]+1)*H-1)/2,x0=Math.floor(fx),y0=Math.floor(fy),ax=fx-x0,ay=fy-y0;
      const w00=(1-ax)*(1-ay),w10=ax*(1-ay),w01=(1-ax)*ay,w11=ax*ay;
      const ok00=x0>=0&&x0<W&&y0>=0&&y0<H,ok10=x0+1>=0&&x0+1<W&&y0>=0&&y0<H,ok01=x0>=0&&x0<W&&y0+1>=0&&y0+1<H,ok11=x0+1>=0&&x0+1<W&&y0+1>=0&&y0+1<H;
      const b=p*plano;
      for(let c=0;c<C;c++){const o=b+c*H*W;let v=0;
        if(ok00)v+=w00*tri[o+y0*W+x0];if(ok10)v+=w10*tri[o+y0*W+x0+1];if(ok01)v+=w01*tri[o+(y0+1)*W+x0];if(ok11)v+=w11*tri[o+(y0+1)*W+x0+1];
        out[base+p*C+c]=v;}
    }
  }
}
async function campo(tri,C,pts,n,prog,quiereColor){
  const CH=32768,dens=new Float32Array(n),col=quiereColor?new Float32Array(n*3):null,buf=new Float32Array(CH*3*C);
  for(let ini=0;ini<n;ini+=CH){
    const m=Math.min(CH,n-ini);muestreo(tri,C,pts,ini,m,buf);
    const sal=await correr(DEC,["features","input","x"],nom=>({[nom]:{dims:[m,3*C],datos:buf.subarray(0,m*3*C)}}));
    const d=sal.find(s=>s.dims[s.dims.length-1]===1)||sal[0],c=sal.find(s=>s.dims[s.dims.length-1]===3);
    for(let i=0;i<m;i++){dens[ini+i]=d.datos[i];if(col&&c){col[(ini+i)*3]=c.datos[i*3];col[(ini+i)*3+1]=c.datos[i*3+1];col[(ini+i)*3+2]=c.datos[i*3+2];}}
    prog&&prog(Math.min(1,(ini+m)/n));
  }
  return {dens,col};
}
/* ---------- 4. malla: surface nets (sin tablas). `f` = valor − umbral; dentro = positivo ---------- */
function superficie(f,N,lado){
  const idx=new Int32Array((N-1)**3).fill(-1),pos=[],q=[],e=2*lado/(N-1),A=(i,j,k)=>(i*N+j)*N+k;
  const ES=[[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[3,7],[2,6]],V=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
  for(let i=0;i<N-1;i++)for(let j=0;j<N-1;j++)for(let k=0;k<N-1;k++){
    const v=V.map(o=>f[A(i+o[0],j+o[1],k+o[2])]);let m=0;for(let t=0;t<8;t++)if(v[t]>0)m|=1<<t;if(m===0||m===255)continue;
    let sx=0,sy=0,sz=0,c=0;
    for(const [a,b] of ES){if((v[a]>0)===(v[b]>0))continue;const t=v[a]/(v[a]-v[b]);sx+=V[a][0]+t*(V[b][0]-V[a][0]);sy+=V[a][1]+t*(V[b][1]-V[a][1]);sz+=V[a][2]+t*(V[b][2]-V[a][2]);c++;}
    idx[(i*(N-1)+j)*(N-1)+k]=pos.length/3;pos.push((i+sx/c)*e-lado,(j+sy/c)*e-lado,(k+sz/c)*e-lado);
  }
  const I=(i,j,k)=>idx[(i*(N-1)+j)*(N-1)+k];
  /* una cara por cada arista con cambio de signo: une las 4 celdas que la rodean; el sentido depende de quién está dentro */
  const eje=[[0,1,2],[1,2,0],[2,0,1]];
  for(let i=1;i<N-1;i++)for(let j=1;j<N-1;j++)for(let k=1;k<N-1;k++){
    const a=f[A(i,j,k)]>0;
    for(let d=0;d<3;d++){const p=[i,j,k],r=[i,j,k];r[d]++;const b=f[A(r[0],r[1],r[2])]>0;if(a===b)continue;
      const [u,v]=[eje[d][1],eje[d][2]],c=[[0,0],[0,-1],[-1,-1],[-1,0]].map(([du,dv])=>{const s=[i,j,k];s[u]+=du;s[v]+=dv;return I(s[0],s[1],s[2]);});
      if(c.some(x=>x<0))continue;
      if(a)q.push(c[0],c[2],c[1],c[0],c[3],c[2]);else q.push(c[0],c[1],c[2],c[0],c[2],c[3]);}
  }
  return {pos:new Float32Array(pos),tri:new Uint32Array(q)};
}
/* ---------- 5. .glb con color por vértice ---------- */
function glb(pos,col,tri,nombre){
  const nv=pos.length/3,minp=[1e9,1e9,1e9],maxp=[-1e9,-1e9,-1e9];
  for(let i=0;i<nv;i++)for(let k=0;k<3;k++){minp[k]=Math.min(minp[k],pos[i*3+k]);maxp[k]=Math.max(maxp[k],pos[i*3+k]);}
  const bp=pos.byteLength,bc=nv*3*4,bi=tri.byteLength,tot=bp+bc+bi,bin=new Uint8Array(tot+(4-tot%4)%4);
  bin.set(new Uint8Array(pos.buffer,pos.byteOffset,bp),0);bin.set(new Uint8Array(col.buffer,col.byteOffset,bc),bp);bin.set(new Uint8Array(tri.buffer,tri.byteOffset,bi),bp+bc);
  const J={asset:{version:"2.0",generator:"Atrapacuentos Studio"},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:nombre||"TripoSR"}],
    meshes:[{primitives:[{attributes:{POSITION:0,COLOR_0:1},indices:2,material:0}]}],materials:[{pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.9},doubleSided:true}],
    buffers:[{byteLength:bin.length}],bufferViews:[{buffer:0,byteOffset:0,byteLength:bp,target:34962},{buffer:0,byteOffset:bp,byteLength:bc,target:34962},{buffer:0,byteOffset:bp+bc,byteLength:bi,target:34963}],
    accessors:[{bufferView:0,componentType:5126,count:nv,type:"VEC3",min:minp,max:maxp},{bufferView:1,componentType:5126,count:nv,type:"VEC3"},{bufferView:2,componentType:5125,count:tri.length,type:"SCALAR"}]};
  let js=new TextEncoder().encode(JSON.stringify(J));const pj=(4-js.length%4)%4;if(pj){const t=new Uint8Array(js.length+pj).fill(32);t.set(js);js=t;}
  const out=new Uint8Array(12+8+js.length+8+bin.length),dv=new DataView(out.buffer);
  dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,out.length,true);dv.setUint32(12,js.length,true);dv.setUint32(16,0x4E4F534A,true);out.set(js,20);
  const o=20+js.length;dv.setUint32(o,bin.length,true);dv.setUint32(o+4,0x004E4942,true);out.set(bin,o+8);return out;
}
/* ---------- 6. todo junto ---------- */
async function generar(img,op,prog){
  op=op||{};const N=op.res||96,say=t=>prog&&prog(t,0);
  if(!INV())throw new Error("El 3D desde imagen solo funciona en el programa de escritorio.");
  const lista=(await INV()("paquetes_lista")).find(x=>x.id==="triposr");
  if(!lista||lista.listos!==lista.total)throw new Error("Primero descarga «3D desde una imagen (TripoSR)» en Módulos de IA.");
  say("Preparando la imagen…");const f=preparar(img);
  say("Entendiendo la imagen (la primera vez tarda más)…");
  const e=await correr(ENC,["image","input","pixel_values"],nom=>({[nom]:{dims:[1,3,512,512],datos:f}}));
  const tri=e[0].datos,C=e[0].dims[2];if(e[0].dims.length!==5||e[0].dims[1]!==3||e[0].dims[3]!==64)throw new Error("El modelo devolvió una forma inesperada: ["+e[0].dims.join(",")+"]");
  const n=N**3,pts=new Float32Array(n*3),g=new Float32Array(N);for(let i=0;i<N;i++)g[i]=-R+2*R*i/(N-1);
  for(let i=0,p=0;i<N;i++)for(let j=0;j<N;j++)for(let k=0;k<N;k++,p+=3){pts[p]=g[i];pts[p+1]=g[j];pts[p+2]=g[k];}
  const um=op.umbral!=null?op.umbral:UMBRAL;
  const {dens}=await campo(tri,C,pts,n,p=>prog&&prog("Calculando la forma… "+Math.round(p*100)+"%",p),false);
  const fld=new Float32Array(n);for(let i=0;i<n;i++)fld[i]=dens[i]-um;
  say("Armando la malla…");const m=superficie(fld,N,R);
  if(!m.tri.length)throw new Error("No salió ninguna forma. Prueba con una imagen de un solo sujeto, con fondo transparente.");
  say("Poniendo el color…");const {col}=await campo(tri,C,m.pos,m.pos.length/3,()=>{},true);
  /* orientación como en el TripoSR original: −90° en X y +90° en Y  →  (x,y,z) → (−y, z, −x) */
  const nv=m.pos.length/3,P=new Float32Array(m.pos.length);
  for(let i=0;i<nv;i++){const x=m.pos[i*3],y=m.pos[i*3+1],z=m.pos[i*3+2];P[i*3]=-y;P[i*3+1]=z;P[i*3+2]=-x;}
  const cc=new Float32Array(col.length);for(let i=0;i<cc.length;i++)cc[i]=Math.max(0,Math.min(1,col[i]));
  return {glb:glb(P,cc,m.tri,op.nombre),vertices:nv,caras:m.tri.length/3};
}
window.TripoSR={generar,preparar,superficie,muestreo,glb};
})();

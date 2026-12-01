/* Más cuadros: crea cuadros intermedios entre dos imágenes siguiendo el movimiento (flujo óptico Horn–Schunck de grueso a fino).
   Sin modelos ni descargas. Va bien con dibujos de colores planos; en movimientos muy bruscos o partes que aparecen/desaparecen
   mezcla los dos cuadros (se ve un fundido suave en esa zona). */
(function(){
"use strict";
const cv=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c;};
const NIV=[[16,9],[32,18],[64,36],[128,72],[256,144]];
function gris(img,w,h){
  const c=cv(w,h),g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,w,h);g.imageSmoothingQuality="high";g.filter="blur(0.8px)";g.drawImage(img,0,0,w,h);
  const d=g.getImageData(0,0,w,h).data,o=new Float32Array(w*h);for(let i=0;i<w*h;i++)o[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];return o;
}
const mues=(a,w,h,x,y)=>{x=x<0?0:x>w-1.001?w-1.001:x;y=y<0?0:y>h-1.001?h-1.001:y;const x0=x|0,y0=y|0,fx=x-x0,fy=y-y0,i=y0*w+x0;
  return (a[i]*(1-fx)+a[i+1]*fx)*(1-fy)+(a[i+w]*(1-fx)+a[i+w+1]*fx)*fy;};
/* flujo de A a B: devuelve {u,v,w,h} en la resolución más fina */
function flujo(A,B,iter,alfa){
  iter=iter||40;alfa=alfa||12;let u=null,v=null,pw=0,ph=0;
  for(const [w,h] of NIV){
    const a=gris(A,w,h),b=gris(B,w,h),n=w*h,nu=new Float32Array(n),nv=new Float32Array(n);
    if(u){for(let y=0;y<h;y++)for(let x=0;x<w;x++){nu[y*w+x]=mues(u,pw,ph,x/2,y/2)*2;nv[y*w+x]=mues(v,pw,ph,x/2,y/2)*2;}}
    u=nu;v=nv;
    for(let pasada=0;pasada<2;pasada++){
      const b2=new Float32Array(n);for(let y=0;y<h;y++)for(let x=0;x<w;x++)b2[y*w+x]=mues(b,w,h,x+u[y*w+x],y+v[y*w+x]);
      const Ix=new Float32Array(n),Iy=new Float32Array(n),It=new Float32Array(n);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,xl=x>0?i-1:i,xr=x<w-1?i+1:i,yu=y>0?i-w:i,yd=y<h-1?i+w:i;
        Ix[i]=((a[xr]-a[xl])+(b2[xr]-b2[xl]))/4;Iy[i]=((a[yd]-a[yu])+(b2[yd]-b2[yu]))/4;It[i]=b2[i]-a[i];}
      let du=new Float32Array(n),dv=new Float32Array(n),nu2=new Float32Array(n),nv2=new Float32Array(n);const a2=alfa*alfa;
      for(let k=0;k<iter;k++){
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,xl=x>0?i-1:i,xr=x<w-1?i+1:i,yu=y>0?i-w:i,yd=y<h-1?i+w:i;
          const ub=(du[xl]+du[xr]+du[yu]+du[yd])/4,vb=(dv[xl]+dv[xr]+dv[yu]+dv[yd])/4,t=(Ix[i]*ub+Iy[i]*vb+It[i])/(a2+Ix[i]*Ix[i]+Iy[i]*Iy[i]);
          nu2[i]=ub-Ix[i]*t;nv2[i]=vb-Iy[i]*t;}
        [du,nu2]=[nu2,du];[dv,nv2]=[nv2,dv];
      }
      for(let i=0;i<n;i++){u[i]+=du[i];v[i]+=dv[i];}
    }
    pw=w;ph=h;
  }
  return {u,v,w:pw,h:ph};
}
/* premultiplicado para mezclar bien los bordes con transparencia */
function premult(img,W,H){const c=cv(W,H),g=c.getContext("2d");g.drawImage(img,0,0,W,H);const d=g.getImageData(0,0,W,H).data,o=new Float32Array(W*H*4);
  for(let i=0;i<W*H;i++){const a=d[i*4+3]/255;o[i*4]=d[i*4]*a;o[i*4+1]=d[i*4+1]*a;o[i*4+2]=d[i*4+2]*a;o[i*4+3]=d[i*4+3];}return o;}
function mues4(p,W,H,x,y,o){x=x<0?0:x>W-1.001?W-1.001:x;y=y<0?0:y>H-1.001?H-1.001:y;const x0=x|0,y0=y|0,fx=x-x0,fy=y-y0,i=(y0*W+x0)*4,j=i+W*4;
  for(let k=0;k<4;k++)o[k]=(p[i+k]*(1-fx)+p[i+4+k]*fx)*(1-fy)+(p[j+k]*(1-fx)+p[j+4+k]*fx)*fy;}
/* ts: instantes entre 0 y 1 (por ejemplo [0.5] o [1/3,2/3]). Devuelve un canvas por cada instante. */
function entre(A,B,ts,W,H,opc){
  W=W||A.width;H=H||A.height;opc=opc||{};
  const F=flujo(A,B,opc.iter,opc.alfa),pa=premult(A,W,H),pb=premult(B,W,H),sx=F.w/W,sy=F.h/H,k=W/F.w,k2=H/F.h,sa=[0,0,0,0],sb=[0,0,0,0];
  return ts.map(t=>{
    const c=cv(W,H),g=c.getContext("2d"),im=g.createImageData(W,H),d=im.data;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const fx=mues(F.u,F.w,F.h,x*sx,y*sy)*k,fy=mues(F.v,F.w,F.h,x*sx,y*sy)*k2;
      mues4(pa,W,H,x-t*fx,y-t*fy,sa);mues4(pb,W,H,x+(1-t)*fx,y+(1-t)*fy,sb);
      const a=sa[3]*(1-t)+sb[3]*t,i=(y*W+x)*4;
      if(a>.5){const r=255/a;d[i]=Math.min(255,(sa[0]*(1-t)+sb[0]*t)*r);d[i+1]=Math.min(255,(sa[1]*(1-t)+sb[1]*t)*r);d[i+2]=Math.min(255,(sa[2]*(1-t)+sb[2]*t)*r);}
      d[i+3]=a;
    }
    g.putImageData(im,0,0);return c;});
}
window.Interp={entre,flujo};
})();

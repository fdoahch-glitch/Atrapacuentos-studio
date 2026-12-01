/* Actor «malla 2D» para el motor de personajes: def.mesh2d = {img,juntas,dir,suav}. Lo usa SerieRig.prep/draw. */
(function(){
"use strict";
const M2=()=>window.Mesh2D;
function cargar(src){return new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src;});}
async function preparar(def){
  const d=def.mesh2d,img=await cargar(d.img);if(!img)return false;
  const c=document.createElement("canvas");c.width=img.width;c.height=img.height;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(img,0,0);
  const a=M2().analizar(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);
  const tam=Math.max(a.box.w,a.box.h),paso=Math.max(8,Math.round(tam/70));
  const malla=M2().mallar(a.m,a.w,a.h,paso),pes=M2().calcularPesos(malla,d.juntas,{tam,suavidad:d.suav||.03});
  let ab=null,sel=null;
  if(d.abierta){const im2=await cargar(d.abierta);if(im2){ab=document.createElement("canvas");ab.width=im2.width;ab.height=im2.height;ab.getContext("2d").drawImage(im2,0,0);}}
  def._m2={ab,img:c,malla,pes,M:M2().prepararModelo(d.juntas),dir:d.dir>0?1:-1,buf:new Float32Array(malla.v.length)};
  if(ab)def._m2.sel=M2().triangulosDe(malla,pes,d.juntas,["cabeza","bisagra","mandibula"]);
  return true;
}
function dibujar(ctx,def,o){
  const m=def._m2;if(!m)return false;
  const hz=o.hz||1,anda=(o.walk||0)>0;
  const est=M2().caminar(m.M,(o.t||0),Object.assign({dir:m.dir,T:1.2/hz},anda?{}:{paso:0,alzar:0,bob:.004,cabeceo:0}),{speak:o.speak||0});
  const P=M2().resolver(m.M,est),pos=M2().deformar(m.M,m.malla,m.pes,P,m.buf);
  const fl=(o.flip<0?-1:1)*m.dir;
  ctx.save();if(o.alpha!=null)ctx.globalAlpha=o.alpha;
  M2().dibujarMalla(ctx,m.img,m.malla,pos,{escalaX:o.s*fl,escalaY:o.s,ox:o.ax-def.feet[0]*o.s*fl,oy:o.ay-def.feet[1]*o.s});
  if(m.ab&&(o.speak||0)>.3)M2().dibujarMalla(ctx,m.ab,m.malla,pos,{escalaX:o.s*fl,escalaY:o.s,ox:o.ax-def.feet[0]*o.s*fl,oy:o.ay-def.feet[1]*o.s,sel:m.sel});
  ctx.restore();return true;
}
window.Mesh2DActor={preparar,dibujar};
})();

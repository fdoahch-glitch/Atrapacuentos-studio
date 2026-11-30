/* Looks de post-proceso en GPU (Babylon DefaultRenderingPipeline): bloom, viñeta, grano, color. Solo con motor GPU activo. */
(function(){
"use strict";
const G=window.GPUEsc;if(!G)return;
const LOOKS={
  ninguno:null,
  cine:{bloom:[.8,.25,.4],vig:2.2,grano:6,sat:10,con:1.12,exp:1},
  calido:{bloom:[.75,.3,.5],vig:1.4,grano:3,sat:25,con:1.05,exp:1.05,tinte:[255,190,120,.12]},
  noche:{bloom:[.6,.5,.6],vig:3,grano:8,sat:-10,con:1.1,exp:.85,tinte:[70,100,200,.18]},
  sueno:{bloom:[.4,.9,.8],vig:1,grano:0,sat:15,con:.95,exp:1.1},
  nitido:{sharp:.5,sat:20,con:1.15,exp:1}
};
let pipe=null,actual="ninguno";
const pref=()=>{try{return localStorage.atr_look||"ninguno"}catch(e){return"ninguno"}};
function quitar(){if(pipe){try{pipe.dispose();}catch(e){}pipe=null;}}
G.look=function(n){
  const c=G._ctx&&G._ctx();if(!c||!c.scene)return false;
  const B=c.B,L=LOOKS[n];actual=n;try{localStorage.atr_look=n;}catch(e){}
  quitar();if(!L)return true;
  const p=new B.DefaultRenderingPipeline("look",false,c.scene,[c.cam]);pipe=p;
  p.samples=1;p.fxaaEnabled=true;
  if(L.bloom){p.bloomEnabled=true;p.bloomThreshold=L.bloom[0];p.bloomWeight=L.bloom[1];p.bloomKernel=64;p.bloomScale=L.bloom[2];}
  if(L.sharp){p.sharpenEnabled=true;p.sharpen.edgeAmount=L.sharp;}
  if(L.grano){p.grainEnabled=true;p.grain.intensity=L.grano;p.grain.animated=true;}
  p.imageProcessingEnabled=true;const ip=p.imageProcessing;
  ip.contrast=L.con||1;ip.exposure=L.exp||1;
  if(L.vig){ip.vignetteEnabled=true;ip.vignetteWeight=L.vig;ip.vignetteStretch=.5;ip.vignetteColor=new B.Color4(0,0,0,0);}
  const cc=new B.ColorCurves();cc.globalSaturation=L.sat||0;ip.colorCurvesEnabled=true;ip.colorCurves=cc;
  if(L.tinte){ip.colorGradingEnabled=false;cc.globalHue=0;}
  return true;
};
G.lookActual=()=>actual;G.looks=()=>Object.keys(LOOKS);
function montar(){
  const box=document.querySelector("#projDlg .mbox");if(!box||document.getElementById("pjLook"))return;
  const d=document.createElement("div");d.style.cssText="margin-top:12px";
  d.innerHTML='<b>🎬 Look de cine</b> <small style="opacity:.7">(solo con motor GPU)</small><select id="pjLook" style="width:100%;margin-top:6px;padding:8px;border-radius:9px;background:#12141c;color:#fff;border:1px solid #343a58"><option value="ninguno">Sin look</option><option value="cine">Cine (bloom + viñeta + grano)</option><option value="calido">Cálido</option><option value="noche">Noche azulada</option><option value="sueno">Sueño (brillo suave)</option><option value="nitido">Nítido y vivo</option></select>';
  box.appendChild(d);const s=d.querySelector("#pjLook");s.value=pref();
  s.onchange=()=>{if(G.activo)G.look(s.value);else try{localStorage.atr_look=s.value;}catch(e){}if(window.Studio&&Studio.refit)Studio.refit();};
}
document.addEventListener("DOMContentLoaded",montar);if(document.readyState!=="loading")montar();
window.addEventListener("gpu-listo",()=>{const n=pref();if(n!=="ninguno")G.look(n);if(window.Studio&&Studio.refit)Studio.refit();});
})();

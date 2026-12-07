/* Voces de IA para los personajes (texto → voz), sin internet, sin cuenta y sin costo.
   - Cada personaje tiene su voz: qué voz base usa, su tono (agudo/grave) y su velocidad.
   - La voz generada queda como una pista más de la línea («voz IA»), al lado de la voz grabada («voz humana»).
   - Motores: se pueden agregar más con Voces.registrar({...}) sin tocar el resto (ver docs/VOCES-IA.md).
       «sistema»   → programa de escritorio: voces de Windows (o espeak-ng en Linux). Da un archivo: suena en el video exportado.
       «navegador» → voces del navegador: solo se escuchan en vivo (sirven de guía, no quedan en el video exportado). */
(function(){
"use strict";
const MOTORES={},orden=[];
const D=()=>window.Dub,S=()=>window.Studio;
const IAK=id=>"ia:"+id;
const NARR="__narrador__";

function registrar(m){if(!m||!m.id)return;if(!MOTORES[m.id])orden.push(m.id);MOTORES[m.id]=m;}
const motores=()=>orden.map(k=>MOTORES[k]).filter(m=>{try{return m.disponible();}catch(e){return false;}});
function motorPorDefecto(){const l=motores();return (l.find(m=>m.archivo)||l[0]||{}).id||"";}

/* ---------- motor: programa de escritorio (Windows / Linux) ---------- */
const inv=()=>window.__TAURI__&&window.__TAURI__.core&&window.__TAURI__.core.invoke;
registrar({id:"sistema",nombre:"Voces del equipo (Windows)",archivo:true,
  disponible:()=>!!inv(),
  voces:async()=>(await inv()("voz_lista")).map(v=>({id:v.id,nombre:v.nombre,idioma:v.idioma,genero:v.genero})),
  sintetizar:async(texto,voz)=>{const r=await inv()("voz_sintetizar",{texto,voz:voz||""});return r instanceof ArrayBuffer?r:new Uint8Array(r).buffer;}});

/* ---------- motor: voces del navegador (solo en vivo) ---------- */
const ss=()=>window.speechSynthesis;
function vocesNav(){return new Promise(ok=>{const s=ss();if(!s)return ok([]);let v=s.getVoices();if(v.length)return ok(v);let n=0;const t=setInterval(()=>{v=s.getVoices();if(v.length||++n>20){clearInterval(t);ok(v);}},100);});}
registrar({id:"navegador",nombre:"Voces del navegador (solo guía, no se exportan)",archivo:false,
  disponible:()=>!!ss()&&!inv(),
  voces:async()=>{const v=await vocesNav();const es=v.filter(x=>/^es/i.test(x.lang));return (es.length?es:v).map(x=>({id:x.voiceURI,nombre:x.name,idioma:x.lang,genero:""}));},
  hablar:async(texto,cfg)=>{const s=ss();if(!s)return null;const u=new SpeechSynthesisUtterance(texto),v=(await vocesNav()).find(x=>x.voiceURI===cfg.voz);
    if(v)u.voice=v;u.lang=v?v.lang:"es-ES";u.rate=Math.max(.5,Math.min(2,cfg.vel||1));u.pitch=Math.max(0,Math.min(2,Math.pow(2,(cfg.tono||0)/12)));s.speak(u);return {stop:()=>s.cancel()};}});

/* ---------- personajes y sus voces ---------- */
/* «perfiles»: puntos de partida rápidos; después se puede mover tono y velocidad a mano */
const PERFILES={
  normal:{n:"Normal",tono:0,vel:1},
  narrador:{n:"Narrador (calmado)",tono:-1,vel:.94},
  nino:{n:"Niño o niña",tono:4,vel:1.05},
  cerdito:{n:"Cerdito (agudo y rápido)",tono:6,vel:1.1},
  ratoncito:{n:"Ratoncito (muy agudo)",tono:9,vel:1.18},
  grande:{n:"Grande y grave (lobo, ogro)",tono:-5,vel:.9},
  gigante:{n:"Gigante (muy grave y lento)",tono:-8,vel:.8},
  abuelo:{n:"Abuelo o abuela (lento)",tono:-2,vel:.82}};
/* para que dos personajes no suenen igual: cada uno nuevo parte con otro tono */
const VARIEDAD=[0,4,-4,7,-6,2,9,-2];
function clave(ln,w){
  if(!ln||!ln.quien)return NARR;
  const it=(w&&w.items||[]).find(i=>i.uid===ln.quien)||(S()&&S().proj?S().proj.mundos.flatMap(m=>m.items||[]).find(i=>i.uid===ln.quien):null);
  return "pj:"+((it&&it.ficha&&it.ficha.nombre)||ln.quien);
}
const nombreDe=k=>k===NARR?"Narrador":k.replace(/^pj:/,"");
function tabla(){const P=S().proj;return P.voces||(P.voces={});}
function config(k){
  const T=tabla();
  if(!T[k]){const n=Object.keys(T).filter(x=>x!==NARR).length,base=k===NARR?PERFILES.narrador:{tono:VARIEDAD[n%VARIEDAD.length],vel:1};
    T[k]={motor:motorPorDefecto(),voz:"",tono:base.tono,vel:base.vel,perfil:k===NARR?"narrador":""};}
  const c=T[k];if(!c.motor||!MOTORES[c.motor]||!MOTORES[c.motor].disponible())c.motor=motorPorDefecto();
  return c;
}
/* todos los que hablan en el cuento (en el orden en que aparecen) */
function personajes(){
  const P=S().proj,out=[];
  for(const w of P.mundos){for(const it of w.items||[])if(it.kind==="actor"||it.kind==="poses"){const k=clave({quien:it.uid},w);if(!out.includes(k))out.push(k);}
    for(const ln of D().lines(w))if(!ln.sfx){const k=clave(ln,w);if(!out.includes(k))out.push(k);}}
  if(!out.includes(NARR))out.unshift(NARR);
  return out;
}

/* ---------- cambiar tono y velocidad sin que suene a ardilla (WSOLA) ---------- */
function estirar(x,sr,f){
  /* alarga (f>1) o acorta (f<1) el sonido sin cambiar el tono */
  if(Math.abs(f-1)<.01||x.length<sr*.05)return Float32Array.from(x);
  const W=Math.round(sr*.03)&~1,H=W>>1,Ha=H/f,tol=Math.round(sr*.006),N=Math.ceil(x.length*f)+W,out=new Float32Array(N),nrm=new Float32Array(N),win=new Float32Array(W);
  for(let i=0;i<W;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/W);
  let prev=0;const st=Math.max(1,Math.round(sr/8000));
  for(let k=0;;k++){
    const op=k*H,ip=Math.round(k*Ha);if(ip+W+tol>=x.length||op+W>=N)break;
    let best=0;
    if(k>0){const nat=prev+H;let bc=-Infinity;
      for(let d=-tol;d<=tol;d+=st){const p=ip+d;if(p<0)continue;let c=0;for(let i=0;i<W;i+=4)c+=x[p+i]*x[nat+i];if(c>bc){bc=c;best=d;}}}
    const p=Math.max(0,ip+best);
    for(let i=0;i<W;i++){out[op+i]+=x[p+i]*win[i];nrm[op+i]+=win[i];}
    prev=p;
  }
  const L=Math.round(x.length*f),y=new Float32Array(L);
  for(let i=0;i<L;i++)y[i]=nrm[i]>1e-3?out[i]/nrm[i]:0;
  return y;
}
function remuestrear(x,r){const n=Math.max(1,Math.floor(x.length/r)),y=new Float32Array(n);for(let i=0;i<n;i++){const p=i*r,k=Math.floor(p),f=p-k;y[i]=(x[k]||0)*(1-f)+(x[k+1]||0)*f;}return y;}
/* tono en semitonos (+ agudo, − grave) y velocidad (1 = normal, 1.2 = 20 % más rápido) */
function transformar(x,sr,tono,vel){
  const p=Math.pow(2,(tono||0)/12),v=Math.max(.4,Math.min(2.5,vel||1));
  return Math.abs(p-1)<.005?estirar(x,sr,1/v):remuestrear(estirar(x,sr,p/v),p);
}
function limpiar(x,sr){
  /* quita silencios de los bordes y deja el volumen parejo */
  let m=0;for(let i=0;i<x.length;i++)m=Math.max(m,Math.abs(x[i]));if(m<1e-4)return x;
  const th=m*.04;let a=0,b=x.length-1;while(a<x.length&&Math.abs(x[a])<th)a++;while(b>a&&Math.abs(x[b])<th)b--;
  a=Math.max(0,a-Math.round(sr*.03));b=Math.min(x.length,b+Math.round(sr*.12));
  const y=x.slice(a,b),k=.9/m,fd=Math.round(sr*.01);for(let i=0;i<y.length;i++){let v=y[i]*k;if(i<fd)v*=i/fd;if(i>y.length-fd)v*=(y.length-i)/fd;y[i]=v;}
  return y;
}
async function decodificar(ab){return await D().ac().decodeAudioData(ab.slice(0));}
function mono(buf){const n=buf.numberOfChannels,L=buf.length,o=new Float32Array(L);for(let c=0;c<n;c++){const d=buf.getChannelData(c);for(let i=0;i<L;i++)o[i]+=d[i]/n;}return o;}
const aDataURL=b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(b);});
const wav=(f32,sr)=>new Blob([DubX.wavBytes([f32],sr)],{type:"audio/wav"});

/* ---------- generar la voz IA de una línea ---------- */
const firma=(ln,c)=>[ln.txt,c.motor,c.voz,c.tono,c.vel,ln.iaVel||1].join("|");
function velLinea(ln,c){return (c.vel||1)*(ln.iaVel||1);}
async function sintetizarTexto(texto,c,velExtra){
  const m=MOTORES[c.motor];
  if(!m||!m.disponible())throw new Error("No hay voces de IA disponibles en este equipo.");
  if(!m.archivo)throw new Error("Estas voces son solo de guía en vivo: en el programa de escritorio se generan como archivo.");
  const buf=await decodificar(await m.sintetizar(texto,c.voz)),sr=buf.sampleRate;
  const y=limpiar(transformar(limpiar(mono(buf),sr),sr,c.tono,(c.vel||1)*(velExtra||1)),sr);
  return {data:y,sr};
}
async function generar(ln,w){
  if(!ln||ln.sfx||!(ln.txt||"").trim())return null;
  const c=config(clave(ln,w)),r=await sintetizarTexto(ln.txt.trim(),c,ln.iaVel||1);
  const d=await aDataURL(wav(r.data,r.sr)),k=IAK(ln.id);
  await D().setAudio(k,d);D().idbPut(k,d);
  ln.ia={f:firma(ln,c)};if(!ln.modo)ln.modo=D().AUD[ln.id]?"humana":"ia";
  const au=D().AUD[k],end=ln.t0+au.dur+.3;if(end>(w.dur||6))w.dur=Math.min(120,Math.ceil(end));
  return au;
}
/* ¿la voz IA quedó vieja? (cambió el texto, la voz o el tono) */
function vieja(ln,w){if(!ln.ia||!D().AUD[IAK(ln.id)])return false;return ln.ia.f!==firma(ln,config(clave(ln,w)));}
async function generarVarias(mundos,prog){
  let n=0,tot=0,fallo=null;const L=[];for(const w of mundos)for(const ln of D().lines(w))if(!ln.sfx&&(ln.txt||"").trim())L.push([ln,w]);tot=L.length;
  for(const [ln,w] of L){prog&&prog(`Generando voz ${n+1} de ${tot}…`);try{await generar(ln,w);n++;}catch(e){fallo=e;break;}}
  return {n,tot,fallo};
}
async function probar(k,texto){
  const c=config(k),m=MOTORES[c.motor];if(!m)throw new Error("No hay voces de IA disponibles en este equipo.");
  texto=texto||(k===NARR?"Había una vez, en un bosque muy lejano…":"Hola, soy "+nombreDe(k)+". ¡Qué lindo día!");
  if(!m.archivo){parar();vivo.push(await m.hablar(texto,c));return;}
  const r=await sintetizarTexto(texto,c),a=D().ac();if(a.state==="suspended")a.resume();
  const b=a.createBuffer(1,r.data.length,r.sr);b.copyToChannel(r.data,0);parar();const s=a.createBufferSource();s.buffer=b;s.connect(a.destination);s.start();vivo.push({stop:()=>{try{s.stop();}catch(e){}}});
}

/* ---------- voz del navegador en vivo, mientras se ve la escena ---------- */
let vivo=[],timers=[];
function parar(){timers.forEach(clearTimeout);timers=[];vivo.forEach(v=>{try{v&&v.stop();}catch(e){}});vivo=[];}
function enVivo(w,from){
  parar();
  for(const ln of D().lines(w)){
    if(ln.sfx||!(ln.txt||"").trim()||D().vozDe(ln)||ln.modo==="humana")continue;
    const c=config(clave(ln,w)),m=MOTORES[c.motor];if(!m||m.archivo||!m.hablar)continue;
    const dt=ln.t0-(from||0);if(dt<-.2)continue;
    timers.push(setTimeout(async()=>{vivo.push(await m.hablar(ln.txt,{voz:c.voz,tono:c.tono,vel:velLinea(ln,c)}));},Math.max(0,dt*1000)));
  }
}

/* ---------- igualar la voz grabada a la guía IA (mismo largo, mismo tono de quien graba) ---------- */
async function igualar(ln,w){
  const A=D().AUD,h=A[ln.id],g=A[IAK(ln.id)];if(!h||!g)throw new Error("Hace falta la voz IA y la voz grabada.");
  const dh=Math.max(.1,h.ve-h.vs),dg=Math.max(.1,g.ve-g.vs),f=Math.max(.6,Math.min(1.6,dg/dh));
  const sr=h.buf.sampleRate,x=mono(h.buf),a=Math.round(h.vs*sr),seg=x.slice(a),y=estirar(seg,sr,f);
  D().pushUndo(ln);const d=await aDataURL(wav(y,sr));await D().setAudio(ln.id,d);D().idbPut(ln.id,d);
  return f;
}
/* acelerar o frenar la voz grabada sin cambiar el tono */
async function velocidadHumana(ln,v){
  const h=D().AUD[ln.id];if(!h)return;const sr=h.buf.sampleRate,y=estirar(mono(h.buf),sr,1/v);
  D().pushUndo(ln);const d=await aDataURL(wav(y,sr));await D().setAudio(ln.id,d);D().idbPut(ln.id,d);
}

window.Voces={registrar,motores,MOTORES,motorPorDefecto,PERFILES,NARR,IAK,clave,nombreDe,config,personajes,
  estirar,transformar,generar,generarVarias,vieja,probar,parar,enVivo,igualar,velocidadHumana,listaVoces:async id=>{const m=MOTORES[id];return m?await m.voces():[];}};
})();

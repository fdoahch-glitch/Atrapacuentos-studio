/* Estudio de grabación: panel «Voces de IA de los personajes», línea de tiempo de la escena
   y, en cada línea, elegir voz IA o voz grabada. Usa window.Voces (voces.js) y window.Dub (dub.js). */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const S=()=>window.Studio,D=()=>window.Dub,V=()=>window.Voces;
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const COL=["#7a5cff","#2fbf6a","#ff8a3d","#3fa7ff","#ff5c8a","#e6c229","#9b59b6","#1abc9c"];
let abierto=true;
function css(){
  if($("vozCss"))return;const st=document.createElement("style");st.id="vozCss";
  st.textContent=`.vzp{background:#1b1e33;border:1px solid #3a4064;border-radius:12px;padding:8px 10px;margin:6px 0 10px}.vzp summary{cursor:pointer;font-weight:800;color:#ffd23f}
  .vzp .pj{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid #2a2f4d;font-size:13px}.vzp .pj b{min-width:110px}
  .vzp select{background:#12141c;color:#fff;border:1px solid #3a4064;border-radius:8px;padding:4px;max-width:220px}.vzp .msg{font-size:12px;opacity:.85;margin:4px 0}
  .vzt{position:relative;height:46px;background:#12141c;border-radius:8px;margin:6px 0 2px;overflow:hidden;user-select:none}
  .vzt .bl{position:absolute;top:6px;height:34px;border-radius:7px;font-size:11px;line-height:34px;padding:0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:grab;color:#fff;box-shadow:0 1px 4px #000a}
  .vzt .bl.drag{cursor:grabbing;outline:2px solid #ffd23f}.vzt .mk{position:absolute;top:0;bottom:0;width:1px;background:#ffffff22}.vzt .mk span{position:absolute;bottom:0;left:2px;font-size:9px;opacity:.5}
  .vzl{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px;font-size:13px;background:#1b1e33;border-radius:8px;padding:6px}
  .vzl .md button{padding:4px 10px;border-radius:8px}.vzl .md button.on{background:#7a5cff;color:#fff;font-weight:700}.vzl .old{color:#ffb347}`;
  document.head.appendChild(st);
}
const dec=v=>(v>0?"+":"")+v;

/* ---------- panel de voces de los personajes ---------- */
async function opcionesVoz(sel,c){
  sel.innerHTML='<option value="">(voz por defecto)</option>';
  try{const l=await V().listaVoces(c.motor);sel.innerHTML='<option value="">(voz por defecto)</option>'+l.map(v=>`<option value="${esc(v.id)}">${esc(v.nombre)}${v.idioma?" · "+esc(v.idioma):""}${v.genero?" · "+v.genero:""}</option>`).join("");}catch(e){}
  sel.value=c.voz||"";if(sel.value!==(c.voz||""))sel.value="";
}
function cabecera(box,w){
  css();if(!V())return;
  const ms=V().motores(),P=V().PERFILES,pj=V().personajes(),hay=ms.length>0,soloVivo=hay&&!ms.some(m=>m.archivo);
  const el=document.createElement("details");el.className="vzp";el.open=abierto;el.ontoggle=()=>{abierto=el.open;};
  el.innerHTML=`<summary>🤖 Voces de IA de los personajes</summary>
  <p class="msg">Cada personaje tiene su propia voz. Genera las voces y luego graba encima mirando la escena: la voz IA te sirve de guía y puedes elegir, frase por frase, cuál queda en el video.</p>
  ${hay?"":'<p class="msg">⚠ Este equipo no tiene voces de IA disponibles.</p>'}
  ${soloVivo?'<p class="msg">ℹ En esta versión web las voces IA solo suenan en vivo (como guía) y no quedan en el video exportado. En el programa de escritorio se guardan como audio.</p>':""}
  <div class="lst"></div>
  <div class="r" style="margin-top:8px"><button class="gs pri" ${hay&&!soloVivo?"":"disabled"}>🤖 Generar voces IA de esta escena</button><button class="gt" ${hay&&!soloVivo?"":"disabled"}>🤖 … de todo el cuento</button>
  <label><input type="checkbox" class="gu" ${D().guia()?"checked":""}> Al grabar, escuchar la voz IA como guía (usa audífonos)</label></div><p class="msg st"></p>
  <h4 style="margin:10px 0 0">📏 Dónde va cada frase <small style="opacity:.7;font-weight:400">— arrastra cada bloque para moverlo en el tiempo</small></h4><div class="vzt"></div>`;
  box.appendChild(el);
  const st=el.querySelector(".st"),say=t=>{st.textContent=t;};
  const lst=el.querySelector(".lst");
  pj.forEach((k,i)=>{
    const c=V().config(k),r=document.createElement("div");r.className="pj";
    r.innerHTML=`<b style="color:${COL[i%COL.length]}">${k===V().NARR?"🗣":"🎭"} ${esc(V().nombreDe(k))}</b>
      ${ms.length>1?`<select class="mo">${ms.map(m=>`<option value="${m.id}">${esc(m.nombre)}</option>`).join("")}</select>`:""}
      <select class="vz"></select>
      <select class="pf"><option value="">Estilo…</option>${Object.keys(P).map(p=>`<option value="${p}">${esc(P[p].n)}</option>`).join("")}</select>
      <span>Tono</span><input class="to" type="range" min="-10" max="10" step="1" value="${c.tono||0}" style="width:90px" title="Más grave ⇄ más agudo"><b class="tov">${dec(c.tono||0)}</b>
      <span>Velocidad</span><input class="ve" type="range" min="60" max="160" step="5" value="${Math.round((c.vel||1)*100)}" style="width:90px"><b class="vev">${Math.round((c.vel||1)*100)}%</b>
      <button class="pr" ${hay?"":"disabled"}>▶ Probar</button>`;
    lst.appendChild(r);
    const q=x=>r.querySelector(x),mo=q(".mo"),vz=q(".vz");
    if(mo){mo.value=c.motor;mo.onchange=()=>{c.motor=mo.value;c.voz="";opcionesVoz(vz,c);S().changed();};}
    opcionesVoz(vz,c);vz.onchange=()=>{c.voz=vz.value;S().changed();};
    q(".pf").value=c.perfil||"";q(".pf").onchange=()=>{const p=P[q(".pf").value];if(!p)return;c.perfil=q(".pf").value;c.tono=p.tono;c.vel=p.vel;q(".to").value=p.tono;q(".tov").textContent=dec(p.tono);q(".ve").value=Math.round(p.vel*100);q(".vev").textContent=Math.round(p.vel*100)+"%";S().changed();};
    q(".to").oninput=()=>{c.tono=+q(".to").value;q(".tov").textContent=dec(c.tono);};q(".to").onchange=()=>S().changed();
    q(".ve").oninput=()=>{c.vel=+q(".ve").value/100;q(".vev").textContent=q(".ve").value+"%";};q(".ve").onchange=()=>S().changed();
    q(".pr").onclick=async()=>{say("Preparando la voz…");try{await V().probar(k);say("");}catch(e){say("⚠ "+e.message);}};
  });
  const gen=async ws=>{el.querySelectorAll(".gs,.gt").forEach(b=>b.disabled=true);
    try{const r=await V().generarVarias(ws,say);S().changed();say(r.fallo?"⚠ "+r.fallo.message:`Listo: ${r.n} voces generadas. Pulsa «▶ Ver esta escena» para verla con las voces y los subtítulos.`);}
    finally{D().render();}};
  el.querySelector(".gs").onclick=()=>gen([w]);
  el.querySelector(".gt").onclick=()=>gen(S().proj.mundos);
  el.querySelector(".gu").onchange=e=>{try{localStorage.atr_guia_ia=e.target.checked?"1":"0";}catch(x){}};
  linea(el.querySelector(".vzt"),w,pj);
}

/* ---------- línea de tiempo: un bloque por frase, se arrastra para moverla ---------- */
function linea(tl,w,pj){
  const ls=D().lines(w),dur=Math.max(w.dur||6,...ls.map(l=>D().lineEnd(l)+.5));
  tl.innerHTML="";
  for(let s=0;s<=dur;s+=dur>30?5:1){const m=document.createElement("div");m.className="mk";m.style.left=(s/dur*100)+"%";m.innerHTML=`<span>${s}s</span>`;tl.appendChild(m);}
  ls.forEach((ln,i)=>{
    const au=D().vozDe(ln),ini=+ln.t0,fin=Math.max(ini+.3,au?ln.t0+au.dur:D().lineEnd(ln)),k=ln.sfx?"":V().clave(ln,w),ci=Math.max(0,pj.indexOf(k));
    const b=document.createElement("div");b.className="bl";b.dataset.i=i;
    b.style.cssText=`left:${ini/dur*100}%;width:${Math.max(1.5,(fin-ini)/dur*100)}%;background:${ln.sfx?"#555b7a":COL[ci%COL.length]}`;
    b.textContent=(i+1)+". "+(ln.sfx?"🔊 "+(ln.nombre||"efecto"):(ln.txt||"…"));b.title=b.textContent;
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add("drag");
      const W=tl.getBoundingClientRect().width,x0=e.clientX,t0=+ln.t0;
      b.onpointermove=ev=>{ln.t0=+Math.max(0,Math.min(dur-.2,t0+(ev.clientX-x0)/W*dur)).toFixed(1);b.style.left=(ln.t0/dur*100)+"%";};
      b.onpointerup=()=>{b.onpointermove=null;b.onpointerup=null;b.classList.remove("drag");if(ln.t0!==t0){S().changed();D().render();}};
    };
    tl.appendChild(b);
  });
}

/* ---------- en cada línea: voz IA o voz grabada ---------- */
function fila(d,ln,w){
  if(ln.sfx||!V())return;
  const A=D().AUD,h=A[ln.id],g=A[V().IAK(ln.id)],usa=D().vozDe(ln),vieja=V().vieja(ln,w),puede=V().motores().some(m=>m.archivo);
  const r=document.createElement("div");r.className="vzl";
  r.innerHTML=`<span>Suena:</span><span class="md"><button class="mi ${usa&&usa===g?"on":""}" ${g?"":"disabled"}>🤖 Voz IA</button><button class="mh ${usa&&usa===h?"on":""}" ${h?"":"disabled"}>🎙 Voz grabada</button></span>
    <button class="gi" ${puede&&(ln.txt||"").trim()?"":"disabled"}>${g?"🔄 Rehacer voz IA":"🤖 Generar voz IA"}</button><button class="pi" ${g?"":"disabled"}>▶ IA</button>
    <span>Velocidad IA</span><input class="vi" type="range" min="60" max="160" step="5" value="${Math.round((ln.iaVel||1)*100)}" style="width:80px" ${puede?"":"disabled"}><b class="viv">${Math.round((ln.iaVel||1)*100)}%</b>
    ${vieja?'<span class="old">⚠ cambiaste el texto o la voz: rehaz la voz IA</span>':""}
    ${h&&g?'<button class="ig" title="Estira o encoge tu grabación (sin cambiar tu tono) para que dure lo mismo que la voz IA">🎯 Igualar mi voz al largo de la IA</button>':""}
    ${h?'<span>Mi voz</span><button class="hl" title="Más lenta, sin cambiar el tono">🐢 −10%</button><button class="hr" title="Más rápida, sin cambiar el tono">🐇 +10%</button>':""}
    <span class="msg" style="font-size:12px;opacity:.85"></span>`;
  d.appendChild(r);
  const q=x=>r.querySelector(x),say=t=>{q(".msg").textContent=t;},ok=()=>{S().changed();D().render();};
  q(".mi").onclick=()=>{ln.modo="ia";ok();};q(".mh").onclick=()=>{ln.modo="humana";ok();};
  const rehacer=async()=>{say("Generando…");try{await V().generar(ln,w);ln.modo=h&&ln.modo==="humana"?"humana":"ia";ok();}catch(e){say("⚠ "+e.message);}};
  q(".gi").onclick=rehacer;
  q(".pi").onclick=()=>{const a=D().ac();if(a.state==="suspended")a.resume();const s=a.createBufferSource();s.buffer=g.buf;s.connect(a.destination);s.start();};
  q(".vi").oninput=()=>{q(".viv").textContent=q(".vi").value+"%";};
  q(".vi").onchange=()=>{ln.iaVel=+q(".vi").value/100;if(Math.abs(ln.iaVel-1)<.01)delete ln.iaVel;if(g)rehacer();else S().changed();};
  if(q(".ig"))q(".ig").onclick=async()=>{try{const f=await V().igualar(ln,w);ln.modo="humana";say("");ok();S().say("Tu voz quedó "+(f>1?Math.round((f-1)*100)+" % más lenta":Math.round((1-f)*100)+" % más rápida")+" para calzar con la IA.");}catch(e){say("⚠ "+e.message);}};
  if(q(".hl"))q(".hl").onclick=async()=>{await V().velocidadHumana(ln,.9);ok();};
  if(q(".hr"))q(".hr").onclick=async()=>{await V().velocidadHumana(ln,1.1);ok();};
}
window.VocesUI={cabecera,fila};
})();

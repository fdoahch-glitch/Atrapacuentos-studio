/* Herramientas de imagen para «Personaje 2D con malla»: quitar fondo, reconocer partes, cortar (parte / lazo / borrador),
   borrar, copiar una parte y colocarla detrás (ej.: copiar la pata buena y ponerla detrás para tener 4 patas).
   Trabaja sobre window.__mesh2d (S.img = canvas de la imagen, S.a = análisis, S.juntas = esqueleto). */
(function(){
"use strict";
const M=()=>window.__mesh2d;
const say=m=>{const n=document.getElementById("m2dMsg");if(n)n.textContent=m;try{window.Studio&&Studio.say&&Studio.say(m);}catch(e){}};
const dist=(r,g,b,c)=>Math.hypot(r-c[0],g-c[1],b-c[2]);

/* ---------- quitar fondo ---------- */
function quitarFondo(src){
  const w=src.width,h=src.height,x=src.getContext("2d",{willReadFrequently:true}),id=x.getImageData(0,0,w,h),d=id.data,N=w*h;
  /* ¿ya tiene transparencia en el borde? entonces solo se limpia */
  let transp=0,tot=0;const borde=[];for(let i=0;i<w;i++){borde.push(i,(h-1)*w+i);}for(let j=0;j<h;j++){borde.push(j*w,j*w+w-1);}
  for(const p of borde){tot++;if(d[p*4+3]<40)transp++;}
  const fondo=new Uint8Array(N);
  if(transp<tot*.5){
    /* color del fondo = mediana de los píxeles del borde */
    const rs=[],gs=[],bs=[];for(const p of borde){rs.push(d[p*4]);gs.push(d[p*4+1]);bs.push(d[p*4+2]);}
    const med=a=>a.sort((u,v)=>u-v)[a.length>>1],bg=[med(rs),med(gs),med(bs)],tol=26;
    const pix=p=>[d[p*4],d[p*4+1],d[p*4+2]],q=[];
    const fuera=p=>dist(d[p*4],d[p*4+1],d[p*4+2],bg)<=tol;
    for(const p of borde)if(!fondo[p]&&fuera(p)){fondo[p]=1;q.push(p);}
    /* crece por colores parecidos al fondo o por degradados suaves (sombras del fondo) */
    for(let k=0;k<q.length;k++){const p=q[k],px=p%w,py=(p/w)|0;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=px+dx,ny=py+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;if(fondo[n])continue;
        const c=pix(n),ok=fuera(n)||(dist(c[0],c[1],c[2],pix(p))<=9&&dist(c[0],c[1],c[2],bg)<=70);if(ok){fondo[n]=1;q.push(n);}}}
    /* borde blanco de la pegatina: casi blanco y pegado al fondo */
    const blanco=p=>{const r=d[p*4],g=d[p*4+1],b=d[p*4+2];return Math.min(r,g,b)>=226&&Math.max(r,g,b)-Math.min(r,g,b)<=26;};
    const q2=[];for(let p=0;p<N;p++)if(fondo[p])q2.push(p);
    for(let k=0;k<q2.length;k++){const p=q2[k],px=p%w,py=(p/w)|0;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=px+dx,ny=py+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;if(fondo[n])continue;if(blanco(n)){fondo[n]=1;q2.push(n);}}}
    /* huecos cerrados del color del fondo (entre patas, bajo el cuello…) */
    const vis=new Uint8Array(N);
    for(let p=0;p<N;p++){if(fondo[p]||vis[p]||!fuera(p))continue;const comp=[p];vis[p]=1;
      for(let k=0;k<comp.length;k++){const c=comp[k],px=c%w,py=(c/w)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=px+dx,ny=py+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;if(!fondo[n]&&!vis[n]&&fuera(n)){vis[n]=1;comp.push(n);}}}
      if(comp.length>=250)for(const c of comp)fondo[c]=1;}
  }else{for(let p=0;p<N;p++)if(d[p*4+3]<40)fondo[p]=1;}
  /* nos quedamos con la figura más grande (se van destellos y marcas sueltas) */
  const lab=new Int32Array(N),tam=[0];let n=0;
  for(let p=0;p<N;p++){if(fondo[p]||lab[p])continue;n++;const cola=[p];lab[p]=n;
    for(let k=0;k<cola.length;k++){const c=cola[k],px=c%w,py=(c/w)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const nx=px+dx,ny=py+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const m=ny*w+nx;if(!fondo[m]&&!lab[m]){lab[m]=n;cola.push(m);}}}
    tam[n]=cola.length;}
  let mejor=1;for(let i=1;i<=n;i++)if(tam[i]>tam[mejor])mejor=i;
  if(!n)throw new Error("No encontré nada que conservar: el fondo y la figura son muy parecidos.");
  let fg=new Uint8Array(N);for(let p=0;p<N;p++)fg[p]=lab[p]===mejor?1:0;
  /* un píxel menos en el borde + suavizado */
  const er=new Uint8Array(N);for(let p=0;p<N;p++){if(!fg[p])continue;const px=p%w,py=(p/w)|0;er[p]=(px>0&&py>0&&px<w-1&&py<h-1&&fg[p-1]&&fg[p+1]&&fg[p-w]&&fg[p+w])?1:0;}
  const out=document.createElement("canvas");out.width=w;out.height=h;const ox=out.getContext("2d"),od=ox.createImageData(w,h);
  for(let p=0;p<N;p++){let s=0,c=0;const px=p%w,py=(p/w)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=px+dx,ny=py+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;s+=er[ny*w+nx];c++;}
    const a=Math.max(0,Math.min(1,(s/c-.3)/.5));od.data[p*4]=d[p*4];od.data[p*4+1]=d[p*4+1];od.data[p*4+2]=d[p*4+2];od.data[p*4+3]=er[p]?255:Math.round(a*255);}
  ox.putImageData(od,0,0);return out;
}

/* ---------- reconocer partes: cada píxel se asigna al hueso más cercano (medido en «radios» de cada parte) ---------- */
const NOM={cabeza:"Cabeza",cuello:"Cuello",cuerpo:"Cuerpo",cola:"Cola",tc:"Pata trasera (cerca)",tl:"Pata trasera (lejos)",dc:"Pata delantera (cerca)",dl:"Pata delantera (lejos)",otro:"Otra parte"};
const COL={cabeza:[255,90,90],cuello:[255,170,60],cuerpo:[70,200,120],cola:[170,110,255],tc:[60,170,255],tl:[40,90,200],dc:[255,230,60],dl:[210,170,20],otro:[200,200,200]};
const RAD={cuerpo:.2,cuello:.05,cabeza:.075,cola:.05,pata:.055,otro:.05};
function grupoDe(id){const m=/^(tc|tl|dc|dl)_(cad|rod|tob|pie)$/.exec(id);if(m)return m[2]==="cad"?null:m[1];
  if(/^cuello/.test(id))return"cuello";if(/^(cabeza|bisagra|mandibula)$/.test(id))return"cabeza";if(/^cola/.test(id))return"cola";if(/^(pelvis|torax)$/.test(id))return"cuerpo";return"otro";}
function etiquetar(S){
  const c=S.img,w=c.width,h=c.height,d=c.getContext("2d",{willReadFrequently:true}).getImageData(0,0,w,h).data,tam=Math.max(S.a.box.w,S.a.box.h);
  const seg=[];for(const j of S.juntas){if(j.p==null)continue;const p=S.juntas.find(q=>q.id===j.p),g=grupoDe(j.id);if(!p||!g)continue;
    const r=tam*(RAD[g]||(g.length===2?RAD.pata:RAD.otro));seg.push({g,ax:p.x,ay:p.y,bx:j.x,by:j.y,r});}
  const lab=new Uint8Array(w*h),claves=Object.keys(NOM);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;if(d[p*4+3]<30)continue;let mejor=1e9,gm=null;
    for(const s of seg){const vx=s.bx-s.ax,vy=s.by-s.ay,l2=vx*vx+vy*vy||1;let t=((x-s.ax)*vx+(y-s.ay)*vy)/l2;t=t<0?0:t>1?1:t;const dd=Math.hypot(x-(s.ax+t*vx),y-(s.ay+t*vy))/s.r;if(dd<mejor){mejor=dd;gm=s.g;}}
    lab[p]=gm?claves.indexOf(gm)+1:0;}
  return {lab,claves,w,h};
}

/* ---------- interfaz ---------- */
function instalar(root){
  if(root.querySelector("#hFondo"))return;
  const h4=[...root.querySelectorAll("h4")].find(h=>/Esqueleto/.test(h.textContent));if(!h4)return;
  const caja=document.createElement("div");caja.style.cssText="display:flex;flex-direction:column;gap:7px";
  caja.innerHTML=`<h4>🛠 Limpiar y cortar partes</h4>
  <div class="m2d-row"><button class="control" id="hFondo" title="Borra el fondo y la línea blanca de la pegatina; deja solo al personaje">✂ Quitar fondo</button><button class="control" id="hReco" title="Colorea cada parte (cabeza, cuello, cuerpo, cola, patas) según el esqueleto">🔍 Reconocer partes</button></div>
  <div class="m2d-row"><button class="control" id="hTP" title="Toca una parte coloreada para elegirla">👆 Parte</button><button class="control" id="hTL" title="Dibuja con el dedo/mouse una línea alrededor de lo que quieres elegir">➰ Lazo</button><button class="control" id="hTB" title="Borra pasando el mouse">🧽 Borrador</button></div>
  <label class="m2d-row"><span>Tamaño</span><input type="range" id="hTam" min="4" max="80" value="24"></label>
  <div class="m2d-row"><button class="control" id="hDel">🗑 Borrar lo elegido</button><button class="control" id="hCop">⧉ Copiar y colocar</button></div>
  <div id="hFlot" hidden class="m2d-row" style="border:1px solid #4ecdc4;border-radius:8px;padding:6px"><span style="width:100%">Arrastra la copia a su lugar:</span><button class="control" id="hEsp">↔ Espejo</button><label><input type="checkbox" id="hDet" checked> Detrás</label><label style="flex:1;min-width:120px">Oscurecer <input type="range" id="hOsc" min="0" max="60" value="18"></label><button class="primary" id="hOk">✔ Colocar</button><button class="control" id="hNo">✖</button></div>
  <div class="m2d-row"><button class="control" id="hUndo">↶ Deshacer</button><span class="m2d-note" id="hNota"></span></div>`;
  h4.parentNode.insertBefore(caja,h4);
  const st=document.createElement("style");st.textContent="#hFlot[hidden]{display:none!important}";caja.appendChild(st);
  const $=id=>root.querySelector("#"+id),stage=root.querySelector(".m2d-stage"),cv=root.querySelector("#m2dCv");
  const ov=document.createElement("canvas");ov.style.cssText="position:absolute;pointer-events:none;touch-action:none;cursor:crosshair";stage.appendChild(ov);
  const H={tool:null,etq:null,ver:false,sel:null,selG:null,borrada:null,hist:[],flot:null,lazo:null,mouse:null};
  const nota=t=>{$("hNota").textContent=t;say(t);};
  const ctx=ov.getContext("2d");
  function ajustarOv(){ov.width=cv.width;ov.height=cv.height;ov.style.left=cv.offsetLeft+"px";ov.style.top=cv.offsetTop+"px";ov.style.width=cv.clientWidth+"px";ov.style.height=cv.clientHeight+"px";}
  const aImg=(e)=>{const S=M(),r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*cv.width/r.width,y=(e.clientY-r.top)*cv.height/r.height,v=S.vista();return {sx:x,sy:y,x:(x-v.ox)/v.s,y:(y-v.oy)/v.s};};
  const aPant=(S,x,y)=>{const v=S.vista();return [x*v.s+v.ox,y*v.s+v.oy];};
  function editando(){const S=M();if(!S||!S.img||!S.a){nota("Primero sube la imagen del personaje.");return false;}
    if(S.modo!=="editar"){$("m2dEdit")&&$("m2dEdit").click();}return true;}
  function guardarHist(){const S=M(),c=document.createElement("canvas");c.width=S.img.width;c.height=S.img.height;c.getContext("2d").drawImage(S.img,0,0);H.hist.push({img:c,juntas:JSON.parse(JSON.stringify(S.juntas||[]))});if(H.hist.length>12)H.hist.shift();}
  function reanalizar(reaj){const S=M(),c=S.img,x=c.getContext("2d",{willReadFrequently:true}),dir=S.dir;
    S.a=window.Mesh2D.analizar(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);S.dir=dir;
    if(reaj)$("m2dAuto").click();else S.dibujar();
    H.etq=null;if(H.ver)reco();pintar();}
  function reco(){const S=M();if(!S.juntas)return;H.etq=etiquetar(S);H.ovPartes=null;}
  function ovPartes(){ /* imagen coloreada de partes */
    if(H.ovPartes||!H.etq)return H.ovPartes;const {lab,claves,w,h}=H.etq,c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d"),id=x.createImageData(w,h);
    for(let p=0;p<w*h;p++){const l=lab[p];if(!l)continue;const col=COL[claves[l-1]]||[200,200,200];id.data[p*4]=col[0];id.data[p*4+1]=col[1];id.data[p*4+2]=col[2];id.data[p*4+3]=90;}
    x.putImageData(id,0,0);return H.ovPartes=c;}
  function selCanvas(){if(!H.sel)return null;const S=M(),w=S.img.width,h=S.img.height,c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d"),id=x.createImageData(w,h);
    for(let p=0;p<w*h;p++)if(H.sel[p]){id.data[p*4]=255;id.data[p*4+1]=255;id.data[p*4+2]=255;id.data[p*4+3]=150;}x.putImageData(id,0,0);return c;}
  function pintar(){const S=M();ajustarOv();ctx.clearRect(0,0,ov.width,ov.height);if(!S||!S.img||!S.a||S.modo!=="editar")return;
    const v=S.vista(),W=S.img.width,Hh=S.img.height;
    if(H.ver&&H.etq){const o=ovPartes();if(o)ctx.drawImage(o,v.ox,v.oy,W*v.s,Hh*v.s);}
    const sc=selCanvas();if(sc)ctx.drawImage(sc,v.ox,v.oy,W*v.s,Hh*v.s);
    if(H.lazo&&H.lazo.length>1){ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.beginPath();H.lazo.forEach((p,i)=>{const [a,b]=aPant(S,p[0],p[1]);i?ctx.lineTo(a,b):ctx.moveTo(a,b);});ctx.stroke();ctx.setLineDash([]);}
    if(H.tool==="borrador"&&H.mouse){ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(H.mouse.sx,H.mouse.sy,+$("hTam").value*v.s/2*1,0,7);ctx.stroke();}
    if(H.flot){const f=H.flot;ctx.save();ctx.globalAlpha=.9;ctx.filter="brightness("+(1-$("hOsc").value/100)+")";const [a,b]=aPant(S,f.x,f.y);ctx.translate(a,b);if(f.esp){ctx.translate(f.c.width*v.s,0);ctx.scale(-1,1);}
      ctx.drawImage(f.c,0,0,f.c.width*v.s,f.c.height*v.s);ctx.restore();ctx.strokeStyle="#4ecdc4";ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.strokeRect(a,b,f.c.width*v.s,f.c.height*v.s);ctx.setLineDash([]);}
  }
  function herramienta(t){
    if(t&&!editando())return;H.tool=H.tool===t?null:t;
    for(const [k,id] of [["parte","hTP"],["lazo","hTL"],["borrador","hTB"]])$(id).classList.toggle("selected",H.tool===k);
    ov.style.pointerEvents=(H.tool||H.flot)?"auto":"none";
    if(H.tool==="parte"&&!H.ver){H.ver=true;reco();}
    pintar();
    if(H.tool==="parte")nota("Toca una parte coloreada para elegirla.");else if(H.tool==="lazo")nota("Dibuja una línea cerrada alrededor de lo que quieres elegir.");else if(H.tool==="borrador")nota("Pasa el mouse sobre lo que quieres borrar.");else nota("");
  }
  $("hTP").onclick=()=>herramienta("parte");$("hTL").onclick=()=>herramienta("lazo");$("hTB").onclick=()=>herramienta("borrador");
  $("hReco").onclick=()=>{if(!editando())return;const S=M();
    try{ /* si la imagen aún tiene fondo, se limpia primero */
      const x=S.img.getContext("2d",{willReadFrequently:true}).getImageData(0,0,S.img.width,S.img.height).data;let op=0;for(let i=3;i<x.length;i+=4*97)if(x[i]>200)op++;
      if(op>x.length/4/97*.97){guardarHist();S.img=quitarFondo(S.img);reanalizar(true);}
    }catch(e){nota(e.message);return;}
    H.ver=!H.ver||!H.etq;if(H.ver){reco();const n={};for(let i=0;i<H.etq.lab.length;i++){const l=H.etq.lab[i];if(l)n[l]=(n[l]||0)+1;}
      nota("Partes reconocidas: "+Object.keys(n).map(l=>NOM[H.etq.claves[l-1]]).join(", ")+". Usa «👆 Parte» para elegir una.");}
    else nota("");pintar();};
  $("hFondo").onclick=()=>{if(!editando())return;const S=M();try{guardarHist();S.img=quitarFondo(S.img);S.sel&&0;H.sel=null;reanalizar(true);nota("Fondo quitado. Revisa el esqueleto (se reajustó solo).");}catch(e){H.hist.pop();nota(e.message||String(e));}};
  /* elegir */
  function selDeParte(x,y){const S=M(),w=S.img.width,h=S.img.height;if(!H.etq)reco();const l=H.etq.lab[(y|0)*w+(x|0)];if(!l){H.sel=null;H.selG=null;return;}
    const s=new Uint8Array(w*h);for(let p=0;p<w*h;p++)if(H.etq.lab[p]===l)s[p]=1;H.sel=s;H.selG=H.etq.claves[l-1];nota("Elegida: "+NOM[H.selG]+". Ahora «🗑 Borrar» o «⧉ Copiar y colocar».");}
  function selDeLazo(){const S=M(),w=S.img.width,h=S.img.height,c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle="#000";x.beginPath();H.lazo.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill();
    const m=x.getImageData(0,0,w,h).data,a=S.img.getContext("2d",{willReadFrequently:true}).getImageData(0,0,w,h).data,s=new Uint8Array(w*h);let n=0;for(let p=0;p<w*h;p++)if(m[p*4+3]>128&&a[p*4+3]>20){s[p]=1;n++;}
    H.sel=n?s:null;H.selG=null;if(H.etq&&n){const cnt={};for(let p=0;p<w*h;p++)if(s[p]){const l=H.etq.lab[p];cnt[l]=(cnt[l]||0)+1;}let b=0,bl=0;for(const l in cnt)if(cnt[l]>b){b=cnt[l];bl=+l;}if(bl&&b>n*.7)H.selG=H.etq.claves[bl-1];}
    H.lazo=null;nota(n?"Elegido ("+n+" px). Ahora «🗑 Borrar» o «⧉ Copiar y colocar».":"El lazo no tocó nada del personaje.");}
  function borrar(mask){const S=M(),c=S.img,x=c.getContext("2d",{willReadFrequently:true}),id=x.getImageData(0,0,c.width,c.height);for(let p=0;p<mask.length;p++)if(mask[p])id.data[p*4+3]=0;x.putImageData(id,0,0);}
  $("hDel").onclick=()=>{const S=M();if(!H.sel){nota("Primero elige algo (👆 Parte o ➰ Lazo).");return;}guardarHist();borrar(H.sel);H.borrada=H.selG;H.sel=null;reanalizar(false);nota("Borrado."+(H.borrada&&H.borrada.length===2?" Ahora elige la pata buena, cópiala y ponla detrás.":""));};
  $("hCop").onclick=()=>{const S=M();if(!H.sel){nota("Primero elige algo (👆 Parte o ➰ Lazo).");return;}
    const w=S.img.width,h=S.img.height;let x0=w,y0=h,x1=0,y1=0;for(let p=0;p<w*h;p++)if(H.sel[p]){const px=p%w,py=(p/w)|0;if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;}
    const bw=x1-x0+1,bh=y1-y0+1,c=document.createElement("canvas");c.width=bw;c.height=bh;const x=c.getContext("2d"),id=x.createImageData(bw,bh),o=S.img.getContext("2d",{willReadFrequently:true}).getImageData(0,0,w,h).data;
    for(let yy=0;yy<bh;yy++)for(let xx=0;xx<bw;xx++){const p=(y0+yy)*w+x0+xx;if(!H.sel[p])continue;const q=(yy*bw+xx)*4;id.data[q]=o[p*4];id.data[q+1]=o[p*4+1];id.data[q+2]=o[p*4+2];id.data[q+3]=o[p*4+3];}
    x.putImageData(id,0,0);const desp=(S.dir>0?-1:1)*bw*.45;
    H.flot={c,x:x0+desp,y:y0,x0,y0,esp:false,g:H.selG};H.tool=null;for(const id2 of["hTP","hTL","hTB"])$(id2).classList.remove("selected");
    $("hFlot").hidden=false;ov.style.pointerEvents="auto";pintar();nota("Arrastra la copia hasta donde va y pulsa «✔ Colocar».");};
  $("hEsp").onclick=()=>{if(H.flot){H.flot.esp=!H.flot.esp;pintar();}};$("hOsc").oninput=pintar;
  $("hNo").onclick=()=>{H.flot=null;$("hFlot").hidden=true;ov.style.pointerEvents=H.tool?"auto":"none";pintar();nota("Copia cancelada.");};
  $("hOk").onclick=()=>{const S=M(),f=H.flot;if(!f)return;guardarHist();
    const c=document.createElement("canvas");c.width=S.img.width;c.height=S.img.height;const x=c.getContext("2d");
    const pone=()=>{x.save();x.filter="brightness("+(1-$("hOsc").value/100)+")";x.translate(f.x,f.y);if(f.esp){x.translate(f.c.width,0);x.scale(-1,1);}x.drawImage(f.c,0,0);x.restore();};
    if($("hDet").checked){pone();x.drawImage(S.img,0,0);}else{x.drawImage(S.img,0,0);pone();}
    /* si antes se borró otra pata, su esqueleto se mueve a la copia */
    let msg="Copia colocada.";const dx=f.x-f.x0,dy=f.y-f.y0;
    if(!f.esp&&f.g&&f.g.length===2&&H.borrada&&H.borrada.length===2&&H.borrada!==f.g){
      for(const suf of["cad","rod","tob","pie"]){const a=S.juntas.find(j=>j.id===f.g+"_"+suf),b=S.juntas.find(j=>j.id===H.borrada+"_"+suf);if(a&&b){b.x=a.x+dx;b.y=a.y+dy;}}
      msg+=" Moví los huesos de «"+NOM[H.borrada]+"» a la copia.";H.borrada=null;}
    S.img=c;H.flot=null;H.sel=null;$("hFlot").hidden=true;ov.style.pointerEvents=H.tool?"auto":"none";reanalizar(false);nota(msg);};
  $("hUndo").onclick=()=>{const S=M(),u=H.hist.pop();if(!u){nota("No hay nada que deshacer.");return;}S.img=u.img;S.juntas=u.juntas;H.sel=null;H.flot=null;$("hFlot").hidden=true;reanalizar(false);nota("Deshecho.");};
  /* ratón */
  let down=false,borra=null;
  ov.addEventListener("pointerdown",e=>{const S=M();if(!S||!S.img)return;const p=aImg(e);down=true;ov.setPointerCapture(e.pointerId);
    if(H.flot){H.flot.dx=p.x-H.flot.x;H.flot.dy=p.y-H.flot.y;return;}
    if(H.tool==="parte"){selDeParte(p.x,p.y);pintar();}
    else if(H.tool==="lazo"){H.lazo=[[p.x,p.y]];H.sel=null;pintar();}
    else if(H.tool==="borrador"){guardarHist();borra=document.createElement("canvas");borra.width=S.img.width;borra.height=S.img.height;trazo(p);}});
  ov.addEventListener("pointermove",e=>{const S=M();if(!S||!S.img)return;const p=aImg(e);H.mouse=p;
    if(down&&H.flot){H.flot.x=p.x-H.flot.dx;H.flot.y=p.y-H.flot.dy;}
    else if(down&&H.tool==="lazo"&&H.lazo)H.lazo.push([p.x,p.y]);
    else if(down&&H.tool==="borrador"&&borra)trazo(p);
    pintar();});
  function trazo(p){const S=M(),x=S.img.getContext("2d");x.save();x.globalCompositeOperation="destination-out";x.beginPath();x.arc(p.x,p.y,+$("hTam").value/2,0,7);x.fill();x.restore();S.dibujar();}
  ov.addEventListener("pointerup",()=>{if(!down)return;down=false;if(H.tool==="lazo"&&H.lazo&&H.lazo.length>3){selDeLazo();}
    if(H.tool==="borrador"&&borra){borra=null;reanalizar(false);nota("Borrado.");}pintar();});
  window.addEventListener("resize",pintar);
  /* el esqueleto/vista cambia: repintar */
  new MutationObserver(pintar).observe($("m2dProbar"),{attributes:true});
  H.pintar=pintar;window.__m2dHerr=H;
}
window.Mesh2DHerr={instalar,quitarFondo,etiquetar,NOM};
})();

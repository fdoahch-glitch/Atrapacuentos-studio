"""Voces de IA en el estudio de grabación: cada personaje su voz (tono/velocidad), voz IA y voz grabada por línea,
línea de tiempo arrastrable, igualar la voz grabada a la guía IA, y que todo llegue a la mezcla del video.
El motor de voz real (Windows / espeak) no existe en el navegador de pruebas: se usa un motor de prueba que da un WAV."""
import os
import asyncio
from playwright.async_api import async_playwright

MOTOR_PRUEBA = """(()=>{
  /* un «habla» de mentira: una sílaba (220 Hz con envolvente) por cada 3 letras */
  const wav=(f32,sr)=>DubX.wavBytes([f32],sr);
  Voces.registrar({id:'prueba',nombre:'Motor de prueba',archivo:true,disponible:()=>true,
    voces:async()=>[{id:'p1',nombre:'Prueba uno',idioma:'es-CL',genero:'mujer'}],
    sintetizar:async(texto,voz)=>{const sr=22050,n=Math.max(2,Math.ceil(texto.length/3)),sil=.18,L=Math.round(sr*(.2+n*sil+.2)),x=new Float32Array(L);
      for(let k=0;k<n;k++){const a=Math.round(sr*(.2+k*sil));for(let i=0;i<sr*.14;i++){const t=i/sr;x[a+i]+=.6*Math.sin(2*Math.PI*220*t)*Math.sin(Math.PI*t/.14);}}
      return wav(x,sr).buffer;}});
})()"""

async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--autoplay-policy=no-user-gesture-required"])
    pg=await b.new_page(viewport={"width":1500,"height":900});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(2500)
    await pg.evaluate("""(async()=>{document.getElementById('inNuevo').click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.textContent.includes('Animación')).click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.dataset.estilo==='2d').click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.textContent.includes('Crear lienzo en blanco')).click();await new Promise(r=>setTimeout(r,1200));
      Studio.serie.addActor('hum:nino','Cerdito Paja');await new Promise(r=>setTimeout(r,500));Studio.serie.addActor('hum:nino','Cerdito Ladrillo');await new Promise(r=>setTimeout(r,800));})()""")
    await pg.evaluate(MOTOR_PRUEBA)

    # 1) tono y velocidad: medir con una nota pura
    r=await pg.evaluate("""(()=>{const sr=22050,x=new Float32Array(sr*2);for(let i=0;i<x.length;i++)x[i]=Math.sin(2*Math.PI*220*i/sr)*.5;
      const zc=y=>{let c=0;for(let i=1;i<y.length;i++)if((y[i]>0)!==(y[i-1]>0))c++;return c/2/(y.length/sr);};
      const a=Voces.transformar(x,sr,12,1),b=Voces.transformar(x,sr,0,1.25),c=Voces.transformar(x,sr,-5,.8);
      return {agudo:[a.length/sr,zc(a)],rapido:[b.length/sr,zc(b)],grave:[c.length/sr,zc(c)]};})()""")
    print("una octava más aguda: dura igual",abs(r["agudo"][0]-2)<.05,"| suena al doble:",abs(r["agudo"][1]-440)<25)
    print("25 % más rápida: dura 1.6 s",abs(r["rapido"][0]-1.6)<.05,"| mismo tono:",abs(r["rapido"][1]-220)<15)
    print("grave y lenta: más larga",r["grave"][0]>2.4,"| más grave:",r["grave"][1]<180)

    # 2) líneas de los personajes y voces distintas
    r=await pg.evaluate("""(async()=>{const P=Studio.proj,w=P.mundos[P.mundo],it=w.items.filter(i=>i.kind==='actor');
      const L=Dub.lines(w);L.length=0;
      L.push({id:'n1',txt:'Había una vez tres cerditos.',quien:'',t0:.3});
      L.push({id:'c1',txt:'Yo haré mi casa de paja, es más rápido.',quien:it[0].uid,t0:3});
      L.push({id:'c2',txt:'Yo la haré de ladrillos.',quien:it[1].uid,t0:7});
      w.dur=12;Studio.changed();
      const ks=Voces.personajes(),cf=ks.map(k=>{const c=Voces.config(k);c.motor='prueba';return [k,c.tono,c.vel];});
      return {ks,cf};})()""")
    print("personajes con voz:",r["ks"])
    tonos=[c[1] for c in r["cf"]]
    print("cada personaje parte con un tono distinto:",len(set(tonos))==len(tonos))

    r=await pg.evaluate("""(async()=>{const P=Studio.proj,w=P.mundos[P.mundo];const res=await Voces.generarVarias([w]);
      const L=Dub.lines(w);return {res:[res.n,res.tot,res.fallo&&res.fallo.message],ia:L.map(l=>!!Dub.AUD['ia:'+l.id]),modo:L.map(l=>l.modo),usa:L.map(l=>Dub.vozDe(l)===Dub.AUD['ia:'+l.id]),
        dur:L.map(l=>+Dub.AUD['ia:'+l.id].dur.toFixed(2))};})()""")
    print("voces IA generadas:",r["res"],"| cada línea tiene voz IA:",all(r["ia"]),"| suena la IA:",all(r["usa"]),r["modo"])

    # 3) el tono del personaje cambia la voz y la velocidad de una frase la acorta
    r=await pg.evaluate("""(async()=>{const P=Studio.proj,w=P.mundos[P.mundo],ln=Dub.lines(w)[1],k=Voces.clave(ln,w),c=Voces.config(k);
      const d0=Dub.AUD['ia:c1'].dur;const vieja0=Voces.vieja(ln,w);c.tono=6;const vieja1=Voces.vieja(ln,w);
      ln.iaVel=1.5;await Voces.generar(ln,w);const d1=Dub.AUD['ia:c1'].dur;return {d0,d1,vieja0,vieja1,vieja2:Voces.vieja(ln,w)};})()""")
    print("cambiar el tono marca la voz como vieja:",(not r["vieja0"]) and r["vieja1"] and not r["vieja2"])
    print("frase al 150 % dura menos:",r["d1"]<r["d0"]*.75,round(r["d0"],2),"->",round(r["d1"],2))

    # 4) ventana del estudio: panel de voces, línea de tiempo y botones por línea
    await pg.evaluate("Dub.open()");await pg.wait_for_timeout(500)
    r=await pg.evaluate("""(()=>({panel:!!document.querySelector('#dbLines .vzp'),filas:document.querySelectorAll('#dbLines .vzp .pj').length,
      bloques:document.querySelectorAll('#dbLines .vzt .bl').length,porLinea:document.querySelectorAll('#dbLines .vzl').length,
      iaOn:[...document.querySelectorAll('#dbLines .vzl .mi')].map(b=>b.classList.contains('on'))}))()""")
    print("panel de voces:",r["panel"],"| personajes:",r["filas"],"| bloques en la línea de tiempo:",r["bloques"],"| controles por línea:",r["porLinea"],"| marca IA:",all(r["iaOn"]))

    # arrastrar el bloque 3 hacia la derecha
    bb=await pg.locator('#dbLines .vzt .bl').nth(2).bounding_box()
    t_antes=await pg.evaluate("Dub.lines(Studio.proj.mundos[Studio.proj.mundo])[2].t0")
    await pg.mouse.move(bb["x"]+10,bb["y"]+10);await pg.mouse.down();await pg.mouse.move(bb["x"]+90,bb["y"]+10,steps=6);await pg.mouse.up();await pg.wait_for_timeout(300)
    t_despues=await pg.evaluate("Dub.lines(Studio.proj.mundos[Studio.proj.mundo])[2].t0")
    print("arrastrar mueve la frase:",t_despues>t_antes,t_antes,"->",t_despues)

    # 5) voz grabada encima (simulada), elegir cuál suena, igualar a la IA
    r=await pg.evaluate("""(async()=>{const P=Studio.proj,w=P.mundos[P.mundo],ln=Dub.lines(w)[2];
      const sr=44100,x=new Float32Array(sr*3.2);for(let k=0;k<8;k++){const a=Math.round(sr*(.6+k*.3));for(let i=0;i<sr*.22;i++)x[a+i]=.5*Math.sin(2*Math.PI*180*i/sr)*Math.sin(Math.PI*i/(sr*.22));}
      await Dub.attach(ln,new Blob([DubX.wavBytes([x],sr)],{type:'audio/wav'}));ln.voz=true;ln.modo='humana';const t0=ln.t0;await Dub.alinearInicio(ln);
      const h=Dub.AUD[ln.id],g=Dub.AUD['ia:'+ln.id];const r={humana:Dub.vozDe(ln)===h,corte:+(ln.t0-t0).toFixed(2),vsTras:+h.vs.toFixed(2),
        largoH:+(h.ve-h.vs).toFixed(2),largoIA:+(g.ve-g.vs).toFixed(2)};
      Dub.render();await new Promise(r=>setTimeout(r,200));
      document.querySelectorAll('#dbLines .vzl .mi')[2].click();await new Promise(r=>setTimeout(r,200));r.trasClic=ln.modo;
      document.querySelectorAll('#dbLines .vzl .mh')[2].click();await new Promise(r=>setTimeout(r,200));
      await Voces.igualar(ln,w);const h2=Dub.AUD[ln.id];r.largoIgual=+(h2.ve-h2.vs).toFixed(2);r.undo=(ln._undo||[]).length;return r;})()""")
    print("con voz grabada suena la grabada:",r["humana"],"| se cortó el silencio del inicio:",r["corte"]>.3,r)
    print("botón Voz IA cambia a la IA:",r["trasClic"]=="ia")
    print("igualar deja la grabada del largo de la IA:",abs(r["largoIgual"]-r["largoIA"])<.25,r["largoH"],"->",r["largoIgual"],"(IA",r["largoIA"],")","| se puede deshacer:",r["undo"]>0)

    # 6) la boca se mueve con la voz IA y todo llega a la mezcla del video
    r=await pg.evaluate("""(async()=>{const P=Studio.proj,w=P.mundos[P.mundo],L=Dub.lines(w),ln=L[1],au=Dub.AUD['ia:'+ln.id],it=w.items.find(i=>i.uid===ln.quien);
      let mx=0;for(let t=ln.t0;t<ln.t0+au.dur;t+=.02){Dub.tick(t,w);mx=Math.max(mx,it.dubLv||0);}
      const st=Dub.state();Dub.stop();
      const m=await Dub.mixdown(8000),d=m.getChannelData(0);const rms=(a,b)=>{let s=0;for(let i=Math.round(a*8000);i<Math.round(b*8000);i++)s+=d[i]*d[i];return Math.sqrt(s/Math.max(1,(b-a)*8000));};
      const off=Dub.offsetOf(P.mundo);
      return {boca:mx,subtitulo:!!st,mezcla:Dub.hasAudio(),suenaIA:rms(off+ln.t0+.1,off+ln.t0+.6),silencio:rms(off+ln.t0+au.dur+.05,off+L[2].t0-.05)};})()""")
    print("la boca se abre con la voz IA:",r["boca"]>.3,"| subtítulo activo:",r["subtitulo"])
    print("la voz IA está en la mezcla del video:",r["mezcla"] and r["suenaIA"]>.02,"| silencio entre frases:",r["silencio"]<r["suenaIA"]/4)

    # 7) se guarda con el proyecto y vuelve al abrir
    r=await pg.evaluate("""(async()=>{const m=Dub.dump();const ks=Object.keys(m||{});delete Dub.AUD['ia:c1'];await Dub.load(m);return {ks,vuelve:!!Dub.AUD['ia:c1'],voces:!!Studio.proj.voces};})()""")
    print("se guardan las voces IA:",all(k in r["ks"] for k in ["ia:n1","ia:c1","ia:c2","c2"]),"| vuelven al abrir:",r["vuelve"],"| se guarda la voz de cada personaje:",r["voces"])

    # 8) guía al grabar activada por defecto, y el navegador ofrece sus voces en vivo
    print("guía IA al grabar por defecto:",await pg.evaluate("Dub.guia()"))
    print("motores:",await pg.evaluate("Voces.motores().map(m=>m.id)"))
    await pg.screenshot(path="/tmp/voces_ia.png")
    print("errores:",errs);await b.close()
asyncio.run(main())

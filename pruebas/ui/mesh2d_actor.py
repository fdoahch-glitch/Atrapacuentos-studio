"""Personaje 2D con malla dentro del Studio: subir imagen → esqueleto → generar → usar en el proyecto → se dibuja caminando sin cortes.
   Uso: python3 pruebas/ui/mesh2d_actor.py"""
import os,asyncio,hashlib
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1400,"height":900});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:250]+" | "+str(getattr(e,"stack",""))[:600]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000,polling=300)
    await pg.wait_for_timeout(800);await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(800)
    await pg.evaluate("Mesh2DUI.abrir()");await pg.wait_for_selector("#m2dFile",state="attached")
    await pg.select_option("#m2dPos","cuadrupedo");await pg.set_input_files("#m2dFile",__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)),"ata_perfil.png"))
    await pg.wait_for_function("window.__mesh2d&&window.__mesh2d.juntas",timeout=20000)
    print("juntas:",await pg.evaluate("window.__mesh2d.juntas.length"),"| mira:",await pg.evaluate("window.__mesh2d.dir"))
    await pg.set_input_files("#m2dAbFile",__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)),"ata_perfil_abierta_prueba.png"));await pg.wait_for_function("window.__mesh2d.abierta",timeout=10000)
    await pg.click("#m2dGen");await pg.wait_for_timeout(800);await pg.screenshot(path="pruebas/ui/mesh2d_actor_panel.png")
    await pg.click("#m2dUsar");await pg.wait_for_timeout(1500)
    n=await pg.evaluate("(Studio.serie.proj().actores||[]).filter(a=>a.def&&a.def.mesh2d||a.mesh2d).length");print("actores con malla en el proyecto:",n)
    r=await pg.evaluate("""(async()=>{const P=Studio.serie.proj(),a=(P.actores||[]).find(x=>(x.def&&x.def.mesh2d)||x.mesh2d);const def=a.def||a;await SerieRig.prep(def);
      const f=t=>{const c=document.createElement('canvas');c.width=700;c.height=500;const g=c.getContext('2d');SerieRig.draw(g,def,{ax:350,ay:450,s:.6,flip:1,t,walk:1,hz:1});const d=g.getImageData(0,0,700,500).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>0)n++;return [n,c.toDataURL().length]};
      return {a:f(0),b:f(.4),c:f(.8),ok:def._ok}})()""")
    print("cuadros (píxeles, tamaño):",r)
    h=await pg.evaluate("""(async()=>{const P=Studio.serie.proj(),a=(P.actores||[]).find(x=>(x.def&&x.def.mesh2d)||x.mesh2d);const def=a.def||a;
      const f=sp=>{const c=document.createElement('canvas');c.width=700;c.height=500;const g=c.getContext('2d');SerieRig.draw(g,def,{ax:350,ay:450,s:.6,flip:1,t:0,walk:0,speak:sp,hz:1});return c.toDataURL()};
      return {cambia:f(0)!==f(1),pares:!!def._m2.ab&&def._m2.sel.length}})()""")
    print("boca: al hablar cambia la cabeza ->",h)
    assert h["cambia"] and h["pares"],"con imagen de boca abierta, hablar debe cambiar la cabeza"
    assert r["ok"] and r["a"][0]>20000 and r["a"][1]!=r["b"][1],"el actor con malla debe dibujarse y moverse"
    await pg.click("#libBody .tile:has-text('Personaje 2D')");await pg.wait_for_timeout(1500)
    it=await pg.evaluate("(()=>{const i=Serie.curItem();return i?{ref:i.ref||i.id,tipo:i.tipo||i.t}:null})()");print("en la escena:",it)
    assert it,"el personaje con malla debe quedar en la escena"
    await pg.screenshot(path="pruebas/ui/mesh2d_actor_escena.png")
    print("errores:",errs);await b.close()
asyncio.run(main())

"""Aracar 2D con malla en «Huellas serie»: aparece, se agrega a la escena y camina. Uso: python3 pruebas/ui/aracar_malla_cat.py"""
import os,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1400,"height":900});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000,polling=300)
    await pg.wait_for_timeout(800);await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(800)
    it=await pg.evaluate("(Colecciones.porId('huellas').grupos.malla||[]).map(x=>x.n)");print("malla en Huellas serie:",it);assert "Aracar" in it
    await pg.evaluate("Colecciones.usar(Colecciones.porId('huellas').grupos.malla.find(x=>x.n==='Aracar'))");await pg.wait_for_timeout(2500)
    r=await pg.evaluate("""(async()=>{const a=(Studio.serie.proj().actores||[]).find(x=>x.mesh2d);if(!a)return null;await SerieRig.prep(a);
      const f=t=>{const c=document.createElement('canvas');c.width=700;c.height=500;const g=c.getContext('2d');SerieRig.draw(g,a,{ax:350,ay:450,s:.5,flip:1,t,walk:1,hz:1});const d=g.getImageData(0,0,700,500).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>20)n++;return n};
      return [f(0),f(.4)]})()""");print("píxeles:",r)
    assert r and r[0]>20000 and r[0]!=r[1],"el Aracar con malla debe dibujarse y moverse"
    print("errores:",errs);assert not errs;await b.close()
asyncio.run(main())

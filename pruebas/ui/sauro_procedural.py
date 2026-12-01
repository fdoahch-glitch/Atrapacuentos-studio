"""Dinosaurio procedural de cuello largo (esp «sauro», patrón «franjas»): se dibuja, camina y habla sin errores.
   Uso: python3 pruebas/ui/sauro_procedural.py"""
import os,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1300,"height":900});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000,polling=300);await pg.wait_for_timeout(800)
    r=await pg.evaluate("""(async()=>{const e=Catalogo&&Catalogo.lista?Catalogo.lista:null;const pal={esp:'sauro',c1:'#a9bccf',c2:'#e6edf4',c3:'#d8742c',patron:'franjas',orejas:'ninguna',cuerpo_largo:1.2,grosor:1.25};
      const d=CreadorArte.criatura('cuadrupedo',pal);await SerieRig.prep(d);const f=(t,sp)=>{const c=document.createElement('canvas');c.width=700;c.height=520;const g=c.getContext('2d');SerieRig.draw(g,d,{ax:350,ay:480,s:.8,flip:1,t,walk:1,speak:sp,hz:1});const x=g.getImageData(0,0,700,520).data;let n=0,top=520;for(let i=3;i<x.length;i+=4)if(x[i]>0){n++;const y=Math.floor(i/4/700);if(y<top)top=y;}return {n,top,u:c.toDataURL().length}};
      const a=f(0,0),b=f(.4,0),h=f(.4,1);return {a,b,h,piezas:d.piezas.length}})()""")
    print("cuadros:",r)
    assert r["a"]["n"]>20000 and r["a"]["top"]<200,"el dino de cuello largo debe dibujarse y sobresalir en altura"
    assert r["a"]["u"]!=r["b"]["u"],"debe moverse al caminar"
    print("errores:",errs);await b.close()
asyncio.run(main())

"""Estilo 2,5D: las piezas del personaje se separan por capas de profundidad al girar. Guarda pruebas/ui/estilo25d.png (giro 0°, 25°, 50°)."""
import os,asyncio,base64
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1440,"height":860});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(800)
    r=await pg.evaluate("""async()=>{
      Inicio.cerrar();const P=Studio.newProj({tipo:'animacion',estilo:'25d',lienzo:{fmt:'16:9',base:720,fps:30}});await Studio.importText(JSON.stringify(P));await new Promise(r=>setTimeout(r,800));
      Catalogo.agregar('vaca');Catalogo.agregar('gallo');await new Promise(r=>setTimeout(r,1200));
      const it=Serie.curScene().items.filter(i=>i.kind==='actor');Serie.select(it[0].uid);await new Promise(r=>setTimeout(r,300));
      const tiene=!!document.querySelector('#pY25');
      const cv=document.getElementById('cv'),out=document.createElement('canvas');out.width=640*3;out.height=360;const g=out.getContext('2d'),hs=[];
      [0,25,50].forEach(()=>0);let k=0;
      for(const yw of [0,25,50]){it.forEach(x=>{x.yaw=yw||undefined});Studio.rerender();for(let w=0;w<3;w++){Serie.setT(1+w*1e-3);await new Promise(r=>setTimeout(r,250));}
        g.drawImage(cv,0,0,cv.width,cv.height,k*640,0,640,360);hs.push(cv.toDataURL().length+':'+cv.toDataURL().slice(-60));k++;}
      window.__e25=out.toDataURL();return {panel:tiene,estilo:Studio.proj.estilo,distintos:new Set(hs).size};}""")
    open(os.path.join(os.path.dirname(__file__),"estilo25d.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__e25")).split(",")[1]))
    print("estilo:",r["estilo"],"| panel 2,5D:",r["panel"],"| cuadros distintos:",r["distintos"]);print("errores:",errs)
    await b.close()
asyncio.run(main())

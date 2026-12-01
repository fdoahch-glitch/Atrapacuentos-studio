"""✨ Más cuadros en el Dibujo cuadro a cuadro: un círculo se mueve 100 px entre 2 cuadros; el cuadro intermedio debe tener el círculo
   a medio camino (no un fundido de dos círculos), el programa lo marca como añadido, duplica la velocidad y se puede quitar.
   Uso: python3 pruebas/ui/mas_cuadros.py"""
import os,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1300,"height":900});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(5000)
    await pg.evaluate("Dibujo.abrir()");await pg.wait_for_selector("#dMas",timeout=20000)
    await pg.evaluate("""()=>{const D=Dibujo._D(),circ=(f,cx)=>{const g=f.layers[0].c.getContext('2d');g.fillStyle='#e22';g.beginPath();g.arc(cx,270,70,0,7);g.fill();g.fillStyle='#26a';g.fillRect(cx-20,250,40,40);};circ(D.frames[0],250);document.getElementById('dAdd').click();circ(Dibujo._D().frames[1],350);}""")
    await pg.click("#dMas");await pg.wait_for_function("Dibujo._D().frames.length===3",timeout=60000,polling=300)
    r=await pg.evaluate("""()=>{const D=Dibujo._D(),f=D.frames[1],d=f.layers[0].c.getContext('2d').getImageData(0,0,960,540).data;let x0=960,x1=0;for(let x=0;x<960;x++)if(d[(270*960+x)*4+3]>128){x0=Math.min(x0,x);x1=Math.max(x1,x);}
      return {n:D.frames.length,auto:D.frames.map(f=>!!f.auto),centro:(x0+x1)/2,ancho:x1-x0,fps:D.fps,quitar:getComputedStyle(document.getElementById('dMasQ')).display}}""")
    print("cuadros:",r["n"],"añadidos:",r["auto"],"| centro del círculo:",r["centro"],"ancho:",r["ancho"],"| velocidad:",r["fps"])
    print("círculo a medio camino y entero:",abs(r["centro"]-300)<12 and r["ancho"]>115 and r["ancho"]<165)
    print("marcado como añadido y velocidad duplicada:",r["auto"]==[False,True,False] and r["fps"]==16 and r["quitar"]!="none")
    await pg.click("#dMasQ");n=await pg.evaluate("Dibujo._D().frames.length");print("quitar los añadidos vuelve a 2 cuadros:",n==2)
    print("errores:",errs);await b.close()
asyncio.run(main())

"""Taller de piezas en 4 pasos: Imagen → Partes → Ajustar → Probar y guardar.
   Comprueba pasos bloqueados sin imagen, deshacer/rehacer, zoom, ajustar una pieza sin recortar de nuevo, modos de prueba y guardar.
   Con FOTOS=carpeta guarda una captura de cada paso. Uso: python3 pruebas/ui/taller_pasos.py"""
import os,asyncio,base64
from playwright.async_api import async_playwright
D=os.path.dirname(__file__);FOTOS=os.environ.get("FOTOS")
MK="""(()=>{const c=document.createElement('canvas');c.width=900;c.height=520;const g=c.getContext('2d');g.fillStyle='#6b8a3a';
 g.beginPath();g.moveTo(10,130);g.bezierCurveTo(20,60,120,40,180,60);g.bezierCurveTo(260,100,300,190,340,190);g.lineTo(600,230);g.lineTo(885,297);g.lineTo(560,365);g.bezierCurveTo(400,370,300,350,260,260);g.bezierCurveTo(200,160,100,150,10,130);g.fill();
 g.fillRect(330,340,70,130);g.fillRect(430,360,90,110);g.fillRect(280,470,280,40);g.fillRect(235,230,25,60);
 return c.toDataURL().split(',')[1];})()"""
async def foto(pg,n):
  if FOTOS:await pg.screenshot(path=os.path.join(FOTOS,n))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox"])
    pg=await b.new_page(viewport={"width":1440,"height":900});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(1500)
    img=os.environ.get("IMG")
    if not img:
      img=os.path.join(D,"taller_animal.png");open(img,"wb").write(base64.b64decode(await pg.evaluate(MK)))
    await pg.evaluate("""(async()=>{document.getElementById('inNuevo').click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.textContent.includes('Animación')).click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.dataset.estilo==='2d').click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.textContent.includes('Crear lienzo en blanco')).click();await new Promise(r=>setTimeout(r,1200));Taller.abrir();})()""")
    await pg.wait_for_timeout(400)
    print("sin imagen, pasos 2-4 bloqueados:",await pg.evaluate("[2,3,4].every(n=>document.querySelector(`[data-paso='${n}']`).disabled)"))
    async with pg.expect_file_chooser() as fc:
        await pg.click("#tImg")
    await (await fc.value).set_files(img);await pg.wait_for_timeout(1000)
    print("con imagen, paso 2 abierto y 3 bloqueado:",await pg.evaluate("!document.querySelector(\"[data-paso='2']\").disabled&&document.querySelector(\"[data-paso='3']\").disabled"))
    await foto(pg,"paso1.png")
    w0=await pg.evaluate("document.getElementById('tCv').width");await pg.click("#tZp");w1=await pg.evaluate("document.getElementById('tCv').width")
    await pg.click("#tZ1");w2=await pg.evaluate("document.getElementById('tCv').width")
    print("zoom agranda y vuelve:",w1>w0 and w2==w0)
    await pg.click("#tNext");await pg.wait_for_timeout(200)
    print("paso actual:",await pg.evaluate("Taller._T().paso"))
    await pg.click("#tAuto");await pg.wait_for_timeout(200);await pg.click("[data-deta]");await pg.wait_for_timeout(1500)
    await foto(pg,"paso2.png")
    nb=await pg.evaluate("Taller._T().sk.bones.length")
    await pg.click("#skList [data-x]");await pg.wait_for_timeout(300)
    nb2=await pg.evaluate("Taller._T().sk.bones.length");await pg.click("#tDes");await pg.wait_for_timeout(300)
    nb3=await pg.evaluate("Taller._T().sk.bones.length");await pg.click("#tReh");await pg.wait_for_timeout(300)
    nb4=await pg.evaluate("Taller._T().sk.bones.length");await pg.click("#tDes");await pg.wait_for_timeout(300)
    print("deshacer/rehacer hueso:",nb2==nb-1 and nb3==nb and nb4==nb-1)
    await pg.click("#skGo");await pg.wait_for_timeout(2500)
    print("tras crear piezas va al paso:",await pg.evaluate("Taller._T().paso"),"| piezas:",await pg.evaluate("Taller._T().polys.length"))
    await foto(pg,"paso3.png")
    # ajustar la primera pieza sin recortar de nuevo
    await pg.fill("#tList .tPz:nth-child(2) [data-n]","colita");await pg.press("#tList .tPz:nth-child(2) [data-n]","Enter");await pg.wait_for_timeout(200)
    await pg.select_option("#tList .tPz:nth-child(2) [data-o]","1");await pg.wait_for_timeout(200)
    await pg.click("#tList .tPz:nth-child(2) [data-g]");box=await pg.locator("#tCv").bounding_box()
    await pg.mouse.click(box["x"]+box["width"]*.5,box["y"]+box["height"]*.4);await pg.wait_for_timeout(300)
    p1=await pg.evaluate("(()=>{const p=Taller._T().polys[1];return [p.name,p.atras,Math.round(p.pv[0]/Taller._T().w*100)]})()")
    print("pieza ajustada (nombre, detrás, giro %):",p1)
    await pg.click("#tDes");await pg.wait_for_timeout(200)
    print("deshacer el giro:",await pg.evaluate("Math.round(Taller._T().polys[1].pv[0]/Taller._T().w*100)")!=p1[2])
    await pg.click("[data-paso='4']");await pg.wait_for_timeout(300)
    modos=[]
    for bt in ["#tJump","#tIdle","#tTalk","#tWalk"]:
      await pg.click(bt);await pg.wait_for_timeout(150);modos.append(await pg.evaluate("Taller._T().pvMode"))
    print("modos de prueba:",modos)
    await pg.fill("#tVel","1.5");await pg.dispatch_event("#tVel","input")
    await pg.click("#tJump");await pg.wait_for_timeout(600);await foto(pg,"paso4.png");await pg.click("#tWalk")
    await pg.fill("#tNom","Animal");await pg.click("#tSave");await pg.wait_for_timeout(1000)
    print("guardado:",await pg.evaluate("Studio.serie.proj().actores.map(a=>a.n)"))
    print("errores:",errs);await b.close()
asyncio.run(main())

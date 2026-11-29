# Biblioteca 3D: secciones con miniaturas, agregar un dinosaurio, motor GPU automático y animación que se mueve.
import asyncio, os
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg=await b.new_page(viewport={"width":1440,"height":860}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html"); await pg.wait_for_function("window.__serieReady",timeout=60000); await pg.wait_for_timeout(1500)
    await pg.click("#inNuevo"); await pg.click("#tAn"); await pg.click("[data-estilo='3d']"); await pg.click("text=Crear lienzo en blanco"); await pg.wait_for_timeout(1500)
    print("estilo guardado:", await pg.evaluate("Serie.proj.estilo"))
    await pg.wait_for_timeout(1500)
    sec=await pg.evaluate("[...document.querySelectorAll('.sec')].map(s=>s.textContent).filter(t=>/3D/.test(t))")
    print("secciones 3D:", sec)
    n=await pg.evaluate("[...document.querySelectorAll('#libBody img[src*=\"miniaturas3d\"], img[src*=\"miniaturas3d\"]')].filter(i=>i.complete&&i.naturalWidth>50).length")
    print("miniaturas 3D cargadas:", n)
    await pg.click(".tile:has(img[src*='m3d_trex'])"); await pg.wait_for_function("GPUEsc.activo",timeout=60000); await pg.wait_for_timeout(5000)
    it=await pg.evaluate("(()=>{const i=Serie.curItem();return {k:i.kind,ry:i.ry,pref:i.animPref,mod:Serie.proj.modelos[i.ref].n}})()")
    print("agregado:", it, "| motor GPU encendido solo:", await pg.evaluate("GPUEsc.activo"))
    f="""async t=>{const cv=document.getElementById('cv');Serie.setT(t);await new Promise(r=>setTimeout(r,600));Serie.setT(t);await new Promise(r=>setTimeout(r,600));return cv.toDataURL();}"""
    a=await pg.evaluate(f,0.0); c=await pg.evaluate(f,0.45)
    print("la animación de caminar se mueve:", a!=c)
    print("animaciones del modelo:", await pg.evaluate("Serie.proj.modelos[Serie.curItem().ref].anims.map(n=>n.split('|').pop()).join(',')"))
    print("errores:", [e for e in errs if "404" not in e]); await b.close()
asyncio.run(main())

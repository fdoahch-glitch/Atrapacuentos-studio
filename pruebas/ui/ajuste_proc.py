"""Opción B: de una imagen (con su esqueleto) a un personaje procedural con sus proporciones y colores.
   Uso: python3 pruebas/ui/ajuste_proc.py"""
import os,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1400,"height":900});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000,polling=300)
    await pg.wait_for_timeout(800);await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(800)
    await pg.evaluate("Mesh2DUI.abrir()");await pg.wait_for_selector("#m2dFile",state="attached")
    await pg.select_option("#m2dPos","cuadrupedo");await pg.set_input_files("#m2dFile",__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)),"ata_perfil.png"))
    await pg.wait_for_function("window.__mesh2d&&window.__mesh2d.juntas",timeout=20000)
    await pg.click("#m2dProc");await pg.wait_for_timeout(1500)
    r=await pg.evaluate("window.__ajusteProc")
    print("ajuste:",r)
    assert r and r["tipo"]=="cuadrupedo" and r["pal"].get("esp")=="sauro","debe reconocer el cuello largo"
    print("especie:",r["pal"]["esp"],"| colores:",r["pal"].get("c1"),r["pal"].get("c2"),r["pal"].get("c3"),"| patrón:",r["pal"].get("patron"))
    n=await pg.evaluate("Serie.curScene().items.filter(i=>i.kind==='actor').length");print("actores en la escena:",n);assert n==1
    await pg.screenshot(path=__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)),"ajuste_proc.png"))
    print("errores:",errs);await b.close()
asyncio.run(main())

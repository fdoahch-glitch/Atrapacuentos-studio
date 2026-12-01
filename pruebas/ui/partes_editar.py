"""Editar partes: en el Creador (Cuadrúpedo/Bípedo) reemplazar una pieza por una imagen del usuario y descargar la plantilla.
   Uso: python3 pruebas/ui/partes_editar.py"""
import os,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1400,"height":900},accept_downloads=True);errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000,polling=300)
    await pg.wait_for_timeout(800);await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(800)
    await pg.evaluate("Creador.abrir()");await pg.click("#crTipos button:has-text('Bípedo')");await pg.wait_for_selector("#crTabs button");await pg.wait_for_timeout(1200)
    await pg.click("#crTabs button:has-text('Partes')");await pg.wait_for_timeout(300)
    n=await pg.locator("#crCtl .crRow").count();print("partes listadas:",n);assert n>=5,"debe listar las piezas"
    async with pg.expect_download() as d:
        await pg.click("text=Descargar plantilla de partes")
    print("plantilla:",(await d.value).suggested_filename)
    antes=await pg.evaluate("Creador._estado().def.piezas.map(p=>p.n+':'+p.w+'x'+p.h).join('|')")
    async with pg.expect_file_chooser() as fc:
        await pg.locator("#crCtl .crRow button:has-text('Reemplazar')").first.click()
    await (await fc.value).set_files(__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)),"ata_perfil.png"));await pg.wait_for_timeout(1500)
    r=await pg.evaluate("(()=>{const E=Creador._estado();const rem=Object.keys(E.P.reemplazos||{});const p=E.def.piezas.find(x=>x.n===rem[0]);return {rem,img:typeof p.img,listo:E.listo,ok:E.def._ok}})()")
    print("reemplazada:",r);assert r["rem"] and r["img"]=="string" and r["ok"],"la pieza debe quedar con la imagen del usuario"
    await pg.click("#crTabs button:has-text('Partes')");await pg.wait_for_timeout(300)
    await pg.locator("#crCtl .crRow button:has-text('↺')").first.click();await pg.wait_for_timeout(1000)
    r2=await pg.evaluate("Object.keys(Creador._estado().P.reemplazos||{}).length");print("restaurada, reemplazos:",r2);assert r2==0
    await pg.screenshot(path="pruebas/ui/partes_editar.png")
    print("errores:",errs);await b.close()
asyncio.run(main())

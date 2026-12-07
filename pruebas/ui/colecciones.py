"""Categorías de personajes: Genéricos + «Huellas serie» (con el Arackar de dibujos en «Por poses»), crear categoría; un solo Arackar y se pone en la escena.
   Uso: python3 pruebas/ui/colecciones.py"""
import os,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1440,"height":860});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    pg.on("dialog",lambda d:asyncio.ensure_future(d.accept("Chitabú")))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000,polling=300);await pg.wait_for_timeout(800);await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(1200)
    chips=await pg.eval_on_selector_all("#libBody .chips .chip","e=>e.map(x=>x.textContent)");print("chips:",chips)
    assert "Genéricos" in chips and "📁 Huellas serie" in chips
    await pg.click("#libBody .chip:has-text('Huellas serie')");await pg.wait_for_timeout(1500)
    nm=await pg.eval_on_selector_all("#libBody .tile .nm","e=>e.map(x=>x.textContent)");print("en Huellas:",nm);assert [x for x in nm if "aracar" in x.lower() or "arackar" in x.lower()]==["Arackar"]
    assert await pg.locator("#libBody .tile:has-text('Arackar') .tPoses").count()==1
    await pg.screenshot(path="/tmp/tal/col_huellas.png")
    await pg.click("#libBody .chip:has-text('Genéricos')");await pg.wait_for_timeout(2500)
    nm=await pg.eval_on_selector_all("#libBody .tile .nm","e=>e.map(x=>x.textContent)")
    ar=[x for x in nm if "aracar" in x.lower() or "arackar" in x.lower()];print("Arackar en la biblioteca:",len(ar),ar)
    n0=await pg.evaluate("Serie.curScene().items.length")
    await pg.click("#libBody .tile:has-text('Arackar')");await pg.wait_for_timeout(1200)
    n1=await pg.evaluate("Serie.curScene().items.length");print("items en escena:",n0,"->",n1);assert n1==n0+1
    print("agregado:",await pg.evaluate("Serie.curScene().items.at(-1).kind"))
    await pg.click("#libBody .chip:has-text('Categoría')");await pg.wait_for_timeout(600)
    chips=await pg.eval_on_selector_all("#libBody .chips .chip","e=>e.map(x=>x.textContent)");print("chips:",chips);assert "📁 Chitabú" in chips
    await pg.click("#libBody .chip:has-text('Genéricos')");await pg.wait_for_timeout(2500)
    await pg.screenshot(path="/tmp/tal/col_gen.png")
    print("errores:",errs);await b.close()
asyncio.run(main())

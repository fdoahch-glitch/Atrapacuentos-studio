"""Creación de personajes: la puerta única (crear / editar con buscador / imagen / fondo).
   Uso: python3 pruebas/ui/hub_personajes.py"""
import os,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1400,"height":900});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000,polling=300)
    await pg.wait_for_timeout(800);await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(800)
    nombres=await pg.evaluate("[...document.querySelectorAll('#rail .rb')].map(b=>b.textContent.trim())");print("barra:",nombres)
    assert any("Creación de personajes" in n for n in nombres) and not any(n.endswith("Taller") for n in nombres),"el botón ya no debe decir Taller"
    await pg.evaluate("[...document.querySelectorAll('#rail .rb')].find(b=>b.textContent.includes('Creación')).click()");await pg.wait_for_timeout(300)
    await pg.wait_for_selector("#hubDlg .hub-c")
    t=await pg.evaluate("[...document.querySelectorAll('#hubDlg .hub-c b')].map(b=>b.textContent)");print("inicio:",t)
    assert t==["Crear un personaje nuevo","Editar un personaje","Editar una imagen","Editar un fondo"]
    # editar con buscador
    await pg.click("#hubDlg .hub-c:has-text('Editar un personaje')");await pg.fill(".hub-q","burro");await pg.wait_for_timeout(500)
    r=await pg.evaluate("[...document.querySelectorAll('#hubDlg .hub-r b')].map(b=>b.textContent)");print("buscar burro:",r)
    todo=await pg.evaluate("Catalogo.LISTA.map(c=>c.n)");print("hay burro en catálogo:", "Burro" in todo)
    q="Vaca" if not r else r[0];await pg.fill(".hub-q",q if r else "vaca");await pg.wait_for_timeout(500)
    await pg.click("#hubDlg .hub-r button");await pg.wait_for_selector("#crDlg",timeout=8000);print("el editor se abre desde el buscador")
    await pg.evaluate("document.getElementById('crDlg').remove()")
    # crear → procedural → cuello largo → editor
    await pg.evaluate("HubPersonajes.abrir()");await pg.click("#hubDlg .hub-c:has-text('Crear un personaje nuevo')");await pg.click("#hubDlg .hub-c:has-text('Personaje procedural')")
    await pg.click("#hubDlg .hub-c:has-text('Cuadrúpedo')");await pg.click("#hubDlg .hE button:has-text('Cuello largo')");await pg.click("#hubDlg .hC button:has-text('Caballo')");await pg.click("#hubDlg .hGo")
    await pg.wait_for_selector("#crDlg",timeout=8000);await pg.wait_for_timeout(800)
    P=await pg.evaluate("Creador._estado().P");print("pal:",{k:P.get(k) if hasattr(P,'get') else P[k] for k in ['esp','parte_cabeza']})
    assert P["esp"]=="sauro" and P["parte_cabeza"]=="caballo"
    await pg.screenshot(path=os.path.join(os.path.dirname(os.path.abspath(__file__)),"hub_personajes.png"))
    print("errores:",errs);await b.close()
asyncio.run(main())

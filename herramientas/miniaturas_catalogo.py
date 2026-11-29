"""Genera las miniaturas del catálogo por código (web/assets/miniaturas_cat/<id>.webp).
Así el programa no dibuja 50 personajes al abrirse. Vuelve a correrlo cada vez que cambies catalogo.js o creador_arte.js.
Uso (con el programa servido en http://localhost:8765):  python herramientas/miniaturas_catalogo.py"""
import asyncio, base64, os
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width": 1440, "height": 860}); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
        await pg.goto("http://localhost:8765/index.html"); await pg.wait_for_function("window.__serieReady", timeout=60000); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""async()=>{const out=[];for(const c of Catalogo.LISTA){const m=await Creador.miniatura({tipo:c.tipo,ref:'cr:'+c.tipo,pal:c.pal});out.push([c.id,m.toDataURL('image/webp',.85).split(',')[1]]);}return out;}""")
        os.makedirs("web/assets/miniaturas_cat", exist_ok=True)
        for id_, d in r: open(f"web/assets/miniaturas_cat/{id_}.webp", "wb").write(base64.b64decode(d))
        print(len(r), "miniaturas | errores:", errs); await b.close()
asyncio.run(main())

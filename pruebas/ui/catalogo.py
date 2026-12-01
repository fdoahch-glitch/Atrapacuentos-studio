# Catálogo por código: secciones en la biblioteca, todos se arman con boca y patas con rodilla, y se agrega uno al cuadro.
import asyncio, os
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox"])
    pg=await b.new_page(viewport={"width":1440,"height":860}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html"); await pg.wait_for_function("window.__serieReady",timeout=60000); await pg.wait_for_timeout(1200)
    await pg.click("#inNuevo"); await pg.click("#tAn"); await pg.click("[data-estilo='2d']"); await pg.click("text=Crear lienzo en blanco"); await pg.wait_for_timeout(2500)
    r=await pg.evaluate("""async()=>{const L=Catalogo.LISTA;let bocas=0,ojos=0,rodillas=0,mal=[];
      for(const c of L){const d=CreadorArte.criatura(c.tipo,c.pal);const n=d.piezas.map(p=>p.rol);if((n.includes('boca')&&d.piezas.some(p=>p.alts&&p.alts.v1))||n.includes('mandibula'))bocas++;else mal.push(c.id+':boca');
        if(n.includes('ojo'))ojos++;else mal.push(c.id+':ojo');if(c.tipo==='serpiente'||d.piezas.some(p=>p.m&&p.m.ik))rodillas++;else mal.push(c.id+':ik');}
      return {n:L.length,bocas,ojos,rodillas,mal,cats:[...document.querySelectorAll('.sec')].map(s=>s.textContent).filter(t=>/con boca/.test(t)).length};}""")
    print("catálogo:", r["n"], "personajes | con boca de visemas:", r["bocas"], "| con ojos:", r["ojos"], "| con patas articuladas (o serpiente):", r["rodillas"], "| fallas:", r["mal"])
    print("secciones en la biblioteca:", r["cats"])
    await pg.click("#lib .tile:has-text('Vaca') >> nth=0") if await pg.locator("#lib .tile:has-text('Vaca')").count() else await pg.click("text=Vaca >> nth=0")
    await pg.wait_for_timeout(1200)
    it=await pg.evaluate("(()=>{const i=Serie.curItem();return {k:i.kind,ref:i.ref,s:i.s,n:i.ficha.nombre}})()")
    print("agregado:", it)
    print("errores:", errs); await b.close()
asyncio.run(main())

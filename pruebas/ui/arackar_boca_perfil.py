"""Arackar de perfil: al caminar y hablar usa los 4 dibujos con la boca abierta (po08..po11) y al callar vuelve a los cerrados (p08..p11).
   Uso: python3 pruebas/ui/arackar_boca_perfil.py"""
import os,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1300,"height":900});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000,polling=300)
    await pg.wait_for_timeout(800);await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(600)
    await pg.click("#libBody .tile:has-text('Arackar')");await pg.wait_for_timeout(1500)
    q="""(()=>{const i=Serie.curItem();i.vista='perfil';const f=(lv)=>[0,.2,.4,.6].map(t=>ActorPoses.elegir(i,1,lv,t,false).id);return {abre:f(.8),cierra:f(0)}})()"""
    for _ in range(6):await pg.evaluate(q);await pg.wait_for_timeout(500)   # cada pasada pide cargar el siguiente dibujo
    r=await pg.evaluate(q);print("hablando y caminando:",r["abre"]);print("callado y caminando:",r["cierra"])
    print("abre con los 4 dibujos abiertos:",sorted(set(r["abre"]))==["po08","po09","po10","po11"])
    print("cierra con los 4 cerrados:",sorted(set(r["cierra"]))==["p08","p09","p10","p11"])
    ok=await pg.evaluate("""(async()=>{const o=[];for(const n of ['po08','po09','po10','po11'])o.push((await fetch('assets/arackar/w/'+n+'.webp')).ok);return o})()""");print("los 4 archivos existen:",all(ok))
    print("errores:",errs);await b.close()
asyncio.run(main())

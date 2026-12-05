"""Herramientas de imagen del personaje 2D con malla: quitar fondo, reconocer partes, borrar una pata, copiar la otra detrás.
   Uso: python3 pruebas/ui/mesh2d_herr.py"""
import os,asyncio
from playwright.async_api import async_playwright
AQUI=os.path.dirname(os.path.abspath(__file__))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1400,"height":900});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000,polling=300)
    await pg.wait_for_timeout(800);await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(800)
    await pg.evaluate("Mesh2DUI.abrir()");await pg.wait_for_selector("#m2dFile",state="attached")
    await pg.set_input_files("#m2dFile",os.path.join(AQUI,"gonkoken_fondo.png"))
    await pg.wait_for_function("window.__mesh2d&&window.__mesh2d.juntas",timeout=30000);await pg.wait_for_timeout(500)
    # 1) quitar fondo: las esquinas quedan transparentes y la figura se conserva
    await pg.click("#hFondo");await pg.wait_for_timeout(1500)
    r=await pg.evaluate("""()=>{const c=__mesh2d.img,d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>128)n++;
      return {esq:d[3]+d[(c.width-1)*4+3],fig:n/(c.width*c.height)}}""");print("fondo:",r)
    assert r["esq"]==0 and .12<r["fig"]<.6,"el fondo debe quedar transparente y la figura intacta"
    # 2) reconocer partes
    await pg.click("#hReco");await pg.wait_for_timeout(600)
    n=await pg.evaluate("new Set(Array.from(__m2dHerr.etq.lab).filter(x=>x)).size");print("partes:",n);assert n>=6
    # 3) elegir una pata con la herramienta Parte, borrarla, copiar otra y colocarla detrás
    await pg.click("#hTP")
    async def clic_parte(clave):
      pos=await pg.evaluate("""cl=>{const H=__m2dHerr,S=__mesh2d,w=S.img.width,k=H.etq.claves.indexOf(cl)+1,v=S.vista(),cv=document.getElementById('m2dCv'),r=cv.getBoundingClientRect();
        let sx=0,sy=0,c=0;for(let p=0;p<H.etq.lab.length;p++)if(H.etq.lab[p]===k){sx+=p%w;sy+=(p/w|0);c++;}
        let bx=sx/c,by=sy/c,mejor=1e9,bp=0;for(let p=0;p<H.etq.lab.length;p++)if(H.etq.lab[p]===k){const d=Math.hypot(p%w-bx,(p/w|0)-by);if(d<mejor){mejor=d;bp=p;}}
        return [r.left+((bp%w)*v.s+v.ox)*r.width/cv.width,r.top+((bp/w|0)*v.s+v.oy)*r.height/cv.height,c]}""",clave)
      await pg.mouse.click(pos[0],pos[1]);await pg.wait_for_timeout(300);return pos[2]
    await clic_parte("dl");sel1=await pg.evaluate("__m2dHerr.selG");print("elegida:",sel1);assert sel1=="dl"
    antes=await pg.evaluate("__mesh2d.juntas.find(j=>j.id==='dl_pie').x")
    await pg.click("#hDel");await pg.wait_for_timeout(600)
    vivos=await pg.evaluate("(()=>{const c=__mesh2d.img,d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>128)n++;return n})()")
    await clic_parte("dc");await pg.click("#hCop");await pg.wait_for_timeout(400)
    assert await pg.evaluate("!!__m2dHerr.flot"),"debe aparecer la copia flotante"
    await pg.screenshot(path=os.path.join(AQUI,"mesh2d_herr_flotante.png"))
    await pg.click("#hOk");await pg.wait_for_timeout(800)
    nuevos=await pg.evaluate("(()=>{const c=__mesh2d.img,d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>128)n++;return n})()")
    despues=await pg.evaluate("__mesh2d.juntas.find(j=>j.id==='dl_pie').x")
    print("píxeles tras borrar/colocar:",vivos,nuevos,"| hueso dl_pie:",round(antes),"→",round(despues))
    assert nuevos>vivos*1.01,"la copia debe sumar píxeles al personaje"
    assert abs(despues-antes)>3,"los huesos de la pata borrada deben moverse a la copia"
    # 4) deshacer vuelve atrás
    await pg.click("#hUndo");await pg.wait_for_timeout(500)
    v2=await pg.evaluate("(()=>{const c=__mesh2d.img,d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>128)n++;return n})()");assert v2<nuevos
    # 5) el modelo con malla se genera con la imagen editada
    await pg.click("#hUndo");await pg.click("#m2dGen");await pg.wait_for_timeout(1200)
    print("malla:",await pg.evaluate("__mesh2d.malla&&__mesh2d.malla.nv"))
    print("errores:",errs);assert not errs;await b.close()
asyncio.run(main())

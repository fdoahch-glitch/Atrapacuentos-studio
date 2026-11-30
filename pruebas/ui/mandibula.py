"""Boca por mandíbula (perfil sin dibujo abierto), editor de mandíbula, giro animado y sombra. Uso: python3 pruebas/ui/mandibula.py"""
import os,asyncio,io
from playwright.async_api import async_playwright
from PIL import Image,ImageChops
D=os.path.dirname(__file__)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1400,"height":860});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(800)
    await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(600)
    await pg.click("#libBody .tile:has-text('Arackar')");await pg.wait_for_timeout(1500)
    await pg.evaluate("(()=>{const i=Serie.curItem();i.vista='perfil';Serie.select&&0;})()");
    e=await pg.evaluate("(()=>{const i=Serie.curItem();const a=ActorPoses.elegir(i,0,0,0,false),b=ActorPoses.elegir(i,0,.8,0,false);return [a.id,a.jaw,b.id,b.jaw]})()")
    print("perfil cerrado/hablando (id,mandíbula):",e,e[1]==0 and e[3]>.5)
    async def foto(v):
      await pg.evaluate(f"(()=>{{const i=Serie.curItem();i.bocaAbre={v};}})()");await pg.evaluate("Serie.setT(Serie.getT())");await pg.wait_for_timeout(500)
      return Image.open(io.BytesIO(await pg.screenshot())).convert("RGB")
    a=await foto(0);c=await foto(.9)
    d=ImageChops.difference(a,c).getbbox();print("la boca cambia píxeles:",d is not None,d)
    if d:
      m=40;box=(max(0,d[0]-m),max(0,d[1]-m),d[2]+m,d[3]+m);w=Image.new("RGB",((box[2]-box[0])*2,box[3]-box[1]));w.paste(a.crop(box),(0,0));w.paste(c.crop(box),(box[2]-box[0],0));w=w.resize((w.width*2,w.height*2));w.save(os.path.join(D,"mandibula.png"))
    # giro animado: vuelta recorre vistas distintas
    v=await pg.evaluate("(()=>{const i=Serie.curItem();i.vista='';i.vuelta=8;const s=new Set();for(let t=0;t<8;t+=1)s.add(ActorPoses.elegir(i,0,0,t,false).vista+ActorPoses.elegir(i,0,0,t,false).flip);return s.size})()");print("dar la vuelta: vistas distintas",v,v>=6)
    # editor: abre, marca bisagra y 3 puntos, guarda
    await pg.evaluate("(()=>{const i=Serie.curItem();i.vuelta=0;i.vista='perfil';Serie.renderProps()})()");await pg.wait_for_timeout(300)
    await pg.click("#apM");await pg.wait_for_selector("#mdC",timeout=5000);await pg.wait_for_timeout(600)
    box=await pg.locator("#mdC").bounding_box()
    for fx,fy in [(.13,.21),(.02,.27),(.09,.30),(.15,.25)]:await pg.mouse.click(box["x"]+box["width"]*fx,box["y"]+box["height"]*fy)
    await pg.click("#mdG");t=await pg.inner_text("#mdT");print("editor guarda:","Guardado" in t,t)
    n=await pg.evaluate("Object.keys(Serie.curItem().mand||{}).length");print("poses marcadas en el personaje:",n)
    await pg.click("#mdX");print("errores:",errs);await b.close()
asyncio.run(main())

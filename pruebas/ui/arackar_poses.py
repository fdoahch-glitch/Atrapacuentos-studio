"""Arackar por poses: se agrega desde la biblioteca, «Girar» recorre las 8 vistas sin deformar, camina de perfil y de frente,
   y la boca se abre con el doblaje (dubLv). Guarda arackar_poses.png con las vistas. Uso: python3 pruebas/ui/arackar_poses.py"""
import os,asyncio,json
from playwright.async_api import async_playwright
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
    it=await pg.evaluate("(()=>{const i=Serie.curItem();return i?i.kind+'|'+i.ref:null})()");print("agregado:",it)
    vistas=[];sheet=[]
    for k in range(8):
      v=await pg.evaluate("(()=>{const i=Serie.curItem();const e=ActorPoses.elegir(i,0,0,0,false);return e.vista+(e.flip?'*':'')+':'+e.id})()");vistas.append(v)
      await pg.wait_for_timeout(500)
      await pg.screenshot(path=f"/tmp/ap_{k}.png",clip={"x":300,"y":90,"width":720,"height":560})
      await pg.click("#apDe");await pg.wait_for_timeout(250)
    print("vistas al girar a la derecha:",vistas)
    print("8 vistas distintas o espejo:",len(set(vistas))==8)
    await pg.click("#apDe");await pg.click("#apIz");await pg.click("#apIz")
    g=await pg.evaluate("Serie.curItem().giro");print("girar izquierda retrocede:",g==7)
    r=await pg.evaluate("""(()=>{const i=Serie.curItem();i.vista='perfil';const q=(wk,lv,t)=>ActorPoses.elegir(i,wk,lv,t,false).id;
      return {cam:[0,.2,.4,.6].map(t=>q(1,0,t)),quieto:q(0,0,0),habla:q(0,.8,0)}})()""")
    print("camina de perfil usa 4 pasos:",len(set(r["cam"]))>=3,r["cam"])
    r2=await pg.evaluate("""(()=>{const i=Serie.curItem();i.vista='frente';const q=(wk,lv)=>ActorPoses.elegir(i,wk,lv,0,false).id;return [q(0,0),q(0,.8),q(1,0)]})()""")
    print("de frente: cerrada, abierta, corre:",r2,r2[0]!=r2[1])
    r3=await pg.evaluate("""(()=>{const i=Serie.curItem();i.vista='cabeza_frente';const q=lv=>ActorPoses.elegir(i,0,lv,0,false).id;return [q(0),q(.2),q(.8)]})()""")
    print("cabeza de frente cerrada/media/abierta:",r3,len(set(r3))==3)
    await pg.evaluate("(()=>{const i=Serie.curItem();i.vista='frente';i.dubLv=.9;})()");await pg.wait_for_timeout(300)
    print("errores:",errs)
    # hoja de contacto
    from PIL import Image
    ims=[Image.open(f"/tmp/ap_{k}.png").resize((360,280)) for k in range(8)]
    S=Image.new("RGB",(1440,560));
    for k,im in enumerate(ims):S.paste(im,((k%4)*360,(k//4)*280))
    S.save(os.path.join(D,"arackar_poses.png"))
    await b.close()
asyncio.run(main())

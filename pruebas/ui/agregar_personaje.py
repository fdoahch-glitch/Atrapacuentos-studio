"""Agregar personaje (modo A): sube imágenes sintéticas (cuadrúpedo naranja, bípedo verde, serpiente amarilla) y revisa
   esqueleto sugerido, especie, colores y que el Creador se abra con esa plantilla. Uso: python3 pruebas/ui/agregar_personaje.py"""
import os,asyncio,json
from PIL import Image,ImageDraw
from playwright.async_api import async_playwright
D=os.path.dirname(__file__);T="/tmp/ap_test";os.makedirs(T,exist_ok=True)
def cuad(p):
  im=Image.new("RGBA",(400,300),(0,0,0,0));g=ImageDraw.Draw(im);c=(224,138,42,255)
  g.ellipse((80,80,300,200),fill=c)
  for x in(95,140,230,275):g.rectangle((x,190,x+24,285),fill=c)
  g.ellipse((280,50,370,130),fill=c);g.ellipse((100,100,200,150),fill=(251,240,220,255));im.save(p)
def bip(p):
  im=Image.new("RGBA",(300,360),(0,0,0,0));g=ImageDraw.Draw(im);c=(90,122,58,255)
  g.ellipse((80,110,230,250),fill=c);g.ellipse((170,40,270,120),fill=c);g.polygon([(90,170),(10,230),(90,220)],fill=c)
  g.rectangle((110,240,140,345),fill=c);g.rectangle((170,240,200,345),fill=c);im.save(p)
def snk(p):
  im=Image.new("RGB",(500,140),(240,240,240));g=ImageDraw.Draw(im);g.rounded_rectangle((20,55,470,95),20,fill=(201,162,74));g.ellipse((440,45,495,100),fill=(201,162,74));im.save(p)
async def main():
  cuad(T+"/cuad.png");bip(T+"/bip.png");snk(T+"/snk.png")
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1400,"height":860});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(800)
    await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(600)
    res={}
    for nom in("cuad","bip","snk"):
      await pg.click("#libBody .tile.add:has-text('Crear personaje') >> nth=0");await pg.wait_for_timeout(300)
      await pg.click("#crAgregar")
      await pg.set_input_files("#apFile",T+"/%s.png"%nom);await pg.wait_for_selector("#apTipo",timeout=10000)
      r=await pg.evaluate("({tipo:apTipo.value,esp:apEsp.value,c1:apC1.value})")
      if nom=="cuad":await pg.screenshot(path=D+"/agregar_personaje.png")
      await pg.click("#apOk")
      if nom!="snk" or True:
        await pg.wait_for_function("Creador._estado()&&Creador._estado().listo",timeout=30000)
        r["editor"]=await pg.evaluate("({tipo:Creador._estado().tipo,c1:Creador._estado().P.c1,esp:Creador._estado().P.esp||null})")
        await pg.click("#crX");await pg.wait_for_timeout(200)
      res[nom]=r
    print(json.dumps(res,ensure_ascii=False))
    print("cuadrúpedo detectado:",res["cuad"]["tipo"]=="cuadrupedo","| bípedo detectado:",res["bip"]["tipo"]=="bipedo","| serpiente detectada:",res["snk"]["tipo"]=="serpiente")
    print("editor abre con tipo y color:",all(v["editor"]["tipo"]==v["tipo"] and v["editor"]["c1"]==v["c1"] for v in res.values()))
    print("errores:",errs)
    await b.close()
asyncio.run(main())

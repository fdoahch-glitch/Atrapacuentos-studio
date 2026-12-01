"""Recorte fino (BiRefNet) y Borrar objeto (LaMa) con MODELOS DE JUGUETE (mismas entradas y salidas, resultado simple):
   comprueba la tubería (preparar, correr, pegar el resultado, ventana de pincel). No prueba la calidad de los modelos reales.
   Uso: python3 pruebas/ui/ia_modelos.py"""
import os,asyncio,io
import numpy as np,onnx
from onnx import helper as H,TensorProto as TP
from playwright.async_api import async_playwright
def toy_biref():
  m=H.make_graph([H.make_node("ReduceMean",["input_image"],["mm"],axes=[1],keepdims=1),H.make_node("Mul",["mm","k"],["output_image"])],"b",
    [H.make_tensor_value_info("input_image",TP.FLOAT,[1,3,1024,1024])],[H.make_tensor_value_info("output_image",TP.FLOAT,[1,1,1024,1024])],
    [H.make_tensor("k",TP.FLOAT,[1],[8.0])])
  return H.make_model(m,opset_imports=[H.make_opsetid("",13)],ir_version=8)
def toy_lama():
  m=H.make_graph([H.make_node("Sub",["uno","mask"],["inv"]),H.make_node("Mul",["image","inv"],["a"]),H.make_node("Mul",["mask","medio"],["b"]),H.make_node("Add",["a","b"],["c"]),H.make_node("Mul",["c","k255"],["output"])],"l",
    [H.make_tensor_value_info("image",TP.FLOAT,[1,3,512,512]),H.make_tensor_value_info("mask",TP.FLOAT,[1,1,512,512])],[H.make_tensor_value_info("output",TP.FLOAT,[1,3,512,512])],
    [H.make_tensor("uno",TP.FLOAT,[1],[1.0]),H.make_tensor("medio",TP.FLOAT,[1],[0.5]),H.make_tensor("k255",TP.FLOAT,[1],[255.0])])
  return H.make_model(m,opset_imports=[H.make_opsetid("",13)],ir_version=8)
MODELOS={"birefnet/onnx/model.onnx":toy_biref().SerializeToString(),"lama/lama_fp32.onnx":toy_lama().SerializeToString()}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1200,"height":900});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    async def modelo(route):
      k=route.request.url.split("/vendor/ia/modelos/")[1]
      await route.fulfill(status=200,body=MODELOS[k],headers={"content-type":"application/octet-stream"}) if k in MODELOS else await route.fulfill(status=404)
    await pg.route("**/vendor/ia/modelos/**",modelo)
    await pg.add_init_script("try{localStorage.atr_tutorial=1;localStorage.atr_birefnet='1'}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady&&window.IAM",timeout=60000)
    r=await pg.evaluate("""async()=>{const c=document.createElement('canvas');c.width=200;c.height=100;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,200,100);g.fillStyle='#fff';g.fillRect(100,0,100,100);
      const o={listo:await IAM.listo('birefnet')};const res=await IA.quitarFondo(c,()=>{});const d=res.getContext('2d');o.tam=[res.width,res.height];o.izq=d.getImageData(20,50,1,1).data[3];o.der=d.getImageData(180,50,1,1).data[3];
      const im=document.createElement('canvas');im.width=300;im.height=300;const ig=im.getContext('2d');ig.fillStyle='#e22';ig.fillRect(0,0,300,300);
      const mk=document.createElement('canvas');mk.width=300;mk.height=300;const mg=mk.getContext('2d');mg.fillStyle='#fff';mg.fillRect(100,100,100,100);
      const r2=await IAM.borrarObjeto(im,mk,()=>{});const q=r2.getContext('2d');o.lama_tam=[r2.width,r2.height];o.lama_dentro=Array.from(q.getImageData(150,150,1,1).data);o.lama_fuera=Array.from(q.getImageData(20,20,1,1).data);return o}""")
    print("paquete detectado:",r["listo"]);print("recorte fino: tamaño",r["tam"],"izquierda transparente:",r["izq"]<20,"derecha opaca:",r["der"]>235)
    print("LaMa: tamaño",r["lama_tam"],"dentro de la máscara rellenado:",abs(r["lama_dentro"][0]-128)<8 and abs(r["lama_dentro"][1]-128)<8,"fuera intacto:",r["lama_fuera"][:3]==[238,34,34])
    # ventana de pincel
    png=io.BytesIO();from PIL import Image;Image.new("RGB",(400,300),(30,160,60)).save(png,"PNG");open("/tmp/verde.png","wb").write(png.getvalue())
    await pg.evaluate("IAM.abrirBorrar()");await pg.set_input_files(".ia-modal .bI","/tmp/verde.png");await pg.wait_for_selector(".ia-modal .bC",state="visible")
    bb=await pg.locator(".ia-modal .bC").bounding_box();await pg.mouse.move(bb["x"]+100,bb["y"]+100);await pg.mouse.down();await pg.mouse.move(bb["x"]+200,bb["y"]+150,steps=6);await pg.mouse.up()
    await pg.click(".ia-modal .bB");await pg.wait_for_selector(".ia-modal .bG",timeout=60000);print("ventana: borró y ofrece guardar:",True)
    await pg.screenshot(path=os.path.join(os.path.dirname(__file__),"ia_modelos.png"))
    print("errores:",errs);await b.close()
asyncio.run(main())

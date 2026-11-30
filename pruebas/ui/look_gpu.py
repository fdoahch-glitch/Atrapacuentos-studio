"""Looks de cine en GPU: se activa, el cuadro sigue saliendo por GPU y el fondo transparente conserva alfa. Uso: python3 pruebas/ui/look_gpu.py"""
import os,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1200,"height":800});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1;localStorage.atr_motor_grafico='webgl2'}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000)
    await pg.wait_for_function("GPUEsc&&GPUEsc.activo",timeout=60000)
    r=await pg.evaluate("""async()=>{const o={};for(const n of GPUEsc.looks()){o[n]=GPUEsc.look(n);await new Promise(q=>setTimeout(q,150));}
      GPUEsc.look('ninguno');await new Promise(q=>setTimeout(q,500));{const c=GPUEsc.canvas,x=document.createElement('canvas');x.width=c.width;x.height=c.height;const g=x.getContext('2d');g.drawImage(c,0,0);o.alfa_base=g.getImageData(2,2,1,1).data[3];}GPUEsc.look('cine');await new Promise(q=>setTimeout(q,600));
      const c=GPUEsc.canvas,x=document.createElement('canvas');x.width=c.width;x.height=c.height;const g=x.getContext('2d');g.drawImage(c,0,0);
      o.activo=GPUEsc.activo;o.alfa_esquina=g.getImageData(2,2,1,1).data[3];GPUEsc.look('ninguno');return o}""")
    print("looks:",{k:v for k,v in r.items() if k in("ninguno","cine","calido","noche","sueno","nitido")});print("GPU sigue activo:",r["activo"]);print("alfa esquina sin look / con cine:",r["alfa_base"],r["alfa_esquina"]);print("errores:",errs);await b.close()
asyncio.run(main())

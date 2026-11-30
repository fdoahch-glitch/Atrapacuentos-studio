"""Panel «Módulos de IA» con la app de escritorio simulada: sin descargar -> botón Descargar con barra -> descargado -> Mejorar imagen -> Quitar.
   Uso: python3 pruebas/ui/modulos_ia.py"""
import os,asyncio
from playwright.async_api import async_playwright
MOCK="""(()=>{try{localStorage.atr_tutorial=1}catch(e){}
const L={};let inst=false;window.__llamadas=[];
window.__TAURI__={event:{listen:async(n,f)=>{(L[n]=L[n]||[]).push(f);return()=>{L[n]=(L[n]||[]).filter(x=>x!==f)};}},
core:{invoke:async(c,a)=>{window.__llamadas.push(c);
 if(c==='ia_lista')return [{id:'realesrgan',accion:'🖼 Mejorar una imagen…',nombre:'Mejorar imagen ×4 (Real-ESRGAN)',detalle:'Sube la resolución.',licencia:'MIT',mb:46,instalado:inst},{id:'vtracer',accion:'✏️ Convertir una imagen a vector…',nombre:'Convertir a vector (VTracer)',detalle:'Pasa a SVG.',licencia:'MIT',mb:2,instalado:true}];
 if(c==='ia_instalar'){for(const p of [10,50,100]){(L['ia-progreso']||[]).forEach(f=>f({payload:{id:'realesrgan',n:p*460000,total:46000000}}));await new Promise(r=>setTimeout(r,120));}inst=true;return null;}
 if(c==='ia_elegir_imagen')return '/tmp/dibujo.png';
 if(c==='ia_mejorar'){window.__entrada=a.entrada;return '/tmp/dibujo_x4.png';}
 if(c==='ia_vectorizar'){window.__vec=a;return '/tmp/dibujo.svg';}
 if(c==='ia_borrar'){inst=false;return null;}
 throw 'no disponible en la prueba';}}};window.confirm=()=>true;})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1400,"height":860});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script(MOCK)
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(800)
    await pg.keyboard.press("Shift+?");await pg.wait_for_selector("#ayIA",timeout=5000);print("botón en Ayuda:",True)
    await pg.click("#ayIA");await pg.wait_for_selector(".iaMod",timeout=5000)
    t=await pg.inner_text(".iaMod[data-id=realesrgan]");print("antes de descargar:","No descargado" in t and "Descargar (46 MB)" in t)
    await pg.click(".iaMod[data-id=realesrgan] .iaBajar");await pg.wait_for_selector(".iaMod[data-id=realesrgan] .iaUsar",timeout=8000)
    t=await pg.inner_text(".iaMod[data-id=realesrgan]");print("después de descargar:","Descargado en este equipo" in t and "Mejorar una imagen" in t)
    await pg.click(".iaMod[data-id=realesrgan] .iaUsar");await pg.wait_for_selector(".iaMod[data-id=realesrgan] .iaVer",timeout=5000)
    t=await pg.inner_text(".iaMod[data-id=realesrgan] .iaMsg");print("mejorar:","dibujo_x4.png" in t, await pg.evaluate("window.__entrada")=="/tmp/dibujo.png")
    await pg.click(".iaMod[data-id=vtracer] .iaFiel");await pg.click(".iaMod[data-id=vtracer] .iaUsar");await pg.wait_for_function("window.__vec")
    v=await pg.evaluate("window.__vec");t=await pg.inner_text(".iaMod[data-id=vtracer] .iaMsg");print("vectorizar:",v["fiel"]==True,v["entrada"]=="/tmp/dibujo.png","dibujo.svg" in t)
    await pg.click(".iaMod[data-id=realesrgan] .iaQuitar");await pg.wait_for_selector(".iaBajar",timeout=5000);print("quitar vuelve a pedir descarga:",True)
    await pg.screenshot(path=os.path.join(os.path.dirname(__file__),"modulos_ia.png"))
    print("llamadas:",await pg.evaluate("window.__llamadas.filter(x=>x.startsWith('ia_')).join(',')"))
    print("errores:",errs);await b.close()
asyncio.run(main())

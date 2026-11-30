"""Paquetes de modelos con la app simulada: Descargar todo -> un enlace falla y se nombra -> Agregar archivo manual -> Exportar zip.
   Uso: python3 pruebas/ui/paquetes_ia.py"""
import os,asyncio
from playwright.async_api import async_playwright
MOCK="""(()=>{try{localStorage.atr_tutorial=1}catch(e){}
const L={};window.__ll=[];let ok=false,manual=false;
const est=()=>[{id:'lama',nombre:'Borrar objetos (LaMa)',detalle:'Borra algo.',licencia:'Apache-2.0',mb:208,verificado:true,total:1,listos:(ok||manual)?1:0,faltan:[]},{id:'kokoro',nombre:'Voz en off (Kokoro TTS)',detalle:'Texto a voz.',licencia:'Apache-2.0',mb:0,verificado:false,total:2,listos:manual?2:1,faltan:[]}];
window.__TAURI__={event:{listen:async(n,f)=>{(L[n]=L[n]||[]).push(f);return()=>{L[n]=[]}}},core:{invoke:async(c,a)=>{window.__ll.push(c+(a&&a.id?':'+a.id:''));
 if(c==='ia_lista')return [];
 if(c==='paquetes_lista')return est();
 if(c==='paquetes_descargar'){(L['paq-progreso']||[]).forEach(f=>f({payload:{id:'lama',archivo:'lama_fp32.onnx',n:50,total:100}}));await new Promise(r=>setTimeout(r,150));ok=true;return [{paquete:'Voz en off (Kokoro TTS)',archivo:'voices/af_heart.bin',url:'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/af_heart.bin',motivo:'el servidor respondió 404 (el enlace ya no existe o cambió)'}];}
 if(c==='paquetes_elegir_archivo'){window.__pidio=a.nombre;return '/tmp/af_heart.bin';}
 if(c==='paquetes_agregar'){window.__agrego=a;manual=true;return null;}
 if(c==='paquetes_exportar')return ['/tmp/modelos-ia.zip',3];
 if(c==='mostrar_en_carpeta')return null;
 throw 'no disponible en la prueba';}}};})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1200,"height":900});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script(MOCK)
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(600)
    await pg.keyboard.press("Shift+?");await pg.wait_for_selector("#ayIA",timeout=5000);await pg.click("#ayIA");await pg.wait_for_selector("#paqSec .paqIt",timeout=5000)
    t=await pg.inner_text("#paqSec");print("lista:","Borrar objetos" in t and "enlace sin verificar" in t and "tamaño por confirmar" in t)
    await pg.click(".paqTodo");await pg.wait_for_selector(".paqF",timeout=5000)
    f=await pg.inner_text(".paqF");print("nombra el que falló:","Kokoro" in f and "voices/af_heart.bin" in f and "404" in f and "huggingface.co/onnx-community/Kokoro" in f)
    await pg.screenshot(path=os.path.join(os.path.dirname(__file__),"paquetes_ia.png"))
    await pg.click(".paqMan");await pg.wait_for_function("window.__agrego")
    a=await pg.evaluate("window.__agrego");print("agregar manual:",a=={"id":"kokoro","destino":"voices/af_heart.bin","origen":"/tmp/af_heart.bin"},await pg.evaluate("window.__pidio")=="voices/af_heart.bin")
    await pg.wait_for_function("document.querySelectorAll('.paqF').length===0");print("el fallo desaparece:",True)
    await pg.click(".paqExp");await pg.wait_for_function("document.querySelector('.paqMsg').textContent.includes('modelos-ia')");print("exportar:",'3 archivos' in await pg.inner_text(".paqMsg"))
    print("errores:",errs);await b.close()
asyncio.run(main())

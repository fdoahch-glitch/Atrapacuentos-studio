"""Convierte ilustraciones de dinosaurios (PNG sin fondo) en personajes con esqueleto, usando el Taller del programa.
Uso: python herramientas/dinos/construir.py <carpeta_png> <carpeta_salida> [nombre ...]
Por cada dibujo guarda <salida>/<id>.json (la definición del personaje) y <salida>/<id>_prueba.png (caminando y hablando).
Necesita el programa servido en http://localhost:8765 (python pruebas/correr_ui.py lo levanta) y Chrome (variable CHROME)."""
import asyncio, base64, json, os, sys
from playwright.async_api import async_playwright
# hacia dónde mira cada dibujo ya limpio (1 = derecha, -1 = izquierda) y cuántas patas usar
CONFIG = {"04": (-1, "cuadrupedo"), "07": (1, "cuadrupedo"), "08": (1, "cuadrupedo"), "13": (-1, "cuadrupedo"),
          "15": (-1, "bipedo"), "16": (1, "bipedo"), "17": (-1, "cuadrupedo"), "18": (-1, "cuadrupedo"), "20": (1, "cuadrupedo")}
JS_PRUEBA = """async(def)=>{await SerieRig.prep(def);
 const cv=document.createElement('canvas');cv.width=1200;cv.height=360;const g=cv.getContext('2d');g.fillStyle='#cfe9f7';g.fillRect(0,0,1200,360);
 const k=Math.min(280/def.h,300/def.w);
 for(let i=0;i<4;i++){g.save();g.beginPath();g.rect(i*300,0,300,360);g.clip();g.fillStyle='#9fd37a';g.fillRect(i*300,320,300,40);
  const t=i*.18,talk=i===3?1:0;
  SerieRig.draw(g,def,{ax:i*300+150,ay:325,s:k,flip:1,t:i<3?t:0,walk:i<3?1:0,speak:i===3?.9:0,vis:i===3?1:0,hz:1,gait:{},run:false,stride:1,velFn:()=>0,acts:[],aim:null,fq:1,vient:0,expr:'',vista:'',fwd:0,rot:0,seed:1,alpha:1});g.restore();}
 return cv.toDataURL('image/png').split(',')[1];}"""
async def main():
    ent, sal = sys.argv[1], sys.argv[2]; solo = set(sys.argv[3:]); os.makedirs(sal, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
        for f in sorted(os.listdir(ent)):
            if not f.endswith(".png"): continue
            id_ = f[:-4]
            if solo and id_ not in solo and id_.split("_")[0] not in solo: continue
            pg = await b.new_page(viewport={"width": 1500, "height": 950}); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
            await pg.goto("http://localhost:8765/index.html"); await pg.wait_for_timeout(1500)
            await pg.evaluate("""(async()=>{document.getElementById('inNuevo').click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.textContent.includes('Animación')).click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.dataset.estilo==='2d').click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.textContent.includes('Crear lienzo en blanco')).click();await new Promise(r=>setTimeout(r,1200));Taller.abrir();})()""")
            async with pg.expect_file_chooser() as fc:
                await pg.click("#tImg")
            await (await fc.value).set_files(os.path.join(ent, f)); await pg.wait_for_timeout(1200)
            await pg.click("#tAuto"); await pg.wait_for_timeout(300)
            cara, tipo_p = CONFIG.get(id_.split("_")[0], (0, ""))
            if tipo_p: await pg.select_option("#skTipoA", tipo_p)
            await pg.click("[data-deta]"); await pg.wait_for_timeout(2000)
            if cara:
                await pg.click("text=derecha →" if cara > 0 else "text=← izquierda"); await pg.wait_for_timeout(1500)
            tipo = await pg.evaluate("Taller._T().sk.tipo||''")
            await pg.click("#skGo"); await pg.wait_for_timeout(4000)
            n = await pg.evaluate("Taller._T().polys.length")
            d = await pg.evaluate("(()=>{const d=Taller._build();return JSON.stringify(d)})()")
            open(os.path.join(sal, id_ + ".json"), "w").write(d)
            png = await pg.evaluate(JS_PRUEBA, json.loads(d))
            open(os.path.join(sal, id_ + "_prueba.png"), "wb").write(base64.b64decode(png))
            print(id_, "piezas:", n, "| tamaño json KB:", len(d) // 1024, "| errores:", errs); await pg.close()
        await b.close()
asyncio.run(main())

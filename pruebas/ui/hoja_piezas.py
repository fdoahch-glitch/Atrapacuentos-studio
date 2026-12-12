"""Personaje desde hoja de piezas: recorta las piezas de Gonkoken, las acomoda con su imagen de referencia, las une y lo guarda.
Luego hace lo mismo con una hoja del lobo armada a partir de su perfil (pieza por pieza)."""
import os, asyncio, base64
from playwright.async_api import async_playwright
AQUI = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(os.path.dirname(os.path.dirname(AQUI)), "web")
HOJA = os.path.join(AQUI, "hoja_gonkoken.png")
REF = os.path.join(WEB, "assets", "gonkoken", "w", "perfil_c1.webp")
HOJA_LOBO = os.path.join(AQUI, "hoja_lobo.png")
CORTE = "[[880,430],[876,490],[867,525],[872,570],[887,605],[910,632],[945,652],[955,675],[945,700],[938,745]]"
ROLES_LOBO = "p=>{const S=HojaPiezas._S(),f=S.piezas.filter(q=>q.by<400).sort((a,b)=>a.bx-b.bx),s=S.piezas.filter(q=>q.by>=400).sort((a,b)=>a.bx-b.bx);const i=f.indexOf(p);if(i>=0)return ['cabeza','cuerpo','cola'][i];return ['pdc','pdl','ptc','ptl'][s.indexOf(p)]}"
REF_LOBO = os.path.join(WEB, "assets", "lobo", "w", "perfil_c1.webp")

async def subir(pg, boton, ruta):
    async with pg.expect_file_chooser() as fc:
        await pg.click(boton)
    await (await fc.value).set_files(ruta)

async def esperar_msg(pg, texto, seg=90):
    for _ in range(seg * 4):
        m = await pg.inner_text("#hMsg")
        if any(t in m for t in texto): return m
        await pg.wait_for_timeout(250)
    return await pg.inner_text("#hMsg")

async def se_mueve(pg):
    a = await pg.evaluate("document.getElementById('hPv').toDataURL()")
    await pg.wait_for_timeout(450)
    b = await pg.evaluate("document.getElementById('hPv').toDataURL()")
    return a != b

async def probar(pg, nombre, hoja, ref, captura, corte=None, roles=None):
    await pg.evaluate("HojaPiezas.abrir()")
    await subir(pg, "#hHoja", hoja); await pg.wait_for_timeout(1500)
    if corte:
        n1 = await pg.evaluate("HojaPiezas._S().piezas.length")
        await pg.evaluate("HojaPiezas._cortar(%s)" % corte); await pg.wait_for_timeout(1200)
        n2 = await pg.evaluate("HojaPiezas._S().piezas.length")
        print(nombre, "separar piezas pegadas:", n1, "->", n2, n2 == n1 + 1)
    if roles:  # lo que corregiría la persona en la lista de piezas
        await pg.evaluate("HojaPiezas._roles(%s)" % roles)
    roles = await pg.evaluate("HojaPiezas._S().piezas.map(p=>p.role).filter(Boolean).sort().join(',')")
    print(nombre, "piezas:", await pg.evaluate("HojaPiezas._S().piezas.length"), "|", roles)
    await subir(pg, "#hRef", ref)
    m = await esperar_msg(pg, ["coincide", "No pude"])
    print(nombre, "referencia:", m.split(".")[0].replace("\n", " "))
    S = await pg.evaluate("""(()=>{const S=HojaPiezas._S(),d=HojaPiezas._def();return {mira:S.mira,uniones:Object.keys(S.piv).length,
      piezas:d.piezas.length,parches:d.piezas.filter(p=>p.rol==='union').length,
      patas:d.piezas.filter(p=>p.rol==='pata').length,cola:d.piezas.some(p=>p.m&&p.m.wave),boca:d.piezas.some(p=>p.m&&p.m.jaw)}})()""")
    print(nombre, "mira:", S["mira"], "| uniones:", S["uniones"], "| piezas del personaje:", S["piezas"], "| parches de unión:", S["parches"], "| patas:", S["patas"], "| cola ondula:", S["cola"], "| boca:", S["boca"])
    await pg.wait_for_timeout(800)
    print(nombre, "camina en la prueba:", await se_mueve(pg))
    await pg.click("#hTalk"); await pg.wait_for_timeout(600)
    print(nombre, "habla en la prueba:", await se_mueve(pg))
    await pg.click("#hWalk"); await pg.wait_for_timeout(800)
    await pg.screenshot(path=os.path.join(AQUI, captura))
    n0 = await pg.evaluate("Serie.proj.actores.length")
    await pg.click("#hSave"); await pg.wait_for_timeout(500)
    ult = await pg.evaluate("(()=>{const a=Serie.proj.actores;return {n:a.length,hoja:a.length?a[a.length-1].hoja:0}})()")
    print(nombre, "guardado en Mis personajes:", ult["n"] == n0 + 1 and ult["hoja"] == 1)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width": 1500, "height": 980}); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await pg.add_init_script("try{localStorage.atr_tutorial=1;localStorage.removeItem('atr_hoja_aprende')}catch(e){}")
        await pg.goto("http://localhost:8765/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("""(async()=>{document.getElementById('inNuevo').click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.textContent.includes('Animación')).click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.dataset.estilo==='2d').click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.textContent.includes('Crear lienzo en blanco')).click();await new Promise(r=>setTimeout(r,1200));})()""")
        await probar(pg, "Gonkoken", HOJA, REF, "hoja_gonkoken_armado.png", CORTE)
        await probar(pg, "Lobo", HOJA_LOBO, REF_LOBO, "hoja_lobo_armado.png", roles=ROLES_LOBO)
        # mover una pieza a mano en «Armado»
        await pg.evaluate("HojaPiezas.abrir()")
        await subir(pg, "#hHoja", HOJA); await pg.wait_for_timeout(1200)
        await pg.click("[data-vista=armado]"); await pg.wait_for_timeout(300)
        q = await pg.evaluate("""(()=>{const S=HojaPiezas._S(),p=S.piezas.find(x=>x.role==='cabeza'),q=S.pos[p.id],cv=document.getElementById('hCv'),r=cv.getBoundingClientRect();
          /* un punto opaco de la cabeza */const d=p.cv.getContext('2d').getImageData(0,0,p.cv.width,p.cv.height).data;let ix=0,iy=0;for(let i=0;i<d.length/4;i++)if(d[i*4+3]>200){ix=i%p.cv.width;iy=(i/p.cv.width)|0;if(iy>p.cv.height*.5)break;}
          const k=r.width/cv.width,V=[(q.x+ix*q.s),(q.y+iy*q.s)];return {x0:q.x,cv:[cv.width,cv.height],r:[r.left,r.top,r.width],ix,iy}})()""")
        pt = await pg.evaluate("""(()=>{const S=HojaPiezas._S(),p=S.piezas.find(x=>x.role==='cabeza'),q=S.pos[p.id],cv=document.getElementById('hCv'),r=cv.getBoundingClientRect();
          const a=HojaPiezas._vista();return [r.left+((q.x+%d*q.s)+a.ox)*a.k*r.width/cv.width, r.top+((q.y+%d*q.s)+a.oy)*a.k*r.height/cv.height]})()""" % (q["ix"], q["iy"]))
        await pg.mouse.move(pt[0], pt[1]); await pg.mouse.down(); await pg.mouse.move(pt[0] + 40, pt[1], steps=5); await pg.mouse.up(); await pg.wait_for_timeout(300)
        x1 = await pg.evaluate("(()=>{const S=HojaPiezas._S(),p=S.piezas.find(x=>x.role==='cabeza');return S.pos[p.id].x})()")
        print("arrastrar mueve la pieza:", x1 > q["x0"] + 5)
        await pg.evaluate("HojaPiezas.cerrar()")
        print("errores:", errs); await b.close()
asyncio.run(main())

"""Personaje desde hoja de piezas: recorta las piezas de Gonkoken, las acomoda con su imagen de referencia, las une y lo guarda.
Luego hace lo mismo con una hoja del lobo armada a partir de su perfil (pieza por pieza)."""
import os, asyncio, base64
from playwright.async_api import async_playwright
AQUI = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(os.path.dirname(os.path.dirname(AQUI)), "web")
HOJA = os.path.join(AQUI, "hoja_gonkoken.png")
REF = os.path.join(WEB, "assets", "gonkoken", "w", "perfil_c1.webp")
HOJA2 = os.path.join(AQUI, "hoja_gonkoken2.png")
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
        # hoja nueva (piezas bien separadas): malla única con huesos, uniones guardadas, editar y agregar piezas
        await pg.evaluate("HojaPiezas.abrir()")
        await subir(pg, "#hHoja", HOJA2); await pg.wait_for_timeout(1500)
        print("hoja nueva piezas:", await pg.evaluate("HojaPiezas._S().piezas.map(p=>p.role).filter(Boolean).sort().join(',')"))
        await subir(pg, "#hRef", REF)
        m = await esperar_msg(pg, ["coincide", "No pude"])
        print("hoja nueva referencia:", "coincide" in m)
        d = await pg.evaluate("HojaPiezas._def().piezas.map(p=>p.n)")
        print("boca por dentro:", "boca_dentro" in d)
        # tus puntos de unión: mover uno, guardarlos y volver a usarlos
        pv = await pg.evaluate("""(()=>{const S=HojaPiezas._S(),p=S.piezas.find(x=>x.role==='cola');S.pivLocal.cola=[.3,.4];HojaPiezas._unir();return S.piv[p.id]})()""")
        await pg.click("#hUnG"); await pg.wait_for_timeout(200)
        await pg.click("#hTip"); await pg.wait_for_timeout(300)
        await pg.select_option("#hUnU", label=await pg.evaluate("HojaPiezas._S().nombre")); await pg.wait_for_timeout(400)
        pv2 = await pg.evaluate("""(()=>{const S=HojaPiezas._S(),p=S.piezas.find(x=>x.role==='cola'),q=S.pos[p.id],v=S.piv[p.id];return [(v[0]-q.x)/(p.cv.width*q.s),(v[1]-q.y)/(p.cv.height*q.s)]})()""")
        print("uniones guardadas y vueltas a usar:", abs(pv2[0]-.3) < .02 and abs(pv2[1]-.4) < .02)
        # editar una pieza: agrandarla
        await pg.evaluate("(()=>{const S=HojaPiezas._S();S.sel=S.piezas.find(x=>x.role==='cabeza').id;HojaPiezas.abrir()})()"); await pg.wait_for_timeout(300)
        s0 = await pg.evaluate("(()=>{const S=HojaPiezas._S();return S.pos[S.sel].s})()")
        await pg.evaluate("(()=>{const e=document.getElementById('pzT');e.value='1.3';e.dispatchEvent(new Event('change'))})()"); await pg.wait_for_timeout(300)
        s1 = await pg.evaluate("(()=>{const S=HojaPiezas._S();return S.pos[S.sel].s})()")
        print("agrandar pieza:", s1 > s0 * 1.25)
        n0 = await pg.evaluate("HojaPiezas._S().piezas.length")
        await subir(pg, "#hAdd", HOJA_LOBO); await pg.wait_for_timeout(800)
        print("agregar pieza suelta:", await pg.evaluate("HojaPiezas._S().piezas.length") == n0 + 1)
        await pg.evaluate("(()=>{const S=HojaPiezas._S();S.piezas.pop();S.sel=null;})()")
        await pg.evaluate("(()=>{const S=HojaPiezas._S(),c=S.piezas.find(x=>x.role==='cabeza'),q=S.pos[c.id];q.s/=1.3;HojaPiezas._usarUniones(S.nombre)})()")
        J = await pg.evaluate("HojaPiezas._juntas().map(j=>j.id)")
        print("esqueleto de la malla:", len(J), all(k in J for k in ["pelvis","torax","cuello1","cabeza","bisagra","mandibula","cola3","tc_pie","dl_pie"]))
        await pg.click("#hMalla"); await pg.wait_for_timeout(800)
        print("malla con tus huesos:", await pg.evaluate("window.__mesh2d.juntas.length") == len(J))
        await pg.click("#m2dGen"); await pg.wait_for_timeout(1200)
        a1 = await pg.evaluate("document.getElementById('m2dCv').toDataURL()"); await pg.wait_for_timeout(400)
        print("la malla camina:", a1 != await pg.evaluate("document.getElementById('m2dCv').toDataURL()"))
        await pg.screenshot(path=os.path.join(AQUI, "hoja_malla.png"))
        n0 = await pg.evaluate("Serie.proj.actores.length"); await pg.click("#m2dUsar"); await pg.wait_for_timeout(500)
        print("malla guardada con boca abierta:", await pg.evaluate("(()=>{const a=Serie.proj.actores,d=a[a.length-1];return a.length===%d+1&&!!d.mesh2d&&!!d.mesh2d.abierta})()" % n0))
        print("errores:", errs); await b.close()
asyncio.run(main())

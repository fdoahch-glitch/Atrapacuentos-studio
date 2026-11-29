import os, json
import asyncio
from playwright.async_api import async_playwright
# Creador de personajes: todos los tipos nacen con su esqueleto, se pueden texturar, guardar, editar y mover (caminar, agacharse, dormir).
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg=await b.new_page(viewport={"width":1400,"height":860}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html"); await pg.wait_for_function("window.__serieReady",timeout=60000); await pg.wait_for_timeout(800)
    await pg.click("#inNuevo"); await pg.click("#tAn"); await pg.click("[data-estilo='2d']"); await pg.click("text=Crear lienzo en blanco"); await pg.wait_for_timeout(600)
    await pg.click("#libBody .tile.add:has-text('Crear personaje') >> nth=0"); await pg.wait_for_timeout(400)
    tipos=await pg.evaluate("[...document.querySelectorAll('#crTipos .crT b')].map(b=>b.textContent)")
    print("tipos que ofrece:", tipos)
    resumen={}
    for nombre,key in [("Humanoide","humanoide"),("Cuadrúpedo","cuadrupedo"),("Bípedo","bipedo"),("Reptil","reptil"),("Serpiente","serpiente")]:
        if key!="humanoide":
            await pg.click("#libBody .tile.add:has-text('Crear personaje') >> nth=0"); await pg.wait_for_timeout(300)
        await pg.click("#crTipos .crT:has-text('%s')"%nombre)
        await pg.wait_for_function("Creador._estado()&&Creador._estado().listo",timeout=30000); await pg.wait_for_timeout(500)
        r=await pg.evaluate("""(async()=>{const E=Creador._estado(),d=E.def,pz=d.piezas;
          const cv=document.getElementById('crPv');let pint=0;
          for(let k=0;k<40&&pint<=2500;k++){const im=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;pint=0;for(let i=3;i<im.length;i+=4)if(im[i]>0)pint++;if(pint<=2500)await new Promise(r=>setTimeout(r,150));}
          return {piezas:pz.length,ik:pz.filter(p=>p.m&&p.m.ik).length,onda:pz.filter(p=>p.m&&p.m.wave).length,boca:pz.some(p=>p.rol==='boca'),ojos:pz.some(p=>p.rol==='ojo'),cabeza:pz.some(p=>p.rol==='cabeza'),patas:pz.filter(p=>p.rol==='pata').length,dibujado:pint>2500,px:pint};})()""")
        resumen[key]=r
        await pg.click("#crOk"); await pg.wait_for_timeout(500)
    print("esqueleto de cada tipo:", json.dumps(resumen,ensure_ascii=False))
    ok_rig = all(v["cabeza"] and v["boca"] and v["ojos"] and v["dibujado"] for v in resumen.values())
    print("todos tienen cabeza, ojos, boca y se dibujan:", ok_rig)
    print("cuadrúpedo/bípedo/reptil tienen patas con rodilla (IK) y cola que ondula:", all(resumen[k]["ik"]>=2 and resumen[k]["onda"]>=1 for k in ("cuadrupedo","bipedo","reptil")), "| serpiente ondula:", resumen["serpiente"]["onda"]>=1)
    n=await pg.evaluate("Serie.curScene().items.filter(i=>i.kind==='actor').length"); print("personajes puestos en la escena:", n)
    refs=await pg.evaluate("Serie.curScene().items.filter(i=>i.kind==='actor').map(i=>i.ref)"); print("refs:", refs)
    # biblioteca
    nb=await pg.evaluate("(Serie.proj.personajes||[]).length"); tiles=await pg.evaluate("[...document.querySelectorAll('#libBody .sec')].some(s=>/creados/.test(s.textContent))")
    print("guardados en «Mis personajes»:", nb, "| aparece la sección en la biblioteca:", tiles)
    # texturas en el humanoide
    await pg.click("#libBody .tile.add:has-text('Crear personaje') >> nth=0"); await pg.click("#crTipos .crT:has-text('Humanoide')")
    await pg.wait_for_function("Creador._estado()&&Creador._estado().listo",timeout=30000)
    await pg.click("#crTabs button:has-text('Ropa')"); await pg.wait_for_timeout(200)
    await pg.select_option("#crCtl .crTex select >> nth=0","rayas"); await pg.wait_for_timeout(300)
    t1=await pg.evaluate("Creador._estado().P.camisa_tex&&Creador._estado().P.camisa_tex.t"); print("textura de la polera:", t1)
    await pg.click("#crCtl .crTex button:has-text('Pintar') >> nth=0"); await pg.wait_for_selector("#pnCv")
    bb=await pg.evaluate("(()=>{const r=document.getElementById('pnCv').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
    await pg.mouse.move(bb[0]+40,bb[1]+40); await pg.mouse.down(); await pg.mouse.move(bb[0]+bb[2]-40,bb[1]+bb[3]-40,steps=8); await pg.mouse.up()
    await pg.click("#pnOk"); await pg.wait_for_timeout(500)
    t2=await pg.evaluate("(()=>{const t=Creador._estado().P.camisa_tex;return t&&t.t+':'+(t.u||'').slice(0,14)})()"); print("textura pintada por mí:", t2)
    await pg.evaluate("document.getElementById('crNom').value='Nico';Creador._estado().nombre='Nico'")
    await pg.click("#crOk"); await pg.wait_for_timeout(500)
    # editar el personaje elegido
    await pg.evaluate("(()=>{const it=Serie.curScene().items.filter(i=>i.kind==='actor').slice(-1)[0];Serie.select(it.uid)})()"); await pg.wait_for_timeout(400)
    await pg.click("#pCrea"); await pg.wait_for_function("Creador._estado()&&Creador._estado().listo",timeout=30000)
    await pg.evaluate("(()=>{const c=document.querySelector('#crCtl input[type=color]');c.value='#ff0000';c.dispatchEvent(new Event('input'))})()"); await pg.wait_for_timeout(300)
    await pg.click("#crOk"); await pg.wait_for_timeout(400)
    ed=await pg.evaluate("(()=>{const it=Serie.curScene().items.filter(i=>i.kind==='actor').slice(-1)[0];return it.pal.piel||'sin cambio'})()"); print("al editar se guarda el cambio:", ed.lower()=="#ff0000")
    # acciones nuevas y caminar: el dibujo cambia
    r=await pg.evaluate("""async()=>{const out={};const its=Serie.curScene().items.filter(i=>i.kind==='actor');
      for(const it of its){const d=Serie.defOf(it);await SerieRig.prep(d);await new Promise(r=>setTimeout(r,50));
        const h=a=>{const c=document.createElement('canvas');c.width=300;c.height=300;const g=c.getContext('2d');const s=Math.min(.9*300/d.w,.85*300/d.h);
          SerieRig.draw(g,d,{ax:150-(d.w/2-d.feet[0])*s,ay:280,s,flip:1,t:1.1,walk:a.walk||0,speak:0,vis:0,hz:1,gait:{},run:false,stride:1,velFn:()=>0,acts:a.acts||[],aim:null,fq:1,vient:0,expr:a.expr||'',vista:'',fwd:0,rot:0,seed:1,alpha:1});return c.toDataURL();};
        const q=h({}),w=h({walk:1}),ag=h({acts:[{k:'agacharse',u:.5,fe:.16,fs:.16,w:1,tt:1.1}]}),du=h({acts:[{k:'dormir',u:.55,fe:.16,fs:.16,w:1,tt:1.1}],expr:'dormido'});
        out[it.ref]={camina:q!==w,agacha:q!==ag,duerme:q!==du};}return out;}""")
    print("caminar, agacharse y dormir cambian el dibujo en todos:", all(v["camina"] and v["agacha"] and v["duerme"] for v in r.values()), json.dumps(r))
    # guardar y volver a abrir el proyecto
    txt=await pg.evaluate("Studio.exportText()"); o=json.loads(txt)
    await pg.evaluate("t=>Studio.importText(t)",txt); await pg.wait_for_timeout(500)
    n2=await pg.evaluate("Serie.curScene().items.filter(i=>i.kind==='actor').length")
    print("el proyecto guarda los personajes creados y sus parámetros:", len(o.get("personajes",[]))>=6 and any(i.get("pal") for m in o["mundos"] for i in m["items"]), "| reabre con", n2, "personajes")
    print("errores:",errs); await b.close()
asyncio.run(main())

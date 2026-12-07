"""Personaje propio por poses: «Creación de personajes» → «Personaje por poses» → nombre + casillas con nombre de cada pose.
   Se cargan dibujos en las casillas, aparece en «Huellas serie», camina, habla con el doblaje y en primer plano muestra la cabeza que habla.
   También: el Arackar en Huellas muestra sus 24 poses. Uso: python3 pruebas/ui/poses_propias.py"""
import os,asyncio,tempfile
from PIL import Image
from playwright.async_api import async_playwright
D=os.path.dirname(__file__);W=os.path.join(D,"..","..","web","assets","arackar","w")
# dibujos de prueba: los del Arackar pasados a PNG (perfil cerrada/abierta y cabeza de perfil)
T=tempfile.mkdtemp();MAP={"perfil_c1":"p08","perfil_c2":"p09","perfil_c3":"p10","perfil_c4":"p11","perfil_a1":"po08","perfil_a2":"po09","perfil_a3":"po10","perfil_a4":"po11","cabp_c":"p14","cabp_m":"p15","cabp_a":"p16"}
for k,v in MAP.items():Image.open(os.path.join(W,v+".webp")).save(os.path.join(T,k+".png"))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    ctx=await b.new_context(viewport={"width":1400,"height":860});pg=await ctx.new_page();errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(800)
    await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(600)
    # crear desde «Creación de personajes»
    await pg.evaluate("HubPersonajes.abrir()");await pg.click("#hubDlg .hub-c:has-text('Crear un personaje nuevo')")
    await pg.click("#hubDlg .hub-c:has-text('Personaje por poses')");await pg.fill("#ppDlg .ppN","Gonkito")
    print("36 viene marcado:",await pg.is_checked("#ppDlg input[name=ppNiv][value='36']"))
    await pg.check("#ppDlg input[name=ppNiv][value='16']");await pg.click("#ppDlg .ppGo");await pg.wait_for_timeout(800)
    nombres=await pg.eval_on_selector_all("#ppDlg .pp-c b","e=>e.map(x=>x.textContent.slice(2))");print("casillas:",len(nombres),nombres[:3])
    print("16 casillas con nombre:",len(nombres)==16 and "Perfil · paso 1 · boca cerrada" in nombres and "Cabeza de perfil · boca a medias" in nombres)
    # una casilla con el botón de la casilla
    async with pg.expect_file_chooser() as fc:await pg.click("#ppDlg .pp-c[data-casilla='perfil_c1'] .ppCar")
    await (await fc.value).set_files(os.path.join(T,"perfil_c1.png"));await pg.wait_for_function("PosesPJ._lista().find(f=>f.n==='Gonkito')&&PosesPJ._lista().find(f=>f.n==='Gonkito').imgs.perfil_c1",timeout=20000)
    # el resto con «Cargar varios» (llenan las vacías en orden)
    orden=["perfil_c2","perfil_c3","perfil_c4","perfil_a1","perfil_a2","perfil_a3","perfil_a4"]
    async with pg.expect_file_chooser() as fc:await pg.click("#ppDlg .ppVarios")
    await (await fc.value).set_files([os.path.join(T,k+".png") for k in orden])
    await pg.wait_for_function("Object.keys(PosesPJ._lista().find(f=>f.n==='Gonkito').imgs).length>=8",timeout=30000);await pg.wait_for_timeout(500)
    for k in ["cabp_c","cabp_m","cabp_a"]:
      async with pg.expect_file_chooser() as fc:await pg.click(f"#ppDlg .pp-c[data-casilla='{k}'] .ppCar")
      await (await fc.value).set_files(os.path.join(T,k+".png"));await pg.wait_for_function(f"!!PosesPJ._lista().find(f=>f.n==='Gonkito').imgs.{k}",timeout=20000);await pg.wait_for_timeout(300)
    # cambiar a 36: aparecen las 36 casillas con nombre y los dibujos ya cargados siguen
    await pg.select_option("#ppDlg .ppNv","36");await pg.wait_for_timeout(600)
    n36=await pg.eval_on_selector_all("#ppDlg .pp-c b","e=>e.map(x=>x.textContent.slice(2))");sec=await pg.eval_on_selector_all("#ppDlg .pp-sec","e=>e.map(x=>x.textContent)")
    print("36 casillas:",len(n36)==36 and len(set(n36))==36,"Perfil · paso 8 · boca abierta" in n36,"Perfil quieto · boca a medias" in n36,"Cabeza de perfil · ojos cerrados" in n36);print("grupos:",sec)
    est=await pg.inner_text("#ppDlg .pp-est");print("estado:",est.replace("\n"," "))
    f=await pg.evaluate("(()=>{const f=PosesPJ._lista().find(f=>f.n==='Gonkito');return {id:f.id,n:Object.keys(f.imgs).length,ok:Object.keys(f.imgs).sort().join(',')}})()");print("casillas llenas:",f["n"])
    print("perfil abierta en su casilla:",await pg.evaluate("PosesPJ._lista().find(f=>f.n==='Gonkito').imgs.perfil_a3.startsWith('data:image/')"))
    await pg.screenshot(path="/tmp/poses_casillas.png")
    await pg.click("#ppDlg .ppPon");await pg.wait_for_timeout(1200)
    it=await pg.evaluate("(()=>{const i=Serie.curItem();return i.kind+'|'+i.esp+'|'+i.ficha.nombre})()");print("en la escena:",it)
    print("copia dentro del proyecto:",await pg.evaluate(f"!!(Serie.proj.posesPj&&Serie.proj.posesPj['{f['id']}'])"))
    # los dibujos abiertos se cargan al primer uso: se piden una vez y se espera
    await pg.evaluate("(()=>{const i=Serie.curItem();for(const t of [0,.2,.4,.6])ActorPoses.elegir(i,1,.8,t,false,1);ActorPoses.elegir(i,0,.8,0,false,1);})()");await pg.wait_for_timeout(1500)
    r=await pg.evaluate("""(()=>{const i=Serie.curItem();const q=(wk,lv,t,z)=>ActorPoses.elegir(i,wk,lv,t,false,z).id;
      return {camina:[0,.2,.4,.6].map(t=>q(1,0,t,1)),caminaHabla:[0,.2,.4,.6].map(t=>q(1,.8,t,1)),quieto:q(0,0,0,1),habla:q(0,.8,0,1),
        pp:[q(0,0,0,1.8),q(0,.2,0,1.8),q(0,.8,0,1.8)],vistas:Object.keys(ActorPoses.especie(i.esp).vistas)}})()""")
    print("camina con 4 pasos:",len(set(r["camina"]))==4,r["camina"])
    print("habla caminando con boca abierta:",all(x.startswith("perfil_a") for x in r["caminaHabla"]))
    print("quieto / hablando:",r["quieto"],r["habla"],r["habla"].startswith("perfil_a"))
    print("primer plano cerrada/media/abierta:",r["pp"],r["pp"]==["cabp_c","cabp_m","cabp_a"])
    print("vistas:",r["vistas"])
    await pg.evaluate("(()=>{const i=Serie.curItem();i.dubLv=.9;})()");await pg.wait_for_timeout(400)
    await pg.screenshot(path="/tmp/poses_escena.png",clip={"x":300,"y":90,"width":720,"height":560})
    # Huellas: aparece el personaje nuevo y el Arackar con su botón de poses
    await pg.click("#rail .rb:has-text('Personajes')");await pg.wait_for_timeout(500)
    await pg.click("#libBody .chip:has-text('Huellas serie')");await pg.wait_for_timeout(1200)
    nm=await pg.eval_on_selector_all("#libBody .tile .nm","e=>e.map(x=>x.textContent)");print("en Huellas:",nm)
    print("Huellas tiene Arackar y Gonkoken:","Arackar" in nm and "Gonkito" in nm and nm.count("Gonkoken")==1)
    await pg.click("#libBody .tile:has-text('Arackar') .tPoses");await pg.wait_for_timeout(1500)
    est=await pg.inner_text("#ppDlg .pp-est");print("Arackar:",est.split(".")[0])
    print("Arackar 24 de 24:","24 de 24" in est)
    await pg.screenshot(path="/tmp/poses_arackar.png");await pg.click("#ppDlg .ppCer")
    # el Arackar también: en primer plano muestra la cabeza
    await pg.evaluate("Serie.addPoses('arackar')");a=await pg.evaluate("(()=>{const i=Serie.curItem();i.giro=0;return [ActorPoses.elegir(i,0,0,0,false,1).id,ActorPoses.elegir(i,0,.9,0,false,1.8).id]})()")
    print("Arackar plano general / primer plano hablando:",a,a==["p09","p16"])
    # juego de 36: caminata de 8 cuadros y perfil quieto con boca a medias
    q=await pg.evaluate("""(async()=>{const imgs={};for(const c of ActorPoses.casillasDe(36))imgs[c.id]='assets/arackar/w/'+(c.ark||'p09')+'.webp';
      ActorPoses.registrarFicha({id:'pj_prueba36',n:'Prueba36',imgs});const i={esp:'pj_prueba36',giro:0,vista:'perfil'};
      for(const c of ActorPoses.casillasDe(36))ActorPoses.elegir(Object.assign({},i,{vista:c.v}),0,0,0,false);
      ActorPoses.elegir(i,1,.9,0,false);ActorPoses.elegir(i,0,.2,0,false);ActorPoses.elegir(i,0,.9,0,false);await new Promise(r=>setTimeout(r,2500));
      const pasos=new Set();for(let t=0;t<1;t+=.05)pasos.add(ActorPoses.elegir(i,1,0,t,false).id);
      return {pasos:pasos.size,quieto:[0,.2,.9].map(lv=>ActorPoses.elegir(i,0,lv,0,false).id)}})()""")
    print("36: caminata de 8 cuadros:",q["pasos"]==8,"| quieto cerrada/media/abierta:",q["quieto"],q["quieto"]==["qp_c","qp_m","qp_a"])
    # se queda guardado al volver a abrir el programa
    await pg.reload();await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(1500)
    print("sigue guardado al reabrir:",await pg.evaluate("PosesPJ._lista().some(f=>f.n==='Gonkito'&&Object.keys(f.imgs).length===11)"))
    print("errores:",errs)
    await b.close()
asyncio.run(main())

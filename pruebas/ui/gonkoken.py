"""Gonkoken de prueba (36 dibujos): aparece solo en «Huellas serie» con sus 36 casillas llenas, camina con 8 pasos,
   habla con una voz del estudio de doblaje (cerrada / media / abierta según el volumen) y en primer plano muestra la cabeza que habla.
   Guarda cuadros en /tmp/gk_frames/ para armar un GIF. Uso: python3 pruebas/ui/gonkoken.py"""
import os,asyncio,base64,json,collections
from playwright.async_api import async_playwright
import math,struct,wave
VOZ="/tmp/gk_voz.wav";FR="/tmp/gk_frames";os.makedirs(FR,exist_ok=True)
def voz_sintetica(ruta):
  """voz de prueba: un tono con sílabas (≈4 por segundo) de distinta fuerza y una pausa; dura 2,6 s"""
  sr=22050;w=wave.open(ruta,"wb");w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);fr=bytearray()
  for n in range(int(sr*2.6)):
    t=n/sr;e=max(0,math.sin(2*math.pi*2.1*t))**.6*(.35+.65*abs(math.sin(2*math.pi*.7*t)))
    if 1.2<t<1.45:e=0
    x=(math.sin(2*math.pi*180*t)+.5*math.sin(2*math.pi*360*t)+.25*math.sin(2*math.pi*540*t))*e*.4
    fr+=struct.pack("<h",int(max(-1,min(1,x))*32000))
  w.writeframes(bytes(fr));w.close()
voz_sintetica(VOZ)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"])
    pg=await b.new_page(viewport={"width":1400,"height":860});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000)
    await pg.wait_for_function("window.PosesPJ&&PosesPJ._lista().some(f=>f.n==='Gonkoken')",timeout=30000)
    await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(600)
    print("casillas llenas:",await pg.evaluate("Object.keys(PosesPJ._lista().find(f=>f.n==='Gonkoken').imgs).length"))
    await pg.click("#libBody .chip:has-text('Huellas serie')");await pg.wait_for_timeout(1000)
    nm=await pg.eval_on_selector_all("#libBody .tile .nm","e=>e.map(x=>x.textContent)");print("en Huellas:",nm)
    await pg.click("#libBody .tile:has-text('Gonkoken') .tPoses");await pg.wait_for_timeout(2500)
    print("ficha:",(await pg.inner_text("#ppDlg .pp-est")).split(".")[0]);await pg.screenshot(path="/tmp/gk_casillas.png")
    await pg.click("#ppDlg .ppCer");await pg.click("#libBody .tile:has-text('Gonkoken') .nm");await pg.wait_for_timeout(1200)
    uid=await pg.evaluate("Serie.curItem().uid");print("en la escena:",await pg.evaluate("Serie.curItem().kind+'|'+Serie.curItem().ficha.nombre"))
    # escena: camina de derecha a izquierda (0-2.8 s) hablando, se queda quieto hablando (2.8-3.8 s), primer plano desde 5.5 s
    wav="data:audio/wav;base64,"+base64.b64encode(open(VOZ,"rb").read()).decode()
    await pg.evaluate("""async([uid,wav])=>{const sc=Serie.curScene(),it=sc.items.find(i=>i.uid===uid);sc.dur=9;it.h0=300;it.x=1150;it.y=640;
      Serie.setKf(it,0,{x:1150,y:640});Serie.setKf(it,2.8,{x:520,y:640});Serie.setKf(it,9,{x:520,y:640});
      sc.cortes=[{t:0,z:1,z1:1,x:0},{t:5.5,z:1.8,z1:1.9,x:0,sigue:uid}];
      const L=Dub.lines(sc);const a={id:Dub.newId(),txt:"Hola soy el Gonkoken y me encanta caminar",quien:uid,t0:1.2};L.push(a);await Dub.setAudio(a.id,wav);
      L.push({id:Dub.newId(),txt:"¿Quieres ser mi amigo? ¡Vamos a jugar!",quien:uid,t0:6});Serie.changed();}""",[uid,wav])
    await pg.wait_for_timeout(1500)
    # cuadro a cuadro: tiempo -> doblaje -> dibujo; se anota qué dibujo usó
    log=[];cv=await pg.query_selector("#cv")
    for k in range(0,9*12):
      t=k/12
      r=await pg.evaluate("""([t,uid])=>{Serie.setT(t);const sc=Serie.curScene();Dub.tick(t,sc);Serie.draw();const it=sc.items.find(i=>i.uid===uid);return [ActorPoses.ultimo(uid),+(it.dubLv||0).toFixed(2)]}""",[t,uid])
      if k==0:await pg.wait_for_timeout(1500);r=await pg.evaluate("""([t,uid])=>{Serie.setT(t);Dub.tick(t,Serie.curScene());Serie.draw();return [ActorPoses.ultimo(uid),0]}""",[t,uid])
      log.append([round(t,2)]+r)
      await cv.screenshot(path=f"{FR}/{k:03d}.png")
    json.dump(log,open("/tmp/gk_log.json","w"))
    tramo=lambda a,b:[x for x in log if a<=x[0]<b]
    cam=tramo(.2,1.1);hab=tramo(1.3,2.6);qui=tramo(3.1,3.8);pp=tramo(6,8.8)
    print("camina (sin voz):",sorted(set(x[1] for x in cam)))
    print("camina hablando:",dict(collections.Counter(x[1][:8] for x in hab)))
    print("quieto hablando:",dict(collections.Counter(x[1] for x in qui)))
    print("primer plano:",dict(collections.Counter(x[1] for x in pp)))
    print("camina con varios pasos:",len(set(x[1] for x in cam))>=4)
    print("al hablar caminando abre la boca:",any(x[1].startswith("perfil_a") for x in hab) and any(x[1].startswith("perfil_c") for x in hab))
    print("quieto hablando usa boca media o abierta:",any(x[1] in ("qp_m","qp_a") for x in qui))
    print("primer plano usa la cabeza cerrada/media/abierta:",{x[1] for x in pp}>={"cabp_c","cabp_a"} or {x[1] for x in pp}>={"cabf_c","cabf_a"})
    print("errores:",errs)
    await b.close()
asyncio.run(main())

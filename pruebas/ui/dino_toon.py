"""Dinosaurios «de dibujos» (DinoToon): arma el modelo, lo dibuja de perfil, hablando, de frente, ¾, desde arriba, de espalda y dos primeros planos de cabeza.
   Guarda pruebas/ui/dino_toon.png. Uso: python3 pruebas/ui/dino_toon.py [especie]"""
import os,sys,asyncio,base64,json
from playwright.async_api import async_playwright
D=os.path.dirname(__file__);ESP=sys.argv[1] if len(sys.argv)>1 else "gonkoken"
JS="""async(esp)=>{
 const B=window.BabylonMotor;const W=360,H=270,cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.style.cssText='position:fixed;left:-9999px';document.body.appendChild(cv);
 const E=new B.Engine(cv,true,{preserveDrawingBuffer:true,stencil:true},false),sc=new B.Scene(E);sc.clearColor=new B.Color4(.80,.92,.99,1);
 const cam=new B.FreeCamera('c',new B.Vector3(0,.8,-7.5),sc);cam.fov=.4;cam.minZ=.05;
 const m=DinoToon.construir(B,sc,esp,{});
 const vistas=[['perfil',0,0,'lado'],['perfil hablando',0,1,'lado'],['frente',Math.PI/2,0,'lado'],['3/4',Math.PI/4,0,'lado'],['desde arriba',0,0,'arriba'],['espalda',-Math.PI/2,0,'lado'],['cabeza perfil',0,1,'cab'],['cabeza frente',Math.PI/2,1,'cab']];
 const out=document.createElement('canvas');out.width=W*4;out.height=H*2;const g=out.getContext('2d'),info={};
 const pix=()=>{const t=document.createElement('canvas');t.width=90;t.height=68;const x=t.getContext('2d',{willReadFrequently:true});x.drawImage(cv,0,0,90,68);return x.getImageData(0,0,90,68).data;};
 const dif=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>40)n++;return n;};
 const render=async()=>{for(let i=0;i<12;i++){E.beginFrame();sc.render();E.endFrame();await new Promise(q=>setTimeout(q,40));}};
 let cap={};
 for(let k=0;k<vistas.length;k++){const [nom,ry,boca,modo]=vistas[k];
  m.holder.rotation.y=ry;m.animar(.3,0,boca);
  if(modo==='lado'){cam.position.set(0,.85,-7.5);cam.rotation.set(0,0,0);cam.setTarget(new B.Vector3(0,.8,0));}
  else if(modo==='arriba'){cam.position.set(0,8,-.001);cam.setTarget(new B.Vector3(0,0,0));}
  else{m.holder.computeWorldMatrix(true);m.cabeza.computeWorldMatrix(true);const hp=m.cabeza.getAbsolutePosition().clone();hp.y+=.0;
   const dir=new B.Vector3(-Math.sin(ry+Math.PI/2*0),0,-Math.cos(0));cam.position.set(hp.x+(ry?0:0),hp.y,hp.z-2.2);cam.setTarget(hp);}
  await render();g.drawImage(cv,(k%4)*W,Math.floor(k/4)*H);g.fillStyle='#223';g.font='14px sans-serif';g.fillText(nom,(k%4)*W+8,Math.floor(k/4)*H+18);cap[nom]=pix();
  let n=0;const a=cap[nom];for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-204)+Math.abs(a[i+1]-235)+Math.abs(a[i+2]-252)>40)n++;info[nom]=n;}
 info.boca_cambia=dif(cap['perfil'],cap['perfil hablando']);
 m.holder.rotation.y=0;m.animar(.2,1,0);cam.position.set(0,.85,-7.5);cam.setTarget(new B.Vector3(0,.8,0));await render();const a=pix();m.animar(.5,1,0);await render();info.camina_cambia=dif(a,pix());
 info.meshes=m.mallas.length;window.__g=out.toDataURL();return info;}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1200,"height":800});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(1500)
    info=await pg.evaluate(JS,ESP);print(json.dumps(info,ensure_ascii=False))
    open(os.path.join(D,"dino_toon.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__g")).split(",")[1]))
    print("vistas con dibujo:",sum(1 for k,v in info.items() if k in('perfil','perfil hablando','frente','3/4','desde arriba','espalda','cabeza perfil','cabeza frente') and v>350),"de 8")
    print("la boca cambia el dibujo:",info["boca_cambia"]>20,"| camina cambia el dibujo:",info["camina_cambia"]>20)
    print("errores:",errs);await b.close()
asyncio.run(main())

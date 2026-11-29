"""Genera la versión 3D por código de varias especies y las dibuja en 4 vistas (perfil, ¾, frente, espalda).
   Uso: python3 pruebas/ui/criatura3d.py [ids por coma]  -> pruebas/ui/criatura3d.png"""
import os,sys,asyncio,base64
from playwright.async_api import async_playwright
IDS=(sys.argv[1] if len(sys.argv)>1 else "vaca,caballo,elefante,jirafa,gallo,trex,cocodrilo,cobra").split(",")
JS="""async(ids)=>{
 const B=window.BabylonMotor,cv=document.createElement('canvas');cv.width=240;cv.height=170;cv.style.cssText='position:fixed;left:-9999px';document.body.appendChild(cv);
 const E=new B.Engine(cv,true,{preserveDrawingBuffer:true,stencil:true},false);const sc=new B.Scene(E);sc.clearColor=new B.Color4(.8,.91,.96,1);
 const h=new B.HemisphericLight('h',new B.Vector3(0,1,-.6),sc);h.intensity=.7;h.groundColor=new B.Color3(.4,.42,.4);const d=new B.DirectionalLight('d',new B.Vector3(-.4,-.8,.6),sc);d.intensity=.8;
 const cam=new B.FreeCamera('c',new B.Vector3(0,1,-8),sc);cam.fov=.5;
 const V=Criatura3D.VISTAS,vs=['perfil','tres_cuartos','frente','espalda'];
 const out=document.createElement('canvas');out.width=240*4;out.height=170*ids.length;const g=out.getContext('2d');const info={};
 for(let r=0;r<ids.length;r++){const c=Catalogo.porId(ids[r]);const m=Criatura3D.construir(B,sc,c.tipo,c.pal);
  const hh=Math.max(m.alto,m.largo*.55)*.01,dist=hh/Math.tan(cam.fov/2)*.62+m.largo*.005;
  for(let k=0;k<4;k++){m.holder.rotation.y=V[vs[k]];m.animar(0,0,0);cam.position.set(0,m.alto*.005+.1,-dist-1);cam.setTarget(new B.Vector3(0,m.alto*.0045,0));
   for(let i=0;i<3;i++){E.beginFrame();sc.render();E.endFrame();await new Promise(r=>setTimeout(r,30));}
   g.drawImage(cv,k*240,r*170);}
  g.fillStyle='#000';g.font='13px sans-serif';g.fillText(c.n,6,r*170+14);info[ids[r]]=sc.meshes.length;m.holder.dispose(false,true);}
 window.__v=out.toDataURL();return info;}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1200,"height":800});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(2000)
    res=await pg.evaluate(JS,IDS)
    open(os.path.join(os.path.dirname(__file__),"criatura3d.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__v")).split(",")[1]))
    print("criaturas 3D:",len(res));print("errores:",errs)
    await b.close()
asyncio.run(main())

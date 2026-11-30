"""Primer plano de la cabeza de cada GLB de «Huellas» con la boca cerrada y abierta (mismo método que usa el programa).
   Uso: python3 pruebas/ui/cabeza3d.py [nombres por coma] -> pruebas/ui/cabeza3d.png ; env MAXG, DIST (distancia de cámara, 0.3 por defecto)"""
import os,sys,asyncio,base64,json
from playwright.async_api import async_playwright
D=os.path.dirname(__file__);N=(sys.argv[1] if len(sys.argv)>1 else "gonkoken,atacama_titan,stegourus,chilesaurio,arackar").split(",")
JS="""async([N,dist])=>{
 const B=window.BabylonMotor;const cv=document.createElement('canvas');cv.width=360;cv.height=270;cv.style.cssText='position:fixed;left:-9999px';document.body.appendChild(cv);
 const E=new B.Engine(cv,true,{preserveDrawingBuffer:true,stencil:true},false),sc=new B.Scene(E);sc.clearColor=new B.Color4(.82,.91,.96,1);
 const h=new B.HemisphericLight('h',new B.Vector3(0,1,-.6),sc);h.intensity=1;const d=new B.DirectionalLight('d',new B.Vector3(-.4,-.8,.6),sc);d.intensity=.6;
 const cam=new B.FreeCamera('c',new B.Vector3(0,1,-8),sc);cam.fov=.6;cam.minZ=.01;
 const out=document.createElement('canvas');out.width=360*2;out.height=270*N.length;const g=out.getContext('2d'),info={};
 for(let n=0;n<N.length;n++){const r=await B.SceneLoader.ImportMeshAsync('','','assets/huellas/'+N[n]+'.glb',sc,null,'.glb');
  const root=r.meshes[0],ag=r.animationGroups;ag.forEach(x=>x.stop());const w=ag.find(x=>x.name==='Walk');if(w){w.start(false,1,w.from,w.to,false);w.pause();w.goToFrame(w.from);}
  const rot=new B.TransformNode('p',sc);root.parent=rot;const b0=root.getHierarchyBoundingVectors(true);rot.rotation.y=(b0.max.z-b0.min.z)>(b0.max.x-b0.min.x)?Math.PI/2:0;
  const bo=Boca3D.preparar(B,r);info[N[n]]=bo?{cabeza:bo.cabeza,v:bo.vertices}:null;
  for(let i=0;i<4;i++){E.beginFrame();sc.render();E.endFrame();await new Promise(q=>setTimeout(q,30));}
  let hc=new B.Vector3(0,0,0);const pa=bo&&bo.hueso.getParent();const tn=pa&&pa.getTransformNode&&pa.getTransformNode();if(tn){tn.computeWorldMatrix(true);hc=tn.getAbsolutePosition().clone();}
  info[N[n]].pos=[+hc.x.toFixed(3),+hc.y.toFixed(3),+hc.z.toFixed(3)];
  for(let k=0;k<2;k++){if(bo)bo.abrir(k?1:0);cam.position.set(hc.x,hc.y,hc.z-dist);cam.setTarget(hc);
   for(let i=0;i<6;i++){E.beginFrame();sc.render();E.endFrame();await new Promise(q=>setTimeout(q,30));}
   g.drawImage(cv,k*360,n*270);}
  g.fillStyle='#000';g.font='14px sans-serif';g.fillText(N[n],6,n*270+16);
  r.meshes.forEach(m=>m.dispose());r.skeletons.forEach(s=>s.dispose());ag.forEach(x=>x.dispose());rot.dispose();}
 window.__g=out.toDataURL();return info;}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1200,"height":800});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(1500)
    await pg.evaluate("Boca3D.MAXG="+os.environ.get("MAXG","0.55"))
    print(json.dumps(await pg.evaluate(JS,[N,float(os.environ.get("DIST","0.3"))]),ensure_ascii=False));print(errs)
    open(os.path.join(D,"cabeza3d.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__g")).split(",")[1]));await b.close()
asyncio.run(main())

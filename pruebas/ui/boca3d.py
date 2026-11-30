"""Boca de los 18 modelos .glb: carga cada uno, le agrega la mandíbula, lo dibuja con la boca cerrada y abierta y cuenta vértices movidos.
   Uso: python3 pruebas/ui/boca3d.py [ids por coma] -> pruebas/ui/boca3d.png"""
import os,sys,asyncio,base64,json
from playwright.async_api import async_playwright
D=os.path.dirname(__file__)
IDS=sys.argv[1].split(",") if len(sys.argv)>1 else None
JS="""async(ids)=>{
 const B=window.BabylonMotor,cat=await (await fetch('assets/catalogo3d.json')).json(),L=ids?cat.filter(c=>ids.includes(c.id)):cat;
 const cv=document.createElement('canvas');cv.width=260;cv.height=190;cv.style.cssText='position:fixed;left:-9999px';document.body.appendChild(cv);
 const E=new B.Engine(cv,true,{preserveDrawingBuffer:true,stencil:true},false),sc=new B.Scene(E);sc.clearColor=new B.Color4(.82,.91,.96,1);
 const h=new B.HemisphericLight('h',new B.Vector3(0,1,-.6),sc);h.intensity=.9;const d=new B.DirectionalLight('d',new B.Vector3(-.4,-.8,.6),sc);d.intensity=.6;
 const cam=new B.FreeCamera('c',new B.Vector3(0,1,-8),sc);cam.fov=.5;
 const out=document.createElement('canvas');out.width=260*4;out.height=190*Math.ceil(L.length/2);const g=out.getContext('2d');const info={};
 for(let n=0;n<L.length;n++){const c=L[n];
  const r=await B.SceneLoader.ImportMeshAsync('','',c.url,sc,null,'.glb');const root=r.meshes[0];
  const bo=Boca3D.preparar(B,r);info[c.id]=bo?{cabeza:bo.cabeza,v:bo.vertices}:null;
  root.rotation=new B.Vector3(0,0,0);const pv=new B.TransformNode('pv',sc);root.parent=pv;pv.rotation.y=(c.ry||0)*Math.PI/180;
  r.animationGroups.forEach(x=>x.stop());const g0=null;{const w=r.animationGroups.find(x=>x.name==='Walk')||r.animationGroups.find(x=>/idle/i.test(x.name));if(c.url.includes('huellas')&&w){w.start(false,1,w.from,w.to,false);w.pause();w.goToFrame(w.from);}}
  const bb=root.getHierarchyBoundingVectors(true),w=Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z),hh=bb.max.y-bb.min.y,sz=Math.max(w,hh),dist=sz/(2*Math.tan(cam.fov/2))*1.1;
  const ctr=new B.Vector3((bb.min.x+bb.max.x)/2,(bb.min.y+bb.max.y)/2,(bb.min.z+bb.max.z)/2);
  let hc=ctr,dd=dist;if(bo){if(g0){g0.pause();g0.goToFrame(g0.from);}E.beginFrame();sc.render();E.endFrame();const tn=bo.hueso.getTransformNode&&bo.hueso.getTransformNode();if(tn){tn.computeWorldMatrix(true);hc=tn.getAbsolutePosition().clone();}else{const hp=bo.hueso.getAbsolutePosition(),mw=r.meshes.find(m=>m.skeleton).getWorldMatrix();hc=B.Vector3.TransformCoordinates(hp,mw);}dd=dist*.42;}
  for(let k=0;k<2;k++){if(bo)bo.abrir(window.__K!=null?window.__K[k]:(k?1:0));cam.position.set(hc.x,hc.y,hc.z-dd);cam.setTarget(hc);
   for(let i=0;i<8;i++){if(g0){g0.pause();g0.goToFrame(g0.from);}E.beginFrame();sc.render();E.endFrame();await new Promise(q=>setTimeout(q,30));}
   g.drawImage(cv,((n%2)*2+k)*260,Math.floor(n/2)*190);}
  g.fillStyle='#000';g.font='13px sans-serif';g.fillText(c.n+(bo?'':' (sin boca)'),(n%2)*520+6,Math.floor(n/2)*190+14);
  r.meshes.forEach(m=>m.dispose());r.skeletons.forEach(s=>s.dispose());pv.dispose();}
 window.__b=out.toDataURL();return info;}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1200,"height":800});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    pg.on("console",lambda m:errs.append(m.text[:200]) if m.type in("warning","error") and "Boca" in m.text else None)
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(1500)
    await pg.evaluate("window.__K=[0,0]") if os.environ.get("K00") else None
    await pg.evaluate("Boca3D.MAXG="+os.environ.get("MAXG","0.55"))
    res=await pg.evaluate(JS,IDS)
    open(os.path.join(D,"boca3d.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__b")).split(",")[1]))
    app=await pg.evaluate("""async()=>{
      const w=ms=>new Promise(r=>setTimeout(r,ms));Inicio.cerrar();const P=Studio.newProj({tipo:'animacion',estilo:'2d',lienzo:{fmt:'16:9',base:720,fps:30}});await Studio.importText(JSON.stringify(P));await w(800);
      const cat=await (await fetch('assets/catalogo3d.json')).json();await Studio.serie.addModelo3d(cat.find(c=>c.id==='m3d_trex'));
      for(let i=0;i<60&&!GPUEsc.activo;i++)await w(200);await w(1500);
      const it=Serie.curScene().items.find(i=>i.kind==='modelo3d');Serie.select(it.uid);await w(300);
      const sl=document.querySelector('#m3B');const cv=document.getElementById('cv');
      const px=()=>{const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const g=c.getContext('2d');g.drawImage(cv,0,0);return g.getImageData(0,0,c.width,c.height).data;};
      const toma=async v=>{it.bocaAbre=v;Serie.setT(1+Math.random()*1e-3);await w(500);Serie.setT(1);await w(500);return px();};
      const a=await toma(0),b=await toma(1);let dif=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>40)dif++;
      const out=document.createElement('canvas');out.width=cv.width*2;out.height=cv.height;const g=out.getContext('2d');it.bocaAbre=0;Serie.setT(1);await w(500);g.drawImage(cv,0,0);it.bocaAbre=1;Serie.setT(1.001);await w(500);g.drawImage(cv,cv.width,0);window.__a=out.toDataURL();
      return {slider:!!sl,dif,boca:!!(GPUEsc&&GPUEsc.activo)};}""")
    open(os.path.join(D,"boca3d_app.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__a")).split(",")[1]))
    print("slider Boca abierta:",app["slider"],"| píxeles que cambian al abrir:",app["dif"]>200,app["dif"])
    ok=[k for k,v in res.items() if v];print("con boca:",len(ok),"de",len(res));print("sin boca:",[k for k,v in res.items() if not v]);print({k:v for k,v in list(res.items())[:18]});print("errores:",errs[:5])
    await b.close()
asyncio.run(main())

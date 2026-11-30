"""¿El GLB exportado por el laboratorio de dinosaurios se ve y anima en el motor Babylon del Studio? Uso: python3 pruebas/ui/glb_laboratorio.py ruta.glb"""
import os,sys,asyncio,base64
from playwright.async_api import async_playwright
D=os.path.dirname(__file__);GLB=sys.argv[1] if len(sys.argv)>1 else "/tmp/lab_out/Arackar.glb"
JS="""async()=>{const B=window.BabylonMotor;const cv=document.createElement('canvas');cv.width=520;cv.height=380;document.body.appendChild(cv);
 const E=new B.Engine(cv,true,{preserveDrawingBuffer:true,stencil:true},false),sc=new B.Scene(E);sc.clearColor=new B.Color4(.82,.91,.96,1);
 const h=new B.HemisphericLight('h',new B.Vector3(0,1,-.6),sc);h.intensity=1;const cam=new B.FreeCamera('c',new B.Vector3(0,1,-8),sc);cam.fov=.5;
 const r=await B.SceneLoader.ImportMeshAsync('','','lab_fixture.glb',sc,null,'.glb');
 const bb=r.meshes[0].getHierarchyBoundingVectors(true),sz=Math.max(bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z),c=bb.min.add(bb.max).scale(.5);
 cam.position.set(c.x-sz*1.4,c.y+sz*.15,c.z-sz*1.8);cam.setTarget(c);
 const sk=r.skeletons[0],jaw=sk&&sk.bones.find(b=>b.name==='jaw');
 const nombres=r.animationGroups.map(a=>a.name);
 const w=r.animationGroups.find(a=>a.name==='Walk');if(w)w.start(true);
 const pos=()=>{const m=r.meshes.find(x=>x.skeleton);return Array.from(m.getVerticesData('position')).length};
 const shot=async()=>{for(let i=0;i<10;i++){E.beginFrame();sc.render();E.endFrame();await new Promise(q=>setTimeout(q,40));}return cv.toDataURL()};
 const a=await shot();
 let res={meshes:r.meshes.length,huesos:sk?sk.bones.length:0,jaw:!!jaw,animaciones:nombres,colores:!!r.meshes.find(x=>x.getVerticesData&&x.getVerticesData('color')),bocaPreparada:null};
 try{const bo=Boca3D.preparar(B,r);res.bocaPreparada=bo?{cabeza:bo.cabeza,v:bo.vertices}:null}catch(e){res.bocaError=String(e)}
 const jn=sc.getTransformNodeByName('jaw'),jg=r.animationGroups.find(a=>a.name==='Jaw');res.mandibulaNodo=!!jn;
 if(jn&&jg){jg.start(true,1);const q=()=>jn.rotationQuaternion?jn.rotationQuaternion.x:jn.rotation.x;const v=[];for(let i=0;i<6;i++){E.beginFrame();sc.render();E.endFrame();v.push(+q().toFixed(3));await new Promise(z=>setTimeout(z,250));}res.mandibulaX=v;res.mandibulaSeMueve=Math.max(...v)-Math.min(...v)>.02}
 res.img=a;return res}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1000,"height":700});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.route("**/lab_fixture.glb",lambda r:r.fulfill(path=GLB,content_type="model/gltf-binary"))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000)
    r=await pg.evaluate(JS);img=r.pop("img");open(os.path.join(D,"glb_laboratorio.png"),"wb").write(base64.b64decode(img.split(",")[1]))
    for k,v in r.items():print(k+":",v)
    print("errores:",errs);await b.close()
asyncio.run(main())

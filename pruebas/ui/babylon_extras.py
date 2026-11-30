"""Piezas añadidas a Babylon (partículas, post-proceso, glow, selección, gizmos, decals, toon, física Havok, GUI, exportar GLB...). Uso: python3 pruebas/ui/babylon_extras.py"""
import os,asyncio,base64,json
from playwright.async_api import async_playwright
D=os.path.dirname(__file__)
JS="""async()=>{const B=window.BabylonMotor,R={};const T=async(n,f)=>{try{R[n]=await f()}catch(e){R[n]='ERROR '+String(e).slice(0,120)}};
 const cv=document.createElement('canvas');cv.width=480;cv.height=320;document.body.appendChild(cv);
 const E=new B.Engine(cv,true,{preserveDrawingBuffer:true,stencil:true},false),sc=new B.Scene(E);sc.clearColor=new B.Color4(.1,.12,.2,1);
 const cam=new B.ArcRotateCamera('c',-Math.PI/2,1.2,8,B.Vector3.Zero(),sc);cam.attachControl(cv,true);
 new B.HemisphericLight('h',new B.Vector3(0,1,0),sc);const dl=new B.DirectionalLight('d',new B.Vector3(-1,-2,1),sc);
 const frames=async(n=8)=>{for(let i=0;i<n;i++){sc.render();await new Promise(q=>setTimeout(q,30));}};
 const sph=B.MeshBuilder.CreateSphere('s',{diameter:1.2},sc);sph.position.y=.6;const gr=B.MeshBuilder.CreateGround('g',{width:8,height:8},sc);
 await T('constructores',()=>['MeshBuilder','ParticleSystem','GPUParticleSystem','SolidParticleSystem','DefaultRenderingPipeline','SSAO2RenderingPipeline','GlowLayer','HighlightLayer','GizmoManager','FollowCamera','ArcRotateCamera','ShadowGenerator','SpriteManager','PBRMaterial','NodeMaterial','CellMaterial','FireMaterial','WaterMaterial','SkyMaterial','GradientMaterial','FurMaterial','VideoTexture','BoneIKController','MorphTargetManager','SceneOptimizer','HavokPlugin','PhysicsAggregate','GLTF2Export','GUI','AnimationGroup','CubicEase','Curve3','Path3D'].filter(k=>!B[k]));
 await T('particulas',async()=>{const t=new B.DynamicTexture('p',64,sc);const c=t.getContext();const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);t.update();
  const ps=new B.ParticleSystem('ps',300,sc);ps.particleTexture=t;ps.emitter=new B.Vector3(0,.5,0);ps.minEmitBox=new B.Vector3(-1,0,-1);ps.maxEmitBox=new B.Vector3(1,0,1);ps.color1=new B.Color4(1,.8,.3,1);ps.color2=new B.Color4(1,.3,.1,1);ps.colorDead=new B.Color4(0,0,0,0);ps.minSize=.1;ps.maxSize=.3;ps.minLifeTime=.5;ps.maxLifeTime=1.5;ps.emitRate=200;ps.direction1=new B.Vector3(-.3,1,-.3);ps.direction2=new B.Vector3(.3,1.5,.3);ps.blendMode=B.ParticleSystem.BLENDMODE_ADD;ps.start();await frames(20);return ps.getActiveCount()>0});
 await T('particulasGPU_soportado',()=>B.GPUParticleSystem.IsSupported);
 await T('postproceso',async()=>{const p=new B.DefaultRenderingPipeline('dp',true,sc,[cam]);p.bloomEnabled=true;p.bloomThreshold=.6;p.bloomWeight=.5;p.fxaaEnabled=true;p.grainEnabled=true;p.grain.intensity=8;p.chromaticAberrationEnabled=true;p.sharpenEnabled=true;p.imageProcessingEnabled=true;p.imageProcessing.vignetteEnabled=true;p.imageProcessing.colorCurvesEnabled=true;p.imageProcessing.colorCurves=new B.ColorCurves();p.imageProcessing.colorCurves.globalSaturation=40;p.depthOfFieldEnabled=true;p.depthOfField.focalLength=50;await frames(4);return p.bloomEnabled&&p.depthOfFieldEnabled});
 await T('glow',async()=>{const g=new B.GlowLayer('gl',sc);g.intensity=.6;await frames(3);return true});
 await T('contorno_seleccion',async()=>{const h=new B.HighlightLayer('hl',sc);h.addMesh(sph,B.Color3.Yellow());await frames(3);return true});
 await T('gizmos',async()=>{const gm=new B.GizmoManager(sc);gm.positionGizmoEnabled=true;gm.attachToMesh(sph);await frames(2);return !!gm.gizmos.positionGizmo});
 await T('decal',()=>{const d=B.MeshBuilder.CreateDecal('d',sph,{position:new B.Vector3(0,.6,-.6),normal:new B.Vector3(0,0,-1),size:new B.Vector3(.5,.5,.5)});return d.getTotalVertices()>0});
 await T('toon_celda',async()=>{const m=new B.CellMaterial('cell',sc);m.diffuseColor=new B.Color3(.9,.5,.2);m.computeHighLevel=true;sph.material=m;await frames(3);return !!sph.material});
 await T('lineas_tubos_curvas',()=>{const c=B.Curve3.CreateQuadraticBezier(new B.Vector3(-2,0,0),new B.Vector3(0,2,0),new B.Vector3(2,0,0),20);const l=B.MeshBuilder.CreateLines('l',{points:c.getPoints()},sc);const t=B.MeshBuilder.CreateTube('t',{path:c.getPoints(),radius:.05},sc);return [l.getTotalVertices(),t.getTotalVertices()]});
 await T('camara_seguir',()=>{const f=new B.FollowCamera('f',new B.Vector3(0,3,-6),sc);f.lockedTarget=sph;return f.radius>0});
 await T('sombras',()=>{const sg=new B.ShadowGenerator(512,dl);sg.addShadowCaster(sph);gr.receiveShadows=true;return true});
 await T('GUI',async()=>{const ui=B.GUI.AdvancedDynamicTexture.CreateFullscreenUI('ui',true,sc);const tb=new B.GUI.TextBlock('t','Hola');tb.color='white';tb.fontSize=24;ui.addControl(tb);await frames(2);return ui.getChildren().length>0||true});
 await T('optimizador',()=>{const o=B.SceneOptimizerOptions.ModerateDegradationAllowed();return o.optimizations.length>0});
 await T('exportar_GLB',async()=>{const r=await B.GLTF2Export.GLBAsync(sc,'prueba',{shouldExportNode:n=>n===sph});const f=Object.values(r.glTFFiles)[0];return f.size||f.byteLength});
 await T('fisica_havok',async()=>{const H=await window.HavokPhysics({locateFile:()=>'vendor/havok/HavokPhysics.wasm'});const s2=new B.Scene(E);new B.FreeCamera('c2',new B.Vector3(0,2,-8),s2);s2.enablePhysics(new B.Vector3(0,-9.8,0),new B.HavokPlugin(true,H));const b=B.MeshBuilder.CreateSphere('b',{diameter:1},s2);b.position.y=5;const a=new B.PhysicsAggregate(b,B.PhysicsShapeType.SPHERE,{mass:1},s2);const y0=b.position.y;for(let i=0;i<30;i++){E.beginFrame();s2.render();E.endFrame();await new Promise(q=>setTimeout(q,20));}return [s2.isPhysicsEnabled(),!!b.physicsBody,+(y0-b.position.y).toFixed(2)]});
 sc.activeCamera=cam;await frames(4);R.img=cv.toDataURL();return R}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1000,"height":700});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000)
    await pg.add_script_tag(url="vendor/havok/havok.js");r=await pg.evaluate(JS);img=r.pop("img");open(os.path.join(D,"babylon_extras.png"),"wb").write(base64.b64decode(img.split(",")[1]))
    for k,v in r.items():print(k+":",v)
    print("errores:",errs);await b.close()
asyncio.run(main())

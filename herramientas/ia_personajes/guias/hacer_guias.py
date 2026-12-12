"""Guías de pose/ángulo para la IA: el lobo procedural 3D del programa en cada casilla (blanco, mirando a la izquierda)."""
import os,sys,asyncio,base64,json
from playwright.async_api import async_playwright
OUT=sys.argv[1];ANIMAL=sys.argv[2] if len(sys.argv)>2 else "lobo";TODAS=len(sys.argv)>3
CAS=[f"perfil_c{k}" for k in range(1,9)]+[f"perfil_a{k}" for k in range(1,9)]+["frente_c","tq_c","tq_a","tqe","espalda","arriba","cabp_c","cabp_m","cabp_o","cabf_a"]
JS="""async([cas,animal])=>{
 const B=window.BabylonMotor,W=1008,H=630,cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.style.cssText='position:fixed;left:-9999px';document.body.appendChild(cv);
 const E=new B.Engine(cv,true,{preserveDrawingBuffer:true,stencil:true},false);const sc=new B.Scene(E);sc.clearColor=new B.Color4(1,1,1,1);
 const h=new B.HemisphericLight('h',new B.Vector3(0,1,-.6),sc);h.intensity=.8;h.groundColor=new B.Color3(.5,.5,.5);const d=new B.DirectionalLight('d',new B.Vector3(-.4,-.8,.6),sc);d.intensity=.7;
 const cam=new B.FreeCamera('c',new B.Vector3(0,1,-8),sc);cam.fov=.5;
 const c=Catalogo.porId(animal);const m=Criatura3D.construir(B,sc,c.tipo,c.pal);const V=Criatura3D.VISTAS,out={};
 const hh=Math.max(m.alto,m.largo*.55)*.01,dist=hh/Math.tan(cam.fov/2)*.62+m.largo*.005;
 for(const k of cas){
  let rot=V.perfil,t=0,vel=0,boca=0,cab=false,arriba=false;
  if(k.startsWith('perfil_')){vel=1;t=(+k.slice(-1)-1)/8/1.1;boca=k[7]==='a'?1:0;}
  if(k==='frente_c'||k.startsWith('frente_w'))rot=V.frente;if(k.startsWith('frente_w')){vel=1;t=(+k.slice(-1)-1)/2/1.1;}if(k.startsWith('qp_'))boca=k.endsWith('_a')?1:k.endsWith('_m')?.5:0; if(k==='tq_c'||k==='tq_a'){rot=V.tres_cuartos;boca=k==='tq_a'?1:0;}
  if(k==='tqe')rot=-.62; if(k==='espalda')rot=V.espalda; if(k==='arriba')arriba=true;
  if(k.startsWith('cab')){cab=true;rot=k.startsWith('cabf')?V.frente:V.perfil;boca=k.endsWith('_a')?1:k.endsWith('_m')?.5:0;}
  m.holder.rotation.y=rot;m.animar(t,vel,boca);if(vel===0)m.animar(0,0,boca);
  sc.render();
  if(arriba){cam.position.set(0,dist*1.15,-.01);cam.setTarget(new B.Vector3(0,0,0));}
  else if(cab){const p=m.cabeza.getAbsolutePosition();cam.position.set(p.x,p.y,p.z-dist*.42);cam.setTarget(new B.Vector3(p.x,p.y-.05,p.z));}
  else{const z=(k.startsWith('frente')||k==='espalda')?.78:(k.startsWith('tq')?.8:1);cam.position.set(0,m.alto*.005+.1,(-dist-1)*z);cam.setTarget(new B.Vector3(0,m.alto*.0045,0));}
  for(let i=0;i<3;i++){E.beginFrame();sc.render();E.endFrame();await new Promise(r=>setTimeout(r,30));}
  const o=document.createElement('canvas');o.width=W;o.height=H;const g=o.getContext('2d');g.translate(W,0);g.scale(-1,1);g.drawImage(cv,0,0);
  out[k]=o.toDataURL('image/png');}
 return out;}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1200,"height":800});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(2500)
    cas=CAS+(["qp_c","qp_m","qp_a","qp_o","cabp_a","cabf_c","cabf_m","cabf_o","frente_w1","frente_w2"] if TODAS else [])
    r=await pg.evaluate(JS,[cas,ANIMAL]);os.makedirs(OUT,exist_ok=True)
    for k,v in r.items():open(os.path.join(OUT,k+".png"),"wb").write(base64.b64decode(v.split(",")[1]))
    print("guias:",len(r),"errores:",errs);await b.close()
asyncio.run(main())

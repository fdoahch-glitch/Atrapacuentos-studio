"""Elementos en 3D: galería de las 78 variantes (pruebas/ui/elementos3d.png) y un proyecto en estilo 3D con elementos en el motor de la tarjeta de video (pruebas/ui/elementos3d_escena.png)."""
import os,asyncio,base64
from playwright.async_api import async_playwright
D=os.path.dirname(__file__)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1440,"height":860});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(800)
    g=await pg.evaluate("""async()=>{
      const B=window.BabylonMotor,N=Elementos.NUEVOS,cv=document.createElement('canvas');cv.width=128;cv.height=128;cv.style.cssText='position:fixed;left:-9999px';document.body.appendChild(cv);
      const E=new B.Engine(cv,true,{preserveDrawingBuffer:true,stencil:true},false),sc=new B.Scene(E);sc.clearColor=new B.Color4(.87,.93,.97,1);
      const h=new B.HemisphericLight('h',new B.Vector3(0,1,-.6),sc);h.intensity=.75;h.groundColor=new B.Color3(.45,.47,.45);const d=new B.DirectionalLight('d',new B.Vector3(-.4,-.8,.6),sc);d.intensity=.7;
      const cam=new B.FreeCamera('c',new B.Vector3(0,.5,-6),sc);cam.fov=.5;
      const out=document.createElement('canvas');out.width=128*12;out.height=128*Math.ceil(N.length/12);const o=out.getContext('2d');o.fillStyle='#dfeef8';o.fillRect(0,0,out.width,out.height);
      const fallos=[];let ok=0;
      for(let k=0;k<N.length;k++){const sp=N[k];try{const m=Elemento3D.construir(B,sc,sp,null);m.holder.rotation.y=.45;m.animar(0);
        const bb=m.holder.getHierarchyBoundingVectors(true),w=bb.max.x-bb.min.x,hh=bb.max.y-bb.min.y,sz=Math.max(w,hh,.2),dist=sz/(2*Math.tan(cam.fov/2))*1.25+.3;
        cam.position.set((bb.min.x+bb.max.x)/2,(bb.min.y+bb.max.y)/2,-dist);cam.setTarget(new B.Vector3((bb.min.x+bb.max.x)/2,(bb.min.y+bb.max.y)/2,0));
        for(let i=0;i<2;i++){E.beginFrame();sc.render();E.endFrame();await new Promise(r=>setTimeout(r,20));}
        o.drawImage(cv,(k%12)*128,Math.floor(k/12)*128);ok++;m.holder.dispose(false,true);}catch(x){fallos.push(sp.id+':'+x.message);}}
      window.__g=out.toDataURL();return {ok,total:N.length,fallos};}""")
    open(os.path.join(D,"elementos3d.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__g")).split(",")[1]))
    r=await pg.evaluate("""async()=>{
      Inicio.cerrar();const P=Studio.newProj({tipo:'animacion',estilo:'3d',lienzo:{fmt:'16:9',base:720,fps:30}});await Studio.importText(JSON.stringify(P));await new Promise(r=>setTimeout(r,800));
      for(const [id,x,y] of [['e_arbol_0',250,640],['e_arbol_1',420,640],['e_casa_2',700,640],['e_roca_2',950,650],['e_nube_0',400,160],['e_cielo_0',1000,150],['e_flores_4',560,660]])Studio.serie.addDeco(id,x,y);
      for(let i=0;i<60&&!GPUEsc.activo;i++)await new Promise(r=>setTimeout(r,200));
      for(let w=0;w<5;w++){Serie.setT(1+w*1e-3);await new Promise(r=>setTimeout(r,300));}
      const it=Serie.curScene().items.filter(i=>i.kind==='deco');Serie.select(it[0].uid);await new Promise(r=>setTimeout(r,300));
      const sel=document.querySelector('#eV3');if(sel){sel.value='frente';sel.dispatchEvent(new Event('change'));}
      const cv=document.getElementById('cv'),out=document.createElement('canvas');out.width=cv.width;out.height=cv.height;out.getContext('2d').drawImage(cv,0,0);window.__s=out.toDataURL();
      return {activo:GPUEsc.activo,estilo:Studio.proj.estilo,n:it.length,panel:!!sel,vista:it[0].vista3d};}""")
    open(os.path.join(D,"elementos3d_escena.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__s")).split(",")[1]))
    print("elementos 3D:",g["ok"],"de",g["total"],"| fallos:",g["fallos"][:6]);print("estilo:",r["estilo"],"| motor GPU activo:",r["activo"],"| elementos:",r["n"],"| panel Vista 3D:",r["panel"],"| vista:",r["vista"]);print("errores:",errs[:5])
    await b.close()
asyncio.run(main())

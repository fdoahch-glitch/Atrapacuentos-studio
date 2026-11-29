"""Fondo editable: crea un fondo por capas, cambia momento/colores/árboles desde el panel y compara el cuadro (clásico y tarjeta de video). Guarda pruebas/ui/fondo_editable.png."""
import os,asyncio,base64
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1440,"height":860});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(800)
    r=await pg.evaluate("""async()=>{
      const w=ms=>new Promise(r=>setTimeout(r,ms));Inicio.cerrar();const P=Studio.newProj({tipo:'animacion',estilo:'2d',lienzo:{fmt:'16:9',base:720,fps:30}});await Studio.importText(JSON.stringify(P));await w(800);
      const sc=Serie.curScene();sc.fondo={id:'param',p:{}};Studio.rerender();Serie.select(null);await w(400);Serie.renderProps();await w(300);
      const cv=document.getElementById('cv'),out=document.createElement('canvas');out.width=640*3;out.height=360*2;const g=out.getContext('2d');const px=[];
      const toca=async(id,val)=>{const e=document.getElementById(id);e.value=val;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'));await w(500);};
      const panel=!!document.getElementById('fp_c1');
      const toma=async(k)=>{Serie.setT(1+k*1e-3);await w(450);g.drawImage(cv,(k%3)*640,Math.floor(k/3)*360,640,360);const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;c.getContext('2d').drawImage(cv,0,0);const d=c.getContext('2d').getImageData(Math.round(cv.width*.5),Math.round(cv.height*.12),1,1).data;px.push([d[0],d[1],d[2]].join(','));};
      await toma(0);await toca('fp_hora','tarde');await toma(1);await toca('fp_hora','noche');await toma(2);
      await toca('fp_c1','#ff00aa');await toca('fp_arb','2');await toma(3);
      const pm=Serie.curScene().fondo.p;
      Studio.proj.estilo='3d';Studio.rerender();for(let i=0;i<60&&!GPUEsc.activo;i++)await w(200);await w(600);await toma(4);
      window.__f=out.toDataURL();return {panel,px,hora:pm.hora,c1:pm.c1,arb:pm.arb,gpu:GPUEsc.activo};}""")
    open(os.path.join(os.path.dirname(__file__),"fondo_editable.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__f")).split(",")[1]))
    print("panel Editar fondo:",r["panel"],"| momento:",r["hora"],"| cielo:",r["c1"],"| árboles:",r["arb"]);print("cielos distintos:",len(set(r["px"][:3]))==3,r["px"]);print("motor GPU activo:",r["gpu"]);print("errores:",errs)
    await b.close()
asyncio.run(main())

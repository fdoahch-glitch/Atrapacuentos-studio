"""Estilo 3D del proyecto: un personaje del catálogo se dibuja como modelo 3D (motor GPU se prende solo) y gira de vista.
   Guarda pruebas/ui/estilo3d.png con perfil, ¾, frente y espalda."""
import os,asyncio,base64
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg=await b.new_page(viewport={"width":1440,"height":860});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(800)
    r=await pg.evaluate("""async(ids)=>{
      Inicio.cerrar();const P=Studio.newProj({tipo:'animacion',estilo:'3d',lienzo:{fmt:'16:9',base:720,fps:30}});await Studio.importText(JSON.stringify(P));await new Promise(r=>setTimeout(r,800));
      ids.forEach(id=>Catalogo.agregar(id));const it=Serie.curScene().items.filter(i=>i.kind==='actor');
      for(let i=0;i<60&&!GPUEsc.activo;i++)await new Promise(r=>setTimeout(r,200));
      const cv=document.getElementById('cv'),out=document.createElement('canvas');out.width=640*2;out.height=360*2;const g=out.getContext('2d');
      const vs=['perfil','tres_cuartos','frente','espalda'];
      for(let k=0;k<4;k++){it.forEach(x=>{x.vista3d=vs[k]});Studio.rerender();for(let w=0;w<4;w++){Serie.setT(1+w*1e-3);await new Promise(r=>setTimeout(r,250));}
        g.drawImage(cv,(k%2)*640,Math.floor(k/2)*360,640,360);}
      Serie.select(it[0].uid);await new Promise(r=>setTimeout(r,300));const sel=document.querySelector('#pV3');const tiene=!!sel;if(sel){sel.value='frente';sel.dispatchEvent(new Event('change'));}window.__e3=out.toDataURL();return {panel:tiene,vista:it[0].vista3d,activo:GPUEsc.activo,estilo:Studio.proj.estilo,actores:it.length};}""",["vaca","caballo"])
    open(os.path.join(os.path.dirname(__file__),"estilo3d.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__e3")).split(",")[1]))
    print("estilo:",r["estilo"],"| motor GPU activo:",r["activo"],"| personajes:",r["actores"]);print("panel Vista 3D:",r["panel"],"| vista elegida:",r["vista"]);print("errores:",errs)
    await b.close()
asyncio.run(main())

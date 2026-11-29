"""Muestra cada especie del catálogo en reposo (todas las piezas juntas) y comprueba que se dibujan sin errores.
   Uso: python3 pruebas/ui/especies.py [ids separados por coma]   -> guarda pruebas/ui/especies.png"""
import os,sys,asyncio,io
from playwright.async_api import async_playwright
IDS=(sys.argv[1] if len(sys.argv)>1 else "vaca,caballo,cerdo,oveja,cabra,perro,gato,conejo").split(",")
JS="""(ids)=>{
 const out=document.createElement('canvas');const cw=360,ch=270,cols=4;out.width=cw*cols;out.height=ch*Math.ceil(ids.length/cols);
 const g=out.getContext('2d');g.fillStyle='#cfe8f5';g.fillRect(0,0,out.width,out.height);
 const res={};
 ids.forEach((id,k)=>{
  const c=Catalogo.porId(id);const d=CreadorArte.criatura(c.tipo,c.pal);
  const ox=(k%cols)*cw,oy=Math.floor(k/cols)*ch;const my=Math.min(0,...d.piezas.map(p=>p.y)),mx=Math.min(0,...d.piezas.map(p=>p.x)),H=d.h-my,Wd=d.w-mx,e=Math.min((cw-20)/Wd,(ch-20)/H);
  g.save();g.translate(ox+10,oy+10);g.scale(e,e);g.translate(-mx,-my);g.fillStyle='#9ccf7a';g.fillRect(0,d.feet[1],d.w,d.h);
  for(const p of d.piezas){const im=p.img;if(im)g.drawImage(im,p.x,p.y,p.w,p.h);}
  g.restore();g.fillStyle='#000';g.font='13px sans-serif';g.fillText(c.n,ox+8,oy+16);
  res[id]=d.piezas.map(p=>p.n);
 });
 window.__esp=out.toDataURL();return res;}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1500,"height":900});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(2000)
    r=await pg.evaluate(JS,IDS)
    import base64
    u=await pg.evaluate("window.__esp")
    open(os.path.join(os.path.dirname(__file__),"especies.png"),"wb").write(base64.b64decode(u.split(",")[1]))
    for k,v in r.items():print(k,len(v),"piezas")
    print("especies dibujadas:",len(r))
    # en el cuadro real: se agregan al lienzo, se mueven y hablan sin errores
    await pg.evaluate("""(async()=>{document.getElementById('inNuevo').click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.textContent.includes('Animación')).click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.dataset.estilo==='2d').click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#inicio button')].find(b=>b.textContent.includes('Crear lienzo en blanco')).click();await new Promise(r=>setTimeout(r,1200));})()""")
    n=await pg.evaluate("""async(ids)=>{for(const id of ids){Catalogo.agregar(id);await new Promise(r=>setTimeout(r,250));}
      for(const t of [0.2,0.8,1.5]){Serie.setT(t);await new Promise(r=>setTimeout(r,200));}
      return Studio.serie.proj().mundos[0].items.filter(i=>i.kind==='actor').length;}""",IDS)
    print("en el cuadro:",n,"de",len(IDS))
    print("errores:",errs)
asyncio.run(main())

"""Biblioteca de elementos por código: dibuja todas las variantes (pruebas/ui/elementos.png), y prueba el editor:
   cambia forma/color/textura de un elemento, lo guarda en «Mis elementos» y lo vuelve a agregar."""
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
      const A=SerieArt,N=Elementos.NUEVOS,cw=128,cols=12,out=document.createElement('canvas');out.width=cw*cols;out.height=cw*Math.ceil(N.length/cols);const g=out.getContext('2d');g.fillStyle='#dfeef8';g.fillRect(0,0,out.width,out.height);
      let fallos=[];N.forEach((sp,k)=>{try{const s=A.sprite(sp,1),e=Math.min((cw-8)/s.cv.width,(cw-8)/s.cv.height);g.drawImage(s.cv,(k%cols)*cw+cw/2-s.cv.width*e/2,Math.floor(k/cols)*cw+cw/2-s.cv.height*e/2,s.cv.width*e,s.cv.height*e);}catch(x){fallos.push(sp.id+':'+x.message);}});
      window.__el=out.toDataURL();
      Inicio.cerrar();const P=Studio.newProj({tipo:'animacion',estilo:'2d',lienzo:{fmt:'16:9',base:720,fps:30}});await Studio.importText(JSON.stringify(P));await new Promise(r=>setTimeout(r,700));
      Studio.serie.addDeco('e_arbol_0');const it=Serie.curScene().items.filter(i=>i.kind==='deco')[0];Serie.select(it.uid);await new Promise(r=>setTimeout(r,300));
      const panel=!!document.querySelector('#eV');
      const ev=document.querySelector('#eV');ev.value='6';ev.dispatchEvent(new Event('change'));await new Promise(r=>setTimeout(r,300));
      const c1=document.querySelector('#eC1');c1.value='#ff00aa';c1.dispatchEvent(new Event('input'));
      const tx=document.querySelector('#eTx');tx.value='80';tx.dispatchEvent(new Event('input'));
      document.querySelector('#eGuarda').click();await new Promise(r=>setTimeout(r,300));
      const mis=(Studio.proj.misElem||[]).length;Studio.serie.addDeco('e_arbol_0',300,600,Studio.proj.misElem[0].pal);
      const n=Serie.curScene().items.filter(i=>i.kind==='deco');
      return {total:N.length,fallos,panel,pal:it.pal,mis,copias:n.length,copiaPal:n[1]&&n[1].pal&&n[1].pal.c1};}""")
    open(os.path.join(os.path.dirname(__file__),"elementos.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__el")).split(",")[1]))
    print("elementos dibujados:",r["total"],"| fallos:",r["fallos"]);print("editor:",r["panel"],"| paleta:",r["pal"]["v"],r["pal"]["c1"],r["pal"]["tex"],"| guardados:",r["mis"],"| copia con paleta:",r["copiaPal"]);print("errores:",errs)
    await b.close()
asyncio.run(main())

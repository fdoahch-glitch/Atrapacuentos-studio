"""Los 10 cuentos del asistente usan animales de verdad: los cerditos y el lobo por poses (36 dibujos) y el resto del catálogo (osos, patos, liebre, tortuga...).
   Arma cada cuento, lo abre en el programa, dibuja una escena con animales y guarda pruebas/ui/cuentos_animales.png."""
import os,sys,asyncio,base64
ESTILO=sys.argv[1] if len(sys.argv)>1 else "2d"   # el asistente usa 2,5D por defecto: python cuentos_animales.py 25d
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1440,"height":860});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(800)
    r=await pg.evaluate("""async(EST)=>{
      Inicio.cerrar();const zz=ms=>new Promise(r=>setTimeout(r,ms));
      const claves=Object.keys(Historias.ANIMAL),sinCat=claves.filter(k=>!Catalogo.porId(Historias.ANIMAL[k][0]));
      const L=Historias.LISTA,cols=5,cw=384,ch=216,out=document.createElement('canvas');out.width=cw*cols;out.height=ch*Math.ceil(L.length/cols);
      const g=out.getContext('2d'),res=[];let hum=0,ani=0,poses=0,malos=[];
      for(let k=0;k<L.length;k++){
        const P=Historias.crear(L[k].id,{fmt:'16:9'},null,EST);
        let si=0,mx=-1;P.mundos.forEach((m,i)=>{const n=m.items.filter(x=>(x.kind==='actor'&&x.ref.startsWith('cr:'))||x.kind==='poses').length;if(n>mx){mx=n;si=i;}});
        for(const m of P.mundos)for(const it of m.items){if(it.kind==='poses'){poses++;if(!ActorPoses.especie(it.esp)||!(P.posesPj&&P.posesPj[it.esp]))malos.push(it.ficha.nombre);}if(it.kind==='actor'){
          if(it.ref.startsWith('cr:')){ani++;if(!it.pal||!it.pal.esp||!(it.s>0))malos.push(it.ficha.nombre);}else hum++;}}
        P.mundo=si;await Studio.importText(JSON.stringify(P));await zz(500);
        for(const t of [0.3,1.2,2.5]){Serie.setT(t);await zz(150);}
        const cv=document.getElementById('cv');g.drawImage(cv,0,0,cv.width,cv.height,(k%cols)*cw,Math.floor(k/cols)*ch,cw,ch);
        g.fillStyle='#000a';g.fillRect((k%cols)*cw,Math.floor(k/cols)*ch,cw,20);g.fillStyle='#fff';g.font='13px sans-serif';g.fillText(L[k].n,(k%cols)*cw+6,Math.floor(k/cols)*ch+15);
        res.push(L[k].id+':'+mx);
      }
      window.__cuentos=out.toDataURL();
      const tor=CreadorArte.criatura('reptil',Catalogo.porId('tortuga').pal);
      return {res,hum,ani,poses,malos,sinCat,tortuga:tor.piezas.length,cat:Catalogo.LISTA.length};}""",ESTILO)
    open(os.path.join(os.path.dirname(__file__),"cuentos_animales"+("" if ESTILO=="2d" else "_"+ESTILO)+".png"),"wb").write(base64.b64decode((await pg.evaluate("window.__cuentos")).split(",")[1]))
    print("escenas elegidas (cuento:animales):"," ".join(r["res"]))
    print("por poses (cerditos y lobo):",r["poses"]);print("animales del catálogo:",r["ani"],"| figuras humanas:",r["hum"],"| animales sin datos:",r["malos"],"| claves sin especie:",r["sinCat"])
    print("tortuga piezas:",r["tortuga"],"| catálogo:",r["cat"])
    print("errores:",errs)
    await b.close()
asyncio.run(main())

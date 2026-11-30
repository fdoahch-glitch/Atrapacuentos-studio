"""Boca de los 5 dinosaurios chilenos dentro del programa (motor GPU): con «Boca abierta» en 0 y en 100 recorta la cabeza y cuenta píxeles que cambian.
   Guarda pruebas/ui/boca_chilenos.png (cerrada | abierta por dinosaurio). Uso: python3 pruebas/ui/boca_chilenos.py"""
import os,asyncio,base64,json
from playwright.async_api import async_playwright
D=os.path.dirname(__file__)
JS="""async()=>{
 Inicio.cerrar();const P=Studio.newProj({tipo:'animacion',estilo:'3d',lienzo:{fmt:'16:9',base:720,fps:30}});await Studio.importText(JSON.stringify(P));await new Promise(r=>setTimeout(r,600));
 const cat=await (await fetch('assets/catalogo3d.json')).json(),L=cat.filter(c=>c.id.startsWith('m3d_hu_'));
 for(let i=0;i<60&&!GPUEsc.activo;i++)await new Promise(r=>setTimeout(r,200));
 const cv=document.getElementById('cv'),W=300,H=240,out=document.createElement('canvas');out.width=W*2;out.height=H*L.length;const g=out.getContext('2d'),info={};
 const px=(c)=>{const t=document.createElement('canvas');t.width=60;t.height=48;const x=t.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0,60,48);return x.getImageData(0,0,60,48).data;};
 for(let n=0;n<L.length;n++){const c=L[n];Serie.curScene().items.length=0;await Studio.serie.addModelo3d(c);
  const it=Serie.curScene().items.find(i=>i.kind==='modelo3d');it.x=Math.round(Studio.dim().w/2);it.s=2.2;Serie.select(it.uid);
  let ok=false;for(let i=0;i<80;i++){await new Promise(r=>setTimeout(r,150));Serie.setT(.1);const d=Studio.serie.proj().modelos[it.ref];if(d&&d.anims&&d.anims.length){ok=true;break;}}
  const crops=[];for(const v of[0,1]){it.bocaAbre=v;for(let k=0;k<3;k++){Serie.setT(.1);await new Promise(r=>setTimeout(r,300));}
   const bb=it._bb,z=cv.width/Studio.dim().w;const sw=bb.w*z*.42,sh=bb.h*z*.55,sx=bb.x*z,sy=bb.y*z;
   const t=document.createElement('canvas');t.width=W;t.height=H;const x=t.getContext('2d');x.fillStyle='#d0e8f4';x.fillRect(0,0,W,H);x.drawImage(cv,sx,sy,sw,sh,0,0,W,H);crops.push(t);g.drawImage(t,v*W,n*H);}
  g.fillStyle='#000';g.font='14px sans-serif';g.fillText(c.n,6,n*H+16);
  const a=px(crops[0]),b=px(crops[1]);let d=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>40)d++;
  info[c.id]={cargado:ok,pixelesQueCambian:d};}
 window.__g=out.toDataURL();return info;}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg=await b.new_page(viewport={"width":1440,"height":860});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(800)
    info=await pg.evaluate(JS)
    open(os.path.join(D,"boca_chilenos.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__g")).split(",")[1]))
    for k,v in info.items():print(k,json.dumps(v))
    print("dinosaurios chilenos cargados: %d de %d"%(sum(1 for v in info.values() if v["cargado"]),len(info)))
    print("cambian al abrir la boca: %d de %d"%(sum(1 for v in info.values() if v["pixelesQueCambian"]>4),len(info)))
    print("errores:",errs);await b.close()
asyncio.run(main())

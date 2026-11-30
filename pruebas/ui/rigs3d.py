"""Rigs 3D con animaciones sueltas (Mesh2Motion): agrega cada rig, elige 2 animaciones y comprueba que el modelo se ve y que cambia de cuadro en cuadro.
   Guarda pruebas/ui/rigs3d.png. Uso: python3 pruebas/ui/rigs3d.py [ids por coma] ; con MINI=1 guarda miniaturas en web/assets/miniaturas3d/"""
import os,sys,asyncio,base64,json
from playwright.async_api import async_playwright
D=os.path.dirname(__file__);IDS=sys.argv[1].split(",") if len(sys.argv)>1 else None
JS="""async(ids)=>{
 Inicio.cerrar();const P=Studio.newProj({tipo:'animacion',estilo:'3d',lienzo:{fmt:'16:9',base:720,fps:30}});await Studio.importText(JSON.stringify(P));await new Promise(r=>setTimeout(r,600));
 const cat=await (await fetch('assets/catalogo3d.json')).json(),L=cat.filter(c=>c.id.startsWith(window.__PF||'m3d_rig_')&&(!ids||ids.includes(c.id)));
 Studio.serie.proj().estilo='3d';Studio.rerender();
 for(let i=0;i<60&&!GPUEsc.activo;i++)await new Promise(r=>setTimeout(r,200));
 const cv=document.getElementById('cv'),cols=4,W=320,H=180,out=document.createElement('canvas');out.width=W*cols;out.height=H*Math.ceil(L.length/cols);const g=out.getContext('2d');
 const px=()=>{const t=document.createElement('canvas');t.width=64;t.height=36;const x=t.getContext('2d',{willReadFrequently:true});x.drawImage(cv,0,0,64,36);return x.getImageData(0,0,64,36).data;};
 const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)n++;return n;};
 const info={},minis={};
 for(let n=0;n<L.length;n++){const c=L[n];
  Serie.curScene().items.length=0;await Studio.serie.addModelo3d(c);const it=Serie.curScene().items.find(i=>i.kind==='modelo3d'),def=Studio.serie.proj().modelos[it.ref];
  it.x=Math.round(Studio.dim().w/2);Serie.select(it.uid);
  let ok=false;for(let i=0;i<80;i++){await new Promise(r=>setTimeout(r,150));Serie.setT(.1);if(def.anims&&def.anims.length){ok=true;break;}}
  const anims=def.anims||[];const pick=[anims.includes(c.anim)?c.anim:anims[0],anims.find(a=>/idle|rest/i.test(a)&&a!==c.anim)||anims[1]];
  const rec={anims:anims.length,lista:ok};let mov=0,pintado=0,primero=null;
  for(let k=0;k<pick.length;k++){it.anim=pick[k];await new Promise(r=>setTimeout(r,500));
   Serie.setT(.1);await new Promise(r=>setTimeout(r,500));Serie.setT(.1);await new Promise(r=>setTimeout(r,200));const a=px();
   Serie.setT(.45);await new Promise(r=>setTimeout(r,250));const b=px();mov=Math.max(mov,diff(a,b));
   if(k===0){primero=a;let q=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-a[0])+Math.abs(a[i+1]-a[1])+Math.abs(a[i+2]-a[2])>30)q++;pintado=q;
     Serie.setT(.1);await new Promise(r=>setTimeout(r,250));g.drawImage(cv,(n%cols)*W,Math.floor(n/cols)*H,W,H);g.fillStyle='#000';g.font='13px sans-serif';g.fillText(c.n+' · '+pick[0],(n%cols)*W+6,Math.floor(n/cols)*H+14);
     const m=document.createElement('canvas');m.width=m.height=160;const mg=m.getContext('2d');const s=Math.min(cv.width,cv.height);mg.fillStyle='#dfeef8';mg.fillRect(0,0,160,160);
     const bb=it._bb;if(bb){const z=cv.width/Studio.dim().w;const cx=(bb.x+bb.w/2)*z,cy=(bb.y+bb.h/2)*z,ss=Math.max(bb.w,bb.h)*z*1.15;mg.drawImage(cv,cx-ss/2,cy-ss/2,ss,ss,0,0,160,160);}minis[c.id]=m.toDataURL('image/webp',.8);}}
  rec.pixelesModelo=pintado;rec.cambia=mov;rec.anim=pick[0];info[c.id]=rec;}
 window.__g=out.toDataURL();window.__m=minis;return info;}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg=await b.new_page(viewport={"width":1440,"height":860});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    pg.on("console",lambda m:errs.append(m.text[:200]) if m.type=="warning" and "rig" in m.text.lower() else None)
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000);await pg.wait_for_timeout(800)
    await pg.evaluate("window.__PF=%s"%json.dumps(os.environ.get("PREFIX","m3d_rig_")))
    info=await pg.evaluate(JS,IDS)
    open(os.path.join(D,"rigs3d.png"),"wb").write(base64.b64decode((await pg.evaluate("window.__g")).split(",")[1]))
    if os.environ.get("MINI"):
      for k,v in (await pg.evaluate("window.__m")).items():open("web/assets/miniaturas3d/%s.webp"%k,"wb").write(base64.b64decode(v.split(",")[1]))
    for k,v in info.items():print(k,json.dumps(v,ensure_ascii=False))
    bien=[k for k,v in info.items() if v["lista"] and v["anims"]>=7 and v["pixelesModelo"]>80]
    print("rigs con modelo visible y lista de animaciones: %d de %d"%(len(bien),len(info)))
    print("rigs que se mueven entre cuadros: %d de %d"%(sum(1 for v in info.values() if v["cambia"]>3),len(info)))
    print("errores:",errs);await b.close()
asyncio.run(main())

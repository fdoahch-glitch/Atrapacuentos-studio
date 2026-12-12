"""8 pasos de caminata a partir de un dibujo quieto de perfil, deformándolo con la malla 2D del programa (Mesh2D)."""
import sys,os,asyncio,base64
from playwright.async_api import async_playwright
SRC,OUT,PREF=sys.argv[1],sys.argv[2],sys.argv[3]
JS="""async([url,paso,alzar])=>{
 const im=await new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.src=url;});
 const pad=Math.round(im.height*.12),W=im.width+pad*2,H=im.height+pad*2;
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,pad,pad);
 const M2=Mesh2D,a=M2.analizar(x.getImageData(0,0,W,H).data,W,H),dir=M2.adivinarMirada(a);
 const aj=M2.ajustar('cuadrupedo',a,dir),J=aj.juntas,tam=Math.max(a.box.w,a.box.h),malla=M2.mallar(a.m,a.w,a.h,Math.max(6,Math.round(tam/90)));
 const pes=M2.calcularPesos(malla,J,{tam,suavidad:.03}),M=M2.prepararModelo(J),out=[];
 for(let k=0;k<8;k++){const est=M2.caminar(M,k/8*1.2,{dir,T:1.2,paso,alzar,bob:.01,cabeceo:.008});const P=M2.resolver(M,est),pos=M2.deformar(M,malla,pes,P);
  const o=document.createElement('canvas');o.width=W;o.height=H;M2.dibujarMalla(o.getContext('2d'),c,malla,pos,{});out.push(o.toDataURL('image/png'));}
 return {out,dir,grupos:aj.grupos,runs:aj.runs.length};}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=await b.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.Mesh2D",timeout=60000)
    url="data:image/webp;base64,"+base64.b64encode(open(SRC,"rb").read()).decode()
    r=await pg.evaluate(JS,[url,float(os.environ.get("PASO",".45")),float(os.environ.get("ALZAR",".14"))])
    os.makedirs(OUT,exist_ok=True)
    for k,d in enumerate(r["out"]):open(os.path.join(OUT,f"{PREF}{k+1}.png"),"wb").write(base64.b64decode(d.split(",")[1]))
    print("mira:",r["dir"],"grupos de patas:",r["grupos"],"pies:",r["runs"],"errores:",errs);await b.close()
asyncio.run(main())

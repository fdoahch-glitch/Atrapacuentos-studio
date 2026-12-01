"""Recorte por clic (SAM 2): tubería con un «Tauri» falso que devuelve máscaras simples (no prueba la calidad del modelo real,
   que se verificó aparte en el motor nativo). Comprueba: se entiende la imagen una vez, cada clic corre solo el decodificador,
   clic derecho quita zona, recorta al borde del objeto y ofrece guardar. Uso: python3 pruebas/ui/recorte_clic.py"""
import os,asyncio
from PIL import Image
from playwright.async_api import async_playwright
FALSO="""(()=>{window.__llamadas=[];
const rd=(b)=>{const dv=new DataView(b.buffer,b.byteOffset,b.byteLength),td=new TextDecoder();let p=0;const u=()=>{const v=dv.getUint32(p,true);p+=4;return v;};
  const lk=u(),clave=td.decode(b.subarray(p,p+lk));p+=lk;const n=u(),t={};
  for(let i=0;i<n;i++){const ln=u(),nom=td.decode(b.subarray(p,p+ln));p+=ln;const tipo=b[p];p+=1;const rk=u(),dims=[];for(let j=0;j<rk;j++)dims.push(u());const c=dims.reduce((a,x)=>a*x,1),by=c*(tipo?8:4);
    t[nom]={dims,raw:b.slice(p,p+by)};p+=by;}return {clave,t};};
const wr=(o)=>{const te=new TextEncoder(),ps=[];const u=n=>{const a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,n,true);return a;};ps.push(u(Object.keys(o).length));
  for(const [k,v] of Object.entries(o)){const nb=te.encode(k);ps.push(u(nb.length),nb,u(v.dims.length),...v.dims.map(u),new Uint8Array(v.datos.buffer));}
  let tot=0;for(const x of ps)tot+=x.length;const r=new Uint8Array(tot);let q=0;for(const x of ps){r.set(x,q);q+=x.length;}return r.buffer;};
window.__TAURI__={core:{invoke:async(c,a)=>{
  if(c==="paquetes_lista")return [{id:"sam2",nombre:"x",listos:1,total:1}];
  if(c==="paquetes_onnx"){const {clave,t}=rd(a);window.__llamadas.push(clave.split("!")[1]);
    if(clave.endsWith("encoder.onnx"))return wr({image_embed:{dims:[1,256,64,64],datos:new Float32Array(256*4096)},high_res_feats_0:{dims:[1,32,256,256],datos:new Float32Array(32*65536)},high_res_feats_1:{dims:[1,64,128,128],datos:new Float32Array(64*16384)}});
    const N=t.point_labels.dims[1],lab=new Float32Array(t.point_labels.raw.buffer,t.point_labels.raw.byteOffset,N),ult=lab[N-1];
    const lo=ult?96:112,hi=ult?160:144,m=new Float32Array(3*65536).fill(-5);for(let y=lo;y<hi;y++)for(let x=lo;x<hi;x++)m[2*65536+y*256+x]=5;
    return wr({masks:{dims:[1,3,256,256],datos:m},iou_predictions:{dims:[1,3],datos:new Float32Array([.1,.2,.9])}});}
  return null;}}};})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1200,"height":900});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}");await pg.add_init_script(FALSO)
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(8000);print("estado:",await pg.evaluate("[!!window.IAM,typeof IAM,window.IAM&&Object.keys(IAM).length]"),errs)
    Image.new("RGB",(400,300),(30,160,60)).save("/tmp/verde2.png")
    await pg.evaluate("IAM.abrirRecorte()");await pg.set_input_files(".ia-modal .sI","/tmp/verde2.png");await pg.wait_for_selector(".ia-modal .sC",state="visible")
    await pg.wait_for_function("document.querySelector('.ia-modal .sM').textContent.startsWith('Lista')",timeout=30000,polling=300)
    bb=await pg.locator(".ia-modal .sC").bounding_box()
    await pg.mouse.click(bb["x"]+bb["width"]/2,bb["y"]+bb["height"]/2);await pg.wait_for_function("!document.querySelector('.ia-modal .sB').disabled",timeout=30000,polling=300)
    await pg.click(".ia-modal .sB");t1=await pg.text_content(".ia-modal .sM");print("1 clic:",t1)
    await pg.mouse.click(bb["x"]+bb["width"]/2+5,bb["y"]+bb["height"]/2,button="right");await pg.wait_for_timeout(600)
    await pg.click(".ia-modal .sB");t2=await pg.text_content(".ia-modal .sM");print("tras clic derecho:",t2)
    ll=await pg.evaluate("window.__llamadas");print("llamadas:",ll)
    ok=("100×" in t1.replace("x","×") or "100" in t1) and "50" in t2 and ll[0].endswith("encoder.onnx") and ll.count("sam2.1_hiera_tiny.encoder.onnx")==1 and ll.count("sam2.1_hiera_tiny.decoder.onnx")==2
    print("recorta bien, entiende 1 vez y decodifica 2:",ok);await pg.wait_for_selector(".ia-modal .sG");print("ofrece guardar:",True)
    await pg.screenshot(path=os.path.join(os.path.dirname(__file__),"recorte_clic.png"));print("errores:",errs);await b.close()
asyncio.run(main())

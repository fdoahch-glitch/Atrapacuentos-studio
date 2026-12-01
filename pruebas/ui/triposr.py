"""3D desde imagen (TripoSR): se prueba todo el recorrido con un modelo FALSO (no hay modelo real aquí):
   el codificador devuelve un triplano que codifica coordenadas y el decodificador dibuja una esfera.
   Comprueba muestreo, malla cerrada con caras hacia afuera, .glb válido y que se agregue al proyecto.
   Uso: python3 pruebas/ui/triposr.py"""
import os,asyncio
from playwright.async_api import async_playwright
JS="""async()=>{
 const R=.87,C=40,H=64;
 window.__TAURI__={core:{invoke:async(cmd,body)=>{
  if(cmd==='paquetes_lista')return [{id:'triposr',listos:3,total:3}];
  const dv=new DataView(body.buffer,body.byteOffset,body.byteLength);let p=0;const ln=dv.getUint32(p,true);p+=4;const clave=new TextDecoder().decode(body.subarray(p,p+ln));p+=ln;
  const n=dv.getUint32(p,true);p+=4;const nl=dv.getUint32(p,true);p+=4;p+=nl;p+=1;const rk=dv.getUint32(p,true);p+=4;const dims=[];for(let i=0;i<rk;i++){dims.push(dv.getUint32(p,true));p+=4;}
  const cnt=dims.reduce((a,b)=>a*b,1);const dat=new Float32Array(cnt);for(let i=0;i<cnt;i++)dat[i]=dv.getFloat32(p+i*4,true);
  const te=new TextEncoder(),u32=v=>{const a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,v,true);return a;};
  const emp=(sal)=>{const parts=[u32(sal.length)];for(const s of sal){const nb=te.encode(s.nom);parts.push(u32(nb.length),nb,u32(s.dims.length),...s.dims.map(u32),new Uint8Array(s.datos.buffer));}let t=0;for(const x of parts)t+=x.length;const o=new Uint8Array(t);let q=0;for(const x of parts){o.set(x,q);q+=x.length;}return o;};
  if(clave.endsWith('triplane_q8.onnx')){ /* plano: canal0 = u (ancho), canal1 = v (alto) */
    const tri=new Float32Array(3*C*H*H);for(let pl=0;pl<3;pl++)for(let y=0;y<H;y++)for(let x=0;x<H;x++){tri[((pl*C+0)*H+y)*H+x]=(2*x+1)/H-1;tri[((pl*C+1)*H+y)*H+x]=(2*y+1)/H-1;tri[((pl*C+2)*H+y)*H+x]=1;}
    return emp([{nom:'triplane',dims:[1,3,C,H,H],datos:tri}]);}
  const N=dims[0],d=new Float32Array(N),c=new Float32Array(N*3);
  for(let i=0;i<N;i++){const f=dat.subarray(i*3*C,(i+1)*3*C),x=f[0],y=f[1],z=f[C+1];const r=Math.hypot(x,y,z);d[i]=(r<.5&&f[2]>.99&&f[C+2]>.99&&f[2*C+2]>.99)?100:0;c[i*3]=.9;c[i*3+1]=.2;c[i*3+2]=.1;}
  return emp([{nom:'density',dims:[N,1],datos:d},{nom:'color',dims:[N,3],datos:c}]);}}};
 const cv=document.createElement('canvas');cv.width=cv.height=200;const g=cv.getContext('2d');g.fillStyle='#c33';g.fillRect(50,40,100,120);
 const out=await TripoSR.generar(cv,{res:48,nombre:'prueba'});
 /* leer el glb */
 const b=out.glb,dv=new DataView(b.buffer,b.byteOffset,b.byteLength);const jl=dv.getUint32(12,true);const J=JSON.parse(new TextDecoder().decode(b.subarray(20,20+jl)));
 const o=20+jl+8,nv=J.accessors[0].count,ni=J.accessors[2].count;
 const pos=new Float32Array(b.buffer.slice(b.byteOffset+o,b.byteOffset+o+nv*12)),idx=new Uint32Array(b.buffer.slice(b.byteOffset+o+nv*24,b.byteOffset+o+nv*24+ni*4));
 let rmin=9,rmax=0;for(let i=0;i<nv;i++){const r=Math.hypot(pos[i*3],pos[i*3+1],pos[i*3+2]);rmin=Math.min(rmin,r);rmax=Math.max(rmax,r);}
 /* cerrada: cada arista aparece 2 veces (una por sentido) ; hacia afuera: normal·posición > 0 */
 const ar=new Map();let afuera=0,total=0;
 for(let t=0;t<ni;t+=3){const a=idx[t],b2=idx[t+1],c2=idx[t+2];for(const [u,v] of [[a,b2],[b2,c2],[c2,a]]){const k=u+'_'+v;ar.set(k,(ar.get(k)||0)+1);}
  const P=i=>[pos[i*3],pos[i*3+1],pos[i*3+2]],A=P(a),B=P(b2),Cc=P(c2),e1=B.map((v,i)=>v-A[i]),e2=Cc.map((v,i)=>v-A[i]);
  const nrm=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const cen=A.map((v,i)=>(v+B[i]+Cc[i])/3);
  if(nrm[0]*cen[0]+nrm[1]*cen[1]+nrm[2]*cen[2]>0)afuera++;total++;}
 let abiertas=0;for(const [k,v] of ar){const [u,w]=k.split('_');if(!ar.has(w+'_'+u))abiertas++;}
 return {magia:dv.getUint32(0,true)===0x46546C67,nv,caras:total,rmin,rmax,esperado:.5*R,afuera,abiertas}}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox"])
    pg=await b.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(2500)
    r=await pg.evaluate(JS);print("malla:",r)
    assert r["magia"] and r["caras"]>500
    assert abs(r["rmin"]-r["esperado"])<.03 and abs(r["rmax"]-r["esperado"])<.03,"la esfera debe medir el radio esperado (muestreo del triplano bien hecho)"
    assert r["afuera"]==r["caras"],"todas las caras deben mirar hacia afuera"
    assert r["abiertas"]==0,"la malla debe estar cerrada"
    await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(800)
    n=await pg.evaluate("()=>{const a=Serie.curScene().items.length;Serie.addModeloGlb('prueba','data:model/gltf-binary;base64,AAAA');return Serie.curScene().items.length-a}")
    print("modelo agregado al proyecto:",n);assert n==1
    print("errores:",errs);await b.close()
asyncio.run(main())

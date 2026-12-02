"""Editor avanzado de personajes: cabeza, hocico, cuello (base/cabeza), patas (muslo/canilla), cola, pintura por zonas y forma de caminar.
   Uso: python3 pruebas/ui/editor_avanzado.py"""
import os,asyncio
from playwright.async_api import async_playwright
JS="""()=>{
 const CA=CreadorArte;const bbox=c=>{const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}return {w:(x1-x0+1)/2,h:(y1-y0+1)/2,x0,y0}};
 const cnt=(tipo,P,pieza)=>{const d=CA.criatura(tipo,P),p=d.piezas.find(q=>q.n===pieza),c=p.img,g=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<g.length;i+=4)if(g[i]>40)n++;return n/4};
 const med=(tipo,P,pieza)=>{const d=CA.criatura(tipo,P);const p=d.piezas.find(q=>q.n===pieza);return bbox(p.img)};
 const dom=(tipo,P,pieza)=>{const d=CA.criatura(tipo,P),p=d.piezas.find(q=>q.n===pieza),c=p.img,g=c.getContext('2d').getImageData(0,0,c.width,c.height).data,m=new Map();for(let i=0;i<g.length;i+=16){if(g[i+3]<200)continue;const k=(g[i]>>4)+','+(g[i+1]>>4)+','+(g[i+2]>>4);m.set(k,(m.get(k)||0)+1);}return m.size};
 const base={esp:'caballo'};const B=Object.assign({},CA.BASE.cuadrupedo,base);
 const R={};
 R.cabeza=[cnt('cuadrupedo',Object.assign({},B,{cabeza_tam:.6}),'cabeza'),cnt('cuadrupedo',Object.assign({},B,{cabeza_tam:1.5}),'cabeza')];
 R.hocico=[med('cuadrupedo',Object.assign({},B,{hocico_largo:.5}),'cabeza').w,med('cuadrupedo',Object.assign({},B,{hocico_largo:1.8}),'cabeza').w];
 const alto=P=>{const d=CA.criatura('cuadrupedo',P);let top=1e9;for(const p of d.piezas){if(['sombra'].includes(p.n))continue;const b=bbox(p.img);if(b.h>0)top=Math.min(top,p.y+b.y0/2);}return top};
 R.cuello=[alto(Object.assign({},B,{cuello_largo:.4})),alto(Object.assign({},B,{cuello_largo:2.2}))];
 R.canilla=[med('cuadrupedo',Object.assign({},B,{canilla_g:.6}),'canilla_delantera').w,med('cuadrupedo',Object.assign({},B,{canilla_g:1.8}),'canilla_delantera').w];
 R.muslo=[med('cuadrupedo',Object.assign({},B,{muslo_g:.6}),'muslo_trasera').w,med('cuadrupedo',Object.assign({},B,{muslo_g:1.8}),'muslo_trasera').w];
 const G=Object.assign({},CA.BASE.cuadrupedo,{esp:''});R.cola=[med('cuadrupedo',Object.assign({},G,{cola_largo:.5}),'cola').w,med('cuadrupedo',Object.assign({},G,{cola_largo:1.8}),'cola').w];
 R.zona=[dom('cuadrupedo',Object.assign({},B,{patron:'liso'}),'cabeza'),dom('cuadrupedo',Object.assign({},B,{patron:'liso',patron_cabeza:'franjas',c3_cabeza:'#ff0000'}),'cabeza')];
 R.zonaColor=[dom('cuadrupedo',B,'cuerpo'),dom('cuadrupedo',Object.assign({},B,{c_cuerpo:'#00aa00'}),'cuerpo')];
 for(const t of ['bipedo','reptil']){const b=Object.assign({},CA.BASE[t]);R[t]=[CA.criatura(t,b).piezas.length,CA.criatura(t,Object.assign({},b,{cabeza_tam:1.4,hocico_largo:1.5,cuello_largo:1.5,cola_largo:1.4})).piezas.length];}
 return R}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1400,"height":900});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000,polling=300)
    await pg.wait_for_timeout(800)
    R=await pg.evaluate(JS);print(R)
    assert R["cabeza"][1]>R["cabeza"][0]*1.5,"la cabeza debe agrandar y achicar"
    assert R["hocico"][1]>R["hocico"][0]*1.1,"el hocico debe alargar"
    assert R["cuello"][0]>R["cuello"][1]+30,"el cuello largo debe subir la cabeza"
    assert R["canilla"][1]>R["canilla"][0]*1.3 and R["muslo"][1]>R["muslo"][0]*1.2,"las patas deben engrosar"
    assert R["cola"][1]>R["cola"][0]*1.3,"la cola debe alargar"
    assert R["zona"][1]>R["zona"][0]+1,"el dibujo en la cabeza debe cambiar solo esa zona"
    assert R["zonaColor"][0]>=1
    # editor + pestañas + caminar + aceptar
    await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(800)
    await pg.evaluate("Creador._editor({tipo:'cuadrupedo',pal:{esp:'sauro'}})");await pg.wait_for_selector("#crTabs button");await pg.wait_for_timeout(600)
    tabs=await pg.evaluate("[...document.querySelectorAll('#crTabs button')].map(b=>b.textContent)");print("pestañas:",tabs)
    for t in ["Cuello","Patas","Pintura por zonas","🚶 Cómo camina"]:assert t in tabs,t
    await pg.click("#crTabs button:has-text('Cuello')");n=await pg.evaluate("document.querySelectorAll('#crCtl input[type=range]').length");print("controles de cuello:",n);assert n==3
    await pg.evaluate("const i=document.querySelector('#crCtl input[type=range]');i.value=1.6;i.dispatchEvent(new Event('input'))")
    assert await pg.evaluate("Creador._estado().P.cuello_largo")==1.6
    await pg.click("#crTabs button:has-text('Cómo camina')");await pg.select_option("#crCtl select","trote")
    await pg.evaluate("const i=document.querySelectorAll('#crCtl input[type=range]')[5];i.value=1.4;i.dispatchEvent(new Event('input'))")
    await pg.fill("#crNom","Prueba largo");await pg.click("#crOk");await pg.wait_for_timeout(800)
    r=await pg.evaluate("(()=>{const it=Serie.curItem(),c=Serie.proj.ciclos||{};return {ciclo:it.ciclo,g:it.ciclo&&c[it.ciclo]&&c[it.ciclo].g,cl:it.pal.cuello_largo}})()");print("guardado:",r)
    assert r["ciclo"] and r["ciclo"].startswith("mio_") and r["g"]["stride"]==1.4 and r["g"]["hz"]==1.4 and r["cl"]==1.6
    # 3D con los ajustes
    ok=await pg.evaluate("""()=>{const B=window.BabylonMotor,cv=document.createElement('canvas'),en=new B.Engine(cv,true),sc=new B.Scene(en);const m=Criatura3D.construir(B,sc,'cuadrupedo',Object.assign({},CreadorArte.BASE.cuadrupedo,{esp:'sauro',cabeza_tam:1.4,cuello_largo:1.5,cola_largo:1.4}));return !!m}""");print("3D construye:",ok);assert ok
    print("errores:",errs);await b.close()
asyncio.run(main())

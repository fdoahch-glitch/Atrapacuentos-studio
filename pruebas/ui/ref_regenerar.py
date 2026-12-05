"""Fase 3: imagen de referencia (tela de cebolla) + Regenerar. El «dibujo» de referencia es la silueta de un animal con otras proporciones;
   el personaje debe parecerse más después de regenerar. Uso: python3 pruebas/ui/ref_regenerar.py"""
import os,asyncio
from playwright.async_api import async_playwright
JS="""async()=>{
 const CA=CreadorArte,RA=RefAjuste,B=Object.assign({},CA.BASE.cuadrupedo,{esp:'caballo'});
 const objetivo=Object.assign({},B,{cuello_largo:1.8,patas:1.3,cola_largo:1.6,cabeza_tam:1.3,cuerpo_largo:1.2});
 const dT=CA.criatura('cuadrupedo',objetivo),sil=RA.silueta(dT);
 /* imagen de referencia: la silueta del objetivo, pintada de rojo, recortada y a tamaño grande */
 const bb=RA.cajaDe(sil),im=document.createElement('canvas');im.width=bb.w*4;im.height=bb.h*4;const g=im.getContext('2d');g.drawImage(sil,bb.x,bb.y,bb.w,bb.h,0,0,im.width,im.height);g.globalCompositeOperation='source-in';g.fillStyle='#b33';g.fillRect(0,0,im.width,im.height);
 const d0=CA.criatura('cuadrupedo',B),bT=RA.cajaDe(sil),rc={x:bT.x/.25,y:bT.y/.25,w:bT.w/.25,h:bT.h/.25};const t0=performance.now();
 const ini=RA.iou(RA.silueta(d0),RA.mascara(im,rc,false,d0));
 const r=await RA.ajustar('cuadrupedo',B,im,rc,false,null,{especie:false,fijo:true});
 return {ini,fin:r.iou,P:r.P,ms:Math.round(performance.now()-t0)}}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page(viewport={"width":1400,"height":900});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:250]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_function("window.__serieReady",timeout=60000,polling=300);await pg.wait_for_timeout(800)
    r=await pg.evaluate(JS);print("tiempo ms:",r["ms"]);print("IoU antes:",round(r["ini"],3),"después:",round(r["fin"],3));print({k:v for k,v in r["P"].items() if k in["cuello_largo","patas","cola_largo","cabeza_tam","cuerpo_largo","hocico_largo"]})
    assert r["fin"]>r["ini"]+.08 and r["fin"]>.8,"regenerar debe acercar la silueta a la imagen"
    assert r["P"].get("cuello_largo",1)>1.3,"el cuello debe alargarse como en la imagen"
    # editor: subir la imagen real (Aracar) y regenerar desde la interfaz
    await pg.click("#inNuevo");await pg.click("#tAn");await pg.click("[data-estilo='2d']");await pg.click("text=Crear lienzo en blanco");await pg.wait_for_timeout(800)
    await pg.evaluate("Creador._editor({tipo:'cuadrupedo',pal:{esp:'caballo'}})");await pg.wait_for_selector("#crTabs button");await pg.wait_for_timeout(800)
    await pg.click("#crTabs button:has-text('Imagen de referencia')")
    img=os.path.join(os.path.dirname(os.path.abspath(__file__)),"ata_perfil.png")
    async with pg.expect_file_chooser() as fc:
      await pg.click("#crCtl button:has-text('Subir imagen de referencia')")
    await (await fc.value).set_files(img);await pg.wait_for_function("Creador._estado().ref",timeout=10000)
    await pg.wait_for_selector("#crCtl button:has-text('Regenerar')")
    # el dibujo superpuesto coincide con el personaje: la caja del personaje en pantalla = la prevista
    chk=await pg.evaluate("""()=>{const E=Creador._estado(),cv=document.getElementById('crPv'),g=cv.getContext('2d');const sh=E.ref.show;E.ref.show=false;E.accion='quieto';return new Promise(res=>setTimeout(()=>{const W=cv.width,H=cv.height,d=g.getImageData(0,0,W,H).data;let x0=W,x1=-1,y1=-1;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>60){if(x<x0)x0=x;if(x>x1)x1=x;if(y>y1)y1=y;}
      const dd=E.def,s=Math.min(.9*W/dd.w,.86*H/dd.h),ax=W/2-(dd.w/2-dd.feet[0])*s,ay=H*.93,b=RefAjuste.cajaDe(RefAjuste.silueta(dd)),px0=ax+(b.x/.25-dd.feet[0])*s,py1=ay+((b.y+b.h)/.25-dd.feet[1])*s;E.ref.show=sh;res({x0,y1,px0,py1})},400))}""")
    print("caja en pantalla vs prevista:",chk);assert abs(chk["x0"]-chk["px0"])<8 and abs(chk["y1"]-chk["py1"])<8,"el mapeo del dibujo de fondo debe coincidir"
    antes=await pg.evaluate("Creador._estado().P.cuello_largo");
    await pg.click("#crCtl button:has-text('Regenerar')");await pg.wait_for_function("document.querySelector('#crCtl').innerText.includes('Listo')",timeout=120000)
    txt=await pg.evaluate("document.querySelector('#crCtl').innerText.split('\\n').find(t=>t.startsWith('Listo'))");print(txt)
    P=await pg.evaluate("Creador._estado().P");print({k:P.get(k) if hasattr(P,'get') else P[k] for k in ['cuello_largo','patas','cola_largo','cabeza_tam'] if k in P})
    await pg.screenshot(path=os.path.join(os.path.dirname(os.path.abspath(__file__)),"ref_regenerar.png"))
    await pg.click("#crCtl button:has-text('Tomar colores')");c1=await pg.evaluate("Creador._estado().P.c1");print("c1 de la imagen:",c1);assert c1
    await pg.click("#crCtl button:has-text('Deshacer')");
    await pg.fill("#crNom","Con referencia");await pg.click("#crOk");await pg.wait_for_timeout(600)
    ok=await pg.evaluate("!('_antesRegenerar' in Serie.curItem().pal)");assert ok
    print("errores:",errs);await b.close()
asyncio.run(main())

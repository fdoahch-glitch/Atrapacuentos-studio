"""Partes intercambiables entre especies (2D y 3D) y mandíbula 3D que abre.
   Uso: python3 pruebas/ui/mezcla_3d.py"""
import os,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=await b.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.add_init_script("try{localStorage.atr_tutorial=1}catch(e){}")
    await pg.goto("http://localhost:8765/index.html");await pg.wait_for_timeout(2500)
    r=await pg.evaluate("""()=>{const CA=CreadorArte,T=CA.TABLAS,P={esp:'caballo',parte_patas:'sauro',parte_cola:'cocodrilo'};const E=CA.mezclar(T.ESP,P);
      const d=CA.criatura('cuadrupedo',P);const B=window.BabylonMotor,cv=document.createElement('canvas'),en=new B.Engine(cv,true),sc=new B.Scene(en);
      const m=Criatura3D.construir(B,sc,'cuadrupedo',Object.assign({},P));m.animar(0,0,0);const a=m.mandibula.rotation.z;m.animar(0,0,1);
      return {hr:E.hr,pieS:E.pieS,cuelloS:E.cuelloS,piezas:d.piezas.length,mand:[a,m.mandibula.rotation.z]}}""")
    print("mezcla:",r)
    assert r["hr"]==39 and r["pieS"]==1 and not r["cuelloS"],"cabeza de caballo con patas de cuello largo"
    assert r["mand"][1]<r["mand"][0]-.3,"la mandíbula 3D debe abrir"
    print("mandíbula 3D abre:",r["mand"]);print("errores:",errs);await b.close()
asyncio.run(main())

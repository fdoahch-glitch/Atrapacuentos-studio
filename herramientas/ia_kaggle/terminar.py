"""Toma lo que devolvió Kaggle, quita el fondo blanco y arma la hoja «referencia | Kaggle».
Uso: python3 -I terminar.py pedido.json CARPETA_DE_KAGGLE"""
import sys, os, json, shutil
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, "..", ".."))
sys.path.insert(0, os.path.join(RAIZ, "herramientas", "ia_personajes"))
from generar import fondo_transparente, hoja_comparar

def main():
    pedido = json.load(open(sys.argv[1], encoding="utf-8")); bajado = sys.argv[2]
    salida = os.path.join(AQUI, "resultados"); os.makedirs(salida, exist_ok=True)
    for f in ("registro.txt", "resultado.json"):
        if os.path.exists(os.path.join(bajado, f)): shutil.copy(os.path.join(bajado, f), os.path.join(salida, f))
    pares = []
    for t in pedido["trabajos"]:
        crudo = os.path.join(bajado, f"{t['personaje']}__{t['casilla']}.png")
        if not os.path.exists(crudo):
            print("No volvió el dibujo de", t["personaje"], t["casilla"]); continue
        carpeta = os.path.join(salida, t["personaje"]); os.makedirs(carpeta, exist_ok=True)
        destino = os.path.join(carpeta, t["casilla"] + ".webp")
        fondo_transparente(Image.open(crudo)).save(destino, "WEBP", quality=92, method=6)
        pares.append((f"{t['personaje']}/{t['casilla']}", os.path.join(RAIZ, t["referencia"]), destino))
        print("ok", destino)
    if pares:
        hoja_comparar(pares, os.path.join(salida, "antes_despues.png"))
    else:
        sys.exit("Kaggle no devolvió ningún dibujo: revisar resultados/registro.txt")

if __name__ == "__main__":
    main()

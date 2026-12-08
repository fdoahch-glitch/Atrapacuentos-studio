"""Arma la carpeta que se sube a Kaggle: el script kaggle_dibujar.py con el pedido (y las referencias) adentro,
más kernel-metadata.json. Uso: python3 -I preparar.py pedido.json CARPETA_SALIDA
Necesita la variable KAGGLE_USERNAME."""
import sys, os, io, json, base64
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, "..", ".."))
sys.path.insert(0, os.path.join(RAIZ, "herramientas", "ia_personajes"))
from generar import describir_pose, ESTILO  # mismas descripciones y estilo que la herramienta de Cloudflare

def ref_b64(path, lado=768):
    im = Image.open(path).convert("RGBA"); im.thumbnail((lado, lado), Image.LANCZOS)
    fondo = Image.new("RGB", im.size, "white"); fondo.paste(im, (0, 0), im)
    b = io.BytesIO(); fondo.save(b, "PNG"); return base64.b64encode(b.getvalue()).decode()

def main():
    pedido = json.load(open(sys.argv[1], encoding="utf-8")); carpeta = sys.argv[2]
    usuario = os.environ.get("KAGGLE_USERNAME", "").strip()
    if not usuario:
        sys.exit("Falta el secreto KAGGLE_USERNAME en GitHub (Settings → Secrets and variables → Actions).")
    animales = json.load(open(os.path.join(RAIZ, "herramientas/ia_personajes/personajes.json"), encoding="utf-8"))["_desde_cero"]["animales"]
    trabajos = []
    for t in pedido["trabajos"]:
        desc = animales.get(t["personaje"], t.get("descripcion", t["personaje"]))
        cabeza = t["casilla"].startswith("cab")
        prompt = (f"Draw the exact same character as in the reference image ({desc}): {describir_pose(t['casilla'])}. "
                  f"Keep exactly the same design, proportions, markings and colors. Style: {ESTILO}.")
        trabajos.append(dict(t, prompt=prompt, ref_b64=ref_b64(os.path.join(RAIZ, t["referencia"])),
                             ancho=1024, alto=1024 if cabeza else 640))
    datos = base64.b64encode(json.dumps({"rapido": pedido.get("rapido", True), "trabajos": trabajos}).encode()).decode()
    os.makedirs(carpeta, exist_ok=True)
    codigo = open(os.path.join(AQUI, "kaggle_dibujar.py"), encoding="utf-8").read().replace("__PEDIDO__", datos)
    open(os.path.join(carpeta, "dibujar.py"), "w", encoding="utf-8").write(codigo)
    meta = {"id": f"{usuario}/atrapacuentos-dibujar", "title": "atrapacuentos-dibujar", "code_file": "dibujar.py",
            "language": "python", "kernel_type": "script", "is_private": True, "enable_gpu": True,
            "enable_internet": True, "machine_shape": "NvidiaTeslaT4",
            "dataset_sources": [], "competition_sources": [], "kernel_sources": [], "model_sources": []}
    json.dump(meta, open(os.path.join(carpeta, "kernel-metadata.json"), "w"), indent=1)
    print(meta["id"])

if __name__ == "__main__":
    main()

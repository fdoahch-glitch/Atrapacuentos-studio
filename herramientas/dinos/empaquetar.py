"""Pasa las definiciones generadas por construir.py a web/assets/dinos/: piezas en WebP (mucho más livianas) + un índice.
Uso: python herramientas/dinos/empaquetar.py <carpeta_defs> web/assets/dinos"""
import base64, io, json, os, sys
from PIL import Image
ent, sal = sys.argv[1], sys.argv[2]; os.makedirs(sal, exist_ok=True)
indice = []; tot = 0
for f in sorted(os.listdir(ent)):
    if not f.endswith(".json"): continue
    d = json.load(open(os.path.join(ent, f)))
    def webp(u):
        im = Image.open(io.BytesIO(base64.b64decode(u.split(",", 1)[1]))).convert("RGBA"); b = io.BytesIO()
        im.save(b, "WEBP", quality=88, method=6); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
    for p in d["piezas"]:
        if isinstance(p.get("img"), str) and p["img"].startswith("data:image/png"): p["img"] = webp(p["img"])
    id_ = f[:-5]; n = "Dinosaurio " + str(len(indice) + 1)
    d["n"] = n; d["id"] = "din_" + id_.split("_")[0]
    txt = json.dumps(d, separators=(",", ":")); open(os.path.join(sal, id_ + ".json"), "w").write(txt); tot += len(txt)
    indice.append({"id": d["id"], "n": n, "archivo": id_ + ".json", "kb": len(txt) // 1024})
json.dump(indice, open(os.path.join(sal, "indice.json"), "w"), ensure_ascii=False, indent=1)
print(len(indice), "dinosaurios,", tot // 1024, "KB en total")

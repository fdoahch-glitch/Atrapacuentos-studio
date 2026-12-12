"""Pasa los 36 dibujos aprobados de un animal (resultados/<animal>) al programa (web/assets/<animal>/w).
Cada dibujo de cuerpo entero queda de 560 px de alto y cada cabeza de 900 px, así no cambia de tamaño al caminar o girar
(la IA no siempre dibuja al animal del mismo tamaño). Uso: python3 -I herramientas/ia_personajes/pasar_al_programa.py lobo:tq_c,arriba cerdo:arriba   (después de «:» las casillas que NO se pasan porque salieron mal)"""
import sys, os
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(os.path.join(AQUI, "..", ".."))
CASILLAS = ([f"perfil_c{k}" for k in range(1, 9)] + [f"perfil_a{k}" for k in range(1, 9)] +
            ["qp_c", "qp_m", "qp_a", "qp_o", "cabp_c", "cabp_m", "cabp_a", "cabp_o", "cabf_c", "cabf_m", "cabf_a", "cabf_o",
             "frente_c", "frente_w1", "frente_w2", "tq_c", "tq_a", "tqe", "espalda", "arriba"])
for arg in sys.argv[1:]:
    animal, _, malas = arg.partition(":"); malas = set(filter(None, malas.split(",")))
    src = os.path.join(AQUI, "resultados", animal); dst = os.path.join(RAIZ, "web", "assets", animal, "w"); os.makedirs(dst, exist_ok=True)
    for cas in CASILLAS:
        if cas in malas:
            if os.path.exists(os.path.join(dst, cas + ".webp")): os.remove(os.path.join(dst, cas + ".webp"))
            continue
        im = Image.open(os.path.join(src, cas + ".webp")).convert("RGBA")
        caja = im.getbbox()
        if caja: im = im.crop(caja)
        alto = 900 if cas.startswith("cab") else 560
        im = im.resize((max(1, round(im.width * alto / im.height)), alto), Image.LANCZOS)
        im.save(os.path.join(dst, cas + ".webp"), "WEBP", quality=88, method=6)
    print(animal, "->", dst, len(CASILLAS) - len(malas), "dibujos; sin:", sorted(malas))

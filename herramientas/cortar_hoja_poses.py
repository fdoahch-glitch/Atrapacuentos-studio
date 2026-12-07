"""Corta las hojas del Gonkoken en 36 dibujos sueltos, fondo blanco -> transparente, espejo para que miren a la izquierda,
y normaliza tamaño y línea del suelo. Uso: python3 -I cortar.py <carpeta_in> <carpeta_out>"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd

IN, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

def fondo_transparente(rgb):
    a = rgb.astype(np.float32)
    mn = a.min(axis=2); mx = a.max(axis=2)
    blanco = (mn > 228) & (mx - mn < 22)
    lab, n = nd.label(blanco)
    borde = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(borde))
    fg = ~bg
    # suaviza el borde: los pixeles del fondo pegados al dibujo quedan semitransparentes y se "desblanquean"
    cerca = nd.binary_dilation(fg, iterations=2) & bg
    alpha = np.where(fg, 1.0, 0.0)
    alpha[cerca] = np.clip((255 - mn[cerca]) / 60.0, 0, 1)
    out = a.copy()
    m = (alpha > 0) & (alpha < 1)
    for c in range(3):
        ch = out[..., c]
        ch[m] = np.clip((ch[m] - (1 - alpha[m]) * 255) / alpha[m], 0, 255)
    return np.dstack([out, alpha * 255]).astype(np.uint8), fg

def cortar_hoja(path, filas, cols):
    im = np.array(Image.open(path).convert("RGB"))
    rgba, fg = fondo_transparente(im)
    lab, n = nd.label(fg)
    H, W = fg.shape
    tam = nd.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
    cen = nd.center_of_mass(np.ones_like(lab), lab, index=np.arange(1, n + 1))
    celdas = {}
    for i, (s, (cy, cx)) in enumerate(zip(tam, cen)):
        if s < 25: continue  # polvo
        r, c = int(cy // (H / filas)), int(cx // (W / cols))
        celdas.setdefault((r, c), []).append(i + 1)
    res = {}
    for (r, c), ids in celdas.items():
        m = np.isin(lab, ids)
        # incluye el borde suave alrededor
        m2 = nd.binary_dilation(m, iterations=3)
        ys, xs = np.where(m2)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        pz = rgba[y0:y1, x0:x1].copy()
        pz[..., 3] = np.where(m2[y0:y1, x0:x1], pz[..., 3], 0)
        res[(r, c)] = Image.fromarray(pz, "RGBA")
    return res

A = cortar_hoja(os.path.join(IN, "20baff02-gonkoken_36_gemini.jpg"), 6, 6)
Cc = cortar_hoja(os.path.join(IN, "cd02d566-gonkoken_caminata_8pasos_v2.jpg"), 2, 4)
print("hoja 36:", len(A), "dibujos | hoja caminata:", len(Cc), "dibujos")

MAPA_A = {}
for k in range(6): MAPA_A[(2, k)] = f"perfil_a{k+1}"
MAPA_A[(3, 0)] = "perfil_a7"; MAPA_A[(3, 1)] = "perfil_a8"
for k, s in enumerate(["qp_c", "qp_m", "qp_a", "qp_o"]): MAPA_A[(1, k + 2)] = s
for k, s in enumerate(["cabp_c", "cabp_m", "cabp_a", "cabp_o"]): MAPA_A[(3, k + 2)] = s
for k, s in enumerate(["cabf_c", "cabf_m", "cabf_a", "cabf_o", "frente_c", "frente_w1"]): MAPA_A[(4, k)] = s
for k, s in enumerate(["frente_w2", "tq_c", "tq_a", "tqe", "espalda", "arriba"]): MAPA_A[(5, k)] = s
ESPEJO = lambda s: s.startswith(("perfil_", "qp_", "cabp_")) or s in ("tqe", "arriba")

dib = {}
for rc, s in MAPA_A.items(): dib[s] = A[rc]
for k in range(8): dib[f"perfil_c{k+1}"] = Cc[(k // 4, k % 4)]
for s in list(dib):
    if ESPEJO(s): dib[s] = dib[s].transpose(Image.FLIP_LEFT_RIGHT)

# escala: los dibujos de la hoja de 36 se agrandan todos por el mismo factor (se conservan sus proporciones entre sí);
# la caminata de la otra hoja se ajusta al mismo largo (hocico-cola) que los pasos de la hoja de 36.
ANCHO = 760
perfA = [dib[f"perfil_a{k}"] for k in range(1, 9)] + [dib[s] for s in ("qp_c", "qp_m", "qp_a", "qp_o")]
anchoA = float(np.median([d.width for d in perfA]))
kA = ANCHO / anchoA
anchoC = float(np.median([dib[f"perfil_c{k}"].width for k in range(1, 9)]))
kC = ANCHO / anchoC
print(f"factor hoja 36: x{kA:.2f} | factor caminata: x{kC:.2f}")
esc = {s: (kC if s.startswith("perfil_c") else kA) for s in dib}
for s, d in dib.items():
    dib[s] = d.resize((max(1, round(d.width * esc[s])), max(1, round(d.height * esc[s]))), Image.LANCZOS)

# hojas del mismo tamaño por grupo, con los pies en el borde de abajo (línea del suelo) y centradas a lo ancho:
# así no saltan ni cambian de tamaño al pasar de un cuadro a otro.
GRUPOS = {"perfil": [s for s in dib if s.startswith(("perfil_", "qp_"))],
          "cabeza": [s for s in dib if s.startswith(("cabp_", "cabf_"))]}
GRUPOS["otros"] = [s for s in dib if s not in GRUPOS["perfil"] + GRUPOS["cabeza"]]
info = {}
for g, L in GRUPOS.items():
    W = max(dib[s].width for s in L) + 20; H = max(dib[s].height for s in L) + 10
    for s in L:
        d = dib[s]; hoja = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        hoja.paste(d, ((W - d.width) // 2, H - d.height), d)
        hoja.save(os.path.join(OUT, s + ".png"))
        info[s] = [W, H]
    print(g, len(L), "dibujos en hojas de", W, "x", H)
json.dump(info, open(os.path.join(OUT, "tamanos.json"), "w"))
print("total:", len(dib))

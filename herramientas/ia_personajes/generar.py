"""Vuelve a dibujar poses de un personaje con IA (FLUX.2 klein 4B en Cloudflare Workers AI, capa gratis).

La IA NO inventa un personaje nuevo: recibe el dibujo actual de la pose (forma) y los dibujos "modelo"
aprobados (diseño y colores), y devuelve la misma pose dibujada limpia, con el diseño aprobado.
Después se quita el fondo blanco (PNG/WebP transparente) y se arma una hoja «antes | después».

Uso (lo corre GitHub Actions, ver .github/workflows/ia-personajes.yml):
  python3 -I herramientas/ia_personajes/generar.py herramientas/ia_personajes/pedido.json
Necesita las variables CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN (secretos del repositorio).
"""
import sys, os, io, json, math, time
import numpy as np
import requests
from PIL import Image, ImageDraw
from scipy import ndimage as nd

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, "..", ".."))
MODELO = "@cf/black-forest-labs/flux-2-klein-4b"
# precio en «neurons» según https://developers.cloudflare.com/workers-ai/platform/pricing/ (capa gratis: 10.000 al día)
N_TESELA_SALIDA, N_TESELA_ENTRADA = 26.05, 5.37

ESTILO = ("flat 2D children's cartoon illustration, cute and friendly, rounded simple shapes, bright saturated flat colors, "
          "minimal soft shading, big expressive eyes, clean even dark outline, plain pure white background, "
          "full character visible and not cropped, no text, no shadow on the ground")

# qué dice cada casilla (los mismos nombres que web/js/actor_poses.js)
def describir_pose(cas):
    boca = {"c": "mouth closed, gentle smile", "a": "mouth wide open as if talking", "m": "mouth half open",
            "o": "eyes closed, mouth closed, calm"}
    if cas.startswith("perfil_c") or cas.startswith("perfil_a"):
        k = int(cas[-1]); b = boca["a" if cas.startswith("perfil_a") else "c"]
        return f"full body side view walking, step {k} of an 8-frame walk cycle, {b}"
    if cas.startswith("qp_"): return f"full body side view standing still, {boca[cas[-1]]}"
    if cas.startswith("cabp_"): return f"close-up of the head and neck only, side view facing left, {boca[cas[-1]]}"
    if cas.startswith("cabf_"): return f"close-up of the head and neck only, front view, {boca[cas[-1]]}"
    if cas.startswith("frente_w"): return "full body front view walking toward the viewer"
    if cas == "frente_c": return "full body front view standing still with the four legs straight, looking straight at the viewer, mouth closed"
    if cas == "frente_a": return "full body front view standing, mouth open as if talking"
    if cas == "modelo": return "full body side view standing, facing left, mouth closed, gentle smile"
    if cas == "tq_c": return "full body three-quarter front view, mouth closed"
    if cas == "tq_a": return "full body three-quarter front view, mouth open as if talking"
    if cas == "tqe": return ("full body three-quarter back view: we see the back, the rump and the tail closest to us, "
                             "the head turned away toward the left, the face is NOT visible")
    if cas == "espalda": return ("full body seen from directly behind: we see the rump, the tail and the back of the head and ears, "
                                 "the face is NOT visible")
    if cas == "arriba": return ("bird's-eye view: the camera is directly above looking straight down, we see only the top of the back, "
                                "the top of the head with both ears, and the tail; the legs are hidden under the body, NOT a side view")
    return ""

def ref_png(path, lado=504):
    """imagen de referencia: fondo blanco y menos de 512x512 (límite del modelo)"""
    im = Image.open(path).convert("RGBA")
    im.thumbnail((lado, lado), Image.LANCZOS)
    fondo = Image.new("RGB", im.size, "white"); fondo.paste(im, (0, 0), im)
    b = io.BytesIO(); fondo.save(b, "PNG"); return b.getvalue()

def tamano_salida(path, largo=1024):
    w, h = Image.open(path).size
    s = largo / max(w, h)
    r16 = lambda v: max(256, min(1920, int(round(v * s / 16)) * 16))
    return r16(w), r16(h)

def neurons(w, h, n_refs):
    return math.ceil(w / 512) * math.ceil(h / 512) * N_TESELA_SALIDA + n_refs * N_TESELA_ENTRADA

def pedir_imagen(cuenta, token, prompt, refs, w, h, seed):
    url = f"https://api.cloudflare.com/client/v4/accounts/{cuenta}/ai/run/{MODELO}"
    datos = {"prompt": prompt, "width": str(w), "height": str(h), "seed": str(seed)}
    archivos = {f"input_image_{i}": (f"ref{i}.png", b, "image/png") for i, b in enumerate(refs[:4])}
    for intento in range(3):
        r = requests.post(url, headers={"Authorization": f"Bearer {token}"}, data=datos, files=archivos, timeout=180)
        if r.status_code == 429 or r.status_code >= 500:
            time.sleep(10 * (intento + 1)); continue
        break
    tipo = r.headers.get("content-type", "")
    if r.ok and tipo.startswith("image/"):
        return r.content
    try:
        j = r.json()
    except Exception:
        raise RuntimeError(f"respuesta rara ({r.status_code}): {r.text[:300]}")
    if not r.ok or not j.get("success", True):
        raise RuntimeError(f"Cloudflare dijo que no ({r.status_code}): {json.dumps(j.get('errors', j))[:400]}")
    res = j.get("result", j)
    img = res.get("image") if isinstance(res, dict) else None
    if not img:
        raise RuntimeError(f"no vino imagen: {json.dumps(j)[:300]}")
    import base64
    return base64.b64decode(img)

def fondo_transparente(im):
    """fondo blanco pegado al borde -> transparente, con borde suave (igual que cortar_hoja_poses.py)"""
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    mn, mx = a.min(axis=2), a.max(axis=2)
    blanco = (mn > 228) & (mx - mn < 22)
    lab, _ = nd.label(blanco)
    borde = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(borde)); fg = ~bg
    cerca = nd.binary_dilation(fg, iterations=2) & bg
    alpha = np.where(fg, 1.0, 0.0)
    alpha[cerca] = np.clip((255 - mn[cerca]) / 60.0, 0, 1)
    m = (alpha > 0) & (alpha < 1)
    for c in range(3):
        ch = a[..., c]; ch[m] = np.clip((ch[m] - (1 - alpha[m]) * 255) / alpha[m], 0, 255)
    out = Image.fromarray(np.dstack([a, alpha * 255]).astype(np.uint8), "RGBA")
    caja = out.getbbox()
    return out.crop(caja) if caja else out

def hoja_comparar(pares, destino):
    """hoja «antes | después» para revisar de un vistazo"""
    C = 360
    W = Image.new("RGB", (2 * C + 30, max(1, len(pares)) * (C + 28) + 10), "white"); d = ImageDraw.Draw(W)
    for i, (nombre, antes, despues) in enumerate(pares):
        y = 10 + i * (C + 28)
        d.text((10, y), f"{nombre}   ANTES  |  DESPUES (IA)", fill="black")
        for j, p in enumerate([antes, despues]):
            if not p or not os.path.exists(p): continue
            im = Image.open(p).convert("RGBA"); im.thumbnail((C, C))
            W.paste(im, (10 + j * (C + 10), y + 18), im)
    W.save(destino)

# las 36 poses del juego completo (mismos nombres que web/js/actor_poses.js)
POSES_36 = ([f"perfil_c{k}" for k in range(1, 9)] + [f"perfil_a{k}" for k in range(1, 9)] +
            ["qp_c", "qp_m", "qp_a", "qp_o", "cabp_c", "cabp_m", "cabp_a", "cabp_o", "cabf_c", "cabf_m", "cabf_a", "cabf_o",
             "frente_c", "frente_w1", "frente_w2", "tq_c", "tq_a", "tqe", "espalda", "arriba"])

def desde_cero(t, cero, salida, cuenta, token, tope, gastado, pares, informe):
    """Animal sin dibujos: 1) 'modelo' sale de la miniatura (solo especie y colores); 2) cada pose usa ese modelo.
    Devuelve lo gastado, o None si se llegó al tope del día."""
    nombre = t["personaje"]; desc = cero["animales"][nombre]
    casillas = t.get("casillas", "modelo")
    casillas = {"modelo": ["modelo"], "todas": ["modelo"] + POSES_36}.get(casillas, casillas) if isinstance(casillas, str) else casillas
    carpeta = os.path.join(salida, nombre); os.makedirs(carpeta, exist_ok=True)
    mini = os.path.join(RAIZ, cero.get("miniaturas", "web/assets/miniaturas_cat"), nombre + ".webp")
    modelo = os.path.join(carpeta, "modelo.webp")
    for cas in casillas:
        destino = os.path.join(carpeta, cas + ".webp")
        if os.path.exists(destino) and not t.get("rehacer"):
            continue
        if cas == "modelo":
            refs, w, h = [ref_png(mini)], 1024, 768
            prompt = (f"Design a brand-new original cartoon character: {desc}, {describir_pose('modelo')}. "
                      f"The reference image is only a rough placeholder made of simple shapes: keep the species, body proportions and main colors, "
                      f"but draw a polished, appealing character with real anatomy, eyes with highlights and a friendly face. Style: {ESTILO}.")
        else:
            if not os.path.exists(modelo):
                informe.append(f"FALTA el modelo de {nombre}: primero hay que pedir 'modelo'"); return gastado
            cabeza = cas.startswith("cab")
            refs, w, h = [ref_png(modelo)], (1024 if cabeza else 1024), (1024 if cabeza else 640)
            prompt = (f"Draw the exact same character as in the reference image ({desc}): {describir_pose(cas)}. "
                      f"Keep exactly the same design, proportions, markings and colors. Style: {ESTILO}.")
        costo = neurons(w, h, len(refs))
        if gastado + costo > tope:
            informe.append(f"PARADO: se llegó al tope de {tope:.0f} neurons; faltó {nombre}/{cas} (sigue mañana)"); return None
        try:
            crudo = pedir_imagen(cuenta, token, prompt, refs, w, h, int(t.get("semilla", 7)))
        except Exception as e:
            informe.append(f"ERROR {nombre}/{cas}: {e}")
            if "429" in str(e) or "4006" in str(e) or "neuron" in str(e).lower(): return None
            continue
        gastado += costo
        im = Image.open(io.BytesIO(crudo))
        im.save(os.path.join(carpeta, cas + "_crudo.png"))
        fondo_transparente(im).save(destino, "WEBP", quality=92, method=6)
        pares.append((f"{nombre}/{cas}", mini if cas == "modelo" else modelo, destino))
        informe.append(f"ok {nombre}/{cas} {w}x{h} ~{costo:.0f} neurons"); print(informe[-1], flush=True)
    return gastado

def main():
    pedido = json.load(open(sys.argv[1], encoding="utf-8"))
    if not pedido.get("trabajos"):
        print("El pedido está vacío: no se dibuja nada."); return
    cuenta, token = os.environ.get("CLOUDFLARE_ACCOUNT_ID", ""), os.environ.get("CLOUDFLARE_API_TOKEN", "")
    if not cuenta or not token:
        sys.exit("Faltan los secretos CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN en GitHub (Settings → Secrets and variables → Actions).")
    personajes = json.load(open(os.path.join(AQUI, "personajes.json"), encoding="utf-8"))
    tope = float(pedido.get("tope_neurons", 9000))
    salida = os.path.join(RAIZ, pedido.get("salida", "herramientas/ia_personajes/resultados"))
    gastado, pares, informe = 0.0, [], []
    cero = personajes.get("_desde_cero", {"animales": {}})
    trabajos = []
    for t in pedido["trabajos"]:  # "personaje": "todos" = todos los animales desde cero
        if t["personaje"] == "todos":
            trabajos += [dict(t, personaje=k) for k in cero["animales"]]
        else:
            trabajos.append(t)
    for t in trabajos:
        if t["personaje"] not in personajes:
            n = desde_cero(t, cero, salida, cuenta, token, tope, gastado, pares, informe)
            if n is None: break
            gastado = n; continue
        pj = personajes[t["personaje"]]
        base = os.path.join(RAIZ, pj["carpeta"])
        casillas = t["casillas"] if isinstance(t["casillas"], list) else pj["grupos"][t["casillas"]]
        carpeta = os.path.join(salida, t["personaje"]); os.makedirs(carpeta, exist_ok=True)
        modelo = [ref_png(os.path.join(base, m + ".webp")) for m in pj["modelo"]]
        # «guias»: carpeta con un maniquí 3D (el procedural del programa) que da solo la pose y el ángulo de cada casilla.
        # «desde»: casilla buena del mismo personaje que se usa como imagen 1 para otra casilla (ej. cabeza abierta desde la cerrada).
        guias = os.path.join(RAIZ, pj["guias"]) if pj.get("guias") else None
        desde = pj.get("desde", {})
        for cas in casillas:
            destino = os.path.join(carpeta, cas + ".webp")
            antes, modo = os.path.join(base, cas + ".webp"), "igual"
            if cas in desde:
                antes, modo = os.path.join(base, desde[cas] + ".webp"), "desde"
            elif guias and os.path.exists(os.path.join(guias, cas + ".webp")):
                antes, modo = os.path.join(guias, cas + ".webp"), "guia"
            if os.path.exists(destino) and not (pedido.get("rehacer") or t.get("rehacer")):
                pares.append((f"{t['personaje']}/{cas}", antes, destino)); continue
            w, h = tamano_salida(antes)
            refs = [ref_png(antes)] + modelo
            costo = neurons(w, h, len(refs[:4]))
            if gastado + costo > tope:
                informe.append(f"PARADO: se llegó al tope de {tope:.0f} neurons del día; faltó {cas}"); break
            pose = describir_pose(pj.get('alias', {}).get(cas, cas))
            diseno = (f"Use exactly the character design, proportions, markings and colors of the reference character in the other images "
                      f"({pj['descripcion']}). {pj.get('extra', '')} Style: {ESTILO}.")
            if modo == "guia":
                prompt = (f"Image 1 is only a rough 3D mannequin used as a pose guide: copy ONLY its body pose, leg positions, "
                          f"camera angle and framing, never its plastic look, shapes or face. Draw the real cartoon character "
                          f"in that pose: {pose}. {diseno}")
            elif modo == "desde":
                prompt = (f"Redraw the same character from image 1 with the same framing and design, changing only this: {pose}. {diseno}")
            else:
                prompt = f"Redraw the character from image 1 in exactly the same pose and framing: {pose}. {diseno}"
            try:
                crudo = pedir_imagen(cuenta, token, prompt, refs, w, h, int(t.get("semilla", 7)))
            except Exception as e:
                informe.append(f"ERROR {t['personaje']}/{cas}: {e}"); continue
            gastado += costo
            im = Image.open(io.BytesIO(crudo))
            im.save(os.path.join(carpeta, cas + "_crudo.png"))
            fondo_transparente(im).save(destino, "WEBP", quality=92, method=6)
            pares.append((f"{t['personaje']}/{cas}", antes, destino))
            informe.append(f"ok {t['personaje']}/{cas} {w}x{h} ~{costo:.0f} neurons")
            print(informe[-1], flush=True)
    hoja_comparar(pares, os.path.join(salida, "antes_despues.png"))
    informe.append(f"Total aproximado gastado hoy: {gastado:.0f} de 10.000 neurons gratis")
    open(os.path.join(salida, "informe.txt"), "w", encoding="utf-8").write("\n".join(informe) + "\n")
    print("\n".join(informe))
    if any(l.startswith("ERROR") for l in informe) and not any(l.startswith("ok") for l in informe):
        sys.exit(1)

if __name__ == "__main__":
    main()

"""Corre DENTRO de Kaggle (GPU gratis). Lo arma preparar.py: abajo se pega el pedido con las imágenes de referencia.
Dibuja con Qwen-Image-Edit-2511 (versión comprimida de 4 bits para que quepa en una T4 de 16 GB).
Todo lo que pasa queda en registro.txt para poder revisarlo desde GitHub."""
import subprocess, sys, json, base64, io, time, os, traceback
os.environ["PYTORCH_CUDA_ALLOC_CONF"] = "expandable_segments:True"

SALIDA = "/kaggle/working"
REG = os.path.join(SALIDA, "registro.txt")
def log(*a):
    linea = time.strftime("%H:%M:%S ") + " ".join(str(x) for x in a)
    print(linea, flush=True)
    with open(REG, "a", encoding="utf-8") as f: f.write(linea + "\n")

PEDIDO = json.loads(base64.b64decode("__PEDIDO__").decode("utf-8"))
MODELO = "ovedrive/Qwen-Image-Edit-2511-4bit"           # Qwen-Image-Edit-2511 en 4 bits (bitsandbytes), cabe en 16 GB con descarga a CPU
RAPIDO = "lightx2v/Qwen-Image-Edit-2511-Lightning"        # LoRA de 4 pasos (Apache 2.0)
RAPIDO_ARCHIVO = "Qwen-Image-Edit-2511-Lightning-4steps-V1.0-bf16.safetensors"

def main():
    t0 = time.time()
    import urllib.request
    try:
        urllib.request.urlopen("https://huggingface.co", timeout=20); log("Internet: sí")
    except Exception as e:
        log("Internet: NO (¿falta verificar el teléfono en Kaggle?)", repr(e)[:200]); raise SystemExit("sin internet")
    log("Python", sys.version.split()[0], "| instalando librerías...")
    r = subprocess.run([sys.executable, "-m", "pip", "install", "-U", "--progress-bar", "off", "diffusers", "transformers",
                        "accelerate", "bitsandbytes", "peft", "safetensors"], capture_output=True, text=True, timeout=1500)
    log("pip terminó con código", r.returncode); log((r.stdout + r.stderr)[-2500:])
    if r.returncode != 0: raise SystemExit("pip falló")
    import torch
    from PIL import Image
    from diffusers import QwenImageEditPlusPipeline
    log("GPU:", torch.cuda.get_device_name(0) if torch.cuda.is_available() else "NINGUNA", "| cantidad:", torch.cuda.device_count())
    tipo = torch.bfloat16
    log("Cargando", MODELO, "...")
    # Kaggle da 2 tarjetas T4 de ~14,5 GB: el transformer (~12 GB) va en la tarjeta 0 y el codificador de texto (~5 GB) en la 1.
    # (device_map="balanced" del pipeline falló con tensores «meta», así que se colocan a mano.)
    import diffusers, transformers
    from diffusers import QwenImageTransformer2DModel
    from transformers import Qwen2_5_VLForConditionalGeneration
    log("diffusers", diffusers.__version__, "| transformers", transformers.__version__)
    DOS = torch.cuda.device_count() >= 2
    # La T4 se quedó sin memoria en la atención (demasiadas «piezas» de imagen): se achica la imagen de referencia que ve el modelo.
    import importlib
    try:
        mod = importlib.import_module("diffusers.pipelines.qwenimage.pipeline_qwenimage_edit_plus")
        log("tamaños del módulo antes:", getattr(mod, "VAE_IMAGE_SIZE", "?"), getattr(mod, "CONDITION_IMAGE_SIZE", "?"))
        mod.VAE_IMAGE_SIZE = 512 * 512
        mod.CONDITION_IMAGE_SIZE = 256 * 256
    except Exception as e:
        log("No pude achicar la referencia:", repr(e)[:200])
    if DOS:
        log("Cargando codificador de texto en la tarjeta 1...")
        te = Qwen2_5_VLForConditionalGeneration.from_pretrained(MODELO, subfolder="text_encoder", torch_dtype=tipo, device_map={"": 1})
        log("Cargando transformer en la tarjeta 0...")
        tr = QwenImageTransformer2DModel.from_pretrained(MODELO, subfolder="transformer", torch_dtype=tipo, device_map={"": 0})
        pipe = QwenImageEditPlusPipeline.from_pretrained(MODELO, transformer=tr, text_encoder=te, torch_dtype=tipo)
        pipe.vae.to("cuda:0")
        # el pipeline elige solo la «tarjeta de trabajo» y escogía la 1 (donde está el texto): se fuerza la 0
        QwenImageEditPlusPipeline._execution_device = property(lambda self: torch.device("cuda:0"))
        pipe.vae.enable_tiling()
        log("Memoria tarjeta 0 / 1 (GB):", round(torch.cuda.memory_allocated(0) / 1e9, 1), round(torch.cuda.memory_allocated(1) / 1e9, 1))
    else:
        pipe = QwenImageEditPlusPipeline.from_pretrained(MODELO, torch_dtype=tipo)
        pipe.enable_model_cpu_offload()
    pasos, cfg = 20, 4.0
    if PEDIDO.get("rapido", True):
        try:
            pipe.load_lora_weights(RAPIDO, weight_name=RAPIDO_ARCHIVO)
            pasos, cfg = 4, 1.0
            log("Modo rápido activo (4 pasos)")
        except Exception as e:
            log("No se pudo cargar el modo rápido, sigo con 20 pasos:", repr(e)[:300])
    log(f"Modelo listo en {time.time() - t0:.0f} s")
    resultados = []
    for t in PEDIDO["trabajos"]:
        nombre = f"{t['personaje']}__{t['casilla']}"
        try:
            ref = Image.open(io.BytesIO(base64.b64decode(t["ref_b64"]))).convert("RGB")
            t1 = time.time()
            extra = dict(prompt=t["prompt"], negative_prompt=" ")
            if DOS:  # el texto se codifica en la tarjeta 1 y los resultados pasan a la 0
                pe, pm = pipe.encode_prompt(prompt=t["prompt"], image=[ref], device=torch.device("cuda:1"))
                extra = dict(prompt_embeds=pe.to("cuda:0"), prompt_embeds_mask=None if pm is None else pm.to("cuda:0"))
                if cfg > 1.0:
                    ne, nm = pipe.encode_prompt(prompt=" ", image=[ref], device=torch.device("cuda:1"))
                    extra.update(negative_prompt_embeds=ne.to("cuda:0"), negative_prompt_embeds_mask=None if nm is None else nm.to("cuda:0"))
                torch.cuda.empty_cache()
            img = pipe(image=[ref], true_cfg_scale=cfg, num_inference_steps=pasos, width=t["ancho"], height=t["alto"],
                       generator=torch.manual_seed(int(t.get("semilla", 7))), **extra).images[0]
            img.save(os.path.join(SALIDA, nombre + ".png"))
            seg = time.time() - t1
            log(f"ok {nombre} en {seg:.0f} s")
            resultados.append({"nombre": nombre, "ok": True, "segundos": round(seg)})
        except Exception as e:
            log(f"ERROR {nombre}:", repr(e)[:500]); log(traceback.format_exc()[-1500:])
            resultados.append({"nombre": nombre, "ok": False, "error": repr(e)[:500]})
    json.dump({"pasos": pasos, "total_segundos": round(time.time() - t0), "resultados": resultados},
              open(os.path.join(SALIDA, "resultado.json"), "w"), indent=1)
    log(f"Terminado en {time.time() - t0:.0f} s")

try:
    main()
except Exception as e:
    log("FALLÓ:", repr(e)[:800]); log(traceback.format_exc()[-3000:])
    json.dump({"error": repr(e)[:800]}, open(os.path.join(SALIDA, "resultado.json"), "w"))

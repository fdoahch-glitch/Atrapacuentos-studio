# Paquetes de modelos de IA

Ventana «Módulos de IA» → sección **Modelos de IA (paquetes)**.

- **Descargar todo**: baja cada modelo del catálogo (`core/catalogo_ia.json`) a la carpeta de datos de la app (`ia/modelos/<id>/`). No se detiene si uno falla: al final lista cuál (paquete, archivo, enlace y motivo).
- **Agregar archivo manual**: en cada fallo, eliges el archivo que bajaste tú y queda en su lugar.
- **Exportar pack (zip)**: junta todo lo descargado o agregado a mano en `modelos-ia.zip`. Súbelo a GitHub → Releases con la etiqueta `modelos-ia`.
- **Bajar pack desde GitHub**: descarga ese Release (`pack_release` del catálogo) e instala todo de una vez. **Importar pack** hace lo mismo desde un zip local.

Orígenes permitidos: huggingface.co, github.com y objects.githubusercontent.com. Para agregar un modelo nuevo basta una entrada en `catalogo_ia.json` (`url`, `destino`, `sha256` opcional). Entradas con `"verificado": false` tienen nombres de archivo supuestos y se marcan «enlace sin verificar» en pantalla.
Pruebas: `cargo test -p atrapa-core paquetes` y `pruebas/ui/paquetes_ia.py`.

## IAs ya conectadas al Studio
- **Recorte fino (BiRefNet lite)**: si el paquete está descargado, al subir una imagen con fondo se usa en lugar del recorte ISNet. Si no, todo sigue como antes.
- **Borrar objeto (LaMa)**: en el paquete «Borrar objetos» aparece «🧽 Borrar objeto…». Pintas lo que sobra y la IA rellena. Se puede agregar a «Mis imágenes» o descargar.
- Depth Anything (relieve) ya existía en `core/src/relieve.rs`.
Pruebas: `pruebas/ui/ia_modelos.py` usa modelos de juguete con las mismas entradas y salidas: comprueba la tubería, no la calidad de los modelos reales.
Pendientes (necesitan código propio y modelos reales para probar): SAM 2 (recorte por clic), Kokoro/Piper (necesitan fonemizador), Whisper small, Demucs y DeepFilterNet (necesitan STFT), RIFE (ejecutable ncnn).

## Recorte por clic (SAM 2.1 tiny)
Panel de paquetes → «✂ Recorte por clic…». Clic = sumar, clic derecho o Shift+clic = quitar. Solo en el programa instalado (motor nativo, `paquetes_onnx`).
La imagen se codifica una vez (encoder) y cada clic corre solo el decoder. El zip del paquete se extrae solo la primera vez (`paquete.zip!entrada.onnx`).
Verificado: modelo real en Rust (`PRUEBA_SAM2=<carpeta> ATRAPA_ORT_LIB=<libonnxruntime> cargo test sam2_real`) y la ventana con un Tauri falso (`pruebas/ui/recorte_clic.py`).

## ✨ Más cuadros (interpolación, sin modelo)
En el Dibujo cuadro a cuadro: «✨ Más cuadros» (×2 o ×3) crea cuadros intermedios con flujo óptico propio (`web/js/interp.js`). No descarga nada.
Límite conocido: si algo se mueve entre dos cuadros más que su propio tamaño, el cuadro intermedio queda con fundido. Los añadidos se marcan y se quitan con «🗑».

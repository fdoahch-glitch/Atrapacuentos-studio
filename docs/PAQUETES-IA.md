# Paquetes de modelos de IA

Ventana «Módulos de IA» → sección **Modelos de IA (paquetes)**.

- **Descargar todo**: baja cada modelo del catálogo (`core/catalogo_ia.json`) a la carpeta de datos de la app (`ia/modelos/<id>/`). No se detiene si uno falla: al final lista cuál (paquete, archivo, enlace y motivo).
- **Agregar archivo manual**: en cada fallo, eliges el archivo que bajaste tú y queda en su lugar.
- **Exportar pack (zip)**: junta todo lo descargado o agregado a mano en `modelos-ia.zip`. Súbelo a GitHub → Releases con la etiqueta `modelos-ia`.
- **Bajar pack desde GitHub**: descarga ese Release (`pack_release` del catálogo) e instala todo de una vez. **Importar pack** hace lo mismo desde un zip local.

Orígenes permitidos: huggingface.co, github.com y objects.githubusercontent.com. Para agregar un modelo nuevo basta una entrada en `catalogo_ia.json` (`url`, `destino`, `sha256` opcional). Entradas con `"verificado": false` tienen nombres de archivo supuestos y se marcan «enlace sin verificar» en pantalla.
Pruebas: `cargo test -p atrapa-core paquetes` y `pruebas/ui/paquetes_ia.py`.

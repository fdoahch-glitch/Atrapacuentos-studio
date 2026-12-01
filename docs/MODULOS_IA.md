# Módulos de IA y de creación de personajes

Cada módulo es independiente: entra una cosa, sale otra, y si falta se usa el método manual de siempre.
Los modelos grandes **no van en el instalador**: se bajan desde «Modelos de IA (paquetes)» (ver `core/catalogo_ia.json`) y quedan guardados en el PC.

| # | Módulo | Estado | Dónde está |
|---|--------|--------|-----------|
| 1 | Recorte por clic (SAM 2.1 tiny, Apache-2.0) | Paquete listo para descargar (`sam2`, verificado) | `core/catalogo_ia.json` |
| 2 | Esqueleto por plantilla + ajuste a la silueta | Hecho (reglas, sin IA) | `web/js/mesh2d.js` (`ajustar`) |
| 3 | Malla sin cortes en las articulaciones | Hecho (malla con pesos; **rodilla flexible** en los procedurales) | `mesh2d.js`, `serie_rig.js` |
| 4 | **Opción B: procedural ajustado a la imagen** | Hecho: especie, patas, grosor, cola, colores y patrón | `web/js/ajuste_proc.js` |
| 5 | Partes intercambiables entre especies | Hecho en 2D y 3D (`parte_cabeza`, `parte_patas`, `parte_cola`) | `creador_arte.js` (`mezclar`), `criatura3d.js` |
| 6 | 3D procedural con boca que abre y cierra | Hecho (mandíbula 3D, cuello en S) | `criatura3d.js` |
| 7 | Categorías de personajes (Genéricos, Huellas serie…) | Hecho | `web/js/colecciones.js` |
| 8 | **Opción A: 3D desde la imagen (TripoSR, MIT)** | Conectado: recorte → codificador → densidad por puntos → malla → .glb con color → al proyecto. Probado solo con un modelo FALSO (la malla, el .glb y el muestreo); **falta probarlo con el modelo real en Windows** | `web/js/triposr.js`, `triposr_ui.js` (botón en Módulos de IA → paquete TripoSR) |
| 9 | Detección de puntos con IA (estilo Animated Drawings) | Pendiente: no hay modelo ONNX de animales; hoy se usan reglas | — |
| 10 | Pincel de pesos, malla con vértices en el contorno, completar zonas tapadas, movimientos reutilizables, exportar a Spine/DragonBones/glTF | Pendiente | — |

## Orden recomendado para seguir
1. Pincel de pesos y malla más densa en articulaciones (mejora lo que ya funciona).
2. Correr SAM 2 en la ventana de malla para separar partes con un clic (el paquete ya se descarga).
3. Opción A: cargar `triposr` con ONNX Runtime, sacar la malla (marching cubes) y ponerle el esqueleto con la plantilla.
4. Detector de puntos clave para animales.

## Reglas
- Un módulo no importa a otro: se hablan por datos (imagen, máscara, JSON de esqueleto).
- Si un paquete no está descargado, el programa sigue con el método sin IA.
- Licencias: las ideas de Spine, Moho o Rive se copian como idea, no como código.

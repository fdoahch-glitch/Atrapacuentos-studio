# Creador de personajes

Botón **🧬 Crear personaje** (arriba de la lista de Personajes). Eliges el tipo, lo armas por partes con una vista previa que camina y habla, y queda
con el esqueleto ya puesto. No hace falta detectar nada: como el programa dibuja el personaje desde la base, ya sabe dónde está cada hombro, codo,
cadera, rodilla, cuello y cola.

## Tipos
| Tipo | Qué trae |
|---|---|
| 🧍 Humanoide | De frente y de perfil. Cabeza (4 formas, tamaño), ojos (color, tamaño), 8 peinados, piel, altura, grosor, largo de piernas, polera y pantalón (largo o corto), zapatos, sombrero, lentes, capa, mochila y bufanda |
| 🐕 Cuadrúpedo | 4 patas con rodilla, cola (corta, larga, esponjosa), hocico, orejas, ojos, colores y patrón |
| 🦖 Bípedo | 2 patas fuertes, bracitos, cola, hocico o pico, espinas, colores y patrón |
| 🦎 Reptil | 4 patas cortas, cola larga, cresta (espinas o cuernos), escamas, pupila de rendija |
| 🐍 Serpiente | Cuerpo que ondula, cabeza con lengua, colores y patrón |
| 🖼 Sin huesos | Una imagen (subida o dibujada) que respira y flota; usa «Mis imágenes» o el Dibujo |

## Texturas
La ropa del humanoide acepta: liso, rayas, puntos, cuadros, zigzag, degradado, escamas, manchas, **una imagen tuya** o **una textura pintada desde cero**
(ventana «🎨 Pintar»: pincel, borrador, color y tamaño). Los animales usan patrón (manchas, rayas, puntos, escamas, rombos).

## Movimiento que ya trae
Caminar (las patas no patinan), hablar (boca con visemas), parpadear, saludar, saltar, bailar, reír, pensar… y dos nuevos: **agacharse** y **dormir**
(una persona se acuesta; un animal se echa y cierra los ojos). Se aplican desde «Acciones» del personaje.

## Dónde queda
- **Mis personajes creados** (biblioteca): se guardan dentro del proyecto con sus parámetros, se arrastran a la escena y se pueden quitar.
- **Editar en el creador** (panel del personaje): vuelve a abrir el editor con todo lo que elegiste y actualiza el personaje.
- Los parámetros viajan en el archivo `.atrapa`; las texturas que subes o pintas van incrustadas (128×128).

## Cómo está hecho
- `web/js/serie_art.js`: `humano()` ampliado (parámetros opcionales; sin ellos el aspecto es idéntico al de siempre) + texturas + proporciones.
- `web/js/creador_arte.js`: generador de criaturas (cada tipo es un conjunto de piezas con su rig: IK de patas, cola con onda, boca con visemas).
- `web/js/creador.js`: ventanas, vista previa animada, texturas y pintura.
- `web/js/serie_rig.js`: acciones `agacharse` y `dormir` (los pies quedan en el suelo con IK).
- Prueba: `pruebas/ui/creador.py`.

## Lo que sigue (no incluido todavía)
- Detector automático de huesos para dibujos subidos que reconozca el tipo de figura (ver conversación de diseño: clasificador + puntos clave entrenados con dibujos).
- Más variantes de cuerpo por tipo (pájaro, pez, ratón, gato con orejas distintas) y más ropa.
- Vista de frente y de arriba para los animales.

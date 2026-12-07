# Prueba: estilo plano infantil (2D por piezas y 3D cel shading)

Solo una prueba. No cambia el programa.

- `dino2d.py` → dinosaurio 2D vectorial por piezas con punto de giro (cola, cabeza, 4 patas) y ciclo de caminar de 8 cuadros. Necesita `pip install cairosvg pillow`.
- `dino3d.py` → dinosaurio 3D con sombreado plano (2 tonos + contorno) hecho con Blender por Python, sin ventana. Exporta `dino3d.glb`.
  `pip install bpy` (Blender 5.3, Python 3.13) y en Linux sin pantalla: `apt install libegl1 libegl-mesa0 libgl1-mesa-dri`.
  Ejecutar: `python dino3d.py -- BLENDER_EEVEE`

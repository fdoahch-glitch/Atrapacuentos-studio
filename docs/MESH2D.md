# Personaje 2D con malla (sin cortes en las articulaciones)

Botón **🦴 Personaje 2D con malla** en Personajes → «Crear personaje». Flujo: tipo (cuadrúpedo/bípedo) → imagen PNG sin fondo → esqueleto ajustado a la silueta (editable: mover, agregar, quitar huesos) → «Generar modelo procedural» → «Usar este personaje».
El personaje queda en «Mis personajes» y se usa como cualquier actor (caminar a un punto, etc.): una sola malla con pesos suaves + IK de patas, sin piezas cortadas.

- Código fuente: repo `fdoahch-glitch/Creador-de-personajes-` (`src/mesh2d/`). `web/js/mesh2d.js` y `web/js/mesh2d_panel.js` están **generados** de ahí (no editar a mano).
- A mano: `mesh2d_actor.js` (engancha el actor en `SerieRig.prep/draw`) y `mesh2d_ui.js` (ventana y guardado).
- Prueba: `python3 pruebas/ui/mesh2d_actor.py`.
- Límites conocidos: sin boca que se abre al hablar; las patas lejanas que se cruzan con las cercanas dejan una pequeña rasgadura; el ajuste automático es heurístico (sin IA); no verificado en el Tauri de Windows ni en la vista previa de video completa.

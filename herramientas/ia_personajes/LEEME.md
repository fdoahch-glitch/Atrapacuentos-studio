# Dibujar poses con IA desde GitHub

GitHub le pide los dibujos a **FLUX.2 klein 4B** (licencia Apache 2.0, uso comercial permitido) en **Cloudflare Workers AI**,
que regala 10.000 «neurons» al día (≈ 80 a 100 dibujos de 1024 px). La IA recibe el dibujo actual de la pose y los
dibujos «modelo» ya aprobados, y devuelve la misma pose con el mismo diseño, más limpia. Luego se quita el fondo blanco.

## Qué hay que configurar una sola vez
Secretos del repositorio (Settings → Secrets and variables → Actions → New repository secret):
- `CLOUDFLARE_ACCOUNT_ID`: el «Account ID» de la cuenta de Cloudflare.
- `CLOUDFLARE_API_TOKEN`: un token con permiso «Workers AI: Read/Edit» (plantilla «Workers AI»).

## Cómo pedir dibujos
1. Editar `pedido.json` (qué personaje y qué casillas, o un grupo de `personajes.json`).
2. Subir el cambio a la rama. El proceso «Dibujar poses con IA» corre solo.
3. Los resultados quedan en `resultados/<personaje>/` y la hoja `resultados/antes_despues.png`.
   Los dibujos **no** reemplazan los del programa hasta que se revisen y se aprueben.

Si un dibujo ya existe en `resultados/`, no se vuelve a pedir (no gasta), salvo con `"rehacer": true`.

## Animales desde cero (los 51 del catálogo)
Están en `personajes.json` → `_desde_cero`. Se hace en dos pasos:
1. `{"personaje": "todos", "casillas": "modelo"}`: un dibujo «modelo» de cada animal (de la miniatura saca solo la especie y los colores).
2. `{"personaje": "gato", "casillas": "todas"}`: las 36 poses del juego completo, copiando ese modelo.
Lo que ya existe no se vuelve a pedir, así que se puede repetir el mismo pedido otro día y sigue donde quedó.

## Ángulos y pasos que la IA no saca bien (ej. el lobo)
Si la IA solo recibe el dibujo de perfil, repite el perfil en «de espalda», «¾» o «desde arriba», y los 8 pasos salen casi iguales.
Para eso un personaje puede traer en `personajes.json`:
- `"guias"`: carpeta con un maniquí 3D gris (el procedural del programa) en la pose y el ángulo de cada casilla.
  La IA copia solo la pose y el ángulo del maniquí, y el diseño de los dibujos «modelo». Se hacen con `guias/hacer_guias.py`.
- `"desde"`: casilla buena que sirve de base para otra (ej. cabeza con boca abierta a partir de la de boca a medias).

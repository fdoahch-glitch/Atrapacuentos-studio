# Dibujar con Kaggle (prueba)

GitHub manda el pedido a **Kaggle**, que presta gratis una tarjeta gráfica (T4, unas 30 horas a la semana).
Ahí corre **Qwen-Image-Edit-2511** (la IA que mejor mantiene el mismo personaje), en versión comprimida de 4 bits
y con el «modo rápido» de 4 pasos. Kaggle devuelve el dibujo, GitHub le quita el fondo y arma la hoja
`resultados/antes_despues.png` (referencia | dibujo nuevo).

## Configurar una sola vez
1. Cuenta gratis en kaggle.com y verificar el teléfono (sin eso Kaggle no presta la GPU ni internet).
2. kaggle.com/settings/api → «Generate New Token» → copiar el token.
3. En GitHub, Settings → Secrets and variables → Actions → New repository secret:
   - `KAGGLE_USERNAME`: el nombre de usuario de Kaggle.
   - `KAGGLE_API_TOKEN`: el token copiado.

## Pedir dibujos
Editar `pedido.json` y subirlo a una rama (no a main). El proceso «Dibujar con Kaggle (Qwen)» corre solo.
Cada trabajo dice el personaje, la casilla (mismos nombres que `ia_personajes`) y el dibujo de referencia.

## Notas
- La primera vez tarda más: Kaggle descarga el modelo (~15 GB) en cada corrida.
- `resultados/registro.txt` cuenta todo lo que pasó en Kaggle (tiempos y errores).
- Licencia: Qwen-Image-Edit-2511 y el modo rápido son Apache 2.0. La copia comprimida usada
  (`ovedrive/Qwen-Image-Edit-2511-4bit`) dice CC BY-NC-SA en su ficha; para uso comercial conviene
  cambiarla por una compresión propia del modelo original antes de usarla en serio.

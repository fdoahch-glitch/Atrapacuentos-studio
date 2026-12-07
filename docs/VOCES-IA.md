# Voces de IA en el estudio de grabación

## Qué hace
- **Cada personaje tiene su voz** (🎙 Estudio de grabación → «🤖 Voces de IA de los personajes»): voz base, *estilo* (cerdito, lobo, narrador…), **tono** (−10 a +10 semitonos) y **velocidad** (60 % a 160 %). Cada personaje nuevo parte con un tono distinto para que no suenen iguales.
- **Generar voces IA** de la escena o de todo el cuento. La voz queda como pista de la línea (`AUD["ia:"+id]`), aparte de la voz grabada (`AUD[id]`).
- **Ver y grabar encima**: «🎙 Grabar» reproduce la escena con subtítulos; la voz IA de esa línea suena bajito como **guía** (se puede apagar). Al terminar se corta el silencio inicial para que la grabación empiece donde empieza la frase.
- **Por línea**: elegir qué suena (🤖 Voz IA / 🎙 Voz grabada → `ln.modo`), velocidad de esa frase (`ln.iaVel`), aviso si la voz IA quedó vieja (cambió texto, voz o tono), **🎯 Igualar mi voz al largo de la IA** y 🐢/🐇 ±10 % (cambian la velocidad sin cambiar el tono).
- **📏 Dónde va cada frase**: línea de tiempo de la escena; cada frase es un bloque que se arrastra.
- Boca, subtítulos, música que baja y mezcla del MP4 usan la voz que suena (`Dub.vozDe(ln)`).

## Motores (web/js/voces.js)
| Motor | Dónde | Queda en el video |
|---|---|---|
| `sistema` | Programa de escritorio. Windows: voces OneCore y SAPI que ya trae Windows. Linux: espeak-ng. (`core/src/voz.rs`, comandos `voz_lista` / `voz_sintetizar`) | Sí |
| `navegador` | Versión web (speechSynthesis) | No: solo guía en vivo |

El tono y la velocidad se aplican en el Studio (WSOLA + remuestreo), igual para cualquier motor.

### Agregar un motor mejor
```js
Voces.registrar({id:"mi-motor",nombre:"Mi motor",archivo:true,
  disponible:()=>true,
  voces:async()=>[{id:"v1",nombre:"Voz 1",idioma:"es-CL",genero:"mujer"}],
  sintetizar:async(texto,voz)=>arrayBufferDeUnWav});
```
Nada más cambia: el panel, la guía, la mezcla y las pruebas siguen igual.

## Límite actual
En español, las voces que trae Windows suenan correctas pero planas (tipo GPS); las de espeak suenan robóticas. Para un cuento con emoción hace falta un motor neuronal (ver opciones abajo).

## Opciones para mejorar la voz (diciembre 2026)
- **Gratis y sin internet**: Piper (rápido, voces es_ES/es_MX), Kokoro (buena narración en español), Fish Audio S2 / Qwen3 TTS (más naturales, más lentos; revisar licencia antes de uso comercial).
- **De pago, en la nube**: Azure Speech (voces neuronales es-CL/es-MX; 0,5 M caracteres gratis al mes), ElevenLabs (la más expresiva; plan gratis 10 k créditos sin licencia comercial, Starter USD 6/mes con licencia comercial).

Prueba: `python3 pruebas/correr_ui.py voces_ia.py` y `cargo test -p atrapa-core voz`.

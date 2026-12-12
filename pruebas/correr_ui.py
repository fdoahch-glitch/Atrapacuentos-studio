"""Corre las pruebas de interfaz contra la versión web (Chrome + Playwright).
Uso:  python pruebas/correr_ui.py [nombre ...]      (variable CHROME = ruta de Chrome si no está en /usr/bin/google-chrome)
Cada prueba declara qué texto debe aparecer en su salida para darse por buena; si aparece «Traceback» falla.
No inventa resultados: lo que se ve es lo que imprimió cada prueba."""
import os, subprocess, sys, time, urllib.request
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UI = os.path.join(RAIZ, "pruebas", "ui")
# nombre -> textos obligatorios en la salida
PRUEBAS = {
    "acc.py": ["errores: []", "lentes"],
    "det.py": ['"ok": true', "errores []"],
    "det_ui.py": ["bones: 8", "errores: []"],
    "animal_ui.py": ["huesos: cuerpo,cola,cabeza,mandibula,muslo,canilla,muslo,canilla", "mira: -1", "errores: []"],
    "giro.py": ["se angosta a mitad del giro: True", "vuelve a ensancharse: True", "errores: []"],
    "respirar.py": ["sin respirar queda quieto: True", "respirar mueve el cuerpo: True", "errores: []"],
    "marioneta.py": ["el micrófono mueve la boca: True", "al detener, la boca vuelve a cero: True", "cámara sin internet falla con aviso claro: True", "y no deja nada activo: True", "errores: []"],
    "vestuario.py": ["héroe pone capa y lentes: True", "el vestuario guardado se vuelve a poner: True", "errores: []"],
    "cuello.py": ["la raíz del cuello queda quieta: true", "la punta se curva: true | se curva más al hablar: true"],
    "voces_ia.py": ["una octava más aguda: dura igual True | suena al doble: True", "25 % más rápida: dura 1.6 s True | mismo tono: True", "cada personaje parte con un tono distinto: True", "cada línea tiene voz IA: True | suena la IA: True", "cambiar el tono marca la voz como vieja: True", "frase al 150 % dura menos: True", "panel de voces: True | personajes: 3 | bloques en la línea de tiempo: 3 | controles por línea: 3 | marca IA: True", "arrastrar mueve la frase: True", "con voz grabada suena la grabada: True | se cortó el silencio del inicio: True", "botón Voz IA cambia a la IA: True", "igualar deja la grabada del largo de la IA: True", "se puede deshacer: True", "la boca se abre con la voz IA: True | subtítulo activo: True", "la voz IA está en la mezcla del video: True | silencio entre frases: True", "se guardan las voces IA: True | vuelven al abrir: True | se guarda la voz de cada personaje: True", "guía IA al grabar por defecto: True", "errores: []"],
    "palabras.py": ["usa los tiempos reales: True", "sin tiempos usa el reparto de siempre: True", "errores: []"],
    "formato.py": ["proyecto real guardado con el código anterior", "abre y queda en formato nuevo: True", "no lo abre y avisa: True", "guardar y abrir de nuevo da lo mismo: True", "errores: []"],
    "txt.py": ["saludar>caminar>saltarx2", "errores: []"],
    "taller_pasos.py": ["sin imagen, pasos 2-4 bloqueados: True", "con imagen, paso 2 abierto y 3 bloqueado: True", "zoom agranda y vuelve: True", "deshacer/rehacer hueso: True", "tras crear piezas va al paso: 3", "pieza ajustada (nombre, detrás, giro %): ['colita', True, 50]", "deshacer el giro: True", "modos de prueba: ['jump', 'idle', 'talk', 'walk']", "guardado: ['Animal']", "errores: []"],
    "vistas.py": ["agrandar: 400 -> 800", "vistas: ['perfil']", "errores: []"],
    "expx.py": ["cuadro t=1.25 igual (completo vs tramo): True", "movimiento suave distinto del normal: True", "errores: []"],
    "expv.py": ["¡Listo!", "errores: []"],
    "fps.py": ["errores: []"],
    "dist.py": ["botones ayuda: [True, True, True]", "reporte incluye error: True", "diagnóstico incluye WebGPU: True | incluye WebGL2 y MSAA: True"],
    "cuentos_animales.py": ["por poses (cerditos y lobo): 16", "animales del catálogo: 42 | figuras humanas: 34 | animales sin datos: [] | claves sin especie: []", "catálogo: 51", "errores: []"],
    "especies.py": ["especies dibujadas: 8", "en el cuadro: 8 de 8", "errores: []"],
    "criatura3d.py": ["criaturas 3D: 8", "errores: []"],
    "estilo3d.py": ["estilo: 3d | motor GPU activo: True | personajes: 2", "panel Vista 3D: True | vista elegida: frente", "errores: []"],
    "estilo25d.py": ["estilo: 25d | panel 2,5D: True | cuadros distintos: 3", "errores: []"],
    "elementos.py": ["elementos dibujados: 78 | fallos: []", "editor: True", "errores: []"],
    "elementos3d.py": ["elementos 3D: 78 de 78 | fallos: []", "motor GPU activo: True | elementos: 7 | panel Vista 3D: True | vista: frente", "errores: []"],
    "fondo_editable.py": ["panel Editar fondo: True | momento: noche | cielo: #ff00aa | árboles: 2", "cielos distintos: True", "motor GPU activo: True", "errores: []"],
    "agregar_personaje.py": ["cuadrúpedo detectado: True | bípedo detectado: True | serpiente detectada: True", "editor abre con tipo y color: True", "errores: []"],
    "rigs3d.py": ["rigs con modelo visible y lista de animaciones: 16 de 16", "rigs que se mueven entre cuadros: 16 de 16", "errores: []"],
    "mandibula.py": ["perfil cerrado/hablando (id,mandíbula):", "la boca cambia píxeles: True", "dar la vuelta: vistas distintas 8 True", "editor guarda: True", "poses marcadas en el personaje: 1", "errores: []"],
    "partes_editar.py": ["partes listadas: 11","plantilla: plantilla-partes.png","restaurada, reemplazos: 0","errores: []"],
    "ajuste_proc.py": ["errores: []"],
    "mezcla_3d.py": ["errores: []"],
    "triposr.py": ["errores: []"],
    "hub_personajes.py": ["errores: []"],
    "editor_avanzado.py": ["errores: []"],
    "ref_regenerar.py": ["errores: []"],
    "colecciones.py": ["Arackar en la biblioteca: 1", "agregado: poses", "errores: []"],
    "sauro_procedural.py": ["errores: []"],
    "mesh2d_herr.py": ["fondo:","partes:","elegida: dl","píxeles tras borrar/colocar:","malla:","errores: []"],
    "mesh2d_actor.py": ["juntas: 26","actores con malla en el proyecto: 1","boca: al hablar cambia la cabeza","en la escena:","errores: []"],
    "arackar_boca_perfil.py": ["abre con los 4 dibujos abiertos: True","cierra con los 4 cerrados: True","los 4 archivos existen: True","errores: []"],
    "poses_propias.py": ["36 viene marcado: True", "16 casillas con nombre: True", "36 casillas: True True True True", "36: caminata de 8 cuadros: True", "['qp_c', 'qp_m', 'qp_a'] True", "casillas llenas: 11", "camina con 4 pasos: True", "habla caminando con boca abierta: True", "primer plano cerrada/media/abierta: ['cabp_c', 'cabp_m', 'cabp_a'] True", "Huellas tiene Arackar y Gonkoken: True", "Arackar 24 de 24: True", "Arackar plano general / primer plano hablando: ['p09', 'p16'] True", "sigue guardado al reabrir: True", "errores: []"],
    "gonkoken.py": ["casillas llenas: 36", "en Huellas: ['Arackar', 'Gonkoken']", "camina con varios pasos: True", "al hablar caminando abre la boca: True", "quieto hablando usa boca media o abierta: True", "primer plano usa la cabeza cerrada/media/abierta: True", "errores: []"],
    "arackar_poses.py": ["agregado: poses|poses:arackar", "8 vistas distintas o espejo: True", "girar izquierda retrocede: True", "camina de perfil usa 4 pasos: True", "de frente: cerrada, abierta, corre:", "cabeza de frente cerrada/media/abierta:", "errores: []"],
    "modulos_ia.py": ["botón en Ayuda: True", "antes de descargar: True", "después de descargar: True", "mejorar: True True", "vectorizar: True True True", "quitar vuelve a pedir descarga: True", "errores: []"],
    "dino_toon.py": ["vistas con dibujo: 8 de 8", "la boca cambia el dibujo: True | camina cambia el dibujo: True", "errores: []"],
    "boca3d.py": ["slider Boca abierta: True | píxeles que cambian al abrir: True", "errores: []"],
    "gl2d.py": ["figuras: 12", "distintas: ninguna", "errores: []"],
    "ref_cuadros.py": ["escenas de referencia: 5", "cambiadas: ninguna", "errores: []"],
    "anim2.py": ["errores: []"],
    "extras.py": ["'relampago': True", "controles: [True, True, True, True, True]", "errores: []"],
    "ruido.py": ["ruido atenuado: True", "voz conservada: True"],
    "version_boton.py": ["botón de nueva versión visible y clicable: True", "botón «🔄 Buscar actualizaciones» visible y clicable: True", "al pulsarlo abre la ventana de actualizaciones: True", "al pulsarlo muestra la versión y los cambios: True", "el botón sigue aunque se descarte el aviso: True", "sin novedades no hay botón: True", "errores: []"],
    "ventanas.py": ["Exportar, Exportar MP4, Crear video y Cerrar se pueden pulsar siempre: True", "errores: []"],
    "creador.py": ["todos tienen cabeza, ojos, boca y se dibujan: True", "cuadrúpedo/bípedo/reptil tienen patas con rodilla (IK) y cola que ondula: True | serpiente ondula: True", "textura de la polera: rayas", "textura pintada por mí: pintura:data:image/png", "al editar se guarda el cambio: True", "caminar, agacharse y dormir cambian el dibujo en todos: True", "el proyecto guarda los personajes creados y sus parámetros: True", "errores: []"],
    "csp.py": ["bloqueos de seguridad: 0", "pantalla de inicio centrada y a pantalla completa: True", "barra superior de una sola fila: True", "errores: []"],
    "biblioteca3d.py": ["estilo guardado: 3d", "miniaturas 3D cargadas: 38", "motor GPU encendido solo: True", "la animación de caminar se mueve: True", "errores: []"],
    "catalogo.py": ["catálogo: 51 personajes", "con boca de visemas: 51", "fallas: []", "secciones en la biblioteca: 8", "errores: []"],
    "babylon_extras.py": ["constructores: []","errores: []"],
    "look_gpu.py": ["GPU sigue activo: True","errores: []"],
    "paquetes_ia.py": ["nombra el que falló: True","agregar manual: True True","exportar: True","errores: []"],
    "ia_modelos.py": ["paquete detectado: True","derecha opaca: True","fuera intacto: True","ventana: borró y ofrece guardar: True","errores: []"],
    "mas_cuadros.py": ["círculo a medio camino y entero: True","marcado como añadido y velocidad duplicada: True","quitar los añadidos vuelve a 2 cuadros: True","errores: []"],
    "recorte_clic.py": ["recorta bien, entiende 1 vez y decodifica 2: True","ofrece guardar: True","errores: []"],
    "hoja_piezas.py": ["Gonkoken separar piezas pegadas: 9 -> 10 True", "Gonkoken piezas: 10 | cabeza,cola,cuello,cuerpo,espinas,mandibula,pdc,pdl,ptc,ptl", "Gonkoken referencia: ", "Gonkoken mira: -1", "patas: 4 | cola ondula: True | boca: True", "Gonkoken camina en la prueba: True", "Gonkoken habla en la prueba: True", "Gonkoken guardado en Mis personajes: True", "Lobo referencia: 🎯 Listo", "Lobo camina en la prueba: True", "Lobo guardado en Mis personajes: True", "arrastrar mueve la pieza: True", "hoja nueva referencia: True", "boca por dentro: True", "uniones guardadas y vueltas a usar: True", "agrandar pieza: True", "agregar pieza suelta: True", "esqueleto de la malla: 26 True", "malla con tus huesos: True", "la malla camina: True", "malla guardada con boca abierta: True", "errores: []"],
    "gpu.py": ["motor GPU activo: True", "todas menores a 4: True", "modelo 3D: animaciones: ['caminar'] | se mueve: True | motor sigue activo: True", "errores: []"],
}
# Pruebas que dependen de la tarjeta gráfica: en el servidor de GitHub (sin GPU) solo avisan.
INFORMATIVAS = {"rigs3d.py"}

def servidor_listo():
    try: urllib.request.urlopen("http://localhost:8765/index.html", timeout=2); return True
    except Exception: return False
def main():
    elegidas = sys.argv[1:] or list(PRUEBAS)
    srv = None
    if not servidor_listo():
        srv = subprocess.Popen(["node", os.path.join(RAIZ, "web", "abrir-web.js")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env={**os.environ, "CSP_PRUEBAS": "1", "CSP_CONF": os.path.join(RAIZ, "src-tauri", "tauri.conf.json")})
        for _ in range(30):
            if servidor_listo(): break
            time.sleep(0.5)
    fallos = []
    try:
        for nombre in elegidas:
            if nombre not in PRUEBAS: print("?? no conozco", nombre); fallos.append(nombre); continue
            t0 = time.time()
            r = subprocess.run([sys.executable, nombre], cwd=UI, capture_output=True, text=True, timeout=600)
            salida = r.stdout + r.stderr
            faltan = [x for x in PRUEBAS[nombre] if x not in salida]
            ok = r.returncode == 0 and "Traceback" not in salida and not faltan
            print(("OK   " if ok else "FALLA"), nombre, f"({time.time()-t0:.0f} s)", "" if ok else f"faltan: {faltan}")
            if not ok:
                print(salida[-1500:])
                if nombre in INFORMATIVAS and os.environ.get("CI"): print("AVISO", nombre, "es informativa en el servidor de GitHub (sin GPU): no frena la publicación"); continue
                fallos.append(nombre)
    finally:
        if srv: srv.terminate()
    print(f"\n{len(elegidas)-len(fallos)} de {len(elegidas)} pruebas buenas")
    sys.exit(1 if fallos else 0)
main()

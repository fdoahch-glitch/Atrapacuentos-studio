# Dinosaurio 2D por piezas: cada pieza es un <g> con su punto de giro.
import cairosvg, math
from PIL import Image
L='#1f3b2c'; S='stroke="%s" stroke-width="5" stroke-linejoin="round"'%L
VERDE='#5fcf6b'; PANZA='#f5e27a'; MANCHA='#3fa651'; PLACA='#ff8a3d'
piezas = {  # nombre: (pivote x,y, svg)
 'cola':  (150,250, f'<path d="M160 230 Q90 220 40 170 Q70 250 165 285 Z" fill="{VERDE}" {S}/><circle cx="95" cy="225" r="9" fill="{MANCHA}"/>'),
 'pata_atras_izq': (205,300, f'<rect x="185" y="285" width="38" height="60" rx="18" fill="{MANCHA}" {S}/>'),
 'pata_del_izq':   (285,300, f'<rect x="265" y="285" width="38" height="60" rx="18" fill="{MANCHA}" {S}/>'),
 'cuerpo': (240,260, f'<ellipse cx="240" cy="260" rx="100" ry="70" fill="{VERDE}" {S}/><ellipse cx="255" cy="285" rx="60" ry="35" fill="{PANZA}"/><circle cx="210" cy="230" r="12" fill="{MANCHA}"/><circle cx="240" cy="215" r="8" fill="{MANCHA}"/>'
           + ''.join(f'<path d="M{x-14} {y+6} L{x} {y-22} L{x+14} {y+6} Z" fill="{PLACA}" {S}/>' for x,y in [(175,215),(205,197),(240,192),(275,197)])),
 'pata_atras_der': (210,305, f'<rect x="190" y="290" width="40" height="62" rx="18" fill="{VERDE}" {S}/>'),
 'pata_del_der':   (290,305, f'<rect x="270" y="290" width="40" height="62" rx="18" fill="{VERDE}" {S}/>'),
 'cabeza': (320,215, f'<ellipse cx="350" cy="170" rx="68" ry="58" fill="{VERDE}" {S}/><ellipse cx="385" cy="195" rx="34" ry="20" fill="{PANZA}"/>'
           f'<circle cx="355" cy="150" r="22" fill="white" {S}/><circle cx="362" cy="152" r="12" fill="#222"/><circle cx="366" cy="147" r="4" fill="white"/>'
           f'<path d="M370 200 Q388 212 405 198" fill="none" {S}/><circle cx="320" cy="185" r="9" fill="#ff9fb0"/>'),
}
def svg(ang):
    g=''.join(f'<g transform="rotate({ang.get(n,0)} {px} {py})">{d}</g>' for n,(px,py,d) in piezas.items())
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="460" height="380" viewBox="0 0 460 380"><rect width="460" height="380" fill="#dff3ff"/>{g}</svg>'
open('dino2d.svg','w').write(svg({}))
frames=[]
for i in range(8):
    t=i/8*2*math.pi; s=math.sin(t)
    a={'cola':8*s,'cabeza':-6*s,'pata_atras_izq':18*s,'pata_del_der':18*s,'pata_atras_der':-18*s,'pata_del_izq':-18*s}
    cairosvg.svg2png(bytestring=svg(a).encode(),write_to=f'f{i}.png')
    frames.append(Image.open(f'f{i}.png').convert('RGB'))
frames[0].save('dino2d_camina.gif',save_all=True,append_images=frames[1:],duration=90,loop=0)
w=460//2;h=380//2;hoja=Image.new('RGB',(w*4,h*2))
for i,f in enumerate(frames): hoja.paste(f.resize((w,h)),((i%4)*w,(i//4)*h))
hoja.save('dino2d_cuadros.png')

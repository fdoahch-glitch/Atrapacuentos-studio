# Dinosaurio 3D cel-shading con Blender (bpy) sin ventana -> GLB + PNG
import bpy, math, sys
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def mat(n,c):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
    out=nt.nodes.new('ShaderNodeOutputMaterial'); d=nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(*c,1)
    s2r=nt.nodes.new('ShaderNodeShaderToRGB'); ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation='CONSTANT'; e=ramp.color_ramp.elements
    e[0].color=(*[x*0.65 for x in c],1); e[1].position=0.35; e[1].color=(*c,1)
    em=nt.nodes.new('ShaderNodeEmission')
    nt.links.new(d.outputs[0],s2r.inputs[0]); nt.links.new(s2r.outputs[1],ramp.inputs[0])
    nt.links.new(ramp.outputs[0],em.inputs[0]); nt.links.new(em.outputs[0],out.inputs[0])
    m.diffuse_color=(*c,1); return m
def hx(h): return tuple((int(h[i:i+2],16)/255)**2.2 for i in (1,3,5))
VERDE,PANZA,PLACA,NEGRO,BLANCO=[mat(n,hx(c)) for n,c in [('verde','#5fcf6b'),('panza','#f5e27a'),('placa','#ff8a3d'),('negro','#222222'),('blanco','#ffffff')]]
LINEA=bpy.data.materials.new('linea'); LINEA.use_nodes=True; LINEA.use_backface_culling=True
LINEA.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.02,0.06,0.03,1)
def bola(n,loc,esc,m,linea=True,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=loc,rotation=rot); o=bpy.context.object
    o.name=n; o.scale=esc; o.data.materials.append(m); bpy.ops.object.shade_smooth()
    if linea:
        o.data.materials.append(LINEA); s=o.modifiers.new('contorno','SOLIDIFY')
        s.thickness=-0.04; s.use_flip_normals=True; s.material_offset=1
    return o
cuerpo=bola('cuerpo',(0,0,1),(1.2,0.9,0.85),VERDE)
bola('panza',(0.25,0,0.75),(0.75,0.7,0.5),PANZA,False)
cab=bola('cabeza',(1.25,0,1.75),(0.75,0.65,0.65),VERDE)
bola('hocico',(1.8,0,1.55),(0.35,0.4,0.25),PANZA,False)
for y in (-0.38,0.38):
    bola('ojo',(1.6,y,1.95),(0.2,0.2,0.22),BLANCO); bola('pupila',(1.77,y*1.02,1.97),(0.08,0.1,0.11),NEGRO,False)
bola('cola',(-1.4,0,0.9),(0.9,0.35,0.35),VERDE,rot=(0,0.35,0))
for x,y in [(0.6,0.45),(0.6,-0.45),(-0.55,0.45),(-0.55,-0.45)]:
    bola('pata',(x,y,0.25),(0.28,0.28,0.4),VERDE)
for i,x in enumerate([-0.7,-0.2,0.3]):
    bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=0.22,depth=0.45,location=(x,0,1.9-abs(x)*0.25)); c=bpy.context.object
    c.name='placa'; c.scale=(1,0.35,1); c.data.materials.append(PLACA)
# luz, cámara
bpy.ops.object.light_add(type='SUN',rotation=(math.radians(50),0,math.radians(30))); bpy.context.object.data.energy=3
bpy.ops.object.camera_add(location=(5.5,-6.5,3.2),rotation=(math.radians(78),0,math.radians(40))); sc.camera=bpy.context.object
sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(0.74,0.9,1,1)
sc.render.resolution_x=640; sc.render.resolution_y=480
sc.view_settings.view_transform='Standard'
eng=sys.argv[-1]; sc.render.engine=eng
sc.render.filepath='/tmp/dino/dino3d_'+eng+'.png'; bpy.ops.render.render(write_still=True)
bpy.ops.export_scene.gltf(filepath='/tmp/dino/dino3d.glb',export_apply=True)
print('LISTO',eng)

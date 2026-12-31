# Studio render of exported models, for checking them and for the garage cards.
import bpy,sys,math
from mathutils import Vector
paints=dict(kaida=0x2456a8,hoshi=0xf1f0ea,tsubame=0xc9271f,raijin=0xe9ecef,akuma=0xe07a10,vespera=0x7bb51c,corvane=0xf2c318,monarca=0xb5121b,aurelio=0x1d3b2a,zephyrion=0x24558f,helix=0xe8501f,volta=0x5a4a8c,sarrus=0xf4f4f2,f=0x0f8f86,b=0xc4161c)
lin=lambda h:tuple(((q/255)/12.92 if q/255<.04045 else ((q/255+.055)/1.055)**2.4) for q in((h>>16)&255,(h>>8)&255,h&255))+(1,)
def shot(src,out,color,angle=.62,w=640,h=360,samples=40):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src);sc=bpy.context.scene
    ob=[o for o in sc.objects if o.type=='MESH']
    V={'paint':(lin(color),.25,.32,1),'two':(lin(0x222326),.3,.3,1),'glass':((.01,.012,.015,1),0,.04,1),'black':((.012,.012,.013,1),0,.6,0),'gap':((.003,.003,.003,1),0,.9,0),'head':((.55,.6,.65,1),0,.05,1),'lamp':((1,1,1,1),0,.2,0),'tail':((.5,.01,.01,1),0,.2,1),'chrome':((.7,.7,.7,1),1,.15,0),'seat':((.03,.03,.035,1),0,.8,0),'carbon':((.02,.02,.022,1),.2,.35,1),'plate':((.8,.8,.75,1),0,.5,0),'rim':((.5,.5,.52,1),1,.25,0),'gold':((.45,.25,.06,1),1,.3,0),'tyre':((.02,.02,.02,1),0,.85,0),'skin':((.03,.03,.035,1),0,.7,0),'visor':((.01,.01,.01,1),.6,.08,1)}
    for m in bpy.data.materials:
        c,me,ro,co=V.get(m.name.split('.')[0],((.3,.3,.3,1),0,.5,0));m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF')
        if not b:continue
        for l in list(b.inputs['Base Color'].links):m.node_tree.links.remove(l)
        b.inputs['Base Color'].default_value=c;b.inputs['Metallic'].default_value=me;b.inputs['Roughness'].default_value=ro;b.inputs['Coat Weight'].default_value=co
        if m.name.startswith('tail') or m.name.startswith('lamp'):b.inputs['Emission Color'].default_value=c;b.inputs['Emission Strength'].default_value=1.5
    lo=min((o.matrix_world@Vector(v)).x for o in ob for v in o.bound_box);bike=max(o.dimensions.y for o in ob)<3
    bpy.ops.mesh.primitive_plane_add(size=60);p=bpy.context.object;m=bpy.data.materials.new('fl');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.62,.65,.6,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.35;p.data.materials.append(m)
    for loc,sz,e in(((0,0,6),7,420),((-6,-5,3),4,260),((6,-4,3.5),4,160)):
        bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.data.size=sz;l.data.energy=e;l.rotation_euler=(Vector((0,0,.4))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    w0=bpy.data.worlds.new('w');sc.world=w0;w0.use_nodes=True;w0.node_tree.nodes['Background'].inputs[0].default_value=(.5,.53,.5,1);w0.node_tree.nodes['Background'].inputs[1].default_value=.6
    R=4.6 if bike else 9.2;cam=bpy.data.cameras.new('c');cam.lens=60;co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);co.location=(math.sin(angle)*R,-math.cos(angle)*R,1.1 if bike else 1.9);co.rotation_euler=(Vector((0,0,.55))-co.location).to_track_quat('-Z','Y').to_euler();sc.camera=co
    sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.cycles.use_denoising=True;sc.render.resolution_x=w;sc.render.resolution_y=h;sc.view_settings.view_transform='AgX';sc.render.filepath=out;bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    src,out=sys.argv[1:3]
    for i in sys.argv[3].split(','):
        for k,a in enumerate((.65,2.5)):shot(f'{src}/{i}.glb',f'{out}/{i}{k}.png',paints[i.split('-')[0]],a,samples=24)

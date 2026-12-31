# Chiselled outcrop blocks: python art/rocks.py <out-dir>
# Each block is a rounded intersection of random planes, broken up by bedding
# layers and noise, then thinned out.
import bpy,sys,os,numpy as np
out=sys.argv[1];os.makedirs(out,exist_ok=True)
def noise(p,seed):
    r=np.random.default_rng(seed);v=np.zeros(len(p))
    for k in range(5):
        f=1.7*1.8**k
        for _ in range(4):d=r.normal(size=3);d/=np.linalg.norm(d);v+=np.sin(p@d*f+r.uniform(0,6.28))*.5**k/4
    return v
for q in range(1,6):
    r=np.random.default_rng(40+q);bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6,radius=1);o=bpy.context.object;me=o.data;P=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',P);P=P.reshape(-1,3);d=P/np.linalg.norm(P,axis=1,keepdims=True)
    ax=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],float);n=np.concatenate([ax+r.normal(scale=.24,size=(6,3)),r.normal(size=(7,3))]);n/=np.linalg.norm(n,axis=1,keepdims=True);h=np.r_[[.98,.98,.72,.72,.60,.60],r.uniform(.78,1.0,7)]*r.uniform(.88,1.08,13)
    c=np.maximum(d@n.T,1e-3)/h;k=26;R=1/(np.log(np.exp((c-c.max(1,keepdims=True))*k).sum(1))/k+c.max(1));P=d*R[:,None]
    tilt=P@np.array([.16,.1,.98]);w=tilt*7.5+noise(P*.8,q)*1.1;lay=np.abs((w%1)-.5)*2;groove=np.clip((lay-.80)/.2,0,1);P*=(1-.055*groove-.022*(np.floor(w)*.618%1))[:,None];P*=(1+.045*noise(P*1.9,q+20)+.018*np.abs(noise(P*6,q+30)))[:,None]
    me.vertices.foreach_set('co',P.ravel());me.update();m=o.modifiers.new('d','DECIMATE');m.ratio=380/len(me.polygons);bpy.ops.object.modifier_apply(modifier='d');bpy.ops.object.shade_smooth_by_angle(angle=.62)
    me.materials.append(bpy.data.materials.new('crag'));f=f'{out}/crag{q}.glb';bpy.ops.export_scene.gltf(filepath=f,use_selection=True,export_yup=True,export_texcoords=False,export_animations=False);print('CRAG',q,len(me.polygons),os.path.getsize(f)//1024)

# Wheels, trees, foliage sheets and ground materials. python art/nature.py out_models out_textures
import bpy,bmesh,math,random,sys,os
import numpy as np
from mathutils import Vector,Matrix
OM,OT=sys.argv[1:3];os.makedirs(OM,exist_ok=True);os.makedirs(OT,exist_ok=True);pi=math.pi;sin,cos=math.sin,math.cos
def reset():bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n):
    m=bpy.data.materials.get(n) or bpy.data.materials.new(n);return m
def add(bm,n,mt,smooth=True,split=35):
    me=bpy.data.meshes.new(n);bm.to_mesh(me);bm.free();me.materials.append(mat(mt))
    for p in me.polygons:p.use_smooth=smooth
    o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o)
    if smooth and split:m=o.modifiers.new('e','EDGE_SPLIT');m.split_angle=math.radians(split)
    return o
def lathe(prof,mt,seg,n='l',split=35):
    bm=bmesh.new();r=[[bm.verts.new((x,rad*cos(2*pi*i/seg),rad*sin(2*pi*i/seg))) for x,rad in prof] for i in range(seg)]
    for i in range(seg):
        for j in range(len(prof)-1):bm.faces.new((r[i][j],r[(i+1)%seg][j],r[(i+1)%seg][j+1],r[i][j+1]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);return add(bm,n,mt,True,split)
def join_export(path,ao=None):
    dg=bpy.context.evaluated_depsgraph_get()
    for o in list(bpy.context.scene.objects):
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=me
    bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=bpy.context.scene.objects[0];bpy.ops.object.join();o=bpy.context.object
    if ao:
        o.data.color_attributes.new('Color','BYTE_COLOR','CORNER');sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=32;w=bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=ao;bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
    bpy.ops.export_scene.gltf(filepath=path,use_selection=True,export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False);print('MODEL',os.path.basename(path),len(o.data.polygons))
# Wheels: radius 1, width 1, axle along X, outer face at +X.
def wheels():
    for kind in('std','gold','dark','f','bike'):
        reset();bike=kind=='bike';rr=.7 if not bike else .74;seg=48
        t=[(-.46,rr),(-.5,rr+.06),(-.5,.86),(-.455,.945),(-.36,.985)]
        for k in(-.2,0,.2):t+=[(k-.035,.998),(k-.03,.975),(k+.03,.975),(k+.035,.998)]
        t+=[(.36,.985),(.455,.945),(.5,.86),(.5,rr+.06),(.46,rr)]
        if kind in('f','bike'):t=[(-.46,rr),(-.5,rr+.07),(-.49,.84),(-.4,.95 if not bike else .88),(-.2,.995 if not bike else .97),(0,1),(.2,.995 if not bike else .97),(.4,.95 if not bike else .88),(.49,.84),(.5,rr+.07),(.46,rr)]
        lathe(t,'tyre',seg,split=50)
        lathe([(.47,rr+.012),(.485,rr-.02),(.45,rr-.045),(.1,rr-.08),(-.3,rr-.08),(-.46,rr-.02),(-.47,rr+.012)],'rim',seg)
        lathe([(-.06,.16),(-.06,.55),(-.02,.55),(-.02,.16)],'disc',40)
        if kind=='f':
            for s in(1,-1):lathe([(s*.4,.0001),(s*.42,.2),(s*.4,.5),(s*.44,rr-.02)],'carbon',40)
        else:
            n,w0,w1=dict(std=(5,.17,.12),gold=(6,.2,.17),dark=(10,.085,.055),bike=(5,.1,.06))[kind]
            for i in range(n):
                for tw in((-.09,.09) if kind=='std' else (-.05,.05) if kind=='dark' else (0,)):
                    bm=bmesh.new();a=2*pi*i/n;pts=[]
                    for q in range(6):
                        r=.1+(rr-.15)*q/5;w=(w0+(w1-w0)*q/5)*(.62 if kind=='std' else 1);x=(.3+.13*sin(q/5*pi*.55)) if not bike else .1;d=.1 if not bike else .12;ang=a+tw*q/5*1.6
                        pts.append([bm.verts.new((x+dx,r*cos(ang)-o*sin(ang),r*sin(ang)+o*cos(ang))) for dx,o in((0,-w/2),(.03,0),(0,w/2),(-d,w/2*.8),(-d,-w/2*.8))])
                    for u,v in zip(pts,pts[1:]):
                        for k in range(5):bm.faces.new((u[k],u[(k+1)%5],v[(k+1)%5],v[k]))
                    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);add(bm,'sp','spoke',True,28)
                    if bike:
                        pass
            lathe([(.36,.0001),(.36,.09),(.33,.15),(-.1,.17)] if not bike else [(.3,.0001),(.3,.1),(-.3,.1),(-.3,.0001)],'spoke',24)
            if not bike:
                for i in range(5):
                    a=2*pi*i/5+.3;bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=6,radius1=.022,radius2=.022,depth=.05,matrix=Matrix.Translation((.345,.115*cos(a),.115*sin(a)))@Matrix.Rotation(pi/2,4,'Y'));add(bm,'nut','chrome',False)
        join_export(f'{OM}/wheel-{kind}.glb',.35)
# Foliage sheets: rendered leaf clusters on transparent ground, near-white so
# the game can tint them for each season.
def leaf(bm,at,size,rot,shape):
    pr=dict(oval=[(0,0),(.22,.2),(.3,.5),(.2,.8),(0,1)],round=[(0,0),(.32,.2),(.42,.5),(.3,.85),(0,.95)],maple=[(0,0),(.12,.2),(.5,.22),(.3,.42),(.55,.72),(.2,.66),(0,1.05)],needle=[(0,0),(.035,.3),(.03,.8),(0,1)])[shape]
    m=Matrix.Translation(at)@rot;L=[bm.verts.new(m@Vector((-x*size,y*size,.12*size*abs(x)*3*(1-y)))) for x,y in pr[1:-1]];R=[bm.verts.new(m@Vector((x*size,y*size,.12*size*abs(x)*3*(1-y)))) for x,y in pr[1:-1]];b=bm.verts.new(m@Vector((0,0,0)));t=bm.verts.new(m@Vector((0,pr[-1][1]*size,0)));mid=[bm.verts.new(m@Vector((0,y*size,0))) for x,y in pr[1:-1]]
    for S in(L,R):
        q=[b]+S+[t];c=[b]+mid+[t]
        for i in range(len(q)-1):
            f=[c[i],q[i],q[i+1],c[i+1]];f=list(dict.fromkeys(f))
            if len(f)>2:
                try:bm.faces.new(f)
                except ValueError:pass
def sheets():
    random.seed(4);cells=[]
    for name,shape,n,sz in(('broad','oval',150,.3),('blossom','round',190,.19),('needle','needle',0,.4),('maple','maple',150,.25)):
        reset();E=lambda:Matrix.Rotation(random.uniform(0,2*pi),4,'Z')@Matrix.Rotation(random.gauss(0,.55),4,'X')@Matrix.Rotation(random.gauss(0,.4),4,'Y')
        groups=[]
        for tone in range(4):
            bm=bmesh.new()
            if shape=='needle':
                for k in range(3):
                    x0=random.uniform(-.75,.75);a=random.uniform(-.5,.5)
                    for i in range(26):
                        y=-1+i*.075;w=.5*(1-i/28)
                        for s in(-1,1):
                            for r in range(2):leaf(bm,Vector((x0+y*sin(a)*.5,y+random.uniform(-.02,.02),random.uniform(-.1,.2)+tone*.02)),w*random.uniform(.7,1.05),Matrix.Rotation(-s*random.uniform(.85,1.25),4,'Z'),'needle')
            else:
                for i in range(n//4):
                    r=.86*math.sqrt(random.random());a=random.uniform(0,2*pi);leaf(bm,Vector((r*cos(a),r*sin(a),random.uniform(-.3,.3))),sz*random.uniform(.7,1.2),E(),shape)
            o=add(bm,'lf','leaf%d'%tone,False);m=mat('leaf%d'%tone);m.use_nodes=True;v=(.55,.72,.88,1)[tone];b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(v,v,v*.97,1);b.inputs['Roughness'].default_value=.7
        sc=bpy.context.scene;w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.75
        bpy.ops.object.light_add(type='SUN',rotation=(.7,.3,0));bpy.context.object.data.energy=2.2
        c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=2.2;co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);co.location=(0,0,5);sc.camera=co
        sc.render.engine='CYCLES';sc.cycles.samples=48;sc.render.film_transparent=True;sc.render.resolution_x=sc.render.resolution_y=512;sc.view_settings.view_transform='Standard';sc.render.filepath=f'/tmp/leaf_{name}.png';sc.render.image_settings.color_mode='RGBA';bpy.ops.render.render(write_still=True)
# Trees: tapered branching trunk plus leaf cards with outward normals.
def tree(kind,far):
    random.seed(hash(kind)%999 if False else sum(map(ord,kind)));reset();cards=[]
    def limb(bm,a,b,r0,r1,seg):
        d=(b-a).normalized();q=d.to_track_quat('Z','Y').to_matrix().to_4x4();R=[]
        for p,r in((a,r0),(b,r1)):R.append([bm.verts.new(p+q.to_3x3()@Vector((r*cos(2*pi*i/seg),r*sin(2*pi*i/seg),0))) for i in range(seg)])
        for i in range(seg):bm.faces.new((R[0][i],R[0][(i+1)%seg],R[1][(i+1)%seg],R[1][i]))
    bm=bmesh.new();sg=4 if far else 7
    if kind in('broad','spread'):
        h=2.6 if kind=='broad' else 1.7;limb(bm,Vector((0,0,-.4)),Vector((.05,0,h)),.3,.2,sg);tips=[]
        for i in range(5):
            a=2*pi*i/5+random.uniform(-.3,.3);l=2.1 if kind=='broad' else 2.4;up=1.8 if kind=='broad' else .9;b=Vector((l*cos(a)*.75,l*sin(a)*.75,h+up+random.uniform(-.3,.4)));limb(bm,Vector((.05,0,h-.1)),b,.15,.07,max(3,sg-2));tips.append(b)
            for k in range(2):
                e=b+Vector((random.uniform(-1,1),random.uniform(-1,1),random.uniform(.3,1.1)));tips.append(e)
                if not far:limb(bm,b,e,.06,.03,4)
        tips.append(Vector((0,0,h+2.6 if kind=='broad' else h+1.5)));cen=Vector((0,0,h+1.5));n=16 if far else 92
        for i in range(n):
            t=tips[i%len(tips)];cards.append((t+Vector((random.gauss(0,.5),random.gauss(0,.5),random.gauss(0,.38))),(2.6 if far else 1.5)*random.uniform(.8,1.2),cen))
    elif kind=='cedar':
        limb(bm,Vector((0,0,-.4)),Vector((0,0,11.5)),.26,.03,sg);lv=9 if far else 17
        for i in range(lv):
            f=i/lv;z=1.7+f*9.6;r=2.25*(1-f)**.85+.25;k=3 if far else 6
            for j in range(k):
                a=2*pi*(j+.37*i)/k;cards.append((Vector((r*.52*cos(a),r*.52*sin(a),z)),(r*1.7 if not far else r*2.2),Vector((0,0,z-1.2)),a,-.42))
    elif kind=='euca':
        limb(bm,Vector((0,0,-.4)),Vector((.25,0,5)),.2,.14,sg);limb(bm,Vector((.25,0,5)),Vector((0,.2,9.5)),.14,.05,sg);cen=Vector((0,0,8))
        for i in range(11 if far else 62):
            z=random.uniform(5.6,11.6);r=1.35*sin((z-5)/7*pi)**.6;a=random.uniform(0,2*pi);cards.append((Vector((r*cos(a)*random.random()**.4,r*sin(a)*random.random()**.4,z)),(2.5 if far else 1.35)*random.uniform(.8,1.2),cen))
    elif kind=='palm':
        p=Vector((0,0,-.4));k=3 if far else 7
        for i in range(k):
            q=Vector((.55*((i+1)/k)**2,0,7*(i+1)/k));limb(bm,p,q,.2-.07*i/k,.19-.07*i/k,sg);p=q
        top=p
        for i in range(9 if far else 15):cards.append((top,0,top,2*pi*i/(9 if far else 15)+random.uniform(-.1,.1),random.uniform(-.1,.6)))
    add(bm,'trunk','bark',True,60)
    bm=bmesh.new();uv=bm.loops.layers.uv.new('UVMap');N=[]
    cell=dict(broad=(0,.5),euca=(0,.5),spread=(.5,.5),cedar=(0,0),palm=(0,0))[kind];e=.006
    for c in cards:
        if kind=='palm':
            top,_,_,a,dr=c;pr=None;st=3 if far else 5
            for i in range(st+1):
                f=i/st;r=3.1*f;z=.5*sin(f*pi*.6)*(1-dr)-1.7*f*f*(.5+dr);w=.62*(1-.55*f);u=Vector((-sin(a),cos(a),0));m=top+Vector((r*cos(a),r*sin(a),z));q=[bm.verts.new(m-u*w-Vector((0,0,.2*w))),bm.verts.new(m+u*w-Vector((0,0,.2*w)))]
                if pr:
                    fc=bm.faces.new((pr[0],pr[1],q[1],q[0]))
                    for l,(x,y) in zip(fc.loops,((0,(i-1)/st),(1,(i-1)/st),(1,f),(0,f))):l[uv].uv=(cell[0]+e+(.5-2*e)*x,cell[1]+e+(.5-2*e)*y)
                pr=q
            continue
        at,sz,cen=c[:3]
        if len(c)>3:a,tilt=c[3:];R=Matrix.Rotation(a-pi/2,3,'Z')@Matrix.Rotation(pi/2*0+tilt,3,'X')
        else:R=Matrix.Rotation(random.uniform(0,2*pi),3,'Z')@Matrix.Rotation(random.uniform(.5,1.5),3,'X')@Matrix.Rotation(random.uniform(0,2*pi),3,'Z')
        v=[bm.verts.new(at+R@Vector((x*sz/2,y*sz/2,0))) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))];f=bm.faces.new(v)
        for l,(x,y) in zip(f.loops,((0,0),(1,0),(1,1),(0,1))):l[uv].uv=(cell[0]+e+(.5-2*e)*x,cell[1]+e+(.5-2*e)*y)
    bm.verts.ensure_lookup_table();cens=[]
    me=bpy.data.meshes.new('leaves');bm.to_mesh(me);bm.free();me.materials.append(mat('leaves'));o=bpy.data.objects.new('leaves',me);bpy.context.collection.objects.link(o)
    H={'broad':4.2,'spread':3.2,'cedar':None,'euca':8,'palm':7}[kind];ns=[]
    for v in me.vertices:
        c=Vector((0,0,H if H is not None else v.co.z-1));d=(v.co-c).normalized();d.z=max(d.z,-.2)+.35;ns.append(d.normalized())
    me.normals_split_custom_set_from_vertices(ns)
    for p in me.polygons:p.use_smooth=True
    # Darken the inside of the crown through vertex colour.
    for ob in bpy.context.scene.objects:
        ca=ob.data.color_attributes.new('Color','BYTE_COLOR','POINT');
        for i,v in enumerate(ob.data.vertices):
            if ob.name=='leaves' and kind not in('cedar','palm'):k=min(1,.42+.62*((v.co-Vector((0,0,H))).length/2.6)**1.2)
            elif ob.name=='leaves':k=min(1,.45+.6*math.hypot(v.co.x,v.co.y)/1.8)
            else:k=.55 if v.co.z>2 else .75
            ca.data[i].color=(k,k,k,1)
    join_export(f'{OM}/tree-{kind}{"-far" if far else ""}.glb')
# Tileable ground materials from band-limited noise.
def fft(n,beta,seed,lo=0):
    r=np.random.default_rng(seed);f=np.fft.fft2(r.standard_normal((n,n)));k=np.hypot(*np.meshgrid(np.fft.fftfreq(n)*n,np.fft.fftfreq(n)*n));k[0,0]=1;a=k**(-beta/2);a[k<lo]=0;x=np.fft.ifft2(f*a).real;return (x-x.min())/(x.max()-x.min())
def normal(h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s;l=np.sqrt(dx*dx+dy*dy+1);return np.stack([-dx/l*.5+.5,dy/l*.5+.5,1/l*.5+.5],-1)
def grounds():
    from PIL import Image
    sv=lambda n,a,q=88:Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(f'{OT}/{n}.webp',quality=q,method=6)
    n=512;r=np.random.default_rng(1);pts=r.random((5200,2))*n;h=np.zeros((n,n));Y,X=np.mgrid[0:n,0:n]
    for x,y in pts:
        R=r.uniform(2.2,5.2);x0,y0=int(x),int(y);d=int(R)+1;ys,xs=np.mgrid[-d:d+1,-d:d+1];v=np.sqrt(np.clip(1-(xs*xs+ys*ys)/(R*R),0,1))*R/5.2;yy,xx=(ys+y0)%n,(xs+x0)%n;h[yy,xx]=np.maximum(h[yy,xx],v)
    h=h*.8+fft(n,1.2,2)*.35;sv('asphalt-n',normal(h,2.2));sv('asphalt',np.repeat((.62+.45*(h-h.mean())+.2*(fft(n,2,3)-.5))[...,None],3,-1))
    g=fft(n,1.1,5,3)*.5+fft(n,.25,6)*.6;sv('grass-n',normal(g,5));g2=(g-g.min())/(g.max()-g.min());sv('grass',np.stack([.5+.75*(g2-.4),.52+.8*(g2-.4),.42+.6*(g2-.4)],-1))
    k=fft(n,2.3,8,2);k=np.abs(k-.5)*2;k=1-k;k=k*.7+fft(n,1.6,9)*.4;sv('rock-n',normal(k,7));sv('rock',np.repeat((.35+.6*(k-k.min())/(k.max()-k.min()))[...,None],3,-1))
    s=fft(n,1.7,11,2);sv('snow-n',normal(s,3));w=sum(np.sin((X*a+Y*b)*2*pi/n+c)*d for a,b,c,d in((3,1,0,1),(-2,4,1,.7),(7,3,2,.4),(-5,9,4,.3),(13,-6,3,.18),(4,17,5,.14)))+fft(n,2.2,12,4)*2.5;sv('water-n',normal(w,.55))
    A=Image.new('RGBA',(1024,1024))
    for nme,at in(('broad',(0,0)),('blossom',(512,0)),('needle',(0,512)),('maple',(512,512))):A.paste(Image.open(f'/tmp/leaf_{nme}.png'),at)
    a=np.asarray(A).astype(float);rgb,al=a[...,:3],a[...,3:]
    from PIL import ImageFilter
    bl=A
    base=np.asarray(A.convert('RGBa').filter(ImageFilter.GaussianBlur(9)).convert('RGBA')).astype(float)[...,:3];rgb=np.where(al>8,rgb,base);Image.fromarray(np.concatenate([rgb,al],-1).astype('uint8'),'RGBA').save(f'{OT}/leaves.webp',quality=86,method=6,exact=True)
    G=Image.new('RGBA',(512,256));from PIL import ImageDraw
    big=Image.new('RGBA',(2048,1024));d=ImageDraw.Draw(big);R=random.Random(3)
    for i in range(230):
        x=R.uniform(60,1988);H=R.uniform(380,960)*(1-abs(x/1024-1)**4*.5);b=R.uniform(-150,150);v=int(R.uniform(120,250));w=R.uniform(9,17);L=[(x+b*t*t-w*(1-t),1024-H*t) for t in[q/8 for q in range(9)]];RR=[(x+b*t*t+w*(1-t),1024-H*t) for t in[q/8 for q in range(9)]];d.polygon(L+RR[::-1],fill=(v,v,int(v*.93),255))
    big.resize((512,256),Image.LANCZOS).save(f'{OT}/tuft.webp',quality=85,exact=True)
wheels();sheets()
for k in('broad','spread','cedar','euca','palm'):
    for f in(0,1):tree(k,f)
grounds()

# Refines Apex Atlas vehicles in Blender: shut lines, creases, arch lips, lamp
# units, cabin and baked ambient occlusion. Run: python art/cars.py designs.json out/
import bpy,bmesh,json,math,sys,os
from mathutils import Vector,Matrix
D=json.load(open(sys.argv[1]));OUT=sys.argv[2];ONLY=sys.argv[3].split(',') if len(sys.argv)>3 else None
sin,cos,pi=math.sin,math.cos,math.pi
clamp=lambda x,a,b:max(a,min(b,x))
def ss(a,b,x):
    t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)
def key(k,x):
    # Monotone cubic through the preset keys, so surfaces have no flat spots.
    n=len(k);i=0
    while i<n-2 and x>k[i+1][0]:i+=1
    h=[k[j+1][0]-k[j][0] for j in range(n-1)];d=[(k[j+1][1]-k[j][1])/h[j] for j in range(n-1)]
    def m(j):
        if j==0:return d[0]
        if j==n-1:return d[-1]
        return 0 if d[j-1]*d[j]<=0 else 2*d[j-1]*d[j]/(d[j-1]+d[j])
    t=clamp((x-k[i][0])/h[i],0,1);a,b=k[i][1],k[i+1][1]
    return (2*t**3-3*t*t+1)*a+(t**3-2*t*t+t)*h[i]*m(i)+(-2*t**3+3*t*t)*b+(t**3-t*t)*h[i]*m(i+1)
MATS={}
def mat(n):
    if n not in MATS:
        m=bpy.data.materials.new(n);m.use_nodes=True;m.use_backface_culling=n not in('glass','seat');MATS[n]=m
    return MATS[n]
def obj(bm,name,mats,smooth=True):
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
    for m in mats:me.materials.append(mat(m))
    if smooth:
        for p in me.polygons:p.use_smooth=True
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);return o
def mod(o,kind,**k):
    m=o.modifiers.new(kind,kind)
    for a,b in k.items():setattr(m,a,b)
    return m
def apply(o):
    dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=me
# Blender is Z up; the game is Y up with the nose toward +Z. Work in game axes
# mapped as (x, -z, y) so the glTF exporter restores them.
P=lambda x,y,z:Vector((x,-z,y))
def hull(c,N,J):
    s=D['styles'][c['style']];L=c['long'];hw=c['wide']/2;yb=.07 if c['race'] else .15;Ra=s['r']*1.16;zf=L*(.5-s['fa']);zr=L*(.5-s['ra']);x0,x1,x2,x3,H=s['roof'];cab=s.get('cabin',.74)
    def belt(x):return key(s['belt'],x)
    def top(x):
        b=belt(x);h=b+.045*sin(pi*clamp(x,0,1))
        if x<=x0 or x>=x3:return h
        r=ss(0,1,((x-x0)/(x1-x0))**.82) if x<x1 else 1-ss(0,1,((x-x2)/(x3-x2))**1.25) if x>x2 else 1
        return h+(H+.025*sin(pi*clamp((x-x1)/(x2-x1),0,1))-h)*r
    # Put stations exactly on shut lines and denser round the wheels.
    cuts=[.085,x0-.035,x0+.03,x2-.015 if x2-x0<.34 else x0+(x2-x0)*.62,x3+.01 if x3<.93 else .925,.94]
    xs=sorted(set([i/N for i in range(N+1)]+[round(q,5) for q in cuts if .03<q<.985]))
    keep=[xs[0]]
    for q in xs[1:]:
        if q-keep[-1]<.45/N and q!=1:
            if q in [round(k,5) for k in cuts]:keep[-1]=q
            continue
        keep.append(q)
    xs=keep;bm=bmesh.new();rows=[]
    for x in xs:
        z=L*(.5-x);be=belt(x);w=hw*key(s['plan'],x)
        for q in(zf,zr):w+=s['flare']*math.exp(-(((z-q)/.36)**2))*.5
        for q in(zf,zr):w+=s['flare']*.35*math.exp(-(((z-q)/.42)**2))
        # Bumpers wrap round in plan instead of ending square.
        for u in(x/.075,(1-x)/.065):
            if u<1 and not c['race']:w*=.845+.155*math.sqrt(max(0,1-(1-u)**2))
        w=min(w,hw+.045);bot=yb+((1-x/.04)*.05 if x<.04 else (x-.95)*2.2 if x>.95 else 0)
        for q in(zf,zr):
            d=abs(z-q)
            if d<Ra:bot=max(bot,s['r']+math.sqrt(Ra*Ra-d*d))
        bot=min(bot,be-.05);t=top(x);half=[]
        for j in range(J+1):
            v0=j/J;yy=bot+(be-bot)*v0;q=clamp((yy-yb)/(be-yb),0,1)
            sh=.93+.07*sin(pi*q**.75)-.075*q**5
            # Character line below the belt and a tucked sill.
            sh+=.011*math.exp(-((q-.7)/.05)**2)-.02*math.exp(-((q-.42)/.16)**2)*ss(.22,.34,x)*(1-ss(.64,.74,x))
            half.append((w*sh,yy,z))
        e=w*.925
        for j in range(1,J+1):
            q=j/J;ex=e*(.96-(.96-cab)*(q/.45)) if q<.45 else e*cab*(1-ss(0,1,(q-.45)/.55)*.35-(q-.45)/.55*.65);k=.93*sin(q/.45*pi/2*.92)/sin(pi/2*.92) if q<.45 else .93+.07*sin((q-.45)/.55*pi/2)
            y=be+(t-be)*k
            # Raised centre and shallow channels on the bonnet.
            if x<x0:y+=.012*math.exp(-((q-.62)/.09)**2)*ss(.05,.12,x)*(1-ss(x0-.05,x0,x))-.008*math.exp(-((q-.44)/.07)**2)*ss(.05,.12,x)
            half.append((max(0,ex),y,z))
        ring=[bm.verts.new(P(*p)) for p in half]+[bm.verts.new(P(-p[0],p[1],p[2])) for p in reversed(half[:-1])]
        rows.append(ring)
    m2=len(rows[0])-1;names=['paint','black','glass','head','two','gap'];info=[(x,top(x)-belt(x)) for x in xs];faces={}
    def pick(i,j):
        x,tall=info[i];xm=(x+xs[min(i+1,len(xs)-1)])/2;k=j if j<m2/2 else m2-1-j
        if k<J:
            q=(k+.5)/J
            if xm<.03:return 1 if q<.62 else 0
            if xm>.975:return 1 if q<.4 else 0
            if .03<xm<.118 and .7<q<.95:return 3
            if s.get('intake') and .6<xm<.665 and .25<q<.86:return 1
            if .3<xm<.66 and q<.1:return 1
            if s.get('twoTone') and q<.42 and xm>.06:return 4
            return 0
        q=(k-J+.5)/J
        if x0+.012<xm<x3-.012 and q<.47 and tall>.13:
            p=x1+(x2-x1)*.92;return 1 if abs(xm-p)<.012 or q<.05 or q>.42 else 2
        if q>=.5 and x0+.008<xm<x1-.004:return 2
        if q>=.5 and x2+.012<xm<x3-.03:return 1 if s.get('mid') and xm>x2+(x3-x2)*.35 and i%4<2 else 2
        if s.get('twoTone') and s.get('horseshoe') and xm>x1 and q>.4:return 4
        return 0
    for i in range(len(rows)-1):
        for j in range(m2):
            f=bm.faces.new((rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]));f.material_index=pick(i,j);faces[i,j]=f
    for r,fl in((rows[0],0),(rows[-1],1)):
        f=bm.faces.new(r if fl else list(reversed(r)))
        res=bmesh.ops.inset_region(bm,faces=[f],thickness=.05,depth=.012)
        f.material_index=0
    bm.normal_update()
    # Shut lines: bevel a chain of edges, then sink the strip.
    idx=lambda q:min(range(len(xs)),key=lambda i:abs(xs[i]-q))
    E=set()
    def across(q,a,b):
        i=idx(q)
        for j in range(a,b):
            for u in(j,m2-1-j):
                e=bm.edges.get((rows[i][u],rows[i][u+1]))
                if e:E.add(e)
    def along(j,qa,qb):
        for i in range(idx(qa),idx(qb)):
            for u in(j,m2-j):
                e=bm.edges.get((rows[i][u],rows[i+1][u]))
                if e:E.add(e)
    j0=max(2,round(J*.12));full=m2//2+1
    if not c['race'] or c['style']=='proto':
        across(cuts[2],j0,J+1);across(cuts[3],j0,J+1);along(j0,cuts[2],cuts[3])
        hb=J+max(1,round(J*.16));across(cuts[1],hb,full);along(hb,cuts[0],cuts[1]);across(cuts[0],hb,full)
        if x3<.9:across(cuts[4],hb,full);along(hb,cuts[4],.965)
        along(round(J*.34),cuts[5],.992);along(round(J*.3),.012,cuts[0])
        across(cuts[0],round(J*.35),J);across(cuts[5],round(J*.4),J)
    E=[e for e in E if all(f.material_index not in(2,3) for f in e.link_faces)]
    if E:
        r=bmesh.ops.bevel(bm,geom=E,offset=.0045,segments=2,profile=.5,affect='EDGES',clamp_overlap=True)
        strip=set(r['faces']);bm.normal_update();cv={v for f in strip for v in f.verts if all(g in strip for g in v.link_faces)}
        for v in cv:v.co-=v.normal*.011
        for f in strip:f.material_index=5
    # Glass sits a little below the body, lamps in a recess.
    for mi,dep in((2,.008),(3,.006)):
        fs=[f for f in bm.faces if f.material_index==mi]
        if fs:
            r=bmesh.ops.inset_region(bm,faces=fs,thickness=.009,depth=-dep,use_even_offset=True)
            for f in r['faces']:f.material_index=1
    # Rolled lip at the arches and sills.
    be=[e for e in bm.edges if e.is_boundary];r=bmesh.ops.extrude_edge_only(bm,edges=be)
    for v in r['geom']:
        if isinstance(v,bmesh.types.BMVert):v.co.x*=.955;v.co.z+=.004
    for f in r['geom']:
        if isinstance(f,bmesh.types.BMFace):f.material_index=1
    # The shell is open underneath, so make sure 'outside' was guessed right.
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);c=sum((v.co for v in bm.verts),Vector())/len(bm.verts)
    if sum((f.calc_center_median()-c).normalized().dot(f.normal)*f.calc_area() for f in bm.faces)<0:bmesh.ops.reverse_faces(bm,faces=bm.faces)
    o=obj(bm,'hull',names);mod(o,'EDGE_SPLIT',split_angle=math.radians(38));mod(o,'WEIGHTED_NORMAL',keep_sharp=True)
    return o,s,(zf,zr,hw,L,yb,top,belt)
def cyl(name,mt,r,w,at,axis='X',seg=32,cap=True):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=cap,segments=seg,radius1=r,radius2=r,depth=w,matrix=Matrix.Translation(P(*at))@(Matrix.Rotation(pi/2,4,'Y') if axis=='X' else Matrix.Rotation(pi/2,4,'X')));return obj(bm,name,[mt])
def cube(name,mt,w,h,l,x,y,z,bev=.01,rx=0):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=(w,l,h),verts=bm.verts);bmesh.ops.rotate(bm,cent=(0,0,0),matrix=Matrix.Rotation(-rx,3,'X'),verts=bm.verts);bmesh.ops.translate(bm,vec=P(x,y,z),verts=bm.verts)
    o=obj(bm,name,[mt],False)
    if bev:mod(o,'BEVEL',width=bev,segments=2,limit_method='ANGLE')
    return o
def cabin(c,s,g):
    zf,zr,hw,L,yb,top,belt=g;x0,x1,x2,x3,H=s['roof'];wells=0
    for z in(zf,zr):
        for q in(-1,1):
            o=cyl('well','black',s['r']*1.15,.4,(q*(hw-.26),s['r'],z),seg=28,cap=False);o.data.flip_normals()
            for v in o.data.vertices:v.co.z=max(v.co.z,yb+.03)
            w=cyl('wellback','black',s['r']*1.15,.01,(q*(hw-.45),s['r'],z),seg=28)
            for v in w.data.vertices:v.co.z=max(v.co.z,yb+.03)
    cube('floor','black',c['wide']*.8,.05,L*.92,0,yb+.02,0,0);cube('tub','black',c['wide']*.74,.34,(zf-zr)*.62,0,yb+.2,(zf+zr)/2-.05,0)
    cube('bay1','black',c['wide']*.7,.3,L*.16,0,yb+.28,L*.5-L*.16,0);cube('bay2','black',c['wide']*.7,.36,L*.15,0,yb+.3,-L*.5+L*.13,0)
    ze=L*(.5-(x1+.075))
    for q in(-1,1):
        X=q*.37*c['wide']/1.8
        cube('seat','seat',.46,.13,.5,X,yb+.42,ze-.05,.05);cube('seat','seat',.44,.6,.13,X,yb+.7,ze-.34,.05,-.28);cube('seat','seat',.24,.17,.1,X,min(H-.16,yb+1.02),ze-.45,.04,-.25)
    dy=belt(x0)+.005;cube('dash','seat',c['wide']*.72,.16,.34,0,dy-.06,L*(.5-x0)-.42,.04)
    bm=bmesh.new()
    n=28
    X=-.37*c['wide']/1.8;R=.165
    vs=[[bm.verts.new(P(X+(R+.014*cos(b))*cos(a),dy-.02+(R+.014*cos(b))*sin(a)*.93,L*(.5-x0)-.62+(R+.014*cos(b))*sin(a)*-.34+.014*sin(b))) for b in [2*pi*k/8 for k in range(8)]] for a in [2*pi*k/n for k in range(n)]]
    for i in range(n):
        for j in range(8):bm.faces.new((vs[i][j],vs[(i+1)%n][j],vs[(i+1)%n][(j+1)%8],vs[i][(j+1)%8]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);obj(bm,'steer','black');cube('spoke','black',.3,.03,.02,X,dy-.02,L*(.5-x0)-.62,.005)
    # Lamp internals: a light bar and projector lenses behind the cover.
    for q in(-1,1):
        z=L*(.5-.082);y=belt(.082)-.095;X=q*(hw*key(s['plan'],.082)*.9)
        cube('drl','lamp',.2,.014,.02,X*.93,y+.048,z+.05,.003)
        cyl('lens','lamp',.034,.03,(X*.96,y-.005,z+.02),'Z',20)
        cube('handle','black',.012,.022,.16,q*(hw*.99),belt((x0+x2)/2)-.12,L*(.5-(x0+(x2-x0)*.7)),.004)
    # Roof seams and wipers.
    for q in(-1,1):cube('wiper','black',.5,.012,.018,q*.26-.1,top(x0+.012)+.018,L*(.5-x0-.012),.003)
def tailend(c,s,g):
    zf,zr,hw,L,yb,top,belt=g;Z=-L/2;race=c['race'];b=belt(.985);mid=yb+(b-yb)*.3
    # Valance, diffuser with strakes, and twin outlets with dark bores.
    cube('valance','black',hw*1.36,(b-yb)*.34,.1,0,mid*.86,Z+.035,.035);cube('floorlip','carbon',hw*1.5,.02,.34,0,yb+.02,Z+.12,.006,-.16)
    for i in range(-3,4):cube('strake','carbon',.012,.11,.3,i*hw*.17,yb+.05,Z+.1,.003,-.12)
    if c['style']!='ev':
        ex=hw*(.5 if not s.get('mid') else .2)
        for q in(-1,1):
            for e in(0,1) if s.get('mid') or hw>.93 else (0,):
                X=q*(ex+e*.115);cyl('tip','chrome',.05,.15,(X,mid*.84,Z-.015),'Z',28);cyl('bore','black',.041,.156,(X,mid*.84,Z-.016),'Z',24)
    # Shadow gap under the boot edge and a plate recess.
    cube('recess','black',.6,.165,.03,0,yb+(b-yb)*.6,Z+.004,.02);cube('lampbar','black',hw*1.62,.018,.02,0,b-.012,Z+.008,.004)
    for q in(-1,1):cube('reflector','tail',.17,.022,.016,q*hw*.66,mid*1.02,Z+.0,.005)
def bring(c):
    for k,p in enumerate(c['parts']):
        bm=bmesh.new();v=[bm.verts.new(P(*p['p'][i:i+3])) for i in range(0,len(p['p']),3)];names=[]
        for a,n,mt in p['gr']:
            if mt not in names:names.append(mt)
            for i in range(a,a+n,3):
                t=[v[q] for q in p['idx'][i:i+3]]
                if len(set(t))<3:continue
                try:f=bm.faces.new(t);f.material_index=names.index(mt)
                except ValueError:pass
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0006)
        flat=p['kind']=='BoxGeometry'
        if flat:bmesh.ops.dissolve_limit(bm,angle_limit=.03,verts=bm.verts,edges=bm.edges)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        o=obj(bm,'part%d'%k,names,not flat)
        d=min(q for q in o.dimensions if q>0) if any(o.dimensions) else .01
        if flat:mod(o,'BEVEL',width=min(.012,d*.3),segments=2,limit_method='ANGLE',angle_limit=.6);mod(o,'WEIGHTED_NORMAL')
        else:mod(o,'EDGE_SPLIT',split_angle=math.radians(42))
def finish(c,name,ratio):
    for o in list(bpy.context.scene.objects):
        if o.modifiers:apply(o)
    bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=bpy.context.scene.objects[0];bpy.ops.object.join();o=bpy.context.object;o.name=name
    if ratio<1:mod(o,'DECIMATE',ratio=ratio);apply(o)
    # Bake occlusion to vertex colour with the ground in place.
    bm=bmesh.new();bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=9);g=obj(bm,'ground',['black'])
    me=o.data
    if 'Color' not in me.color_attributes:me.color_attributes.new('Color','BYTE_COLOR','CORNER')
    me.color_attributes.active_color=me.color_attributes['Color']
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=48 if ratio==1 else 20;sc.cycles.device='CPU'
    w=sc.world or bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=1.1
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
    bpy.data.objects.remove(g)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,name+'.glb'),use_selection=True,export_apply=True,export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_texcoords=False,export_animations=False)
    print('MODEL',name,len(me.polygons),os.path.getsize(os.path.join(OUT,name+'.glb')))
os.makedirs(OUT,exist_ok=True)
for c in D['cars']:
    if ONLY and c['id'] not in ONLY or c['style'] not in('f','b','proto'):continue # road cars: body.py + build.py
    for lod in(0,1):
        bpy.ops.wm.read_factory_settings(use_empty=True);MATS.clear()
        if c['style'] not in('f','b'):
            o,s,g=hull(c,(150,52)[lod],(20,9)[lod])
            if not lod:cabin(c,s,g);c['race'] or tailend(c,s,g)
            else:cube('floor','black',c['wide']*.78,.3,c['long']*.9,0,.28,0,0)
        bring(c);finish(c,c['id']+('-lod' if lod else ''),1 if not lod else .55 if c['style'] in('f','b') else .8)

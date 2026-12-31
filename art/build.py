# Assemble the sculpted road cars: python art/build.py designs.json outdir [ids]
import bpy,json,sys,os,math
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from body import Body,TRIM,S as ss
D=json.load(open(sys.argv[1]));OUT=sys.argv[2];ONLY=sys.argv[3].split(',') if len(sys.argv)>3 else None
class Mesh:
    def __init__(s):s.V=[];s.F=[];s.M=[];s.U=[];s.names=[];s.n=0
    def mat(s,n):
        if n not in s.names:s.names.append(n)
        return s.names.index(n)
    def add(s,V,F,mat,uv=None):
        V=np.asarray(V,float).reshape(-1,3);m=s.mat(mat);s.V.append(V);s.F+=[tuple(int(q)+s.n for q in f) for f in F];s.M+=[m]*len(F);s.U.append(np.zeros((len(V),2)) if uv is None else np.asarray(uv,float).reshape(-1,2));s.n+=len(V)
    # Grid of points [a,b,3]; flips itself to face away from 'c' (or along a given direction).
    def sheet(s,P,mat,uv=None,skip=None,out=None,closed=False):
        a,b=P.shape[:2];F=[]
        for i in range(a-1):
            for j in range(b if closed else b-1):
                if skip is not None and skip[i,j]:continue
                k=(j+1)%b;F.append((i*b+j,(i+1)*b+j,(i+1)*b+k,i*b+k))
        if not F:return
        V=P.reshape(-1,3);o=np.asarray(out if out is not None else V.mean(0),float);tot=0
        for f in F[::max(1,len(F)//300)]:
            q=V[list(f)];n=np.cross(q[2]-q[0],q[3]-q[1]);tot+=n@o if out is not None else n@(q.mean(0)-o)
        s.add(V,[f[::-1] for f in F] if tot<0 else F,mat,uv)
    def tube(s,path,r,mat,k=16,flat=1.,cap=True):
        path=np.array(path,float);R=[];pt=None
        for i,p in enumerate(path):
            t=path[min(i+1,len(path)-1)]-path[max(i-1,0)];t/=np.linalg.norm(t);t=-t if pt is not None and t@pt<-.2 else t;pt=t;u=np.cross(t,[0,1,0]);u=u/np.linalg.norm(u) if np.linalg.norm(u)>.05 else np.array([1.,0,0]);w=np.cross(u,t);a=np.arange(k)/k*2*np.pi;rr=r[i] if np.ndim(r) else r;R.append(p+rr*(np.cos(a)[:,None]*u+np.sin(a)[:,None]*w*flat))
        s.sheet(np.array(R),mat,closed=True)
        if cap:
            for q,o in((R[0],path[0]-path[1]),(R[-1],path[-1]-path[-2])):
                n=np.cross(q[1]-q[0],q[2]-q[0]);f=tuple(range(k));s.add(q,[f if n@o>0 else f[::-1]],mat)
    # Lofted wing: list of stations (centre, chord, thickness, pitch).
    def foil(s,st,mat,k=11):
        t=(1-np.cos(np.linspace(0,np.pi,k)))/2;y=5*(.2969*np.sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1036*t**4);R=[]
        for (c,ch,th,pt) in st:
            z=np.r_[t,t[::-1][1:-1]];h=np.r_[y,-y[::-1][1:-1]*.8]*th-.045*ch*np.sin(np.pi*z);Z=(.5-z)*ch;R.append(np.stack([np.full(len(z),c[0]),c[1]+h*np.cos(pt)-Z*np.sin(pt),c[2]+Z*np.cos(pt)+h*np.sin(pt)],-1))
        R=np.array(R);s.sheet(R,mat,closed=True)
        for q,o in((R[0],R[0].mean(0)-R[1].mean(0)),(R[-1],R[-1].mean(0)-R[-2].mean(0))):
            m=len(q);cap=[(i,i+1,m-1-i,(m-i)%m) for i in range(1,k-2)]+[(0,1,m-1)];n=np.cross(q[1]-q[0],q[-1]-q[0]);s.add(q,[f if n@o>0 else f[::-1] for f in cap],mat)
    def block(s,c,size,mat,rx=0,rz=0,taper=(1,1),r=.18):
        # Soft-edged box from a squashed superellipsoid.
        a=np.linspace(-np.pi/2,np.pi/2,9);b=np.arange(20)/20*2*np.pi;e=.28;g=lambda x:np.sign(x)*np.abs(x)**e;A,B=np.meshgrid(a,b,indexing='ij');P=np.stack([g(np.cos(A))*g(np.cos(B)),g(np.sin(A)),g(np.cos(A))*g(np.sin(B))],-1)*.5;P[...,0]*=1+(taper[0]-1)*(P[...,1]+.5);P[...,2]*=1+(taper[1]-1)*(P[...,1]+.5);P=P*np.array(size);cy,sy=math.cos(rx),math.sin(rx);P=np.stack([P[...,0],P[...,1]*cy-P[...,2]*sy,P[...,1]*sy+P[...,2]*cy],-1);cy,sy=math.cos(rz),math.sin(rz);P=np.stack([P[...,0]*cy-P[...,1]*sy,P[...,0]*sy+P[...,1]*cy,P[...,2]],-1);s.sheet(P+np.array(c),mat,closed=True)
def car(c,lod):
    st=D['styles'][c['style']];b=Body(c,st);m=Mesh();u,v,P,cut=b.grid(*((190,46),(76,22))[lod]);NU,NV=len(u),len(v);t=b.t;hw,L=b.hw,b.L
    skip=np.zeros((NU-1,NV-1),bool)
    for i in range(NU-1):
        for j in range(NV-1):q=P[[i,i+1,i+1,i],[j,j,j+1,j+1]];skip[i,j]=(cut[i,j+1] and cut[i+1,j+1]) or np.linalg.norm(np.cross(q[2]-q[0],q[3]-q[1]))<1e-9
    # Both halves in one welded skin so the centre line stays smooth.
    Pf=np.concatenate([P,P[:,::-1][:,1:]*np.array([-1,1,1])],1);vv=np.r_[v,v[::-1][1:]];vf=vv
    # Vertices moved onto an arch keep a matching texture position.
    UV=np.stack(np.meshgrid(u,vv,indexing='ij'),-1)
    for i in range(NU):
        k=int(cut[i].sum())
        if k:
            r=b.eval(np.interp([u[i]],b.Uu,b.Ud),np.linspace(0,1,400))[0];vq=np.linspace(0,1,400)[np.argmin(np.abs(r[:,1]-P[i,0,1])+9*(r[:,2]*0))] if P[i,0,1]>0 else 0;UV[i,:k,1]=vq;UV[i,-k:,1]=vq
    m.sheet(Pf,'skin',UV,np.concatenate([skip,skip[:,::-1]],1))
    # Arch lips and wheel tubs.
    zs=P[:,0,2];sil=np.array([-1,1,1])
    for q in(b.zf,b.zr):
        I=[i for i in range(NU) if abs(zs[i]-q)<=b.Ra+1e-3 and cut[i].any()]
        if len(I)<3:continue
        I=[I[0]-1]+I+[I[-1]+1];e=np.array([P[i,0] for i in I]);e[:,2]=np.clip(e[:,2],q-b.Ra,q+b.Ra);cen=np.array([0,b.r,q]);dr=(e-cen)*np.array([0,1,1]);dr/=np.linalg.norm(dr,axis=1,keepdims=True)
        lip=np.stack([e,e-dr*.012+np.array([.004,0,0]),e-dr*.016+np.array([-.022,0,0])],1);tub=np.stack([lip[:,2],e+dr*.02+np.array([-.05,0,0]),e*np.array([0,1,1])+dr*.02+np.array([hw-.42,0,0])],1)
        for sg in(1,-1):k=np.array([sg,1,1]);m.sheet(lip*k,'paint',out=(sg,-.4,0));m.sheet(tub*k,'gap',out=(0,-1,0))
        m.block((0,.42,q),(2*hw-.84,.62,2*b.Ra),'gap')
    e=P[:,0]
    for sg in(1,-1):
        k=np.array([sg,1,1]);edge=np.where(cut[:,:1],np.array([[0,9,0]]),e);inn=e*np.array([.72,0,1])+np.array([0,.17,0]);g=np.stack([e,inn],1);sk=np.array([[cut[i,0] or cut[i+1,0]] for i in range(NU-1)]);m.sheet(g*k,'black',skip=sk,out=(0,-1,0))
    m.block((0,.27,0),(hw*1.34,.2,L*.94),'black')
    # Splitter and sill blades follow the plan of the car.
    f=[i for i in range(NU) if e[i,2]>b.zf+b.Ra+.03][::(2 if lod else 1)];Q=np.array([P[i,np.argmin(np.abs(P[i,:,1]-.24))] for i in f]);out=np.stack([Q[:,0]*0+.0,Q[:,1]*0,Q[:,2]*0+1],-1);W=Q[:,0].max();o=Q.copy();ang=np.arctan2(Q[:,0]/W,(Q[:,2]-Q[-1,2])/(Q[0,2]-Q[-1,2])+1e-3);o[:,0]+=np.sin(ang)*.030;o[:,2]+=np.cos(ang)*.034;yy=.108 if st.get('mid') or t['wing'] in('tall','swan') else .118
    for sg in(1,-1):
        k=np.array([sg,1,1]);A=o.copy();A[:,1]=yy+.014;B_=o.copy();B_[:,1]=yy;C=o*np.array([.8,1,1]);C[:,2]-=.16;C1=C.copy();C1[:,1]=yy+.014;C2=C.copy();C2[:,1]=yy;m.sheet(np.stack([C1,A],1)*k,'carbon',out=(0,1,0));m.sheet(np.stack([A,B_],1)*k,'carbon',out=(sg*.6,0,1));m.sheet(np.stack([B_,C2],1)*k,'carbon',out=(0,-1,0))
        z0,z1=b.zf-b.Ra-.05,b.zr+b.Ra+.05;zz=np.linspace(z0,z1,9 if lod else 25);X=np.interp(-zz,-e[:,2],P[:,3,0])+.022*np.sin(np.linspace(.15,np.pi-.05,len(zz)))**.4;h=.112+.03*ss(.7,1,np.linspace(0,1,len(zz)))
        m.sheet(np.stack([np.stack([X-.09,h+.05,zz],-1),np.stack([X-.012,h+.030,zz],-1),np.stack([X,h+.016,zz],-1),np.stack([X-.004,h,zz],-1),np.stack([X-.12,h,zz],-1)],1)*k,'carbon',out=(sg,.2,0))
    rz=lambda x,y:b.surface_z(x,y)
    # Diffuser fins, outlets and plate.
    for x in([-.51,-.34,-.17,.17,.34,.51] if len(t['pipes'])==0 or min(t['pipes'])>.2 else [-.58,-.44,.44,.58]):
        z=rz(abs(x)*hw,.28);m.block((x*hw,.225,z+.135),(.011,.10,.30),'carbon',rx=-.12)
    for p in t['pipes']:
        for sg in((1,-1) if p>0 else (1,)):
            x=p*hw*sg;y=.262;z=rz(abs(x),y);r=.046 if len(t['pipes'])>1 else .056;k=16 if lod else 28;m.tube([(x,y,z+.12),(x,y,z+.02),(x,y,z-.030),(x,y,z-.037),(x,y,z-.034),(x,y,z-.02),(x,y,z+.05)],[r*.96,r,r,r*.96,r*.90,r*.88,r*.86],'chrome',k,cap=False);q=np.arange(k)/k*2*np.pi;m.add(np.stack([x+np.cos(q)*r*.88,y+np.sin(q)*r*.88,np.full(k,z+.045)],-1),[tuple(range(k))[::-1]],'gap')
    if not lod:
        from_y=(b.belt(np.array([.97]))[0]-.135+.30)/2+.01;py=max(.47,from_y);z=min(rz(0,py),rz(.25,py),rz(0,py+.05),rz(0,py-.05));m.block((0,py,z+.004),(.50,.112,.020),'plate') if not c['race'] else None;m.block((0,py+.077,z+.006),(.34,.016,.03),'black')
    if not lod and c['style'] not in('wedge','aero','hyper','mid','proto'):
        d=np.linspace(0,.14,260);Q=b.eval(d,np.linspace(0,1,160));zq=lambda y:float(Q[np.unravel_index(np.argmin(np.hypot(Q[...,0]-.12,Q[...,1]-y)),Q.shape[:2])][2]);y=.43 if c['style']!='gt' else .30;z=max(zq(y+.04),zq(y-.04));m.block((0,y,z+.004),(.46,.105,.018),'plate')
    # Door mirrors.
    x0=st['roof'][0];x1=st['roof'][1];xm=x0+(x1-x0)*.62+(.02 if st.get('mid') else 0);z=L*(.5-xm);By=float(b.belt(np.array([xm]))[0]);g=b.eval(np.interp([np.interp(-z,-P[:,NV//2,2],u)],b.Uu,b.Ud),np.linspace(0,1,200))[0];wx=float(np.interp(By+.02,g[:,1],g[:,0]))
    for sg in(1,-1):
        cx,cy=wx+.135,By+.115;a=np.linspace(0,1,7 if lod else 13);k=14 if lod else 24;an=np.arange(k)/k*2*np.pi;R=[]
        for q in a:
            r=(1-(1-q)**2.4)**(1/2.2) if q<1 else 1;r=max(r,.02);X=np.sign(np.cos(an))*np.abs(np.cos(an))**.75*.108*r;Y=np.sign(np.sin(an))*np.abs(np.sin(an))**.8*.062*r*(1-.18*(X>0)*np.abs(X)/.108);R.append(np.stack([(cx+X-.02*(1-q))*sg,cy+Y+.006*X/.1,np.full(k,z+.075-.135*q)],-1))
        R=np.array(R);m.sheet(R,'two' if st.get('twoTone') else 'paint',closed=True);E=R[-1];ce=E.mean(0);N=np.stack([E,ce+(E-ce)*.93+[0,0,.004],ce+(E-ce)*.90+[0,0,.014]]);m.sheet(N,'black',closed=True,out=(0,0,-1));m.add(N[2],[tuple(range(k)) if sg<0 else tuple(range(k))[::-1]],'chrome')
        m.foil([((sg*(wx-.03),By+.028,z+.01),.10,.022,0),((sg*(wx+.05),By+.040,z+.012),.075,.018,0),((sg*(wx+.10),By+.062,z+.012),.055,.018,0)],'black',7)
    # Wings.
    w=t['wing'];xs=np.linspace(-1,1,9 if lod else 25);ek=6 if lod else 11;dk=lambda x:float(np.maximum(b.deck(np.array([x])),b.roof(np.array([x])))[0])
    def wing(half,y,z,ch,th,pt,mat='paint',arch=.0,sweep=.0,ends=None):
        q=np.abs(xs);tp=(1-q**6*.35);m.foil([((x*half,y+arch*(1-x*x)-0*x,z-sweep*x*x),ch*tp[i],th*tp[i],pt) for i,x in enumerate(xs)],mat,ek)
        if ends:
            for sg in(1,-1):m.block((sg*(half+.004),y-ends*.28,z-sweep),(.014,ends,ch*1.12),'carbon')
    if w=='tall':
        y=dk(.95)+.235;z=-L*.5+.17;wing(hw*.80,y,z,.225,.030,-.13,arch=.015,sweep=.01)
        for sg in(1,-1):m.block((sg*hw*.80,y-.105,z+.012),(.022,.25,.19),'paint',rx=.16);
        wing(hw*.62,dk(.955)+.004,-L*.5+.15,.17,.018,-.05)
    if t.get('fin'):
        fz=np.linspace(-L*.5+.30,-L*.5+1.75,12);base=np.array([dk(.5-q/L)-.03 for q in fz]);topy=np.minimum(1.0,np.maximum(base+.02,.72+.30*np.clip((fz[-1]-fz)/.55,0,1)**.7))
        for sg in(1,-1):m.sheet(np.stack([np.stack([np.full(12,sg*.011),base,fz],-1),np.stack([np.full(12,sg*.007),topy,fz],-1)],1),'paint',out=(sg,0,0))
        m.sheet(np.stack([np.stack([np.full(12,.007),topy,fz],-1),np.stack([np.full(12,-.007),topy,fz],-1)],1),'paint',out=(0,1,.2))
    if w=='swan':
        y=1.115 if c['id'] not in('helix','sarrus') else 1.085 if c['id']=='helix' else 1.03;z=-L*.5+.13;wing(hw*.90,y,z,.30,.034,-.12,'carbon',arch=.012,sweep=.015,ends=.17)
        for sg in(1,-1):
            x=sg*hw*.40;zd=-L*.5+.42;yd=dk(.5-zd/L)-.03;m.foil([((x,yd,zd),.17,.018,0)],'carbon') if False else None
            a=np.linspace(0,1,10);pz=zd-(zd-z-.03)*(a**1.7);py_=yd+(y+.062-yd)*np.sin(a*np.pi/2)**.9;m.tube([(x,py_[i],pz[i]) for i in range(10)]+[(x,y+.035,z-.01),(x,y+.012,z-.006)],[.030-.012*i for i in a]+[.016,.014],'carbon',10,flat=1.)
    if w=='blade':
        xx=.945;y=dk(xx)+.115;z=-L*.5+.20;wing(hw*.80,y,z,.24,.026,-.06,arch=.006,sweep=-.02)
        for sg in(1,-1):m.block((sg*hw*.42,y-.065,z+.01),(.026,.15,.11),'black')
    if w=='lip':x3=st['roof'][3];xx=st['roof'][2]+(x3-st['roof'][2])*.42;wing(hw*.60,dk(xx)+.012,L*(.5-xx),.17,.022,-.02,arch=.012,sweep=-.02)
    if w=='roof':
        xx=st['roof'][2]+(st['roof'][3]-st['roof'][2])*.50;y=dk(xx)+.045;z=L*(.5-xx)-.05;wing(hw*.66,y,z,.30,.030,-.05,arch=.018,sweep=-.03)
        for sg in(1,-1):m.block((sg*hw*.655,y-.05,z+.03),(.02,.13,.25),'paint')
    if not lod:
        xx=st['roof'][2]+.03;m.foil([((0,dk(xx)-.01,L*(.5-xx)),.13,.032,0),((0,dk(xx)+.018,L*(.5-xx)-.012),.08,.020,0),((0,dk(xx)+.036,L*(.5-xx)-.03),.035,.010,0)] and [((sx*.018,dk(xx)-.004,L*(.5-xx)),.15*(1-abs(sx)*.4),.05*(1-abs(sx)*.7),.0) for sx in(-1,-.5,0,.5,1)],'black',9)
    return m
def export(m,name,lod):
    bpy.ops.wm.read_factory_settings(use_empty=True);V=np.concatenate(m.V);U=np.concatenate(m.U);me=bpy.data.meshes.new(name);me.from_pydata([(x,-z,y) for x,y,z in V],[],m.F)
    for n in m.names:me.materials.append(bpy.data.materials.new(n))
    me.polygons.foreach_set('material_index',m.M);me.polygons.foreach_set('use_smooth',[True]*len(m.F));l=me.uv_layers.new(name='UVMap');vi=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',vi);q=U[vi];q=np.stack([q[:,0],1-q[:,1]],-1);l.data.foreach_set('uv',q.ravel());me.validate();me.update()
    o=bpy.data.objects.new(name,me);sc=bpy.context.scene;sc.collection.objects.link(o)
    # Split only truly sharp edges of the add-on parts.
    e=me.attributes.new('sharp_edge','BOOLEAN','EDGE');fa={}
    P=[p.normal.copy() for p in me.polygons]
    for p in me.polygons:
        for k in p.edge_keys:fa.setdefault(k,[]).append(p.index)
    S=[]
    for ed in me.edges:
        f=fa.get(tuple(sorted(ed.vertices)),[]);skin=len(f)==2 and me.materials[me.polygons[f[0]].material_index].name=='skin';S.append(len(f)==2 and not skin and P[f[0]].dot(P[f[1]])<.62)
    e.data.foreach_set('value',S)
    me.color_attributes.new('Color','BYTE_COLOR','CORNER');me.color_attributes.active_color=me.color_attributes['Color']
    gm=bpy.data.meshes.new('g');gm.from_pydata([(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[],[(0,1,2,3)]);g=bpy.data.objects.new('g',gm);sc.collection.objects.link(g)
    sc.render.engine='CYCLES';sc.cycles.samples=20 if lod else 48;sc.cycles.device='CPU';w=bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=1.1
    o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='AO',target='VERTEX_COLORS');bpy.data.objects.remove(g)
    f=os.path.join(OUT,name+'.glb');bpy.ops.export_scene.gltf(filepath=f,use_selection=True,export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_texcoords=True,export_animations=False);print('MODEL',name,len(me.polygons),os.path.getsize(f)//1024,'KB')
if __name__=='__main__':
  os.makedirs(OUT,exist_ok=True)
  for c in D['cars']:
    if c['id'] in TRIM and (not ONLY or c['id'] in ONLY):
        for lod in(0,1):export(car(c,lod),c['id']+('-lod' if lod else ''),lod)

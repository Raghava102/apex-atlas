# Motorcycles with riders, single-seaters and every wheel.
# Run: python art/race.py designs.json outdir [bike,f,wheels]
import sys,os,math
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from build import Mesh,export,OUT,D
from body import pchip
WHAT=sys.argv[3].split(',') if len(sys.argv)>3 else ['bike','f','wheels'];pi=np.pi
A=lambda *a:np.array(a,float)
def rot(p,ax,a,c=(0,0,0)):
    p=np.asarray(p,float)-c;i,j={'x':(1,2),'y':(2,0),'z':(0,1)}[ax];o=p.copy();o[...,i]=p[...,i]*math.cos(a)-p[...,j]*math.sin(a);o[...,j]=p[...,i]*math.sin(a)+p[...,j]*math.cos(a);return o+c
# Loft of superellipses through stations (z, y, half width, up, down, power, x).
def loft(m,K,mat,n=24,k=24,pick=None,mats=(),cap=(1,1)):
    K=A(*[list(q)+[0]*(7-len(q)) for q in K]);t=np.arange(len(K));u=np.linspace(0,len(K)-1,n);C=np.stack([pchip(np.stack([t,K[:,i]],1),u) for i in range(7)],1);a=np.arange(k)/k*2*pi-pi/2;R=[]
    for z,y,w,up,dn,p,x in C:
        e=2/max(1.4,p);c,s=np.cos(a),np.sin(a);sx=np.sign(c)*np.abs(c)**e;sy=np.sign(s)*np.abs(s)**e;R.append(np.stack([x+sx*w,y+sy*np.where(sy>0,up,dn),np.full(k,z)],-1))
    R=np.array(R)
    if pick is None:m.sheet(R,mat,closed=True)
    else:
        idx=np.array([[pick((i+.5)/(n-1),(j+.5)/k) for j in range(k)] for i in range(n-1)])
        for q,mt in enumerate((mat,)+tuple(mats)):m.sheet(R,mt,skip=idx!=q,closed=True,out=None)
    for e,(r,o) in zip(cap,((R[0],R[0].mean(0)-R[1].mean(0)),(R[-1],R[-1].mean(0)-R[-2].mean(0)))):
        if e:
            c=r.mean(0);dome=np.stack([r,c+(r-c)*.75+o/np.linalg.norm(o)*.006,c+(r-c)*.02+o/np.linalg.norm(o)*.010]);m.sheet(dome,mat if e==1 else e,closed=True,out=o)
    return R
# Limb with changing thickness along a smooth path.
def limb(m,pts,r,mat,k=16,n=14,flat=1.):
    pts=A(*pts);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))];t/=t[-1];u=np.linspace(0,1,n);P=np.stack([pchip(np.stack([t,pts[:,i]],1),u) for i in range(3)],1);rr=pchip(np.stack([np.linspace(0,1,len(r)),r],1),u);m.tube(P,rr,mat,k,flat);[ball(m,P[i],rr[i]*.98,mat,k) for i in(0,-1)]
def ball(m,c,r,mat,k=16,s=(1,1,1),pick=None,mats=(),rx=0):
    a=np.linspace(.02,pi-.02,max(7,k*3//4));b=np.arange(k)/k*2*pi;X,B=np.meshgrid(a,b,indexing='ij');P=np.stack([np.sin(X)*np.cos(B),np.cos(X),np.sin(X)*np.sin(B)],-1)*r*np.array(s);P=rot(P,'x',rx)+np.asarray(c,float)
    if pick is None:m.sheet(P,mat,closed=True)
    else:
        q=np.array([[pick(a[i],b[j]) for j in range(k)] for i in range(len(a)-1)])
        for w,mt in enumerate((mat,)+tuple(mats)):m.sheet(P,mt,skip=q!=w,closed=True)
def lathe(m,pr,mat,k=48,c=(0,0,0),ax='x',skip=None):
    pr=A(*pr);a=np.arange(k)/k*2*pi;r,h=pr[:,0],pr[:,1];P=np.stack([np.repeat(h[:,None],k,1),r[:,None]*np.cos(a),r[:,None]*np.sin(a)],-1)
    if ax=='z':P=P[...,[2,1,0]]
    n=[];F=[]
    for i in range(len(pr)-1):
        for j in range(k):F.append((i*k+j,(i+1)*k+j,(i+1)*k+(j+1)%k,i*k+(j+1)%k))
    # Outward is to the left of the profile direction.
    q=P.reshape(-1,3);f=F[0];nn=np.cross(q[f[2]]-q[f[0]],q[f[3]]-q[f[1]]);d=pr[1]-pr[0];want=np.array([-d[0],d[1],0]) if ax=='x' else np.array([0,d[1],-d[0]]);m.add(q+np.array(c),F if nn@want>=0 else [g[::-1] for g in F],mat)
# Extruded plate from a side outline [(z,y)], symmetric bevel, centred at x.
def plate(m,pts,x,th,mat,bev=.004):
    p=A(*pts);c=p.mean(0);n=len(p);ar=np.sum(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1]);p=p if ar>0 else p[::-1]
    e=np.roll(p,-1,0)-np.roll(p,1,0);nr=np.stack([e[:,1],-e[:,0]],-1);nr/=np.linalg.norm(nr,axis=1,keepdims=True)+1e-9;q=p-nr*bev;R=[]
    for u,xx in((q,-th/2),(p,-th/2+bev),(p,th/2-bev),(q,th/2)):R.append(np.stack([np.full(n,x+xx),u[:,1],u[:,0]],-1))
    R=np.array(R);F=[]
    for i in range(3):
        for j in range(n):F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    V=R.reshape(-1,3);f=F[n];nn=np.cross(V[f[2]]-V[f[0]],V[f[3]]-V[f[1]]);o=np.array([0,nr[0][1],nr[0][0]]);F=F if nn@o>0 else [g[::-1] for g in F];m.add(V,F,mat)
    import mathutils.geometry as G
    from mathutils import Vector
    tri=G.tessellate_polygon([[Vector((a,b,0)) for a,b in q]])
    for i,s in((0,-1),(3,1)):
        T=[];U=R[i]
        for t in tri:
            nn=np.cross(U[t[1]]-U[t[0]],U[t[2]]-U[t[0]]);T.append(tuple(t) if nn[0]*s>0 else tuple(t[::-1]))
        m.add(U,T,mat)
# Curved panel: outline given by top and bottom edges along z, bulge by x(z,t).
def panel(m,ztop,zbot,xf,mat,z0,z1,n=26,k=14,hole=None,th=.006,pick=None,mats=()):
    z=np.linspace(z0,z1,n);T=pchip(sorted(ztop),z);B=pchip(sorted(zbot),z);t=np.linspace(0,1,k);Y=B[:,None]+(T-B)[:,None]*t;Z=np.repeat(z[:,None],k,1);X=xf(Z,Y);S_=np.zeros((n-1,k-1),bool)
    if hole is not None:S_=hole((Z[:-1,:-1]+Z[1:,1:])/2,(Y[:-1,:-1]+Y[1:,1:])/2)
    for sg in(1,-1):
        P=np.stack([X*sg,Y,Z],-1)
        if pick is None:m.sheet(P,mat,skip=S_,out=(sg,0,0))
        else:
            q=pick((Z[:-1,:-1]+Z[1:,1:])/2,(Y[:-1,:-1]+Y[1:,1:])/2)
            for w,mt in enumerate((mat,)+tuple(mats)):m.sheet(P,mt,skip=S_|(q!=w),out=(sg,0,0))
        I=P-np.array([sg*th,0,0]);m.sheet(I,'black',skip=S_,out=(-sg,0,0))
        for a,b,o in((P[:,-1],I[:,-1],(0,1,0)),(P[:,0],I[:,0],(0,-1,0)),(P[0],I[0],(0,0,-1 if z1>z0 else 1)),(P[-1],I[-1],(0,0,1 if z1>z0 else -1))):m.sheet(np.stack([a,b],1),mat,out=o)
# ------------------------------------------------------------------ wheels
def wheel(kind):
    m=Mesh();bike=kind=='bike';f=kind=='f';R=.79 if not(bike or f) else .845 if bike else .72;k=64
    # Tyre: bead, bulged wall, shoulder, grooved tread. Width runs -.5 to .5.
    if bike:pr=[(R,-.30),(R+.03,-.40),(.90,-.485),(.945,-.455),(.978,-.34),(.994,-.18),(1,0)]
    else:pr=[(R-.01,-.40),(R+.015,-.455),(R+.06,-.492),((R+1)/2+.01,-.5),(.945,-.487),(.975,-.455),(.992,-.41),(.998,-.33)]
    if not bike and not f:
        for g in(-.25,-.085):pr+=[(.999,g-.022),(.972,g-.015),(.972,g+.015),(.999,g+.022)]
        pr+=[(1,0)]
    elif f:pr+=[(1,-.2),(1,0)]
    pr=pr+[(a,-b) for a,b in pr[::-1][1:]];lathe(m,pr,'tyre',k)
    if not bike and not f:
        # Shoulder sipes.
        for i in range(48):
            a=i/48*2*pi
            for s in(1,-1):
                c=A(s*.40,0,0);P=[(s*.355,.9995),(s*.455,.978),(s*.455,.955),(s*.355,.975)];V=[];
                for da in(-.012,.012):
                    for x,r in P:V.append((x,r*math.cos(a+da+s*.0),r*math.sin(a+da)))
                m.add(V,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(3,2,6,7)],'gap')
    m_='spoke'
    # Barrel and outer lip.
    lip=.40 if not bike else .30
    lathe(m,[(R-.035,-lip+.02),(R-.045,-.1),(R-.06,.1),(R-.03,lip-.05)][::-1],'black',k);lathe(m,[(R-.035,-lip+.02),(R-.03,-lip-.03),(R+.004,-lip-.045),(R+.006,-lip)][::-1] if False else [(R+.006,-lip),(R+.004,-lip-.045),(R-.03,-lip-.03),(R-.035,-lip+.02)],'rim',k)
    lathe(m,[(R-.055,lip-.09),(R-.035,lip-.02),(R-.022,lip+.030),(R+.004,lip+.045),(R+.010,lip)],'rim',k)
    if f:
        for sg in(1,-1):lathe(m,[(.800,sg*.4985),(.835,sg*.5035),(.862,sg*.4985)][::-1 if sg>0 else 1],'band',k)
        # Covered single-seater rim with a nut and cooling slots.
        lathe(m,[(R-.03,lip),(R*.80,lip+.045),(R*.45,lip+.030),(.16,lip+.0),(.14,lip+.06),(.09,lip+.075),(.0,lip+.075)][::-1],'rim',k);lathe(m,[(0,-lip+.04),(R-.03,-lip)][::-1],'black',k)
        for i in range(14):
            a=i/14*2*pi;u=A(0,math.cos(a),math.sin(a));w=A(0,-math.sin(a),math.cos(a));q=[u*.40-w*.022,u*.40+w*.022,u*.60+w*.032,u*.60-w*.032];P=np.array(q)+A(lip+.052,0,0);P[0:2,0]=lip+.036;m.sheet(np.array([[P[0],P[1]],[P[3],P[2]]]),'gap',out=(1,0,0))
        return m
    # Brake disc with bell and drilled face.
    dr=.66 if not bike else .62
    for s in((1,) if not bike else(1,-1)):
        x=-.02 if not bike else s*.40;h=.030 if not bike else .022;lathe(m,[(dr*.62,x-h),(dr,x-h),(dr,x+h),(dr*.62,x+h)][::-1],'disc',k);lathe(m,[(dr*.63,x-h),(dr*.62,x+h),(.2,x+h*1.6),(.0,x+h*1.6)][::-1],'black',k)
        for ring,(rr,n) in enumerate(((.70,18),(.80,18),(.90,18))):
            for i in range(n):
                a=(i+ring*.5)/n*2*pi;c=A(x+h+.0012,dr*rr*math.cos(a),dr*rr*math.sin(a));q=np.arange(6)/6*2*pi
                if bike or True:m.add([c+A(0,math.cos(t),math.sin(t))*.014 for t in q],[tuple(range(6))],'gap')
                if s<0 and bike:m.add([A(-c[0],c[1],c[2])+A(0,math.cos(t),math.sin(t))*.014 for t in q],[tuple(range(6))[::-1]],'gap')
    # Spokes: tapered beams dished inwards.
    def spoke(a,a2,w0,w1,x0,x1,d=.09,r0=.13,r1=None,mt=m_,crown=.35,n=7):
        r1=r1 or R-.03;t=np.linspace(0,1,n);rr=r0+(r1-r0)*t;an=a+(a2-a)*t**1.2;x=x0+(x1-x0)*t**1.7;w=w0+(w1-w0)*t+.05*np.maximum(0,t-.82)/.18*w1*4;S_=[]
        for i in range(n):
            u=A(0,math.cos(an[i]),math.sin(an[i]));v=A(0,-math.sin(an[i]),math.cos(an[i]));c=u*rr[i];e=w[i];D_=d*(1-.35*t[i]);S_.append([c+v*-e+A(x[i]-D_,0,0),c+v*-e+A(x[i]-.012,0,0),c+v*-e*.72+A(x[i],0,0),c+v*-e*.2+A(x[i]-crown*.03,0,0),c+v*e*.2+A(x[i]-crown*.03,0,0),c+v*e*.72+A(x[i],0,0),c+v*e+A(x[i]-.012,0,0),c+v*e+A(x[i]-D_,0,0)])
        S_=np.array(S_);m.sheet(S_,mt,closed=True)
    if kind=='std':
        for i in range(5):
            a=i/5*2*pi
            for s in(1,-1):spoke(a+s*.10,a+s*.235,.040,.030,.20,.33,d=.13)
    elif kind=='gold':
        for i in range(6):a=i/6*2*pi;spoke(a,a,.062,.060,.14,.30,d=.16,crown=1.)
    elif kind=='dark':
        for i in range(10):a=i/10*2*pi;spoke(a,a+(.12 if i%2 else -.12),.030,.024,.17,.34,d=.12)
    else:
        for i in range(5):
            a=i/5*2*pi
            for s in(1,-1):spoke(a+s*.05,a+s*.20,.030,.022,.05,.05,d=.10,r0=.12)
        lathe(m,[(0,-.36),(.10,-.36),(.13,-.1),(.13,.1),(.10,.36),(0,.36)],'rim',28);return m
    lathe(m,[(R*.30,.06),(R*.27,.20),(.13,.235),(.115,.21),(0,.21)],m_,32)
    for i in range(5):
        a=(i+.5)/5*2*pi;lathe(m,[(.030,.17),(.030,.245),(.018,.255),(0,.255)],'chrome',8,c=(0,.165*math.cos(a),.165*math.sin(a)))
    lathe(m,[(.075,.2),(.075,.262),(.06,.275),(0,.275)],'black',24);return m
# ------------------------------------------------------------- motorcycle
def bike(lod):
    c=[q for q in D['cars'] if q['style']=='b'][0];wb=1.44;zf=wb/2+.01;zr=-wb/2+.01;m=Mesh();q=lambda a,b:b if lod else a;N,K=q(30,12),q(28,14);ax='x'
    rk=lambda y:zf-(y-.32)*.42 # steering axis, 23 degrees of rake
    # Fork legs, clamps and calipers.
    for s in(1,-1):
        x=s*.105;m.tube([(x,.30,zf+.012),(x,.60,rk(.60)+.012)],[.030,.027],'black',q(16,8));m.tube([(x,.58,rk(.58)+.012),(x,.98,rk(.98)+.012)],.0225,'gold',q(16,8));m.block((x,.325,zf+.0),(.05,.085,.075),'black');
        plate(m,[(zf-.055,.40),(zf-.05,.53),(zf-.115,.52),(zf-.135,.41),(zf-.10,.36)],s*.078,.045,'gold' if s else 'gold',.006)
    m.block((0,.905,rk(.905)+.0),(.27,.035,.07),'black',rx=.4);m.block((0,.80,rk(.80)),(.27,.040,.07),'black',rx=.4);m.tube([(-.13,.32,zf),(.13,.32,zf)],.014,'chrome',10)
    # Front mudguard hugging the tyre.
    a=np.linspace(-.35,1.35,q(20,9));b=np.linspace(-1,1,q(11,7));P=np.array([[[.076*np.sign(v)*abs(v)**.9,.32+(.342-.028*abs(v)**2.6)*math.cos(t*1.1+.15),zf-(.342-.028*abs(v)**2.6)*math.sin(t*1.1+.15)*1.] for v in b] for t in a]);m.sheet(P,'paint',out=(0,1,-.2));m.sheet(P*A(1,1,1)-A(0,.004,0),'black',out=(0,-1,.2))
    for s in(1,-1):plate(m,[(zf+.03,.60),(zf-.06,.57),(zf-.03,.44),(zf+.025,.44)],s*.082,.008,'paint',.002)
    # Nose, ram-air intake, screen.
    loft(m,[(zf+.115,.865,.035,.030,.030,2.2),(zf+.09,.875,.085,.060,.050,2.3),(zf+.02,.885,.135,.090,.075,2.5),(zf-.10,.90,.180,.115,.105,2.6),(zf-.24,.915,.205,.125,.13,2.7),(zf-.34,.90,.205,.10,.13,2.8)],'paint',N,K,lambda t,u:(1 if t<.22 and (u<.22 or u>.78) else 2 if .30<t and .30<u<.70 and t>.55 else 0),('gap','black'),cap=('gap','black'))
    pr=[(zf+.03,.955,.060,.018,.02,2),(zf-.06,1.005,.115,.040,.03,2.1),(zf-.18,1.055,.140,.058,.04,2.1),(zf-.30,1.09,.138,.062,.04,2.1),(zf-.37,1.10,.128,.056,.03,2.1)]
    loft(m,pr,'glass',N,K,lambda t,u:0 if .22<u<.78 else 1,('gap',),cap=(0,0))
    # Side fairing with a real opening behind the front wheel and by the engine.
    top=[(zf-.80,.68),(zf-.62,.74),(zf-.42,.84),(zf-.22,.96),(zf-.06,.93),(zf+.03,.90)];bot=[(zf-.80,.27),(zf-.66,.185),(zf-.50,.18),(zf-.41,.24),(zf-.36,.42),(zf-.27,.62),(zf-.10,.78),(zf+.03,.86)]
    def xs(Z,Y):
        t=(Y-.18)/.78;lon=np.interp(Z,[zf-.80,zf-.55,zf-.25,zf-.05,zf+.03],[.165,.205,.215,.165,.125]);v=np.interp(t,[0,.12,.3,.55,.72,.85,1],[.30,.62,.88,.99,1.0,.95,.86]);x=lon*v;crease=.012*np.exp(-((Y-(.60+(Z-zf+.45)*.30))/.02)**2);return x+crease-.010*np.exp(-((Y-(.50+(Z-zf+.45)*.30))/.05)**2)
    hole=lambda Z,Y:(np.abs((Z-(zf-.60))+(Y-.55)*.35)<.050)&(np.abs(Y-.53)<.115)|(np.abs((Z-(zf-.71))+(Y-.55)*.35)<.028)&(np.abs(Y-.52)<.10)
    two=lambda Z,Y:np.where((Y<.36+(Z-zf+.55)*.22),1,np.where(np.abs(Y-(.705+(Z-zf+.40)*.42))<.022,1,0))
    panel(m,top,bot,xs,'paint',zf-.80,zf+.03,q(64,22),q(40,14),hole if not lod else None)
    # Second colour: belly band and a rising stripe, as crisp overlays.
    xo=lambda Z,Y:xs(Z,Y)+.0022;cutz=lambda pts,f:[(a,f(a,b)) for a,b in pts];line=lambda a:.36+(a-zf+.55)*.30
    zs=np.linspace(zf-.797,zf-.375,12);tb=np.interp(zs,[b_[0] for b_ in bot],[b_[1] for b_ in bot]);panel(m,[(a,max(line(a),b+.002)) for a,b in zip(zs,tb)],[(a,b+.001) for a,b in zip(zs,tb)],xo,'two',zf-.797,zf-.375,q(34,14),q(10,5),hole if not lod else None,th=.001)
    zs=np.linspace(zf-.78,zf-.06,12);mid=lambda a:.690+(a-zf+.40)*.40;wd=lambda a:.030*np.clip((a-zf+.80)/.35,.15,1);panel(m,[(a,mid(a)+wd(a)) for a in zs],[(a,mid(a)-wd(a)) for a in zs],xo,'two',zf-.78,zf-.06,q(40,14),q(6,3),th=.001)
    # Belly joins the sides underneath; radiator and engine show through the gaps.
    zz=np.linspace(zf-.80,zf-.40,q(14,6));yb=np.interp(zz,[b_[0] for b_ in bot],[b_[1] for b_ in bot]);xb=xs(zz,yb);u=np.linspace(-1,1,q(9,5));m.sheet(np.array([[(xb[i]*v,yb[i]-.022*(1-v*v),zz[i]) for v in u] for i in range(len(zz))]),'two',out=(0,-1,0))
    m.block((0,.60,zf-.44),(.30,.36,.035),'gap',rx=.28);m.block((0,.47,zf-.66),(.27,.32,.30),'black',rx=.2);m.block((0,.66,zf-.72),(.25,.16,.26),'black',rx=-.3)
    for s in(1,-1):
        lathe(m,[(.075,0),(.075,.022),(.06,.030),(0,.032)] if s>0 else [(0,-.032),(.06,-.030),(.075,-.022),(.075,0)],'spoke',q(28,12),c=(s*.145,.44,zf-.64));lathe(m,[(.05,0),(.05,.02),(0,.024)] if s>0 else [(0,-.024),(.05,-.02),(.05,0)],'black',q(24,10),c=(s*.150,.50,zf-.79))
        # Winglets on two struts.
        w=[((s*(.150+.115*t),.800-.045*t+.0*t,zf-.16-.03*t),.105-.025*t,.012,.13) for t in(0,.35,.7,1)];m.foil(w,'two',q(11,7));w=[((s*(.185+.085*t),.700-.02*t,zf-.20-.02*t),.095-.02*t,.011,.12) for t in(0,.5,1)];m.foil(w,'two',q(11,7));plate(m,[(zf-.13,.76),(zf-.24,.77),(zf-.26,.67),(zf-.16,.665)],s*.268,.007,'two',.002)
        # Aluminium spar frame.
        limb(m,[(s*.085,.86,zf-.30),(s*.140,.80,zf-.48),(s*.150,.70,zf-.70),(s*.135,.55,zf-.90),(s*.12,.42,zf-.94)],[.028,.040,.042,.038,.03],'spoke',q(12,8),q(14,7),1.4)
        # Swingarm, axle blocks.
        limb(m,[(s*.105,.415,zf-.95),(s*.125,.42,zr+.32),(s*.128,.345,zr+.08),(s*.125,.32,zr-.02)],[.030,.044,.034,.026],'spoke',q(12,8),q(14,7),1.5);m.block((s*.128,.32,zr),(.03,.06,.10),'black')
        # Clip-ons, levers, pegs.
        m.tube([(s*.10,.895,zf-.23),(s*.29,.865,zf-.33)],.016,'black',10);m.tube([(s*.20,.88,zf-.285),(s*.315,.861,zf-.345)],.019,'black',10);m.tube([(s*.19,.90,zf-.24),(s*.30,.873,zf-.275)],.006,'chrome',6);m.tube([(s*.13,.40,zr+.40),(s*.215,.40,zr+.40)],.011,'spoke',8);plate(m,[(zr+.52,.47),(zr+.36,.45),(zr+.36,.37),(zr+.42,.37)],s*.130,.012,'spoke',.003)
        # Exhausts: one low, one under the seat.
    m.tube([(.10,.24,zf-.78),(.15,.25,zr+.58),(.165,.30,zr+.40)],.024,'gold',q(16,8));loft(m,[(zr+.42,.305,.030,.032,.032,2,.166),(zr+.36,.32,.046,.052,.052,2.4,.170),(zr+.16,.37,.050,.058,.058,2.6,.178),(zr+.06,.395,.040,.046,.046,2.2,.180)],'chrome',q(14,6),q(20,10),cap=(0,'gap'))
    # Chain run and sprocket, left side.
    lathe(m,[(0,-.108),(.105,-.108),(.105,-.100),(0,-.100)],'gold',q(40,16),c=(0,.32,zr))
    for y in(.425,.215):m.tube([(-.104,y,zr+.0),(-.112,.47 if y>.3 else .38,zf-.86)],.007,'black',6)
    m.tube([(0,.44,zr+.42),(0,.70,zr+.56)],.028,'gold',12) # shock
    # Tank, airbox cover, seat and tail.
    loft(m,[(zf-.36,.845,.085,.055,.10,2.4),(zf-.42,.885,.140,.085,.14,2.6),(zf-.55,.915,.178,.095,.17,2.8),(zf-.68,.90,.172,.090,.17,2.7),(zf-.80,.855,.120,.075,.14,2.4),(zf-.90,.80,.085,.060,.10,2.3)],'paint',N,K,lambda t,u:1 if .47<u<.53 and .2<t<.8 else 2 if .38<t<.93 and (.10<u<.19 or .81<u<.90) else 0,('two','black'))
    lathe(m,[(.035,.0),(.035,.012),(.026,.018),(0,.018)],'chrome',20,c=(0,0,0),ax='x') if False else None
    loft(m,[(zf-.86,.785,.095,.035,.05,3),(zr+.42,.775,.130,.032,.05,3),(zr+.26,.80,.128,.034,.05,3),(zr+.16,.835,.110,.040,.05,2.8)],'seat',q(16,8),K)
    loft(m,[(zr+.30,.775,.118,.030,.060,2.8),(zr+.14,.835,.120,.050,.075,2.7),(zr-.06,.905,.100,.055,.075,2.6),(zr-.24,.965,.068,.038,.050,2.5),(zr-.33,.99,.040,.020,.026,2.4)],'paint',q(20,9),K,lambda t,u:1 if u<.22 or u>.78 else 2 if .40<u<.60 and t>.35 else 0,('black','two'),cap=(1,'tail'))
    m.block((0,.955,zr-.31),(.075,.022,.03),'tail');P=m.block
    # Rear hugger.
    a=np.linspace(-.1,1.15,q(14,7));m.sheet(np.array([[[.105*v,.32+(.345-.02*abs(v)**3)*math.cos(t),zr+(.345-.02*abs(v)**3)*math.sin(t)] for v in np.linspace(-1,1,7)] for t in a]),'carbon',out=(0,1,.2))
    # ---- Rider in leathers, chest on the tank.
    sp=[(zr+.27,.905,.150,.095,.09,2.5),(zr+.36,.965,.165,.115,.12,2.5),(zr+.50,1.04,.158,.125,.14,2.4),(zr+.68,1.105,.185,.125,.15,2.4),(zr+.84,1.13,.205,.115,.14,2.5),(zr+.95,1.125,.165,.090,.11,2.4),(zr+1.02,1.12,.085,.065,.07,2.2)]
    loft(m,sp,'suit',N,K,lambda t,u:1 if (u<.24 or u>.76) else 2 if t>.80 or (.35<t<.42) else 0,('suit2','seat'))
    loft(m,[(zr+.52,1.15,.050,.02,.05,2.2),(zr+.66,1.215,.075,.045,.06,2.2),(zr+.80,1.245,.080,.050,.07,2.2),(zr+.90,1.235,.055,.035,.06,2.1)],'suit2',q(16,8),q(20,10)) # speed hump
    he=A(0,1.185,zr+1.13);ball(m,he,.132,'paint',q(36,16),(.94,1.03,1.16),lambda a_,b_:1 if (1.02<a_<1.62 and abs(((b_-pi/2+pi)%(2*pi))-pi)<1.12) else 2 if (a_<.9 and abs(math.cos(b_))<.28) else 0,('visor','two'),rx=-.12);ball(m,he+A(0,-.075,.075),.075,'paint',q(20,10),(1.08,.75,1.0));m.foil([((x,he[1]+.085-abs(x)*.25,he[2]-.135),.10,.030,.25) for x in(-.07,-.035,0,.035,.07)],'two',9)
    for s in(1,-1):
        limb(m,[(s*.165,1.135,zr+.88),(s*.275,1.03,zr+.88),(s*.315,.955,zr+.93)],[.070,.058,.048],'suit',q(16,8),q(12,6));limb(m,[(s*.315,.955,zr+.93),(s*.318,.915,zr+1.02),(s*.283,.885,zf-.35)],[.049,.043,.032],'suit2',q(16,8),q(12,6));ball(m,(s*.318,.95,zr+.925),.054,'black',12,(1,1,1.1))
        ball(m,(s*.268,.880,zf-.325),.044,'black',14,(1.25,.8,1.05));m.tube([(s*.235,.895,zf-.300),(s*.30,.885,zf-.292)],.014,'black',8) # gloves
        limb(m,[(s*.095,.90,zr+.34),(s*.185,.845,zr+.52),(s*.248,.755,zr+.72),(s*.240,.690,zr+.80)],[.100,.092,.078,.066],'suit',q(18,9),q(16,7));limb(m,[(s*.240,.690,zr+.80),(s*.222,.600,zr+.68),(s*.190,.485,zr+.47)],[.066,.064,.046],'suit2',q(16,8),q(14,7))
        m.block((s*.287,.715,zr+.80),(.045,.085,.10),'black',rx=-.6) # knee slider
        limb(m,[(s*.190,.52,zr+.52),(s*.180,.44,zr+.40)],[.052,.050],'black',14,6);loft(m,[(zr+.335,.425,.034,.045,.035,2.4,s*.178),(zr+.42,.425,.044,.05,.036,2.6,s*.178),(zr+.52,.415,.046,.036,.030,2.8,s*.184),(zr+.61,.405,.036,.022,.022,2.6,s*.188)],'black',q(12,6),q(16,8))
    return m
# ------------------------------------------------------------ single-seater
def formula(lod):
    c=[q for q in D['cars'] if q['style']=='f'][0];L=c['long'];hw=c['wide']/2;m=Mesh();q=lambda a,b:b if lod else a;zf=L*.5-.95;zr=zf-3.4*.98;N,K=q(40,16),q(32,14)
    # Survival cell from nose tip to engine cover.
    loft(m,[(L*.5-.06,.215,.075,.022,.022,2.4),(L*.5-.16,.225,.120,.040,.040,2.6),(L*.5-.45,.275,.140,.070,.075,2.8),(zf+.1,.365,.165,.105,.105,3),(zf-.35,.44,.205,.135,.150,3.2),(zf-.80,.475,.275,.150,.220,3.4),(zf-1.10,.470,.330,.150,.250,3.6),(zf-1.55,.455,.365,.150,.270,3.6)],'paint',N,K,lambda t,u:1 if .42<u<.58 and t<.72 else 2 if (u<.10 or u>.90) and t>.4 else 0,('two','carbon'),cap=(1,0))
    # Cockpit rim, headrest, driver.
    cz=zf-1.35;rim=lambda a:(.225*math.sin(a)*(1-.10*math.cos(a)),.618+.028*max(0,-math.cos(a)),cz+.02+.43*math.cos(a));m.tube([rim(a) for a in np.linspace(0,2*pi,q(40,16))],.026,'black',q(12,6),1.4,cap=False);m.sheet(np.array([[(rim(a)[0]*k_,.612-.10*(1-k_),cz+(rim(a)[2]-cz)*k_) for k_ in(1,.5,.02)] for a in np.linspace(0,2*pi,q(28,14))]),'gap',out=(0,1,0))
    h=A(0,.735,cz-.13);ball(m,h,.125,'two',q(32,14),(.94,1.05,1.15),lambda a_,b_:1 if 1.05<a_<1.60 and abs(((b_-pi/2+pi)%(2*pi))-pi)<1.1 else 2 if a_<.75 and abs(math.cos(b_))<.35 else 0,('visor','paint'));m.block((0,.66,cz-.33),(.36,.20,.14),'seat')
    m.tube([(.10*math.cos(a),.625+.075*math.sin(a),cz+.24-.02*math.sin(a)) for a in np.linspace(0,2*pi,q(20,10))],.012,'black',8,cap=False);m.block((0,.625,cz+.24),(.13,.085,.02),'carbon',rx=-.2)
    # Halo.
    pts=[(-.31,.655,cz-.36),(-.325,.77,cz-.20),(-.285,.835,cz+.04),(-.165,.862,cz+.26),(0,.868,cz+.36),(.165,.862,cz+.26),(.285,.835,cz+.04),(.325,.77,cz-.20),(.31,.655,cz-.36)];limb(m,pts,[.026,.028,.028,.028,.028,.028,.028,.028,.026],'carbon',q(14,8),q(48,18),.8);plate(m,[(cz+.33,.868),(cz+.40,.858),(cz+.60,.60),(cz+.47,.60)],0,.032,'carbon',.010)
    for s in(1,-1):m.tube([(s*.05,.72+.0,cz+.62),(s*.05,.60,cz+.62)],.002,'black',4) if False else None
    # Roll hoop intake, engine cover, shark spine.
    loft(m,[(cz-.42,.875,.105,.075,.115,2.6),(cz-.52,.875,.125,.085,.150,2.6),(cz-.80,.82,.125,.090,.22,2.4),(cz-1.20,.70,.130,.085,.26,2.2),(zr+.35,.56,.110,.070,.22,2.2),(zr-.05,.47,.070,.050,.14,2.2),(zr-.30,.43,.045,.03,.08,2)],'paint',N,K,lambda t,u:1 if .455<u<.545 and t>.12 else 0,('two',),cap=('gap',1))
    zz=np.linspace(cz-.75,zr-.02,q(14,7));tp=np.interp(zz[::-1],[zr-.02,zr+.35,cz-1.2,cz-.75],[.66,.735,.80,.90])[::-1];bs=np.interp(zz[::-1],[zr-.02,zr+.35,cz-1.2,cz-.75],[.50,.62,.77,.89])[::-1]
    plate(m,[(a,b) for a,b in zip(zz,tp)]+[(a,b) for a,b in zip(zz[::-1],bs[::-1])],0,.012,'paint',.003)
    for s in(1,-1):
        # Sidepods: undercut, sloping to the rear like a modern car.
        loft(m,[(zf-1.02,.475,.165,.085,.10,3.6,s*.50),(zf-1.10,.470,.215,.105,.13,3.6,s*.50),(zf-1.35,.450,.265,.115,.17,3.4,s*.49),(zf-1.75,.395,.270,.110,.20,3.0,s*.46),(zf-2.25,.300,.225,.085,.16,2.7,s*.38),(zr+.55,.225,.150,.060,.10,2.5,s*.28),(zr+.18,.190,.080,.040,.06,2.3,s*.20)],'paint',N,K,lambda t,u:1 if ((u>.90 or u<.10)) else 2 if t>.22 and (.56<u<.66 if s>0 else .34<u<.44) else 0,('carbon','two'),cap=('gap',1))
        # Louvres.
        for i in range(q(8,0)):m.block((s*(.40-.012*i),.507-.018*i,zf-1.50-.085*i),(.17-.008*i,.007,.028),'gap',rx=.25,rz=-s*.12)
        # Mirrors, bargeboard fins.
        m.block((s*.575,.655,cz+.50),(.185,.062,.055),'paint');m.block((s*.575,.655,cz+.468),(.165,.048,.006),'chrome');m.tube([(s*.28,.56,cz+.46),(s*.50,.64,cz+.49)],.008,'carbon',6)
        for i in range(3):plate(m,[(zf-.72-.09*i,.10),(zf-.98-.09*i,.10),(zf-1.00-.09*i,.34-.03*i),(zf-.82-.09*i,.40-.03*i)],s*(.44+.10*i),.008,'carbon',.002)
        # Suspension: wishbones, push rods, track rods, brake ducts.
        for z,ix,ox,W in((zf,.17,hw-.31,1),(zr,.13,hw-.40,0)):
            for y1,y2,dz in((.455,.500,.34),(.455,.500,-.28),(.285,.225,.36),(.285,.225,-.30)):m.tube([(s*ix,y1,z+dz),(s*ox,y2,z)],[.017,.013],'carbon',q(10,6),.45)
            m.tube([(s*(ix+.02),.50 if W else .47,z+.02),(s*(ox-.02),.25,z+.03)],.012,'carbon',8);m.tube([(s*ix,.36,z+.12),(s*ox,.36,z+.13)],.009,'carbon',8);lathe(m,[(.225,0),(.225,.16),(.16,.18),(0,.18)] if s<0 else [(0,-.18),(.16,-.18),(.225,-.16),(.225,0)],'carbon',q(32,14),c=(s*(ox+.10),.36,z))
    # Floor, plank, diffuser.
    P=[(-.80,zf-1.0),(-.86,zf-1.4),(-.86,zr+.75),(-.62,zr+.38),(-.50,zr-.22),(.50,zr-.22),(.62,zr+.38),(.86,zr+.75),(.86,zf-1.4),(.80,zf-1.0),(.35,zf-.75),(-.35,zf-.75)]
    up=[(a,.085,b) for a,b in P];lo=[(a,.055,b) for a,b in P];n=len(P);V=A(*up,*lo);F=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)];nn=np.cross(V[1]-V[0],V[2]-V[1]);m.add(V,F if nn[1]>0 else [f[::-1] for f in F],'carbon')
    for s in(1,-1):
        for i in range(q(5,2)):plate(m,[(zr+.75,.085),(zr+.45,.085),(zr+.42,.125+.01*i),(zr+.70,.105)],s*(.835-.035*i),.006,'carbon',.001)
        for x in(.18,.36,.52):plate(m,[(zr+.10,.07),(zr-.48,.08),(zr-.50,.30),(zr-.20,.22)],s*x,.010,'carbon',.002)
    m.sheet(np.array([[(x,.075+.20*t**1.6,zr+.05-.55*t) for x in np.linspace(-.52,.52,5)] for t in np.linspace(0,1,8)]),'carbon',out=(0,-1,-.2));m.sheet(np.array([[(x,.083+.20*t**1.6,zr+.05-.55*t) for x in np.linspace(-.52,.52,5)] for t in np.linspace(0,1,8)]),'carbon',out=(0,1,.2))
    # Front wing: four elements that droop outboard, end plates.
    fw=L*.5-.03
    for i,(ch,th,pt,mt) in enumerate(((.30,.020,-.02,'carbon'),(.20,.015,-.20,'two'),(.16,.013,-.36,'paint'),(.13,.011,-.50,'paint'))):
        S_=[]
        for x in np.linspace(-1,1,q(25,11)):
            u=abs(x);S_.append(((x*.955,.105+.050*i+.012*math.cos(u*pi*1.6)-(.012*i)*u+(.03 if i==0 and u<.18 else 0),fw-.10-.150*i-.11*u*u),ch*(1-.18*u) if i==0 or u>.10 else ch*.35,th,pt*(.55+.45*u)))
        m.foil(S_,mt,q(11,7))
    for s in(1,-1):
        a=np.linspace(0,1,8);plate(m,[(fw-.02,.075),(fw-.62,.075),(fw-.70,.13),(fw-.68,.285),(fw-.46,.30),(fw-.18,.19),(fw-.03,.12)],s*.962,.012,'paint',.004);m.block((s*.93,.075,fw-.36),(.09,.012,.50),'carbon');plate(m,[(fw-.05,.13),(fw-.34,.13),(fw-.42,.27),(fw-.14,.235)],s*.085,.014,'carbon',.003)
    # Rear wing: main plane, flap, curved end plates, beam wing, swan pylon.
    rw=-L*.5+.27
    for y,z,ch,pt,mt in((.875,rw,.30,-.16,'two'),(.945,rw-.205,.20,-.62,'paint')):m.foil([((x*.50,y-.020*math.cos(x*pi)*(1 if y<.9 else .4),z),ch,.028 if y<.9 else .020,pt) for x in np.linspace(-1,1,q(17,9))],mt,q(13,7))
    for y,dz in((.46,0),(.50,-.10)):m.foil([((x*.49,y,rw-.02+dz),.18,.016,-.25) for x in(-1,-.5,0,.5,1)],'carbon',9)
    for s in(1,-1):plate(m,[(rw+.18,.62),(rw+.20,.88),(rw+.10,.965),(rw-.30,1.005),(rw-.335,.95),(rw-.335,.62),(rw-.27,.36),(rw-.10,.33),(rw+.06,.42)],s*.512,.014,'paint',.005);[m.block((s*.512,.70+.045*i,rw-.27),(.018,.012,.10),'gap') for i in range(q(4,0))]
    limb(m,[(0,.47,zr-.12),(0,.72,rw+.17),(0,.93,rw+.10),(0,.925,rw+.02)],[.030,.022,.018,.014],'carbon',12,q(14,7),2.2)
    loft(m,[(zr-.10,.36,.12,.10,.12,2.8),(zr-.45,.33,.065,.07,.08,2.6),(zr-.66,.32,.045,.05,.06,2.4)],'carbon',q(12,6),q(20,10));m.block((0,.33,zr-.675),(.085,.115,.02),'tail');m.tube([(0,.50,zr-.05),(0,.515,zr-.40)],[.055,.050],'chrome',q(24,10),cap=False);m.block((0,.51,zr-.20),(.09,.08,.02),'gap')
    for s in(1,-1):m.tube([(s*.06,.70,cz+.62),(s*.06,.72,cz+.62)],.004,'black',4) if False else None
    return m
os.makedirs(OUT,exist_ok=True)
if 'wheels' in WHAT:
    for k in('std','dark','gold','f','bike'):export(wheel(k),'wheel-'+k,1)
if 'bike' in WHAT:[export(bike(l),'b'+('-lod' if l else ''),l) for l in(0,1)]
if 'f' in WHAT:[export(formula(l),'f'+('-lod' if l else ''),l) for l in(0,1)]

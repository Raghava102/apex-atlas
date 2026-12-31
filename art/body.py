# Sculpted road-car bodies. The skin is one smooth spline surface; windows,
# lamps, grilles, vents and shut lines are drawn on it as high-resolution maps
# computed from the same surface, so every edge can be a true curve.
# All designs are original.
import numpy as np
try:from PIL import Image
except ImportError:Image=None
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
G=lambda x,c,s:np.exp(-((x-c)/s)**2)
def pchip(k,x):
    k=np.array(k,float);X,Y=k[:,0],k[:,1];h=np.diff(X);d=np.diff(Y)/h;m=np.empty(len(X));m[0],m[-1]=d[0],d[-1]
    for i in range(1,len(X)-1):m[i]=0 if d[i-1]*d[i]<=0 else 2*d[i-1]*d[i]/(d[i-1]+d[i])
    x=np.clip(x,X[0],X[-1]);i=np.clip(np.searchsorted(X,x,'right')-1,0,len(h)-1);t=(x-X[i])/h[i]
    return (2*t**3-3*t*t+1)*Y[i]+(t**3-2*t*t+t)*h[i]*m[i]+(-2*t**3+3*t*t)*Y[i+1]+(t**3-t*t)*h[i]*m[i+1]
# lamp, tail and trim choices per car, on top of the shape presets.
TRIM=dict(
 kaida=dict(tail='quad',head='slab',wing='tall',grille=1,pipes=[.5],deck='boot',haunch=.03,crease=1),
 hoshi=dict(tail='blocks',head='slab',wing='lip',grille=1,pipes=[.5],deck='hatch',haunch=.012),
 tsubame=dict(tail='bar',head='slim',wing='duck',pipes=[.34],deck='hatch',haunch=.05),
 raijin=dict(cladding=1,tail='loop',head='slim',wing='roof',grille=1,pipes=[0,.1],deck='hatch',haunch=.03,crease=1),
 akuma=dict(tail='quad',head='drop',wing='duck',pipes=[.55],deck='boot',haunch=.055),
 vespera=dict(tail='claw',head='slash',wing='swan',pipes=[.12,.24],deck='louvre',haunch=.045,sidein=1),
 corvane=dict(tail='bar',head='drop',wing='blade',pipes=[.56],deck='slats',haunch=.07),
 monarca=dict(tail='rings',head='drop',wing='duck',pipes=[.5,.62],deck='louvre',haunch=.065,sidein=1),
 aurelio=dict(tail='loop',head='drop',wing='duck',grille=1,pipes=[.52,.64],deck='boot',haunch=.055,fendervent=1),
 zephyrion=dict(tail='bar',head='slim',wing='blade',grille=1,pipes=[.1,.2],deck='slats',haunch=.06,sidein=1),
 helix=dict(tail='claw',head='slash',wing='swan',pipes=[.0,.09],deck='louvre',haunch=.05,sidein=1,fendervent=1),
 sarrus=dict(tail='claw',head='slash',wing='swan',pipes=[],deck='louvre',haunch=.03,sidein=1,fin=1,livery=1),
 noctis=dict(tail='bar',head='slash',wing='blade',pipes=[.0,.1],deck='slats',haunch=.075,sidein=1,crease=1),
 volta=dict(tail='bar',head='slim',wing='blade',pipes=[],deck='glass',haunch=.05))
# Proportions and faces per car: shoulder sharpness, nose and tail bluntness
# (length of the turn, squareness in plan and profile), front and rear layout.
SHAPE=dict(
 kaida=dict(sharp=.95,nose=(.085,3.6,5.5,.070),tail=(.075,4.2,6,.045),face='jdm',belt=[[0,.60],[.05,.70],[.28,.83],[.7,.90],[.95,.95],[1,.90]]),
 hoshi=dict(sharp=1,nose=(.070,4.2,6,.050),tail=(.065,4.6,6,.035),face='retro',belt=[[0,.60],[.04,.68],[.3,.80],[.7,.86],[.95,.89],[1,.84]]),
 tsubame=dict(sharp=.35,nose=(.105,2.8,3.6,.095),tail=(.09,3.0,4.6,.065),face='sport',belt=[[0,.46],[.07,.58],[.3,.76],[.72,.86],[.93,.90],[1,.82]]),
 raijin=dict(sharp=1,nose=(.075,3.8,5.5,.060),tail=(.06,4.6,6,.035),face='hot',belt=[[0,.66],[.05,.78],[.28,.92],[.7,1.0],[.95,1.03],[1,.95]]),
 akuma=dict(sharp=.4,nose=(.11,2.7,3.8,.10),tail=(.085,3.2,4.8,.06),face='mouth',belt=[[0,.50],[.07,.64],[.3,.80],[.72,.91],[.92,.96],[1,.88]]),
 vespera=dict(sharp=1,nose=(.075,3.8,4.2,.065),tail=(.06,4.6,5.5,.035),face='blade',mesh=1),
 corvane=dict(sharp=.3,nose=(.115,2.7,3.6,.10),tail=(.105,2.7,4.0,.085),face='sport3'),
 monarca=dict(sharp=.6,nose=(.095,3.0,3.8,.085),tail=(.075,3.6,5,.05),face='gtm',mesh=1),
 aurelio=dict(sharp=.55,nose=(.10,3.0,4.6,.085),tail=(.08,3.2,4.8,.06),face='gt'),
 zephyrion=dict(sharp=.7,nose=(.10,3.0,4.2,.085),tail=(.075,3.6,5,.045),face='hyper',mesh=1),
 helix=dict(sharp=1,nose=(.07,4.0,4.2,.06),tail=(.055,4.8,5.5,.03),face='blade',mesh=1),
 sarrus=dict(sharp=.85,nose=(.06,4.2,3.8,.055),tail=(.045,5,5,.025),face='blade',mesh=1,belt=[[0,.30],[.07,.44],[.18,.62],[.32,.55],[.55,.60],[.78,.74],[.94,.70],[1,.62]]),
 noctis=dict(sharp=1,nose=(.065,4.2,4.4,.05),tail=(.05,5,5.5,.03),face='blade',mesh=1,belt=[[0,.32],[.08,.47],[.22,.72],[.42,.70],[.70,.90],[.92,.90],[1,.80]]),
 volta=dict(sharp=.65,nose=(.095,3.2,4.0,.08),tail=(.07,3.8,5,.045),face='ev'))
class Body:
    def __init__(s,c,st):
        s.c=c;s.st=st;s.t=TRIM[c['id']];s.L=L=c['long'];s.hw=c['wide']/2;s.yb=.135 if not c['race'] else .085;s.r=st['r'];s.Ra=st['r']*1.09;s.k=SHAPE[c['id']];s.st=st=dict(st,belt=s.k.get('belt',st['belt']));s.zf=L*(.5-st['fa']);s.zr=L*(.5-st['ra']);s.x0,s.x1,s.x2,s.x3,s.H=st['roof'];s.en,s.et=s.k['nose'][3],s.k['tail'][3]
        # Station parameter 0..1, with the rounded ends sampled by angle.
        d=np.linspace(0,1,6001);x,cw,ch=s.station(d);p=s.eval(d,np.array([.42]))[:,0];q=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];s.arc=q[-1];s.Ud,s.Uu=d,q/q[-1]
    def station(s,d):
        (a,pn,qn,_),(b,pt,qt,_)=s.k['nose'],s.k['tail'];x=np.empty_like(d);cw=np.ones_like(d);ch=np.ones_like(d)
        f=np.clip(1-d/a,0,1)*np.pi/2;pw,ph=pn,qn;tau=np.sin(f)**(2/pw);i=d<a;x[i]=(s.en*(1-tau))[i];cw[i]=(np.cos(f)**(2/pw))[i];ch[i]=np.maximum(0,1-tau**ph)[i]**(1/ph)
        f=np.clip(1-(1-d)/b,0,1)*np.pi/2;pw,ph=pt,qt;tau=np.sin(f)**(2/pw);j=d>1-b;x[j]=(1-s.et*(1-tau))[j];cw[j]=(np.cos(f)**(2/pw))[j];ch[j]=np.maximum(0,1-tau**ph)[j]**(1/ph)
        m=~(i|j);x[m]=(s.en+(d-a)/(1-a-b)*(1-s.en-s.et))[m];return x,cw,ch
    def crown(s,b,z):
        # Metal must always clear the wheel openings.
        need=s.r+s.Ra+.045;q=np.maximum(G(z,s.zf,.62),G(z,s.zr,.62));lo=need*q**.35-(1-q)*.2;k=.05;h=np.maximum(k-np.abs(b-lo),0)/k;return np.maximum(b,lo)+h*h*k/4
    def belt(s,x):
        b=pchip(s.st['belt'],x);z=s.L*(.5-x);b=s.crown(b,z)
        return b+.028*G(z,s.zf,.5)+.03*G(z,s.zr,.55)
    def deck(s,x):
        z=s.L*(.5-x);h=s.crown(pchip(s.st['belt'],x),z)*.7+pchip(s.st['belt'],x)*.3+.035+.012*np.sin(np.pi*np.clip(x,0,1))
        h=h-.02*G(x,.13,.08)
        if s.t['wing']=='duck':h=h+.05*G(x,.968,.028)*(x<.968)+.05*G(x,.968,.014)*(x>=.968)
        return h
    def roof(s,x):
        # One flowing roofline from the screen base to the tail.
        x0,x1,x2,x3,H=s.x0,s.x1,s.x2,s.x3,s.H;d0,d3=s.deck(np.array([x0]))[0],s.deck(np.array([x3]))[0];xm=(x1+x2)/2-.01
        k=[[x0-.02,d0-.004],[x0+(x1-x0)*.5,d0+(H-d0)*.60],[x1,H-.022],[xm,H],[x2+(x3-x2)*.22,H-.028],[x2+(x3-x2)*.6,d3+(H-d3)*.52],[x3+.012,d3-.004]]
        return np.where((x>x0-.02)&(x<x3+.012),pchip(k,x),0)
    def frame(s,x):
        z=s.L*(.5-x);w=s.hw*pchip(s.st['plan'],x)*.985;B=s.belt(x);D=s.deck(x);R=s.roof(x);T=np.maximum(D,R);g=np.clip((T-D)/.30,0,1);g=g*g*(3-2*g)
        hb=s.t['haunch'];w=w+.022*G(z,s.zf,.46)+hb*G(z,s.zr-.03,.6)
        cab=s.st.get('cabin',.74);xx=np.clip((x-s.x0)/(s.x3-s.x0),0,1);gw=s.hw*(cab+.13)*(1-.02*np.sin(np.pi*xx))*(1-(.24 if s.t['deck']!='hatch' else .1)*S(.45,1.,xx));return z,w,B,D,T,g,gw
    def eval(s,d,v):
        x,cw,ch=s.station(d);z,w,B,D,T,g,gw=s.frame(x);yb=s.yb+.085*S(.92,1.,x)+.02*S(.05,0,x);H=B-yb;o=np.zeros_like(x)
        q=s.k['sharp'];c1=.075-.045*q;c2=.05-.026*q
        A=[(w*.92,yb),(w*.985,yb+.05),(w*.975,yb+H*.30),(w*1.0,yb+H*.60),(w*1.012,B-c1-.012),(w*1.0,B-.010+.012*(1-q)*0),(w*.995-c2*1.6,B+.004),(w*.80,D-.018),(w*.58,D-.004),(w*.36,D),(w*.17,D),(o,D)]
        E=[A[0],A[1],A[2],A[3],A[4],A[5],(w*.95-c2*.6,B+.004),(gw*1.0,B+.035),(gw*.945,B+.035+(T-B)*.50),(gw*.80,T-.035-(T-B)*.05),(gw*.48,T),(o,T)]
        C=np.stack([np.stack([a[0]*(1-g)+e[0]*g,a[1]*(1-g)+e[1]*g],-1) for a,e in zip(A,E)],1)
        n=C.shape[1];p=3;kn=np.r_[np.zeros(p),np.linspace(0,1,n-p+1),np.ones(p)];v=np.clip(v,0,1-1e-9);N=[((v>=kn[i])&(v<kn[i+1])).astype(float) for i in range(len(kn)-1)]
        for q in range(1,p+1):N=[(0 if kn[i+q]==kn[i] else (v-kn[i])/(kn[i+q]-kn[i])*N[i])+(0 if kn[i+q+1]==kn[i+1] else (kn[i+q+1]-v)/(kn[i+q+1]-kn[i+1])*N[i+1]) for i in range(len(N)-1)]
        P=np.einsum('vk,skc->svc',np.stack(N,1),C);yc=np.where(x<.5,yb+(D-yb)*.52,yb+(D-yb)*.56)[:,None]
        X=P[...,0]*cw[:,None];dy=P[...,1]-yc;Y=yc+dy*np.where(dy>0,ch[:,None],1-.10*(1-ch[:,None])**2);Z=np.repeat(z[:,None],len(v),1)
        # Bumper volumes and waist tuck, pushed along the length and width.
        tl=S(.955,1.,x)[:,None];Z=Z-tl*(.055*G(Y,.40,.15)-.035*G(Y,B[:,None]-.16,.07));fr=S(.05,0,x)[:,None];Z=Z+fr*(.05*G(Y,.25,.13)-.02*G(Y,.55,.12))
        mid=S(s.zr+.35,s.zr+.8,z)*S(s.zf-.35,s.zf-.75,z);X=X-(mid[:,None]*.032*G(Y,.36,.13));
        if s.t.get('sidein'):q=G(z,s.zr+.72,.24)[:,None];X=X-q*.05*G(Y,.56,.15)
        return np.stack([X,Y,Z],-1)
    def arch(s,z):
        y=np.zeros_like(z)
        for q in(s.zf,s.zr):d=np.abs(z-q);y=np.maximum(y,np.where(d<s.Ra,s.r+np.sqrt(np.maximum(0,s.Ra**2-d*d)),0))
        return y
    def grid(s,NU,NV):
        # Even in arc length, plus extra stations where the arches turn.
        u=list(np.linspace(0,1,NU+1));zs=s.eval(s.Ud,np.array([.42]))[:,0,2]
        for q in(s.zf,s.zr):
            for a in np.linspace(0,np.pi,max(9,NU//7)):u.append(float(np.interp(-(q+np.cos(a)*s.Ra*.9995),-zs,s.Uu)))
        u=np.unique(np.round(u,5));k=[u[0]]
        for q in u[1:]:
            if q-k[-1]>.22/NU:k.append(q)
        u=np.array(k);u[-1]=1;d=np.interp(u,s.Uu,s.Ud);v=np.linspace(0,1,NV+1);P=s.eval(d,v);cut=np.zeros(P.shape[:2],bool)
        for i in range(len(u)):
            ya=s.arch(P[i,:1,2])[0]
            if ya<=0:continue
            m=P[i,:,1]<ya;j=int(np.argmax(~m));cut[i,:max(0,j)]=True
            if j>0:t=(ya-P[i,j-1,1])/(P[i,j,1]-P[i,j-1,1]+1e-9);q=P[i,j-1]+(P[i,j]-P[i,j-1])*t;P[i,:j]=q
        return u,v,P,cut
    # ---- Drawing ----
    def maps(s,W=2048,H=1024):
        U=(np.arange(W)+.5)/W;V=(np.arange(H)+.5)/H;d=np.interp(U,s.Uu,s.Ud);P=s.eval(d,V).transpose(1,0,2);X,Y,Z=P[...,0],P[...,1],P[...,2];xf=.5-Z/s.L
        du=np.gradient(P,axis=1);dv=np.gradient(P,axis=0);n=np.cross(du,dv);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9;n=np.where((n[...,:1]*X[...,None]+n[...,1:2]*(Y[...,None]-.5)+n[...,2:]*Z[...,None]*.2)<0,-n,n);nx,ny,nz=n[...,0],n[...,1],n[...,2]
        x1=xf[0];z1,w1,B1,D1,T1,g1,gw1=s.frame(x1);b=lambda a:np.broadcast_to(a,(H,W));w,B,D,T,g,gw=map(b,(w1,B1,D1,T1,g1,gw1));t=s.t;hw,L=s.hw,s.L
        A=dict(p=np.ones((H,W)),l=np.zeros((H,W)),r=np.full((H,W),.3),e=np.zeros((H,W)),h=np.zeros((H,W)),q=np.zeros((H,W)),two=np.zeros((H,W)));px=.0032;aa=lambda sd:np.clip(.5-sd/px,0,1)
        def lay(m,l=None,r=None,e=None,q=None,paint=0,h=0):
            if l is not None:A['l']=A['l']*(1-m)+l*m;A['p']=A['p']*(1-m)+paint*m
            if r is not None:A['r']=A['r']*(1-m)+r*m
            for k,val in(('e',e),('q',q)):A[k]=A[k]*(1-m)+(0 if val is None else val)*m if l is not None or val is not None else A[k]
            if np.ndim(h) or h:A['h']+=h*m
        box=lambda a,bb,ca,cb,ra,rb,rd=.02:(lambda p,q:np.hypot(np.maximum(p,0),np.maximum(q,0))+np.minimum(np.maximum(p,q),0)-rd)(np.abs(a-ca)-ra+rd,np.abs(bb-cb)-rb+rd)
        smax=lambda a,bb,k:(lambda h:np.maximum(a,bb)+h*h*k/4)(np.maximum(k-np.abs(a-bb),0)/k)
        inset=lambda sd,dep,wid=.012:-dep*np.clip(.5-sd/wid,0,1)
        side=(Z<L*.5-.35)&(Z>-L*.5+.3)&(nx>.25);front=(Z>L*.5-.62)&(nz>.12);rear=(Z<-L*.5+.55)&(nz<-.10);topp=ny>.42;F=lambda m:m.astype(float)
        def gap(sd,mask,wd=.0052):m=np.clip(.5-(np.abs(sd)-wd/2)/px,0,1)*mask;lay(m,.004,.9,h=-.006)
        def line(pts,a,bb):
            sd=np.full(a.shape,9.)
            for (ax,ay),(cx,cy) in zip(pts[:-1],pts[1:]):vx,vy=cx-ax,cy-ay;q=np.clip(((a-ax)*vx+(bb-ay)*vy)/(vx*vx+vy*vy),0,1);sd=np.minimum(sd,np.hypot(a-ax-q*vx,bb-ay-q*vy))
            return sd
        def curve(k,n=26):
            k=np.array(k,float);tt=np.linspace(0,len(k)-1,n);i=np.clip(tt.astype(int),0,len(k)-2);f=(tt-i)[:,None];p0,p1,p2,p3=k[np.maximum(i-1,0)],k[i],k[i+1],k[np.minimum(i+2,len(k)-1)];return list(map(tuple,.5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f**3)))
        if s.st.get('twoTone'):
            sd=(Y-(B-.20-.05*S(.2,.8,xf))) if not t.get('sidein') else -(np.hypot((Z-(s.zr+1.55))/1.0,(Y-.62)/.78)-1)*.7;m=aa(sd)*F(nx>.12)*(F(Z<s.zf-s.Ra*.6)*F(Z>s.zr+s.Ra*.6) if not t.get('sidein') else F(xf>.1)*F(Z<s.zr+1.4));m=np.maximum(m,F((Z<-s.L*.5+.45)&(nz<-.2)&(Y<B-.10))) if t.get('sidein') else m;A['two']=A['two']*(1-m)+m
        if t.get('livery'):
            # Racing colours: a swept band, a roof stripe and number roundels.
            sw=np.maximum((Y-(.30+.22*S(.15,.95,xf)))*1.0,(.16-Y));A['two']=np.maximum(A['two'],aa(sw)*F(nx>.1));A['two']=np.maximum(A['two'],aa(np.abs(X-.27)-.055)*F(ny>.25)*F(xf>.10));A['two']=np.maximum(A['two'],aa(np.abs(X-.38)-.014)*F(ny>.25)*F(xf>.10))
            zc=.10;c=np.hypot(Z-zc,Y-.46)-.155;A['two']*=1-aa(c-.012)*F(nx>.1);lay(aa(np.abs(c)-.008)*F(side),.01,.4)
            for a_ in((-.045,),(.045,)):
                e_=np.minimum(np.hypot((Z-zc-a_[0])/.8,Y-.50)-.044,np.hypot((Z-zc-a_[0])/.8,Y-.42)-.050);i_=np.minimum(np.hypot((Z-zc-a_[0])/.8,Y-.50)-.018,np.hypot((Z-zc-a_[0])/.8,Y-.42)-.022);lay(aa(np.maximum(e_,-i_))*F(side),.01,.4)
        if t.get('crease'):A['h']+=.010*S(-.028,0,Y-(B-.10))*S(.03,0,Y-(B-.10))*F(side)*S(.12,.24,xf)*S(.95,.85,xf)
        yy=(B-.235-.05*S(.75,.25,xf));A['h']+=-.012*S(-.004,.004,yy-Y)*S(.16,.02,yy-Y)*F(side)*S(.27,.33,xf)*S(.76,.70,xf);A['h']+=-.008*S(.012,.0,np.abs(Y-(s.yb+.15+.05*S(.35,.75,xf))))*F(side)*S(.27,.33,xf)*S(.76,.70,xf)
        # Sills and wheel-arch edges.
        lay(aa(Y-(s.yb+.052))*F(nx>.1),.02,.55,h=-.004)
        for q in(s.zf,s.zr):
            e=np.hypot(Z-q,Y-s.r)-s.Ra;A['h']+=(.010*S(.050,.040,e)+.006*S(.016,.010,e))*F(side)*F(Y>s.yb+.1)
            if t.get('cladding'):lay(aa(e-.045)*F(side),.014,.6)
        # Doors, handles and filler.
        zd0=L*(.5-s.x0)-.10+(.12 if s.st.get('mid') else 0);zd1=max(s.zr+s.Ra+.10,L*(.5-(s.x0+(s.x2-s.x0)*.80)) if s.t['deck']=='hatch' else L*(.5-s.x2)+.05);yl=s.yb+.10;Bd=float(np.interp(.45,x1,B1))
        gap(line(curve([(zd0-.01,Bd+.03),(zd0+.035,Bd-.16),(zd0+.02,.44),(zd0-.07,yl+.02),(zd0-.22,yl),(zd1+.16,yl),(zd1+.03,yl+.10),(zd1-.055,.50),(zd1-.075,Bd-.14),(zd1-.02,Bd+.05)],70),Z,Y),F(side)*F(Y<B+.035))
        hsd=box(Z,Y,zd1+.17,Bd-.115,.092,.0125,.012);gap(hsd,F(side),.004);A['h']+=.004*aa(hsd)*F(side)
        gap(np.hypot(Z-(s.zr-.02),Y-(Bd+.0))-.062,F(side)*F(Y<B),.0035)
        # Bumper joints.
        for zz,y0,y1,k in((s.zf+s.Ra*.80,s.r+s.Ra*.62,float(np.interp(.10,x1,B1))-.10,.10),(s.zr-s.Ra*.80,s.r+s.Ra*.62,float(np.interp(.95,x1,B1))-.20,-.16)):gap(line(curve([(zz,y0),(zz+k*.45,y0+.02),(zz+k*1.2,(y0+y1)/2+.02),(zz+k*2.2,y1)],24),Z,Y),F(nx>.2),.004)
        # Bonnet.
        fy=xf*L;xb=.055*L+.10*(X/hw)**2*1.6;hx=w*(.60+.13*S(.08,.26,xf));m=F(topp)*F(xf<s.x0-.004);gap(np.where(fy>xb,X-hx,9),m);gap(np.where(X<hx,fy-xb,9),m)
        A['h']+=.010*S(.06,0,np.abs(X-w*.36*S(.02,.3,xf))-.02)*m*S(.06,.14,xf)
        if s.st.get('mid') or t['deck']=='slats':
            nd=box(X,fy,.34*hw,.135*L,.17*hw,.055,.04);lay(aa(nd)*m,.012,.7,h=inset(nd,.014))
        # Glasshouse. Its outline follows the roofline and the shoulder.
        lo=B+.052;hi=T-.060-.02*S(.75,1,(xf-s.x0)/(s.x3-s.x0));q=np.where(gw>0,X/(gw+1e-6),2);dl=smax(lo-Y,Y-hi,.06);xe=(s.x2+(s.x3-s.x2)*(.80 if t['deck'] in('hatch','boot') else .52));dl=smax(dl,(xf-xe)*L*.8+(Y-lo)*.55*(1 if t['deck']!='hatch' else .4),.10);dl=smax(dl,(s.x0+.035-xf)*L,.05);ms=F(q>.76)*F(g>.02)*F(nx>.28)
        lay(aa(dl-.020)*ms,.010,.22,h=inset(dl-.02,.003));lay(aa(dl)*ms,.006,.028,h=inset(dl,.003,.006))
        zp=zd1+.02;lay(aa(np.abs(Z-zp-(Y-lo)*-.18)-.026)*aa(dl-.012)*ms,.012,.16)
        mt=F(q<.86)*F(ny>.12);cx=(X/hw)**2;wl=q-.785;scr=smax(smax((s.x0+.012+.050*cx-xf)*L,(xf-(s.x1-.004-.012*cx))*L,.05),wl*gw,.07)
        lay(aa((s.x0-.006+.050*cx-xf)*L)*aa((xf-(s.x0+.02+.050*cx))*L)*F(X<w*.72)*F(ny>.3),.012,.6,h=-.003)
        lay(aa(scr-.014)*mt,.010,.25,h=inset(scr-.014,.003));lay(aa(scr)*mt,.006,.026)
        re=s.x3-.020 if t['deck']!='slats' else s.x2+(s.x3-s.x2)*.70;rt=np.clip((xf-s.x2)/(s.x3-s.x2),0,1);rw=smax(smax((s.x2+.012+.010*cx-xf)*L,(xf-re+.018*cx)*L,.06),(q-.79+.10*rt)*gw,.08)
        lay(aa(rw-.016)*mt,.010,.25,h=inset(rw-.016,.003));lay(aa(rw)*mt,.006,.03)
        if t['deck']=='louvre':
            for k in range(7):c=s.x2+.05+(re-s.x2-.07)*k/6.5;lay(aa(np.abs((xf-c)*L)-.019)*aa(rw+.03)*mt,0,.3,paint=1,h=.014)
        if t['deck']=='glass':m=mt*aa((s.x1-.03-xf)*L)*aa((xf-s.x2-.04)*L)*aa((q-.76)*gw);lay(m,.006,.03)
        if t['deck']=='slats':
            sl=box(X,xf*L,0,(re+.052)*L,hw*.44,.115,.05);lay(aa(sl)*F(topp|(ny>.2)),.010,.5,h=inset(sl,.01));st=np.sin(xf*L*2*np.pi/.034);A['h']+=.005*st*aa(sl+.01)*F(ny>.2);A['l']+=.03*S(.2,.8,st)*aa(sl+.01)*F(ny>.2)
        # Boot or hatch shut line.
        yt=float(np.interp(.97,x1,B1));m=F(rear|(topp&(xf>s.x3-.02)));ty=yt-.235
        if t['deck']in('boot','hatch'):gap(np.where((Y>ty)|topp,X-hw*(.70 if t['deck']=='boot' else .76),9),F((xf>s.x3-.02))*F((nz<-.05)|topp)*F(xf<.997));gap(np.where(X<hw*.70,Y-ty,9),F(rear))
        # Front lamps.
        cz=L*.5-s.en*L*.78;by=float(np.interp(.075,x1,B1));kind=t['head'];lx,ly,lz,ax,ay,az,rot=dict(drop=(.745,by-.012,cz-.06,.115,.095,.27,-.34),slim=(.705,by-.045,cz+.03,.235,.050,.22,-.50),slab=(.70,by-.065,cz+.08,.215,.066,.24,-.38),slash=(.72,by-.028,cz-.02,.10,.078,.33,-.46))[kind];lx*=hw
        dx,dy,dz=X-lx,Y-ly,Z-lz;rx=dx*np.cos(rot)+dz*np.sin(rot);rz=-dx*np.sin(rot)+dz*np.cos(rot);pw=2.6 if kind in('drop','slash') else 5;hd=((np.abs(rx)/ax)**pw+(np.abs(dy)/ay)**pw+(np.abs(rz)/az)**pw)**(1/pw)-1;hd*=min(ax,ay,az)*1.25;fm=F((nz>.02)|(ny>.2))*F(xf<.2)
        gap(hd-.004,fm,.005);lay(aa(hd)*fm,.022,.05,h=inset(hd,.004,.02));gr=S(-.05,0,hd);lay(aa(hd+.010)*fm*.0,.05)
        n_=3 if kind in('slim','slab') else 2
        for i in range(n_):
            o=(i-(n_-1)/2)*(.105 if kind in('slim','slab') else .0);oz=0 if kind in('slim','slab') else (.07-.15*i);rr=.026 if kind=='slim' else .034;c=np.hypot(rx-o,np.hypot(dy,rz-oz-.08)*.0+(dy if kind in('slim','slab') else rz-oz));lay(aa(c-rr-.008)*aa(hd+.004)*fm,.32,.18);lay(aa(c-rr)*aa(hd+.004)*fm,.75,.06,q=.75)
        dr=np.abs(hd+.013)-.0042;lay(aa(dr)*fm*(F(dy>-.005) if kind in('drop','slash') else 1),.9,.2,q=1)
        # Nose: grille, intakes and chin.
        fr=F(front);mesh=np.maximum(np.sin((X+Y)*2*np.pi/.030),np.sin((X-Y)*2*np.pi/.030))
        def mouth(sd):lay(aa(sd-.010)*fr,.018,.3,h=.003*aa(sd-.01));lay(aa(sd)*fr,.006,.75,h=inset(sd,.022,.02));A['l']+=.035*S(.75,1,mesh)*aa(sd+.012)*fr;A['h']+=.004*S(.6,1,mesh)*aa(sd+.012)*fr
        face=s.k['face'];slat=lambda sd,pt=.022,v=.05:lay(aa(np.abs((Y/pt)%1-.5)*pt-pt*.16)*aa(sd+.008)*fr,v,.35,h=.006)
        def blade(xx,wd,tilt,y0,y1):lay(aa(np.maximum(np.abs(X-hw*xx-tilt*(Y-(y0+y1)/2))-wd,np.abs(Y-(y0+y1)/2)-(y1-y0)/2))*fr,0,.3,paint=1,h=.016)
        lipy=lambda y0:lay(aa(Y-y0)*fr,.012,.55,h=inset(Y-y0,.008))
        def fog(x,y,rr):c=np.hypot(X-hw*x,Y-y);lay(aa(c-rr-.012)*fr,.02,.4);lay(aa(c-rr)*fr,.45,.08,h=.004,q=.25)
        def ridge(y,d=.010,w=.03):A['h']+=d*S(-w,0,Y-y)*S(.012,0,Y-y)*fr
        if face in('jdm','hot','retro'):
            top_=by-.150 if face!='hot' else by-.17
            if face=='retro':
                gb=box(X,Y,0,by-.075,hw*.47,.040,.012);mouth(gb);slat(gb,.018);bm=np.abs(Y-.505)-.030;lay(aa(bm)*fr,.016,.5,h=.010*aa(bm));lw=box(X,Y,0,.335,hw*.60,.055,.015);mouth(lw);slat(lw,.03)
                for q_ in(.80,):lay(aa(box(X,Y,hw*q_,.505,.070,.020,.006))*fr,.5,.15,q=.06)
                fog(.80,.335,.040);lipy(.215)
            elif face=='jdm':
                gb=box(X,Y,0,top_,hw*.42,.030,.010);mouth(gb);slat(gb,.02);lw=box(X*(1+.35*(Y-.31)),Y,0,.315,hw*.55,.088,.020);mouth(lw);slat(lw,.026,.085)
                d_=box(X+.25*(Y-.31),Y,hw*.79,.315,hw*.105,.078,.018);mouth(d_);fog(.79,.33,.038);ridge(.445);lipy(.205)
            else:
                gb=np.maximum(box(X,Y,0,top_+.01,hw*.62,.050,.02),(np.abs(X)-hw*.40)*.7-(Y-top_));mouth(gb);slat(gb,.024);lw=box(X*(1-.5*(Y-.31)),Y,0,.315,hw*.52,.105,.025);mouth(lw)
                d_=box(X+.5*(Y-.33),Y,hw*.80,.33,hw*.10,.125,.02);mouth(d_);blade(.80,.012,-.5,.20,.46);ridge(.50);lipy(.200)
        elif face in('sport','mouth','sport3'):
            wd,cy,hh=dict(sport=(.44,.265,.062),mouth=(.40,.330,.120),sport3=(.36,.235,.052))[face]
            m0=box(X*(1+(.6 if face=='mouth' else -.4)*(Y-cy)),Y,0,cy,hw*wd,hh,min(.05,hh*.7));mouth(m0)
            if face=='mouth':slat(m0,.04,.03)
            d_=box(X-.7*(Y-.29),Y,hw*(.735 if face!='sport3' else .70),.29 if face!='sport3' else .275,hw*(.155 if face!='sport3' else .235),.080,.03);mouth(d_)
            if face=='sport3':lay(aa(box(X-.2*(Y-.3),Y,hw*.72,.283,hw*.20,.0065,.005))*fr,.02,.3,h=.012);dl_=box(X,Y,hw*.72,.392,hw*.17,.0085,.007);lay(aa(dl_-.006)*fr,.02,.2);lay(aa(dl_)*fr,.9,.15,q=1)
            else:lay(aa(box(X-.7*(Y-.29),Y,hw*.735,.30,hw*.15,.006,.004))*fr,.02,.3,h=.01)
            ridge(.41,.008);lipy(.178)
        elif face in('gt','gtm'):
            cy,hh,wd=(.375,.125,.50) if face=='gt' else (.275,.075,.60)
            gb=box(X*(1-.9*(Y-cy)),Y,0,cy,hw*wd,hh,.055);lay(aa(gb-.022)*fr,.32 if face=='gt' else .02,.16,h=.006*aa(gb-.02));mouth(gb);slat(gb,.030,.05)
            d_=box(X-.35*(Y-.32),Y,hw*.83,.325,hw*.075,.105,.03);mouth(d_)
            if face=='gtm':blade(.42,.010,.25,.20,.35);ridge(.40,.009)
            lipy(.190)
        elif face in('blade','hyper'):
            up=.375+.05*np.clip(X/hw,0,1)**2 if face=='blade' else .395-.10*np.clip(X/hw,0,1)
            fd=smax(smax(Y-up,.150-Y,.03),X-hw*.965,.05);mouth(fd);slat(fd,.05,.022)
            blade(.44,.016,-.55,.10,.46);blade(.70,.012,.75,.10,.46)
            if face=='hyper':hx_=np.maximum(np.maximum(np.abs(Y-(by-.21))-.105,np.abs(X)-.20),np.abs(X)*.75+np.abs(Y-(by-.21))*.62-.165);lay(aa(hx_-.016)*fr,.45,.14,h=.008*aa(hx_-.016));mouth(hx_);slat(hx_,.02,.06)
            else:ridge(.47,.010)
            lipy(.158)
        else:
            m0=box(X,Y,0,.225,hw*.66,.040,.03);mouth(m0);d_=box(X+.35*(Y-.40),Y,hw*.90,.40,hw*.035,.135,.02);mouth(d_);lay(aa(box(X,Y,0,by-.045,hw*.62,.0055,.004))*fr,.9,.15,q=.9);ridge(.36,.010);lipy(.172)
        lay(aa(Y-.135)*fr,.014,.5);bd=np.abs(X)/.021+np.abs(Y-(by-.085))/.026-1;lay(aa(bd*.02)*fr,.75,.15,h=.003*aa(bd*.02))
        # Tail: lamps, plate recess, valance, outlets and corner vents.
        rm=F(rear);yl=yt-.135;ts=t['tail'];wrap=F(Z<-L*.5+.42)*F((nz<.25))
        if ts=='bar':
            c=yl+.018*(X/hw)**2;hh=.013+.014*S(.55,.95,X/hw);sr=np.abs(Y-c)-hh-.024;sr=smax(sr,-(Z+L*.5-.36)*-1,.05) if False else np.maximum(sr,(Z+L*.5-.34));lay(aa(sr)*wrap,.008,.08,h=inset(sr,.005));co=np.maximum(np.abs(Y-c)-hh,(Z+L*.5-.31));lay(aa(co)*wrap,.12,.12,e=1);se=np.maximum(np.abs(Y-c+hh+.010)-.0035,(Z+L*.5-.30));lay(aa(se)*wrap*S(.5,.6,X/hw),.1,.2,e=.35)
        else:
            pn=np.maximum(box(X,Y,hw*.67,yl,hw*(.27 if ts!='blocks' else .22),.066 if ts!='claw' else .072,.05 if ts!='blocks' else .02),0*X-9);
            if ts in('quad','rings'):
                for i,cx_ in enumerate((.565,.795)):
                    rad=.066 if i else .058;c=np.hypot(X-hw*cx_,Y-yl);gap(c-rad-.010,rm);lay(aa(c-rad-.008)*rm,.010,.12,h=inset(c-rad-.008,.008));lay(aa(np.abs(c-rad+.013)-.0095)*rm,.12,.15,e=1);lay(aa(c-rad*.42)*rm,.10,.15,e=.45 if ts=='quad' else 0.12)
            else:
                gap(pn-.004,wrap*rm);lay(aa(pn)*rm,.010,.07,h=inset(pn,.006))
                if ts=='loop':lay(aa(np.abs(pn+.017)-.0068)*rm,.12,.15,e=1);lay(aa(box(X,Y,hw*.67,yl,hw*.14,.005,.004))*rm,.1,.2,e=.7)
                if ts=='blocks':
                    for i in range(3):lay(aa(box(X,Y,hw*(.535+.135*i),yl,hw*.052,.046,.01))*rm,.12,.2,e=[.9,.35,.9][i])
                if ts=='claw':
                    for i in range(3):a_=X-hw*(.50+.155*i)-(Y-yl)*.75;lay(aa(np.maximum(np.abs(a_)-.0115,np.abs(Y-yl)-.050))*rm,.12,.15,e=1)
        yp=max(.47,(yl+.30)/2+.01);s.plate=yp;rc=box(X,Y,0,yp,.285,.078,.03);lay(aa(rc)*rm*.0,.02);A['h']+=inset(rc,.010,.02)*rm
        if s.k.get('mesh'):
            up=yl-.095;md=smax(smax(Y-up,.30-Y,.03),X-hw*(.90-.25*np.clip((up-Y)/.3,0,1)),.05);lay(aa(md-.008)*rm,.012,.35);lay(aa(md)*rm,.005,.8,h=inset(md,.024,.02));A['l']+=.03*S(.72,1,np.maximum(np.sin((X+Y*.577)*2*np.pi/.034),np.maximum(np.sin((X-Y*.577)*2*np.pi/.034),np.sin(Y*1.155*2*np.pi/.034))))*aa(md+.014)*rm
        else:A['h']+=.012*S(-.03,0,Y-(ty-.045))*S(.010,0,Y-(ty-.045))*rm
        va=Y-(.375+.035*np.cos(np.clip(X/hw,0,1)*np.pi)+.03*S(.7,.95,X/hw));lay(aa(va)*F((nz<-.05)&(Z<-L*.5+.5)),.016,.5,h=inset(va,.006))
        vs=box(X-.25*(Y-.45),Y,hw*(.865 if not s.k.get('mesh') else 9),.455,hw*.045,.075,.02);lay(aa(vs)*rm,.008,.6,h=inset(vs,.014));lay(aa(box(X,Y,hw*.60,.385,.10,.0085,.008))*rm,.09,.2,e=.12)
        s.pipe=[(hw*p_,.262) for p_ in t['pipes']]
        for a_,c_ in s.pipe:lay(aa(box(X,Y,a_,c_,.075 if a_>.01 or 1 else .08,.050,.045))*rm,.006,.7,h=-.006)
        for i in range(4):A['h']+=.012*S(.012,.0,np.abs(X-hw*(.10+.17*i))-.004)*aa(Y-.245)*rm
        # Flank features.
        if t.get('sidein'):
            c0=s.zr+s.Ra+.17;sd=np.hypot(np.maximum(np.abs(Y-.60-(Z-c0)*-.25)-.115+.35*np.abs(Z-c0+.05),0),np.maximum(np.abs(Z-c0)-.12,0))-.02;lay(aa(sd-.01)*F(side),.012,.3);lay(aa(sd)*F(side),.004,.8,h=inset(sd,.03,.03))
        if t.get('fendervent'):
            for i in range(3):sd=box(Z+.25*(Y-.55),Y,s.zf-s.Ra-.10-.055*i,.60,.014,.075-.012*i,.012);lay(aa(sd)*F(side),.006,.7,h=inset(sd,.012))
        # Height field to a tangent-space normal map, in metres.
        gu=np.linalg.norm(du,axis=-1)+1e-6;gv=np.linalg.norm(dv,axis=-1)+1e-6;h=A['h'];hu=np.clip(np.gradient(h,axis=1)/np.maximum(gu,.0012),-1.4,1.4);hv=np.clip(np.gradient(h,axis=0)/np.maximum(gv,.0012),-1.4,1.4);k=1/np.sqrt(1+hu*hu+hv*hv)
        im=lambda *c:Image.fromarray(np.uint8(np.clip(np.stack(c,-1),0,1)*255+.5)[::-1]);return im(A['p'],np.sqrt(np.clip(A['l'],0,1)),A['r']),im(A['e'],A['q'],A['two']),im(-hu*k*.5+.5,-hv*k*.5+.5,k*.5+.5)
    def surface_z(s,x,y,rear=True):
        d=np.linspace(.86,1,260) if rear else np.linspace(0,.14,260);P=s.eval(d,np.linspace(0,1,160));q=np.hypot(P[...,0]-x,P[...,1]-y);i=np.unravel_index(np.argmin(q),q.shape);return float(P[i][2])
if __name__=='__main__':
    import json,sys,os
    D=json.load(open(sys.argv[1]));out=sys.argv[2];os.makedirs(out,exist_ok=True)
    for c in D['cars']:
        if c['id'] in TRIM and (len(sys.argv)<4 or c['id'] in sys.argv[3].split(',')):
            b=Body(c,D['styles'][c['style']])
            for n,m in zip('abn',b.maps()):m.save(f"{out}/car-{c['id']}-{n}.webp",lossless=True,quality=70,method=5)
            print(c['id'],[os.path.getsize(f"{out}/car-{c['id']}-{n}.webp")//1024 for n in 'abn'],'arc',round(b.arc,2))

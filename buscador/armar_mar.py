"""Agrega el mar a los cuadros finos de la costa. OSM dibuja la costa con el agua a la derecha: se corta en cada cuadro y se cierra por el borde.
Se corre despues de armar_calles.py. Uso: armar_mar.py <costa.pkl> <web>"""
import sys,pickle,json,math,os,re,time
import numpy as np
fc,web=sys.argv[1:3];t0=time.time();W=pickle.load(open(fc,'rb'));T=4;K=1000;M=.01
merc=lambda a:np.degrees(np.arcsinh(np.tan(np.radians(a))));B0,B1=merc(-55.2),merc(-21.7)
lam=lambda x,y:np.c_[(x/1e7+73.7)/20.2*1500,(B1-merc(y/1e7))/(B1-B0)*3285]
ini={g[0][0]:i for i,g in enumerate(W)};fin={g[-1][0] for g in W};us=set();L=[]
for ar in(True,False): # primero las puntas sueltas, despues los anillos
    for i,g in enumerate(W):
        if i in us or(ar and g[0][0] in fin):continue
        o=[];j=i
        while j is not None and j not in us:us.add(j);o+=W[j][1 if o else 0:];j=ini.get(W[j][-1][0])
        a=np.array(o,np.int64);L.append((o[0][0]==o[-1][0],lam(a[:,1].astype(float),a[:,2].astype(float))))
print('lineas',len(L),'cerradas',sum(c for c,_ in L))
A=np.concatenate([g[:-1] for _,g in L]);B=np.concatenate([g[1:] for _,g in L]);dq=np.repeat(np.arange(len(L)),[len(g)-1 for _,g in L])
def area(d):
    s=0
    for g in d['a']+d['v']:
        x=y=0;p=[]
        for k in range(0,len(g[0]),2):x+=g[0][k];y+=g[0][k+1];p.append((x,y))
        s+=abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(p,p[1:]+p[:1])))/2
    return s
f=web+'/cuadros.js';t=open(f,encoding='utf-8').read();fi=re.search(r"t:'([^']*)'",t)[1].split();hay=set();solos=set()
for q in fi:
    i,j=map(int,q.split('-'));d=json.load(open(f'{web}/t/{q}.json',encoding='utf-8'))
    if any(d['c']) or d['a'] or d['v']:
        if not any(d['c']) and area(d)<2.4e6: # un charco o una plaza sueltos lejos de las calles no valen un archivo
            os.remove(f'{web}/t/{q}.json');continue
        hay.add((i,j)) # los que solo tienen mar se rehacen
        if not any(d['c']):solos.add((i,j))
lo=np.minimum(A,B);hi=np.maximum(A,B)
con={};celdas=set()
for (i0,j0),(i1,j1) in zip((lo//T).astype(int),(hi//T).astype(int)):
    for i in range(i0,i1+1):
        for j in range(j0,j1+1):celdas.add((i,j))
costa=hay&celdas;extra={(i+a,j+b) for i,j in costa for a in(-2,-1,0,1,2) for b in(-1,0,1)}-hay
def clip(a,b,x0,y0,x1,y1):
    d=b-a;u,v=0.,1.
    for p,q in((-d[0],a[0]-x0),(d[0],x1-a[0]),(-d[1],a[1]-y0),(d[1],y1-a[1])):
        if p==0:
            if q<0:return None
        else:
            r=q/p
            if p<0:u=max(u,r)
            else:v=min(v,r)
    return (u,v) if u<v else None
def borde(p,x0,y0,x1,y1): # recorrido horario del marco, de 0 a 4
    w,h=x1-x0,y1-y0;e=1e-7
    if abs(p[1]-y0)<e:return (p[0]-x0)/w
    if abs(p[0]-x1)<e:return 1+(p[1]-y0)/h
    if abs(p[1]-y1)<e:return 2+(x1-p[0])/w
    return 3+(y1-p[1])/h
def mar(i,j):
    x0,y0,x1,y1=i*T-M,j*T-M,i*T+T+M,j*T+T+M;s=np.flatnonzero((hi[:,0]>=x0)&(lo[:,0]<=x1)&(hi[:,1]>=y0)&(lo[:,1]<=y1));P=[];act=None;ult=None
    for k in s:
        c=clip(A[k],B[k],x0,y0,x1,y1)
        if not c:act=None;continue
        a=A[k]+(B[k]-A[k])*c[0];b=A[k]+(B[k]-A[k])*c[1]
        if act is not None and ult==k-1 and dq[k]==dq[k-1] and c[0]==0:act.append(b)
        else:act=[a,b];P.append((act,dq[k]))
        ult=k if c[1]==1 else None
        if ult is None:act=None
    marco=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
    if not P: # sin costa a la vista: decide el tramo mas cercano
        m=np.array([(x0+x1)/2,(y0+y1)/2]);d=B-A;u=np.clip(((m-A)*d).sum(1)/np.maximum((d**2).sum(1),1e-12),0,1);r=A+d*u[:,None]-m;k=int((r**2).sum(1).argmin());c=d[k][0]*(m-A[k])[1]-d[k][1]*(m-A[k])[0];return [marco] if c>0 else []
    # un anillo que empieza adentro queda partido en dos: se vuelve a pegar
    Q=[p for p,_ in P];dentro=lambda p:x0+1e-7<p[0]<x1-1e-7 and y0+1e-7<p[1]<y1-1e-7
    for a in list(Q):
        if dentro(a[0]):
            for b in Q:
                if b is not a and np.hypot(*(b[-1]-a[0]))<1e-9:b+=a[1:];Q=[z for z in Q if z is not a];break
    isla=[p for p in Q if np.hypot(*(p[0]-p[-1]))<1e-9];ab=[p for p in Q if not np.hypot(*(p[0]-p[-1]))<1e-9]
    if any(dentro(p[0]) or dentro(p[-1]) for p in ab):return None # costa cortada en los datos
    out=[]
    if ab:
        E=[borde(p[0],x0,y0,x1,y1) for p in ab];S=[borde(p[-1],x0,y0,x1,y1) for p in ab];libre=set(range(len(ab)))
        while libre:
            z=k=min(libre);r=[]
            while True:
                libre.discard(k);r+=[tuple(p) for p in ab[k]];s0=S[k];n=min(range(len(ab)),key=lambda q:(E[q]-s0)%4);d=(E[n]-s0)%4;c=math.floor(s0)+1
                while c-s0<d:r.append(marco[c%4]);c+=1
                k=n
                if k==z or k not in libre:break
            out.append(r)
    else:
        a=isla[0];ar=sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(a,a[1:]));out=[marco] if ar<0 else [] # isla (antihoraria en el terreno) rodeada de mar
    return out+[[tuple(p) for p in a] for a in isla]
def simple(g,e):
    g=np.array(g)
    if len(g)<4:return g
    k=np.zeros(len(g),bool);k[0]=k[-1]=True;st=[(0,len(g)-1)]
    while st:
        a,b=st.pop()
        if b-a<2:continue
        p,q=g[a],g[b];d=q-p;l=math.hypot(*d);v=g[a+1:b]-p;h=np.abs(v[:,0]*d[1]-v[:,1]*d[0])/l if l>1e-9 else np.hypot(v[:,0],v[:,1]);m=int(h.argmax())
        if h[m]>e:m+=a+1;k[m]=True;st+=[(a,m),(m,b)]
    return g[k]
def cod(g,i,j):
    r=np.round((np.array(g)-[i*T,j*T])*K).astype(int);o=[int(r[0,0]),int(r[0,1])]
    for a,b in zip(r[:-1].tolist(),r[1:].tolist()):
        if a!=b:o+=[b[0]-a[0],b[1]-a[1]]
    return o
n=mal=nu=0;sal=[f'{i}-{j}' for i,j in hay]
cerca={(i+a,j+b) for i,j in costa for a in(-2,-1,0,1,2) for b in(-1,0,1)}
for i,j in sorted(costa|extra|(solos&cerca)):
    p=mar(i,j);g=f'{web}/t/{i}-{j}.json'
    if p is None:mal+=1;p=[]
    m=[[cod(simple(r,.0009),i,j) for r in p]] if p else []
    if (i,j) in hay:d=json.load(open(g,encoding='utf-8'));d['m']=m;n+=1
    else:d={'c':[[],[],[]],'n':[],'a':[],'v':[],'m':m};nu+=1;sal.append(f'{i}-{j}')
    json.dump(d,open(g,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
t=re.sub(r"t:'[^']*'","t:'"+' '.join(sorted(sal))+"'",t);open(f,'w').write(t)
print('cuadros de costa',n,'agregados',nu,'costa cortada',mal,f'{time.time()-t0:.0f}s')

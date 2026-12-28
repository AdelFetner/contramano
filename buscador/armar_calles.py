"""Corta las calles, el agua y las plazas en cuadros para dibujar cada ciudad de cerca.
t/<i>-<j>.json: cuadros de 4 unidades (5 km) donde hay algun hallazgo; g/<i>-<j>.json: cuadros de 32 con las calles principales.
Uso: armar_calles.py <vias.pkl> <agua.pkl> <puntos.js> <web>"""
import sys,pickle,json,math,time,os,shutil,collections
import numpy as np
fv,fa,fp,web=sys.argv[1:5];t0=time.time();dice=lambda *a:print(f'{time.time()-t0:4.0f}s',*a,flush=True)
V,_,XY=pickle.load(open(fv,'rb'));Q=400;P=json.JSONDecoder().raw_decode(open(fp,encoding='utf-8').read()[len('window.PUNTOS='):])[0]
merc=lambda a:np.degrees(np.arcsinh(np.tan(np.radians(a))));L0,L1=-73.7,-53.5;B0,B1=merc(-55.2),merc(-21.7);K=1000
def lam(x,y):return (x/1e7-L0)/(L1-L0)*1500,(B1-merc(y/1e7))/(B1-B0)*3285
X,Y=lam(XY[:,0].astype(float),XY[:,1].astype(float));la=np.array([v[1] for v in V]);ini=np.r_[0,np.cumsum(la)];deq=np.repeat(np.arange(len(V)),la)
T=4;quiero=set()
for f in P:
    for c in f[4:]:
        a=np.array(c,np.int64).reshape(-1,2).cumsum(0)/Q
        for x,y in a:
            for dx in(-.9,.9):
                for dy in(-.6,.6):quiero.add((int((x+dx)//T),int((y+dy)//T)))
dice('cuadros finos',len(quiero))
G={'trunk':0,'motorway':0,'primary':0,'secondary':1,'tertiary':1,'trunk_link':0,'motorway_link':0,'primary_link':0,'secondary_link':1,'tertiary_link':1,'residential':2,'unclassified':2,'living_street':2,'road':2}
cl=np.array([G.get(v[2]['highway'],9) for v in V]);aut=np.array([v[2]['highway'].startswith(('motorway','trunk')) for v in V])
s=np.flatnonzero((deq[:-1]==deq[1:])&(cl[deq[:-1]]<9));mx=(X[s]+X[s+1])/2;my=(Y[s]+Y[s+1])/2
def simple(g,e): # Douglas-Peucker chico
    if len(g)<3:return g
    k=np.zeros(len(g),bool);k[0]=k[-1]=True;st=[(0,len(g)-1)]
    while st:
        a,b=st.pop()
        if b-a<2:continue
        p,q=g[a],g[b];d=q-p;l=math.hypot(*d);v=g[a+1:b]-p;h=np.abs(v[:,0]*d[1]-v[:,1]*d[0])/l if l>1e-12 else np.hypot(v[:,0],v[:,1]);i=int(h.argmax())
        if h[i]>e:i+=a+1;k[i]=True;st+=[(a,i),(i,b)]
    return g[k]
def cod(g,ox,oy,k):
    r=np.round((g-[ox,oy])*k).astype(int);o=[int(r[0,0]),int(r[0,1])]
    for a,b in zip(r[:-1].tolist(),r[1:].tolist()):
        if a!=b:o+=[b[0]-a[0],b[1]-a[1]]
    return o
def cortar(T,sel,k,eps,nombres):
    ti=(mx[sel]//T).astype(int);tj=(my[sel]//T).astype(int);c=ti*100000+tj;ss=s[sel];w=deq[ss]
    corte=np.r_[True,(ss[1:]!=ss[:-1]+1)|(w[1:]!=w[:-1])|(c[1:]!=c[:-1])];ab=np.flatnonzero(corte);fi=np.r_[ab[1:],len(ss)];out=collections.defaultdict(lambda:{'c':[[],[],[]],'n':collections.defaultdict(list)})
    for a,b in zip(ab,fi):
        i,j=int(ti[a]),int(tj[a]);g=np.c_[X[ss[a]:ss[b-1]+2],Y[ss[a]:ss[b-1]+2]];o=out[i,j];q=cod(simple(g,eps),i*T,j*T,k)
        if len(q)>2:o['c'][cl[w[a]]].append(q)
        if nombres:
            n=V[w[a]][2].get('name','').split(' - ')[-1].strip()
            if n:
                l=np.hypot(*(g[1:]-g[:-1]).T).sum();m=len(g)//2;p,z=(g[m-1],g[m]) if len(g)>1 else (g[0],g[0]);o['n'][n].append((l,[round(((p[0]+z[0])/2-i*T)*k),round(((p[1]+z[1])/2-j*T)*k),round(math.degrees(math.atan2(z[1]-p[1],z[0]-p[0])))],int(cl[w[a]])))
    return out
c4=(mx//4).astype(int)*100000+(my//4).astype(int);ok=np.isin(c4,np.array([a*100000+b for a,b in quiero]));dice('tramos',ok.sum())
fin=cortar(4,np.flatnonzero(ok),K,.0009,True);dice('cuadros con calles',len(fin))
# agua y verde
def recorta(r,x0,y0,x1,y1): # Sutherland-Hodgman
    for eje,lim,sg in((0,x0,1),(0,x1,-1),(1,y0,1),(1,y1,-1)):
        o=[];n=len(r)
        for i in range(n):
            a,b=r[i-1],r[i];da,db=(a[eje]-lim)*sg,(b[eje]-lim)*sg
            if (da>=0)!=(db>=0):t=da/(da-db);o.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
            if db>=0:o.append(b)
        r=o
        if len(r)<3:return None
    return r
A=pickle.load(open(fa,'rb'));dice('agua',len(A));ag=collections.defaultdict(lambda:{'a':[],'v':[]});claves={(i+a,j+b) for i,j in fin for a in(-2,-1,0,1,2) for b in(-1,0,1)};GR={((i+a)//8)*100000+((j+b)//8) for i,j in fin for a in(-4,0,4) for b in(-4,0,4)};AG=collections.defaultdict(list)
for kd,rs in A:
    o=np.asarray(rs[0],float).reshape(-1,2)
    if len(o)<4:continue
    x,y=lam(o[:,0],o[:,1]);x0,x1,y0,y1=x.min(),x.max(),y.min(),y.max()
    if (x1-x0)*(y1-y0)<(.0006 if kd=='v' else .0002):continue
    if kd=='a' and (x1-x0)*(y1-y0)>.03: # rios y lagunas grandes, tambien en el cuadro grueso
        for i in range(int(x0//32),int(x1//32)+1):
            for j in range(int(y0//32),int(y1//32)+1):
                if i*100000+j in GR:
                    g=[recorta(list(map(tuple,simple(np.c_[lam(*np.asarray(r,float).reshape(-1,2).T)],.02))),i*32-.1,j*32-.1,i*32+32.1,j*32+32.1) for r in rs if len(r)>7];g=[cod(np.array(r),i*32,j*32,60) for r in g if r]
                    if g:AG[i,j].append(g)
    cs=[(i,j) for i in range(int(x0//4),int(x1//4)+1) for j in range(int(y0//4),int(y1//4)+1) if (i,j) in claves] if (x1-x0)*(y1-y0)<40000 else []
    if not cs:continue
    an=[simple(np.c_[x,y],.0012)]
    for r in rs[1:]:
        r=np.asarray(r,float).reshape(-1,2)
        if len(r)<4:continue
        u,v=lam(r[:,0],r[:,1])
        if (u.max()-u.min())*(v.max()-v.min())>.0006:an.append(simple(np.c_[u,v],.0012))
    for i,j in cs:
        q=[recorta(list(map(tuple,r)),i*4-.02,j*4-.02,i*4+4.02,j*4+4.02) for r in an];q=[cod(np.array(r),i*4,j*4,K) for r in q if r]
        if q:ag[i,j][kd].append(q)
dice('agua cortada',len(ag))
for d in 'tg':shutil.rmtree(f'{web}/{d}',ignore_errors=True);os.makedirs(f'{web}/{d}')
tot=0
def escribir(d,T,out,nom):
    global tot;ids=[]
    for (i,j),o in out.items():
        n=[]
        for q,v in o['n'].items(): # un cartel cada kilometro, mas o menos
            pu=[]
            for l,p,c in sorted(v,key=lambda z:-z[0]):
                if l>.035 and all(math.hypot(p[0]-r[0],p[1]-r[1])>800 for r in pu):pu.append(p);n.append([q,*p,c])
        w=ag.get((i,j)) if d=='t' else None;f=f'{web}/{d}/{i}-{j}.json';json.dump({'c':o['c'],'n':n,'a':w['a'] if w else AG.get((i,j),[]) if d=='g' else [],'v':w['v'] if w else []},open(f,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'));tot+=os.path.getsize(f);ids.append(f'{i}-{j}')
    return ids
for q in list(ag):
    if q not in fin:fin[q]={'c':[[],[],[]],'n':{}}
idt=escribir('t',4,fin,1);dice('finos',len(idt),tot//1048576,'MB')
g32=(mx//32).astype(int)*100000+(my//32).astype(int);q32=np.array(sorted(GR));gr=cortar(32,np.flatnonzero(np.isin(g32,q32)&(cl[deq[s]]<2)),60,.012,False)
for q in list(AG):
    if q not in gr:gr[q]={'c':[[],[],[]],'n':{}}
idg=escribir('g',32,gr,0);dice('gruesos',len(idg),tot//1048576,'MB')
open(web+'/cuadros.js','w').write(f"window.CUADROS={{t:'{' '.join(idt)}',g:'{' '.join(idg)}'}};\n")
z=sorted((os.path.getsize(f'{web}/{d}/{f}')//1024,d+f) for d in 'tg' for f in os.listdir(f'{web}/{d}'));print('mas pesados',z[-6:])

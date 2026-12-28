"""Cuadras urbanas sin ningun lugar para cruzar entre una punta y la otra.
El peaton solo puede pisar la calzada en las esquinas, por la senda peatonal (Ley 24.449, art. 38 a). Desde la mitad de una cuadra de L metros,
cruzar enfrente obliga a caminar L metros. Corta la cuadra cualquier cosa que toque la calle en el mapa: calle, pasaje, entrada de autos, senda,
vereda, ciclovia, semaforo o cruce marcado. Uso: peaton.py <vias.pkl> <lugares.pkl> <veredas.npy> <salida.pkl>"""
import sys,pickle,time,collections,re
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
fv,fl,fp,sal=sys.argv[1:5];t0=time.time();V,REF,XY=pickle.load(open(fv,'rb'));P,_=pickle.load(open(fl,'rb'));PIE=np.load(fp)
dice=lambda *a:print(f'{time.time()-t0:4.0f}s',*a,flush=True)
CL={'primary','secondary','tertiary','unclassified','residential','living_street'};LIB={'','yes','permissive','designated','public'}
ac=lambda t:next((t[k] for k in('motorcar','motor_vehicle','vehicle','access') if k in t),'')
nw=len(V);la=np.array([v[1] for v in V]);ini=np.r_[0,np.cumsum(la)];deq=np.repeat(np.arange(nw),la);LA=XY[:,1]/1e7;LO=XY[:,0]/1e7
pub=np.array([v[2]['highway'] in CL and ac(v[2]) in LIB and not v[2].get('bridge') and not v[2].get('tunnel') and v[2].get('junction') not in('roundabout','circular') for v in V])
X=np.c_[(LO+64)*111320*np.cos(np.radians(LA)),LA*110900]
prim=np.zeros(len(REF),bool);prim[ini[:-1]]=True;ult=np.zeros(len(REF),bool);ult[ini[1:]-1]=True
u,inv=np.unique(REF,return_inverse=True);br=np.bincount(inv,2-prim.astype(int)-ult.astype(int)).astype(int);noPub=np.bincount(inv,~pub[deq])>0
cru=np.array([i for i,_,_,t in P if t.get('highway') in('crossing','traffic_signals','stop','give_way') or t.get('railway') in('level_crossing','tram_level_crossing')],np.int64)
corta=((br!=2)|noPub|np.isin(u,cru)|np.isin(u,PIE));dice('puntos',len(u),'cortan',corta.sum())
# pedazos entre cortes dentro de cada via
k=np.flatnonzero(pub[deq]);cz=corta[inv[k]]|prim[k]|ult[k];b=k[cz];d=np.r_[0,np.cumsum(np.hypot(*(X[1:]-X[:-1]).T))]
s=np.flatnonzero((deq[b[:-1]]==deq[b[1:]]));A=b[s];B=b[s+1];L=d[B]-d[A];dice('pedazos',len(A))
# une pedazos de vias distintas que siguen derecho
nA,nB=inv[A],inv[B];n0=np.r_[nA,nB];q0=np.r_[np.arange(len(A)),np.arange(len(A))];m=~corta[n0];n0,q0=n0[m],q0[m];o=np.argsort(n0,kind='stable');n0,q0=n0[o],q0[o];e=np.flatnonzero(n0[:-1]==n0[1:])
_,comp=connected_components(coo_matrix((np.ones(len(e)),(q0[e],q0[e+1])),shape=(len(A),len(A))),directed=False);tot=np.bincount(comp,L);gr=tot>=300;sel=np.flatnonzero(gr[comp]);g=collections.defaultdict(list)
for i in sel:g[comp[i]].append(i)
fin_ok=(br>=3)|np.isin(u,cru)|np.isin(u,PIE)
dice('cuadras de 300 m o mas',len(g));res=np.array([v[2]['highway'] in('residential','living_street') for v in V])&pub
eq=np.unique(inv[k][(br[inv[k]]>=3)&res[deq[k]]]);pos=np.zeros((len(u),2));pos[inv]=X;T=cKDTree(pos[eq]);out=[]
for q in g.values():
    l=L[q].sum()
    if l<300:continue
    fin=[n for n,c in collections.Counter([*inv[A[q]],*inv[B[q]]]).items() if c==1]
    if len(fin)!=2 or not all(fin_ok[n] for n in fin):continue # una punta es un fondo cerrado
    # recorrido ordenado
    ad=collections.defaultdict(list)
    for i in q:ad[inv[A[i]]].append((i,1));ad[inv[B[i]]].append((i,-1))
    n=fin[0];us=set();C=[]
    while True:
        s=next(((i,o) for i,o in ad[n] if i not in us),None)
        if not s:break
        i,o=s;us.add(i);r=range(A[i],B[i]+1);C+=list(r if o==1 else r[::-1]);n=inv[B[i]] if o==1 else inv[A[i]]
    G=X[C];ds=np.r_[0,np.cumsum(np.hypot(*(G[1:]-G[:-1]).T))];tot=ds[-1]
    en=lambda t:np.array([np.interp(t*tot,ds,G[:,0]),np.interp(t*tot,ds,G[:,1])])
    la2=[]
    for t in(.25,.5,.75): # esquinas de barrio a cada lado
        m=en(t);dr=en(min(1,t+.05))-en(max(0,t-.05));dr/=np.hypot(*dr)+1e-9;v=T.data[T.query_ball_point(m,300)]-m;c=dr[0]*v[:,1]-dr[1]*v[:,0];la2.append((int((c>25).sum()),int((c<-25).sum())))
    ws=[int(deq[A[i]]) for i in q];nom=collections.Counter()
    for i in q:nom[V[deq[A[i]]][2].get('name','')]+=L[i]
    j=C[int(np.searchsorted(ds,tot/2))];cu=np.hypot(*(G[-1]-G[0]))/tot
    out.append(dict(l=float(tot),n=nom.most_common(1)[0][0],la=float(LA[j]),lo=float(LO[j]),lados=la2,hw=V[ws[0]][2]['highway'],ways=[V[w][0] for w in dict.fromkeys(ws)],recta=float(cu),geo=[(int(XY[i,1]),int(XY[i,0])) for i in C],puntas=[int(u[x]) for x in fin]))
pickle.dump(out,open(sal,'wb'),5);dice('largas',len(out))
for mi in(1,2,4,6,8):
    z=[x for x in out if x['n'] and min(min(a) for a in x['lados'])>=mi];z.sort(key=lambda x:-x['l']);print(mi,len(z),[ (round(x['l']),x['n'][:18],round(x['la'],3),round(x['lo'],3)) for x in z[:6]])

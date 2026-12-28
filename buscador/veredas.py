"""Elige las cuadras sin cruce y las escuelas con la parada en la puerta, y les pone municipio (API oficial Georef).
cuadras: de barrio a los dos lados, sin rutas ni autopistas, y sin ninguna calle que en el plano las cruce o termine al lado sin estar unida
         (ese era el error de Comuna 10: una esquina que el mapa se olvido de unir).
paradas: la ley prohibe hasta la detencion voluntaria en los diez metros anteriores y posteriores a la parada (art. 49 b 3). Quedan las escuelas
         cuyo punto oficial, llevado a su calle, cae a diez metros o menos de una parada de esa misma calle.
Uso: veredas.py <vias.pkl> <lugares.pkl> <peaton.pkl> <hallazgos.pkl> <salida.pkl>"""
import sys,pickle,re,json,time,collections,urllib.request,concurrent.futures as cf
import numpy as np
from scipy.spatial import cKDTree
fv,fl,fp,fh,sal=sys.argv[1:6];t0=time.time();V,REF,XY=pickle.load(open(fv,'rb'));P,L=pickle.load(open(fl,'rb'));D=pickle.load(open(fp,'rb'));H=pickle.load(open(fh,'rb'))
dice=lambda *a:print(f'{time.time()-t0:4.0f}s',*a,flush=True)
LA=XY[:,1]/1e7;LO=XY[:,0]/1e7;X=np.c_[(LO+64)*111320*np.cos(np.radians(LA)),LA*110900];nw=len(V);la=np.array([v[1] for v in V]);ini=np.r_[0,np.cumsum(la)];deq=np.repeat(np.arange(nw),la)
mala=re.compile(r'(?i)\bruta|autopista|autov|colec|circunval|camino|acceso|\brn\b|\brp\b|costanera|rivera|ribera|bypass|servicio|ferrocarril|\bvias?\b|terrapl|arroyo|canal|z[aá]njon')
Z=[x for x in D if x['n'] and not mala.search(x['n']) and min(min(a) for a in x['lados'])>=4 and x['l']>=300 and x['recta']>=.93 and x['hw'] not in('primary','trunk')]
# segmentos de calle largos o cortos: se buscan por punto medio, con radio segun el largo
celda=lambda la,lo:(np.floor(np.asarray(la)*100).astype(np.int64)<<20)+np.floor(np.asarray(lo)*100).astype(np.int64)
c0=np.unique(np.concatenate([celda([a/1e7 for a,_ in x['geo']],[b/1e7 for _,b in x['geo']]) for x in Z]));c0=np.unique(np.concatenate([c0+a*(1<<20)+b for a in(-1,0,1) for b in(-1,0,1)]))
cerca=np.isin(celda(LA,LO),c0);kp=np.flatnonzero(cerca);s=np.flatnonzero((deq[:-1]==deq[1:])&(cerca[:-1]|cerca[1:]));largo=np.hypot(*(X[s+1]-X[s]).T);KP=cKDTree(X[kp]);dice('candidatas',len(Z),'tramos cerca',len(s))
T=cKDTree((X[s]+X[s+1])/2);grandes=np.flatnonzero(largo>240);print(len(grandes),flush=True)
def cruza(a,b,c,d):
    o=lambda p,q,r:(q[0]-p[0])*(r[:,1]-p[1])-(q[1]-p[1])*(r[:,0]-p[0])
    o1,o2=o(a,b,c),o(a,b,d);u=d-c;o3=u[:,0]*(a[1]-c[:,1])-u[:,1]*(a[0]-c[:,0]);o4=u[:,0]*(b[1]-c[:,1])-u[:,1]*(b[0]-c[:,0]);return (o1*o2<0)&(o3*o4<0)
def limpia(x):
    g=np.array(x['geo'])/1e7;G=np.c_[(g[:,1]+64)*111320*np.cos(np.radians(g[:,0])),g[:,0]*110900];d=np.r_[0,np.cumsum(np.hypot(*(G[1:]-G[:-1]).T))];W=set(x['ways'])
    m=np.linspace(0,d[-1],max(3,int(d[-1]/20)));M=np.c_[np.interp(m,d,G[:,0]),np.interp(m,d,G[:,1])]
    c=np.unique(np.concatenate([np.concatenate(T.query_ball_point(M,135)).astype(int),grandes]));k=s[c];k=k[~np.array([V[deq[q]][0] in W for q in k])]
    for a,b in zip(G,G[1:]):
        if cruza(a,b,X[k],X[k+1]).any():return False
    med=M[(m>18)&(m<d[-1]-18)] # algo que termina o pasa pegado al medio de la cuadra
    p=kp[np.unique(np.concatenate(KP.query_ball_point(med,13)).astype(int))];return all(V[deq[q]][0] in W for q in p)
RES=np.array([v[2]['highway'] in('residential','living_street','tertiary','secondary') for v in V]);kr=kp[RES[deq[kp]]];KR=cKDTree(X[kr])
tren=np.array([((x/1e7+64)*111320*np.cos(np.radians(y/1e7)),y/1e7*110900) for _,g,t in L if t.get('railway') in('rail','light_rail','narrow_gauge','disused','abandoned','tram') for _,x,y in g]);TT=cKDTree(tren)
def poblada(x): # manzanas de los dos lados: otra calle de barrio a menos de 170 m, y ningun tren pegado
    g=np.array(x['geo'])/1e7;G=np.c_[(g[:,1]+64)*111320*np.cos(np.radians(g[:,0])),g[:,0]*110900];d=np.r_[0,np.cumsum(np.hypot(*(G[1:]-G[:-1]).T))];W=set(x['ways']);en=lambda t:np.array([np.interp(t*d[-1],d,G[:,0]),np.interp(t*d[-1],d,G[:,1])])
    for t in(.2,.35,.5,.65,.8):
        m=en(t);dr=en(t+.06)-en(t-.06);dr/=np.hypot(*dr)+1e-9
        if TT.query(m,distance_upper_bound=60)[0]<60:return False
        q=np.array(KR.query_ball_point(m,175),int);q=q[[V[deq[kr[i]]][0] not in W for i in q]] if len(q) else q
        if not len(q):return False
        v=X[kr[q]]-m;c=dr[0]*v[:,1]-dr[1]*v[:,0]
        if not((c>30).any() and (c<-30).any()):return False
    return True
B=[x for x in Z if limpia(x) and poblada(x)];dice('cuadras',len(Z),'limpias',len(B))
# ---- paradas ----
E=H['E'];CL={'primary','secondary','tertiary','unclassified','residential','living_street'}
st=[(y/1e7,x/1e7,t.get('name','')) for _,x,y,t in P if t.get('highway')=='bus_stop' or (t.get('public_transport')=='platform' and t.get('bus')=='yes')]
M=lambda la,lo:np.c_[(np.asarray(lo)+64)*111320*np.cos(np.radians(la)),np.asarray(la)*110900]
S=M([a for a,_,_ in st],[b for _,b,_ in st]);EM=M([e[0] for e in E],[e[1] for e in E]);cer=cKDTree(S).query_ball_point(EM,60);dice('paradas',len(st),'escuelas',len(E),'con parada a 60 m',sum(map(bool,cer)))
wT=H['wT'];dT=H['dT']
def pie(p,w): # proyeccion sobre la via w: metros a lo largo y distancia
    G=X[ini[w]:ini[w+1]];a,b=G[:-1],G[1:];v=b-a;l=np.maximum((v**2).sum(1),1e-9);t=np.clip(((p-a)*v).sum(1)/l,0,1);q=a+v*t[:,None];d=np.hypot(*(q-p).T);i=int(d.argmin());return float(np.hypot(*v[:i].T).sum()+t[i]*np.hypot(*v[i])),float(d[i])
par=[]
for i,c in enumerate(cer):
    if not c or wT[i]<0 or dT[i]>40 or V[wT[i]][2]['highway'] not in CL:continue
    a,_=pie(EM[i],wT[i]);m=None
    for j in c:
        b,d=pie(S[j],wT[i])
        if d<=14 and (m is None or abs(a-b)<m[0]):m=(abs(a-b),j)
    if m and m[0]<=10:par.append(dict(la=st[m[1]][0],lo=st[m[1]][1],n=E[i][2],cue=E[i][3],d=m[0],calle=V[wT[i]][2].get('name','').split(' - ')[-1].strip(),parada=st[m[1]][2]))
dice('escuelas con la parada en la puerta',len(par))
T2=[(x['la'],x['lo']) for x in B+par]
def pedir(i):
    for v in range(4):
        try:
            q=urllib.request.Request('https://apis.datos.gob.ar/georef/api/ubicacion',json.dumps({'ubicaciones':[{'lat':round(a,6),'lon':round(b,6),'aplanar':True} for a,b in T2[i:i+1000]]}).encode(),{'content-type':'application/json','User-Agent':'Mozilla/5.0'})
            return [r['ubicacion'] for r in json.load(urllib.request.urlopen(q,timeout=60))['resultados']]
        except Exception as e:er=e;time.sleep(2)
    raise er
with cf.ThreadPoolExecutor(6) as ex:U=[u for r in ex.map(pedir,range(0,len(T2),1000)) for u in r]
for x,u in zip(B+par,U):x['prov']=u.get('provincia_nombre');x['muni']=u.get('municipio_nombre') or u.get('departamento_nombre')
B=[x for x in B if x['prov']];par=[x for x in par if x['prov'] and x['prov']!='Mendoza' and 'Autónoma' not in x['prov']] # en esas dos rige otra ley de estacionamiento
B=[x for x in B if not(x['n']=='Valdivia' and x['muni']=='San Miguel de Tucumán') and x['l']>=300.2] # la foto muestra un paseo que la cruza al medio
# paradas por municipio: cada una anula 20 metros de cordon
pickle.dump(dict(pea=B,par=par),open(sal,'wb'),5);dice('listo',len(B),len(par),'municipios con cuadra',len({(x['muni'],x['prov']) for x in B}),'con parada',len({(x['muni'],x['prov']) for x in par}))
print(collections.Counter((x['muni']) for x in par).most_common(25))

"""Busca zonas a las que se puede entrar y de las que no se puede salir legalmente.
Uso: buscar.py <calles.pkl> <reglas.pkl> <amplio|estricto> <salida.json>
amplio  : lo unico prohibido es ir a contramano. Se permite girar en U en cualquier esquina y usar calles privadas.
          Una trampa aca es la mas dificil de discutir.
estricto: ademas valen los giros prohibidos señalizados y la vuelta en U solo donde la calle termina."""
import sys,pickle,json,time,collections
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
fc,fr,modo,sal=sys.argv[1:5];t0=time.time()
calles=pickle.load(open(fc,'rb'));rel,_=pickle.load(open(fr,'rb'))
def acceso(t):
    for k in('motorcar','motor_vehicle','vehicle','access'):
        if k in t:return t[k]
    return ''
def sentido(t):
    o=t.get('oneway','')
    if 'oneway:conditional' in t or o in('reversible','alternating'):return 0
    if o in('yes','true','1'):return 1
    if o in('-1','reverse'):return -1
    if o=='no':return 0
    return 1 if t.get('junction') in('roundabout','circular') or t['highway']=='motorway' else 0
calles=[c for c in calles if acceso(c[2])!='no' and len(c[1])>1]
uso=collections.Counter()
for c in calles:
    uso.update(c[1]);uso[c[1][0]]+=1;uso[c[1][-1]]+=1
A=[];B=[];W=[];SEG=[];s=0
for i,(wid,ns,t,_,_) in enumerate(calles):
    d=sentido(t);ini=ns[0]
    for x in ns[1:]:
        if uso[x]>1:
            if d>=0:A.append(ini);B.append(x);W.append(i);SEG.append(s)
            if d<=0:A.append(x);B.append(ini);W.append(i);SEG.append(s)
            s+=1;ini=x
A,B,W,SEG=(np.array(x,dtype=np.int64) for x in(A,B,W,SEG))
ids,inv=np.unique(np.concatenate([A,B]),return_inverse=True);E=len(A);a,b=inv[:E],inv[E:];V=len(ids)
print(f'calles {len(calles)} esquinas {V} carriles {E} {time.time()-t0:.0f}s',flush=True)
def alcanza(G,semilla):
    v=semilla.copy();f=np.flatnonzero(v)
    while len(f):
        k=np.unique(G[f].indices);f=k[~v[k]];v[f]=True
    return v
if modo=='amplio':
    n=V;G=csr_matrix((np.ones(E,np.int8),(a,b)),(V,V))
else:
    o=np.argsort(a,kind='stable');ini=np.searchsorted(a[o],np.arange(V+1));gr=np.diff(ini)
    I=np.repeat(np.arange(E),gr[b]);base=np.repeat(ini[b],gr[b]);off=np.arange(len(I))-np.repeat(np.cumsum(gr[b])-gr[b],gr[b]);J=o[base+off]
    u=SEG[I]==SEG[J]
    otra=np.zeros(E,bool);otra[I[~u]]=True
    ok=~u|~otra[I]
    prohib=set();solo=collections.defaultdict(set)
    wi={c[0]:i for i,c in enumerate(calles)};ni={int(x):i for i,x in enumerate(ids)}
    for _,t,m in rel:
        r=t.get('restriction:motorcar',t.get('restriction',''));ex=t.get('except','')
        via=[x for x in m if x[2]=='via']
        if len(via)!=1 or via[0][0]!='n' or 'motorcar' in ex or via[0][1] not in ni:continue
        for f in(x[1] for x in m if x[2]=='from'):
            for g in(x[1] for x in m if x[2]=='to'):
                if f in wi and g in wi:
                    if r.startswith('no_'):prohib.add((wi[f],ni[via[0][1]],wi[g]))
                    elif r.startswith('only_'):solo[(wi[f],ni[via[0][1]])].add(wi[g])
    vs=np.zeros(V,bool)
    for _,v,_ in prohib:vs[v]=True
    for _,v in solo:vs[v]=True
    for k in np.flatnonzero(vs[b[I]]&ok&~u):
        i,j=I[k],J[k];q=(W[i],b[i]);
        if (W[i],b[i],W[j]) in prohib or(q in solo and W[j] not in solo[q]):ok[k]=False
    n=E;G=csr_matrix((np.ones(int(ok.sum()),np.int8),(I[ok],J[ok])),(E,E))
nc,comp=connected_components(G,directed=True,connection='strong')
tam=np.bincount(comp);pr=comp==tam.argmax()
print(f'componentes {nc} principal {100*pr.mean():.2f}% {time.time()-t0:.0f}s',flush=True)
ida=alcanza(G,pr);vuelta=alcanza(G.T.tocsr(),pr);T=ida&~vuelta
_,deb=connected_components(G[T][:,T],directed=False);idx=np.flatnonzero(T)
if modo=='amplio': dentro=np.flatnonzero(T[a]&T[b]);grupo=dict(zip(idx,deb));lab=[grupo[a[e]] for e in dentro]
else: dentro=idx;lab=deb
gs=collections.defaultdict(list)
for e,l in zip(dentro,lab):gs[l].append(int(e))
solas=set()
if modo=='amplio': # trampas de una sola esquina: ningun tramo tiene las dos puntas adentro, se toman los que llegan
    for e in np.flatnonzero(T[b]&~T[a]):
        l=grupo[b[e]]
        if l not in gs or l in solas:solas.add(l);gs[l].append(int(e))
res=[]
for l,es in gs.items():
    ws=sorted({int(W[e]) for e in es});nd=sorted({int(ids[x]) for e in es for x in((b[e],) if l in solas else(a[e],b[e]))})
    tg=[calles[w][2] for w in ws]
    res.append(dict(carriles=len(es),tramos=len({int(SEG[e]) for e in es}),nombres=sorted({t['name'] for t in tg if 'name' in t}),
      tipos=dict(collections.Counter(t['highway'] for t in tg)),privadas=sum(acceso(t) in('private','customers','permit','delivery') for t in tg),
      ways=[calles[w][0] for w in ws],nodos=nd,una_esquina=l in solas))
res.sort(key=lambda r:(-len(r['nombres']),-r['tramos']))
json.dump(res,open(sal,'w',encoding='utf-8'),ensure_ascii=False)
print(modo,'zonas',len(res),'con 2+ calles con nombre',sum(len(r['nombres'])>1 for r in res),f'{time.time()-t0:.0f}s')

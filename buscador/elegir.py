"""Se queda con los hallazgos firmes, junta los repetidos y les pone municipio (API oficial Georef).
Uso: elegir.py <vias.pkl> <hallazgos.pkl> <municipios.pkl, se crea si falta> <salida.pkl>
velocidad: escuelas urbanas del padron oficial a 40 m o menos del eje de una avenida, que es ademas su calle mas cercana, y pasos a nivel
           que en el mapa figuran sin barrera y sin luces, en avenida o en zona rural. En CABA la ley es otra: solo pasos a nivel en avenida.
izquierda: semaforos donde la calle por la que se llega figura como doble mano y hay una calle a la izquierda.
traba    : cruces en cruz de cuatro calles comunes que figuran las cuatro como doble mano, sin semaforo ni cartel a 60 m."""
import sys,pickle,json,re,time,collections,urllib.request,concurrent.futures as cf
import numpy as np
from scipy.spatial import cKDTree
fv,fh,fm,sal=sys.argv[1:5];t0=time.time();V,_,_=pickle.load(open(fv,'rb'));H=pickle.load(open(fh,'rb'))
nom=lambda w:V[w][2].get('name','').split(' - ')[-1].strip()
M=lambda P:np.c_[(P[:,1]+64)*111320*np.cos(np.radians(P[:,0])),P[:,0]*110900]
def juntar(P,r):
    p=np.arange(len(P))
    def f(x):
        while p[x]!=x:p[x]=p[p[x]];x=p[x]
        return x
    for a,b in cKDTree(M(P)).query_pairs(r):
        a,b=f(a),f(b)
        if a!=b:p[max(a,b)]=min(a,b)
    g=collections.defaultdict(list)
    for i in range(len(P)):g[f(i)].append(i)
    return g
MIN={'de','del','la','las','los','el','y','e','en','a'}
def lindo(s):
    s=re.sub(r'\s+',' ',s.replace('Nº','N°').replace('NRO.','N°').replace('Nro.','N°')).strip(' .-"')
    s=re.sub(r'(?i)\bn\s*°\s*','N° ',s)
    out=[]
    for i,w in enumerate(s.split(' ')):
        l=w.lower()
        if i and l in MIN:out.append(l)
        elif re.fullmatch(r'[IVX]+',w) or w=='N°' or re.search(r'\d',w) or (len(w)<6 and '.' in w):out.append(w.upper())
        else:out.append('-'.join(q[:1].upper()+q[1:].lower() for q in w.split('-')))
    return ' '.join(out)
E=H['E'];ok=H['frente']&H['limpio']&(H['dA']<=40);ok&=np.array([w>=0 and V[w][2]['highway']!='trunk' for w in H['wA']])
I=np.flatnonzero(ok);P=np.array([E[i][:2] for i in I]);esc=[]
for g in juntar(P,45).values():
    k=[I[x] for x in g];k.sort(key=lambda i:(len(E[i][2]),E[i][3]));m=min(k,key=lambda i:H['dA'][i]);ns=list(dict.fromkeys(lindo(E[i][2]) for i in k))
    esc.append(dict(la=E[m][0],lo=E[m][1],n=ns[0],otras=len(ns)-1,av=nom(H['wA'][m]),d=float(H['dA'][m]),dt=float(H['dT'][m]),cue=E[m][3],way=V[H['wA'][m]][0],t='escuela'))
una=np.flatnonzero(~H['frente']&np.isfinite(H['dT'])&(H['dT']<=40));una=[(E[i][0],E[i][1]) for i in una]
C=[]
for n,la,lo,w,b,l,av,urb,hw in H['cruces']:
    if hw=='residential' and not av:continue
    C.append(dict(la=la,lo=lo,n='Paso a nivel',otras=0,av=nom(w),d=0,dt=0,cue=str(n),way=V[w][0],t='paso',b=b,l=l,esav=av,rural=urb==0,hw=hw))
izq=[]
def firme_izq(b): # solo con calles cuya mano esta declarada: llego por una doble mano y sale otra a mi izquierda
    return any(l and s and any(s2 and r2!=r and 200<=(r2-r-180)%360<=340 for r2,_,s2 in b) for r,l,s in b)
Z=[x for x in H['izq'] if firme_izq(x[7])]
for g in juntar(np.array([x[1:3] for x in Z]),40).values():
    m=max((Z[i] for i in g),key=lambda x:(x[6],x[4],-x[0]));ns=list(dict.fromkeys(n for i in g for n in map(nom,Z[i][5]) if n))[:2];izq.append(dict(la=m[1],lo=m[2],n=ns,nodo=m[0],bocas=m[7]))
tra=[]
BAJA={'residential','living_street','unclassified'};ES=re.compile(r'(?i)(avenida|avda|av|bulevar|boulevard|bv|ruta)\b')
for n,la,lo,dm,ws,ru in H['traba']:
    t=[V[w][2] for w in ws]
    if dm<4 or any(x['highway'] not in BAJA or ES.match(x.get('name','').split(' - ')[-1]) for x in t):continue
    if len({x['surface'] for x in t if 'surface' in x})>1 or len({x['highway'] for x in t})>1:continue
    tra.append(dict(la=la,lo=lo,n=list(dict.fromkeys(x for x in map(nom,ws) if x))[:2],nodo=n,rumbos=ru))
print('escuelas',len(esc),'una sola velocidad',len(una),'pasos',len(C),'izquierda',len(izq),'traba',len(tra),f'{time.time()-t0:.0f}s',flush=True)
T=[(x['la'],x['lo']) for x in esc]+una+[(x['la'],x['lo']) for x in C]+[(x['la'],x['lo']) for x in izq]+[(x['la'],x['lo']) for x in tra]
def pedir(i):
    for v in range(5):
        try:
            q=urllib.request.Request('https://apis.datos.gob.ar/georef/api/ubicacion',json.dumps({'ubicaciones':[{'lat':round(a,6),'lon':round(b,6),'aplanar':True} for a,b in T[i:i+1000]]}).encode(),{'content-type':'application/json','User-Agent':'Mozilla/5.0'})
            return [r['ubicacion'] for r in json.load(urllib.request.urlopen(q,timeout=60))['resultados']]
        except Exception as e:er=e;time.sleep(2+3*v)
    raise er
import os
cache=pickle.load(open(fm,'rb')) if os.path.exists(fm) else {}
cl=lambda q:(round(q[0],6),round(q[1],6));TT=T;T=[q for q in dict.fromkeys(map(cl,TT)) if q not in cache]
with cf.ThreadPoolExecutor(6) as ex:R=[u for r in ex.map(pedir,range(0,len(T),1000)) for u in r]
assert len(R)==len(T);cache.update(zip(T,R));pickle.dump(cache,open(fm,'wb'),5);print('municipios pedidos',len(T),'ya guardados',len(cache)-len(T),flush=True);U=[cache[cl(q)] for q in TT]
def lug(u):
    f=lambda k:u.get(k+'_nombre') if k+'_nombre' in u else (u.get(k) or {}).get('nombre')
    return f('provincia'),f('municipio') or f('departamento')
U=[lug(u) for u in U];o=0
for L in(esc,una,C,izq,tra):
    if L is una:una2=[(a,b,*U[o+j]) for j,(a,b) in enumerate(una)]
    else:
        for j,x in enumerate(L):x['prov'],x['muni']=U[o+j]
    o+=len(L)
def firme(x):
    caba=x['prov'] and 'Autónoma' in x['prov'];sin=x['b']=='no' and x['l']=='no'
    return x['prov'] and (x['esav'] if caba else sin and (x['esav'] or x['rural'] and x['hw'] in('primary','secondary','tertiary','unclassified','trunk')))
pas=[x for x in C if firme(x)];es2=[x for x in esc if x['prov'] and 'Autónoma' not in x['prov']];caba=[x for x in esc if x['prov'] and 'Autónoma' in x['prov']]
izq=[x for x in izq if x['prov']];tra=[x for x in tra if x['prov']];una2=[x for x in una2 if x[2]]+[(x['la'],x['lo'],x['prov'],x['muni']) for x in caba]
MALAS=set(json.load(open(os.path.dirname(os.path.abspath(sys.argv[0]))+'/escuelas_descartadas.json',encoding='utf-8')));es2=[x for x in es2 if x['cue'] not in MALAS]
pickle.dump(dict(vel=es2+pas,una=una2,izq=izq,tra=tra),open(sal,'wb'),5)
print('velocidad',len(es2),'escuelas +',len(pas),'pasos (CABA',sum('Autónoma' in x['prov'] for x in pas),'); una sola',len(una2),'izquierda',len(izq),'traba',len(tra),f'{time.time()-t0:.0f}s')
for n,L in(('vel',es2+pas),('izq',izq),('tra',tra)):print(n,collections.Counter((x['muni'],x['prov'][:8]) for x in L).most_common(12));print('   ',collections.Counter(x['prov'][:12] for x in L).most_common(26))

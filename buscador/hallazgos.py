"""Busca, en todo el pais, los lugares donde la ley de transito se contradice o prohibe algo que casi nadie sabe.
Uso: hallazgos.py <vias.pkl> <lugares.pkl> <escuelas.csv> <salida.pkl>"""
import sys,pickle,csv,re,time,collections,unicodedata
import numpy as np
from scipy.spatial import cKDTree
fv,fl,fe,sal=sys.argv[1:5];t0=time.time();V,REF,XY=pickle.load(open(fv,'rb'));P,L=pickle.load(open(fl,'rb'))
def dice(*a):print(f'{time.time()-t0:4.0f}s',*a,flush=True)
llano=lambda s:unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()
def acceso(t):
    for k in('motorcar','motor_vehicle','vehicle','access'):
        if k in t:return t[k]
    return ''
CALLE={'primary','secondary','tertiary','unclassified','residential','living_street','trunk'}
LIBRE={'','yes','permissive','designated','public'}
nw=len(V);largo=np.array([v[1] for v in V]);ini=np.r_[0,np.cumsum(largo)];deq=np.repeat(np.arange(nw),largo)
nombre=[v[2].get('name','').split(' - ')[-1].strip() for v in V];ES=re.compile(r'(avenida|avda|av)\b')
pub=np.array([v[2]['highway'] in CALLE and acceso(v[2]) in LIBRE for v in V])
avenida=np.array([bool(n) and bool(ES.match(llano(n))) for n in nombre])&pub
def mano(t):  # 1 a favor, -1 al reves, 0 doble mano declarada, None sin dato
    o=t.get('oneway','')
    if 'oneway:conditional' in t or o in('reversible','alternating'):return None
    if o in('yes','true','1') or t.get('junction') in('roundabout','circular'):return 1
    if o in('-1','reverse'):return -1
    return 0 if o=='no' else None
MANO=[mano(v[2]) for v in V]
# metros: proyeccion local que alcanza para medir distancias chicas en cualquier latitud
LA=XY[:,1]/1e7;LO=XY[:,0]/1e7
def metros(la,lo):return np.c_[(lo+64)*111320*np.cos(np.radians(la)),la*110900]
dice('vias',nw,'publicas',pub.sum(),'avenidas',avenida.sum(),'manos',collections.Counter(np.array([str(m) for m in MANO])[pub]).most_common())

# ---------- escuelas: padron oficial, solo las urbanas con ubicacion precisa ----------
E=[]
for e in csv.DictReader(open(fe,encoding='utf-8')):
    if e['amg']!='Urbano' or e['pre']!='PRECISA' or e['fun']!='Activo':continue
    lo,la=map(float,re.findall(r'-?\d+\.\d+|-?\d+',e['the_geom'])[:2]);E.append((la,lo,e['nam'].strip(),e['cue'],e['nen']))
ela=np.array([e[0] for e in E]);elo=np.array([e[1] for e in E])
oslA,oslO,osn=[],[],[]
for _,x,y,t in P:
    if t.get('amenity') in('school','kindergarten'):oslA.append(y/1e7);oslO.append(x/1e7);osn.append(t.get('name',''))
for _,g,t in L:
    if t.get('amenity') in('school','kindergarten'):
        for _,x,y in g:oslA.append(y/1e7);oslO.append(x/1e7);osn.append(t.get('name',''))
oslA=np.array(oslA);oslO=np.array(oslO);dice('escuelas oficiales urbanas precisas',len(E),'puntos de escuela en osm',len(oslA))
# puntos de calle cada 8 m, solo cerca de escuelas
def celdas(la,lo):return (np.floor(la*200).astype(np.int64)<<20)+np.floor(lo*200).astype(np.int64)
c0=celdas(ela,elo);zona=np.unique(np.concatenate([c0+a*(1<<20)+b for a in(-1,0,1) for b in(-1,0,1)]))
s=np.flatnonzero(deq[:-1]==deq[1:]);s=s[pub[deq[s]]];s=s[np.isin(celdas(LA[s],LO[s]),zona)|np.isin(celdas(LA[s+1],LO[s+1]),zona)]
a=metros(LA[s],LO[s]);b=metros(LA[s+1],LO[s+1]);n=np.maximum(1,np.ceil(np.hypot(*(b-a).T)/8)).astype(int)
i=np.repeat(np.arange(len(s)),n);u=(np.arange(len(i))-np.repeat(np.cumsum(n)-n,n))/np.repeat(n,n);pt=a[i]+(b-a)[i]*u[:,None];wp=deq[s[i]]
dice('puntos de calle cerca de escuelas',len(pt));em=metros(ela,elo);esav=avenida[wp]
dT,iT=cKDTree(pt).query(em,distance_upper_bound=120,workers=4);dA,iA=cKDTree(pt[esav]).query(em,distance_upper_bound=120,workers=4)
dO,_=cKDTree(metros(oslA,oslO)).query(em,distance_upper_bound=200,workers=4)
wA=np.where(np.isfinite(dA),wp[esav][np.minimum(iA,esav.sum()-1)],-1);wT=np.where(np.isfinite(dT),wp[np.minimum(iT,len(wp)-1)],-1)
frente=np.isfinite(dA)&(dA<=40)&(dA<=dT+4)
limpio=np.array([w>=0 and V[w][2].get('maxspeed','60') in('60','60 km/h','AR:urban') for w in wA])
dice('frente a avenida',frente.sum(),'sin cartel de otra velocidad',(frente&limpio).sum(),'y ademas la escuela figura en osm a 60 m',(frente&limpio&(dO<60)).sum(),'sobre calle',((~frente)&np.isfinite(dT)&(dT<=40)).sum())
for r in(20,25,30,35,40):print('   radio',r,(frente&limpio&(dA<=r)).sum())

# ---------- pasos a nivel ----------
LC={i:(x/1e7,y/1e7,t) for i,x,y,t in P if t.get('railway')=='level_crossing'};activas={r for _,g,t in L if t.get('railway') in('rail','light_rail','narrow_gauge') for r,_,_ in g}
q=np.flatnonzero(np.isin(REF,np.array(list(LC)))&pub[deq]);res=np.array([v[2]['highway'] in('residential','living_street') for v in V]);
rp=np.flatnonzero(res[deq]);TR=cKDTree(metros(LA[rp],LO[rp]));cr=[]
for k in q:
    x,y,t=LC[int(REF[k])]
    if int(REF[k]) not in activas:continue
    w=deq[k];urb=len(TR.query_ball_point(metros(np.array([y]),np.array([x]))[0],500));cr.append((int(REF[k]),y,x,int(w),t.get('crossing:barrier'),t.get('crossing:light'),bool(avenida[w]),urb,V[w][2]['highway']))
sb=[c for c in cr if c[4]=='no' and c[5]=='no'];dice('pasos a nivel activos sobre calle',len(cr),'sin barrera ni luz',len(sb),'en avenida',sum(c[6] for c in sb),'rurales',sum(c[7]==0 for c in sb),collections.Counter(c[8] for c in sb))
print('   pasos en avenida, cualquier senal',sum(c[6] for c in cr),'barrera no (sin mirar luz)',sum(c[4]=='no' for c in cr))

# ---------- cruces: brazos de cada esquina ----------
uso=collections.Counter()
rp=REF[pub[deq]];ur,cu=np.unique(rp,return_counts=True)
prim=np.zeros(len(REF),bool);prim[ini[:-1]]=True;ult=np.zeros(len(REF),bool);ult[ini[1:]-1]=True
k=np.flatnonzero(pub[deq]);nb=(~prim[k]).astype(int)+(~ult[k]).astype(int) # brazos que aporta cada aparicion
o=np.argsort(REF[k],kind='stable');k=k[o];r=REF[k];nb=nb[o];cab=np.r_[True,r[1:]!=r[:-1]];g=np.cumsum(cab)-1;br=np.bincount(g,nb).astype(int);gi=np.flatnonzero(cab);gf=np.r_[gi[1:],len(k)]
esq=np.flatnonzero(br>=3);dice('esquinas con 3 o mas brazos',len(esq),'con 4',(br==4).sum())
SEM={i for i,x,y,t in P if t.get('highway')=='traffic_signals' and t.get('traffic_signals') not in('blinker','blink_mode','crossing','pedestrian_crossing','emergency')};PARE={i for i,x,y,t in P if t.get('highway') in('stop','give_way')}
sm=np.array([(y/1e7,x/1e7) for i,x,y,t in P if i in SEM]);pa=np.array([(y/1e7,x/1e7) for i,x,y,t in P if i in PARE])
je=k[gi[esq]];jm=metros(LA[je],LO[je]);dS,_=cKDTree(metros(sm[:,0],sm[:,1])).query(jm,distance_upper_bound=60,workers=4);dP,_=cKDTree(metros(pa[:,0],pa[:,1])).query(jm,distance_upper_bound=60,workers=4)
M=metros(LA,LO)
def brazos(e): # (via, rumbo de salida, se puede salir, se puede llegar, declarada doble mano)
    z=[]
    for p in k[gi[e]:gf[e]]:
        w=deq[p];m=MANO[w]
        for d,fin in((-1,prim[p]),(1,ult[p])):
            if fin:continue
            v=M[p+d]-M[p];z.append((int(w),float(np.degrees(np.arctan2(v[0],v[1]))%360),m is None or m==0 or m==d,m is None or m==0 or m==-d,m==0,m is not None))
    return z
izq=[];traba=[];sin4=0
for j,e in enumerate(esq):
    con=dS[j]<=22
    if not con and br[e]!=4:continue
    z=brazos(e)
    if con: # giro a la izquierda: llego por un brazo doble mano y hay uno legal a mi izquierda
        n=0;ex=0
        for a in z:
            if not a[3] or not a[2]:continue
            if 'left' in ''.join(V[a[0]][2].get(q,'') for q in('turn:lanes','turn:lanes:forward','turn:lanes:backward')):continue
            lle=(a[1]+180)%360
            if any(b[2] and b is not a and 200<=(b[1]-lle)%360<=340 for b in z):n+=1;ex+=a[4]
        if n:izq.append((int(REF[je[j]]),float(LA[je[j]]),float(LO[je[j]]),n,ex,[x[0] for x in z],bool(int(REF[je[j]]) in SEM),[(round(x[1])%360,x[3] and x[5],x[2] and x[5]) for x in z]))
    elif all(x[2] and x[3] for x in z) and dS[j]>60 and dP[j]>60 and V[z[0][0]][2]['highway']!='trunk':
        sin4+=1;ru=sorted(x[1] for x in z);dif=[(b-a)%360 for a,b in zip(ru,ru[1:]+ru[:1])]
        if min(dif)>=55 and max(dif)<=125:traba.append((int(REF[je[j]]),float(LA[je[j]]),float(LO[je[j]]),sum(x[4] for x in z),[x[0] for x in z],[round(x[1])%360 for x in z]))
dice('semaforos con izquierda prohibida',len(izq),'con doble mano declarada',sum(x[4]>0 for x in izq),'semaforo en la esquina misma',sum(x[6] for x in izq))
dice('cruces de 4 doble mano sin semaforo ni pare',sin4,'en cruz',len(traba),'con las 4 manos declaradas',sum(x[3]==4 for x in traba),'con 2 o mas',sum(x[3]>=2 for x in traba))
pickle.dump(dict(E=E,dA=dA,dT=dT,dO=dO,wA=wA,wT=wT,frente=frente,limpio=limpio,cruces=cr,izq=izq,traba=traba),open(sal,'wb'),5);dice('listo')

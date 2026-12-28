"""Escribe un archivo Lean por zona con todas las calles que la tocan, en ambos sentidos.
Uso: generar_lean.py <dir de datos> <proyecto lean>"""
import json,sys,pickle,math,re,unicodedata,collections,os,glob,osmium
from osmium.filter import IdFilter
d,L=sys.argv[1:3]
zs=[r for r in json.load(open(d+'/zonas.json',encoding='utf-8'))['amplio'] if r['prov']]
C=pickle.load(open(d+'/calles.pkl','rb'));rel,nod=pickle.load(open(d+'/reglas.pkl','rb'))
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
Z={n for r in zs for n in r['nodos']};toca=[i for i,c in enumerate(C) if not Z.isdisjoint(c[1])]
cand={n for i in toca for n in C[i][1]};uso=collections.Counter()
for c in C:
    if acceso(c[2])!='no' and len(c[1])>1:
        for n in c[1]:
            if n in cand:uso[n]+=1
        for n in(c[1][0],c[1][-1]):
            if n in cand:uso[n]+=1
pos={n.id:(n.location.lat,n.location.lon) for n in osmium.FileProcessor(d+'/argentina.osm.pbf',osmium.osm.NODE).with_filter(IdFilter(cand))}
pickle.dump((toca,pos),open(d+'/geo.pkl','wb'))
def rumbo(p,q):
    if p not in pos or q not in pos:return 0
    (a,b),(c,e)=pos[p],pos[q];return round(math.degrees(math.atan2((e-b)*math.cos(math.radians(a)),c-a)))%360
def slug(s):
    s=unicodedata.normalize('NFD',s).encode('ascii','ignore').decode();return ''.join(w.capitalize() for w in re.findall('[A-Za-z0-9]+',s))
os.makedirs(L+'/Transito/Casos',exist_ok=True)
for f in glob.glob(L+'/Transito/Casos/*.lean'):os.remove(f)
nombres=collections.Counter();idx=[]
for r in zs:
    zona=set(r['nodos']);cs=[];t=0;calles=set();sinpaso=[]
    for i in toca:
        w,ns,tg,_,_=C[i]
        if zona.isdisjoint(ns):continue
        if acceso(tg)=='no':sinpaso.append(w);continue
        s=sentido(tg);k0=0
        for k in range(1,len(ns)):
            if uso[ns[k]]>1:
                a,b=ns[k0],ns[k]
                if a in zona or b in zona:
                    calles.add((w,tg.get('name','sin nombre')))
                    r1,r2=rumbo(ns[k0],ns[k0+1]),rumbo(ns[k-1],ns[k])
                    cs+=[(a,b,w,t,s>=0,r1,r2),(b,a,w,t,s<=0,(r2+180)%360,(r1+180)%360)]
                t+=1;k0=k
    b=slug(r['muni'] or r['prov'])+slug(r['prov'])[:12];nombres[b]+=1;m=f'{b}{nombres[b]}'
    loc={n for c in cs for n in c[:2]}
    sem=sorted(n for n in zona if n in nod and nod[n][2].get('highway')=='traffic_signals')
    pro=sorted({(f[1],v[1],g[1]) for _,tt,mm in rel if tt.get('restriction','').startswith('no_') for v in mm if v[2]=='via' and v[1] in zona for f in mm if f[2]=='from' for g in mm if g[2]=='to'})
    B=lambda x:'true' if x else 'false'
    cu=',\n  '.join(f'⟨{a}, {b}, {w}, {t}, {B(f)}, {x}, {y}⟩' for a,b,w,t,f,x,y in cs)
    open(f'{L}/Transito/Casos/{m}.lean','w',encoding='utf-8').write(f'''import Transito.Trampa
/-! {r['muni']}, {r['prov']}. Centro: {r['c'][0]:.5f}, {r['c'][1]:.5f}.
Calles (id de OpenStreetMap): {'; '.join(f'{n} ({w})' for w,n in sorted(calles,key=lambda x:x[1])[:24])}
Generado por generar_lean.py. No editar a mano. -/
namespace Transito.Casos.{m}

def carriles : List Carril := [
  {cu}]

def zona : List Nat := {sorted(zona)}

def red : Red := ⟨carriles, {sem}, [], [], {pro}⟩

theorem esTrampa : Trampa red zona :=
  trampa_de_chequeo (by decide +kernel) (by decide +kernel)

theorem esTrampaEnCualquierRed (R : Red) (contiene : ∀ c ∈ carriles, c ∈ R.carriles)
    (completa : ∀ c ∈ R.carriles, c.desde ∈ zona → c ∈ carriles) : Trampa R zona :=
  trampa_global R contiene completa (by decide +kernel) (by decide +kernel)

end Transito.Casos.{m}
''')
    idx.append(dict(modulo=m,prov=r['prov'],muni=r['muni'],centro=r['c'],tramos=r['tramos'],privadas=r['privadas'],nombres=r['nombres'],tipos=r['tipos'],salidas_sin_paso=sinpaso,ways=r['ways'],nodos=r['nodos'],una_esquina=r.get('una_esquina',False),carriles=len(cs)))
json.dump(idx,open(d+'/casos.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
open(L+'/Transito.lean','w').write('import Transito.Ley\nimport Transito.Trampa\n'+''.join(f"import Transito.Casos.{x['modulo']}\n" for x in idx))
print('casos',len(idx),'carriles',sum(x['carriles'] for x in idx),'con salida access=no',sum(bool(x['salidas_sin_paso']) for x in idx))

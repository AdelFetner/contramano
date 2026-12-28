"""Pone municipio y provincia a cada zona y arma zonas.json. Uso: ubicar.py <amplio.json> <pbf> <zonas.json anterior> <zonas.json>
Conserva el orden anterior, para que no cambien los nombres ya usados. De las trampas de una sola esquina quedan las de calle publica:
el resto son entradas de cochera o de estacionamiento. Se sacan las que estan a menos de 300 m de la frontera, porque ahi el mapa esta cortado."""
import sys,json,math,urllib.request,osmium,collections
from osmium.filter import IdFilter
am,pbf,ant,sal=sys.argv[1:5];Z=json.load(open(am,encoding='utf-8'));PUB={'residential','living_street','unclassified','tertiary','secondary','primary'}
solas=[z for z in Z if z['una_esquina']];Z=[z for z in Z if not z['una_esquina'] or(not z['privadas'] and set(z['tipos'])<=PUB)]
print('una esquina',len(solas),'en calle publica',sum(z['una_esquina'] for z in Z))
pos={n.id:(n.location.lat,n.location.lon) for n in osmium.FileProcessor(pbf,osmium.osm.NODE).with_filter(IdFilter({n for z in Z for n in z['nodos']}))}
def ubicar(ps):
    out=[]
    for i in range(0,len(ps),200):
        q=urllib.request.Request('https://apis.datos.gob.ar/georef/api/ubicacion',json.dumps({'ubicaciones':[{'lat':a,'lon':b} for a,b in ps[i:i+200]]}).encode(),{'content-type':'application/json'})
        out+=[r['ubicacion'] for r in json.load(urllib.request.urlopen(q,timeout=60))['resultados']]
    return out
for z in Z:p=[pos[n] for n in z['nodos'] if n in pos];z['c']=[sum(x[k] for x in p)/len(p) for k in(0,1)];z['m']='amplio'
for z,u in zip(Z,ubicar([z['c'] for z in Z])):z['prov'],z['muni']=u['provincia']['nombre'],u['municipio']['nombre'] or u['departamento']['nombre']
N=[z for z in Z if z['una_esquina'] and z['prov']];R=[(z,(z['c'][0]+300/111320*math.sin(k*math.pi/4),z['c'][1]+300/111320/math.cos(math.radians(z['c'][0]))*math.cos(k*math.pi/4))) for z in N for k in range(8)]
for (z,_),u in zip(R,ubicar([p for _,p in R])):
    if not u['provincia']['nombre']:z['frontera']=True
for z in Z:
    if z.get('frontera'):print('afuera por frontera',z['muni'],z['prov'],z['nombres'],z['c']);z['prov']=None
V=json.load(open(ant,encoding='utf-8'))['amplio'];lugar={tuple(z['nodos']):i for i,z in enumerate(V)};Z.sort(key=lambda z:lugar.get(tuple(z['nodos']),9999))
print('antes',len(V),'siguen',sum(tuple(z['nodos']) in lugar for z in Z),'ahora',len(Z),'con provincia',sum(bool(z['prov']) for z in Z))
json.dump({'amplio':Z},open(sal,'w',encoding='utf-8'),ensure_ascii=False)

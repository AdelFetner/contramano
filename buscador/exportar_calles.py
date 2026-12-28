"""Exporta para la web las calles alrededor de cada zona y la nube de puntos del pais.
Uso: exportar_calles.py <pbf> <casos.json> <dir salida>"""
import sys,json,math,collections,pickle,osmium,numpy as np
from osmium.filter import KeyFilter
pbf,casos,out=sys.argv[1:4];cs=json.load(open(casos,encoding='utf-8'))
AUTO={'motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service','track','road','motorway_link','trunk_link','primary_link','secondary_link','tertiary_link'}
ZW=collections.defaultdict(set);[ZW[w].add(i) for i,c in enumerate(cs) for w in c['ways']]
grid=collections.defaultdict(set)
for i,c in enumerate(cs):
    a,b=int(c['centro'][0]*100),int(c['centro'][1]*100)
    for x in(-2,-1,0,1,2):
        for y in(-2,-1,0,1,2):grid[a+x,b+y].add(i)
K=('name','oneway','junction','access','vehicle','motor_vehicle','motorcar','oneway:conditional','highway')
near=collections.defaultdict(list);uso=collections.Counter();lat=[];lon=[]
for w in osmium.FileProcessor(pbf,osmium.osm.NODE|osmium.osm.WAY).with_locations().with_filter(KeyFilter('highway')):
    if not w.is_way():continue
    t=w.tags
    if t.get('highway') not in AUTO or t.get('area')=='yes':continue
    g=[(n.ref,n.location.lat,n.location.lon) for n in w.nodes if n.location.valid()]
    if len(g)<2:continue
    lat+=[p[1] for p in g];lon+=[p[2] for p in g]
    z=set(ZW.get(w.id,()))
    for _,la,lo in(g[0],g[len(g)//2],g[-1]):z|=grid.get((int(la*100),int(lo*100)),set())
    if z:
        tg={k:t.get(k) for k in K if k in t}
        for i in z:near[i].append((w.id,g,tg))
pickle.dump(dict(near),open(out+'/cerca.pkl','wb'),5)
np.savez_compressed(out+'/pais.npz',lat=np.array(lat,np.float32),lon=np.array(lon,np.float32));print('calles cerca',sum(map(len,near.values())),'puntos',len(lat))

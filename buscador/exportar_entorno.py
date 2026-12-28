"""Exporta manzanas, casas, agua y verde alrededor de cada zona. Uso: exportar_entorno.py <pbf> <casos.json> <dir salida>"""
import sys,json,collections,pickle,osmium
from osmium.filter import KeyFilter
pbf,casos,out=sys.argv[1:4];cs=json.load(open(casos,encoding='utf-8'));grid=collections.defaultdict(set)
for i,c in enumerate(cs):
    a,b=int(c['centro'][0]*100),int(c['centro'][1]*100)
    for x in(-1,0,1):
        for y in(-1,0,1):grid[a+x,b+y].add(i)
res=collections.defaultdict(list)
for w in osmium.FileProcessor(pbf,osmium.osm.NODE|osmium.osm.WAY).with_locations().with_filter(KeyFilter('building','natural','landuse','leisure','waterway')):
    if not w.is_way():continue
    n=w.nodes[0].location
    if not n.valid():continue
    z=grid.get((int(n.lat*100),int(n.lon*100)))
    if not z:continue
    t={k:w.tags.get(k) for k in('building','natural','landuse','leisure','waterway') if k in w.tags}
    g=[(m.location.lat,m.location.lon) for m in w.nodes if m.location.valid()]
    for i in z:res[i].append((t,g))
pickle.dump(dict(res),open(out+'/entorno.pkl','wb'),5);print('entorno',sum(map(len,res.values())),collections.Counter(next(iter(t.items())) if 'building' not in t else 'building' for v in res.values() for t,_ in v).most_common(14))

"""Extrae del .pbf lo necesario para el grafo vial. Uso: extraer.py calles|reglas <pbf> <salida.pkl>
Los dos modos son independientes: se corren en paralelo."""
import sys,pickle,time,osmium
from osmium.filter import KeyFilter
modo,pbf,sal=sys.argv[1:4];t0=time.time()
if modo=='calles':
    AUTO={'motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service','track','road',
          'motorway_link','trunk_link','primary_link','secondary_link','tertiary_link'}
    K=('name','oneway','junction','access','vehicle','motor_vehicle','motorcar','service','surface','oneway:conditional')
    out=[]
    for w in osmium.FileProcessor(pbf,osmium.osm.WAY).with_filter(KeyFilter('highway')):
        t=w.tags;h=t.get('highway')
        if h in AUTO and t.get('area')!='yes':
            d={k:t.get(k) for k in K if k in t};d['highway']=h
            out.append((w.id,[n.ref for n in w.nodes],d,w.version,w.timestamp.strftime('%Y-%m-%d')))
else:
    rel=[];nod={}
    for r in osmium.FileProcessor(pbf,osmium.osm.RELATION).with_filter(KeyFilter('restriction','restriction:motorcar','restriction:conditional')):
        rel.append((r.id,dict(r.tags),[(m.type,m.ref,m.role) for m in r.members]))
    for n in osmium.FileProcessor(pbf,osmium.osm.NODE).with_filter(KeyFilter('highway','barrier','noexit')):
        nod[n.id]=(n.location.lat,n.location.lon,{k:v for k,v in n.tags if k in('highway','barrier','access','noexit')})
    out=(rel,nod)
pickle.dump(out,open(sal,'wb'),5);print(modo,len(out),[len(x) for x in out[:2]] if modo!='calles' else '',f'{time.time()-t0:.0f}s')

"""Linea de costa de OpenStreetMap: la tierra queda a la izquierda del sentido de la via y el mar a la derecha. Uso: extraer_costa.py <pbf> <salida.pkl>"""
import sys,time,pickle,osmium
from osmium.filter import TagFilter
t0=time.time();o=[]
for w in osmium.FileProcessor(sys.argv[1],osmium.osm.NODE|osmium.osm.WAY).with_locations().with_filter(TagFilter(('natural','coastline'))):
    if w.is_way():
        g=[(n.ref,n.x,n.y) for n in w.nodes if n.location.valid()]
        if len(g)>1:o.append(g)
pickle.dump(o,open(sys.argv[2],'wb'),5);print(len(o),sum(map(len,o)),f'{time.time()-t0:.0f}s')

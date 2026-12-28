"""Rios, lagunas y parques con su forma completa (las relaciones se arman enteras). Uso: extraer_agua.py <pbf> <salida.pkl>"""
import sys,pickle,time,osmium
from osmium.filter import KeyFilter
pbf,sal=sys.argv[1:3];t0=time.time();out=[]
def tipo(t):
    if t.get('natural')=='water' or t.get('waterway')=='riverbank' or t.get('landuse') in('reservoir','basin'):return 'a'
    if t.get('leisure') in('park','golf_course','nature_reserve') or t.get('landuse') in('recreation_ground','cemetery','forest') or t.get('natural')=='wood':return 'v'
for a in osmium.FileProcessor(pbf).with_areas(KeyFilter('natural','waterway','landuse','leisure')).with_filter(KeyFilter('natural','waterway','landuse','leisure')):
    if not a.is_area():continue
    k=tipo(a.tags)
    if not k:continue
    for ex in a.outer_rings():
        g=[(n.x,n.y) for n in ex]
        if len(g)<4:continue
        out.append((k,[g]+[[(n.x,n.y) for n in q] for q in a.inner_rings(ex)]))
pickle.dump(out,open(sal,'wb'),5);print(len(out),sum(x[0]=='a' for x in out),f'{time.time()-t0:.0f}s')

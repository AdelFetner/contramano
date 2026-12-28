"""Detecta falsas trampas por mapa incompleto: calles transitables que pasan o terminan cerca de la zona sin estar conectadas.
Uso: cabos_sueltos.py <dir de datos>"""
import sys,json,math,collections,osmium
from osmium.filter import KeyFilter
d=sys.argv[1];cs=json.load(open(d+'/casos.json',encoding='utf-8'));R=60
NO={'footway','path','cycleway','steps','pedestrian','corridor','bridleway','platform','proposed','raceway'}
cel=lambda la,lo:(int(la*100),int(lo*100))
Zw={w:i for i,c in enumerate(cs) for w in c['ways']};Zn=collections.defaultdict(set)
grid=collections.defaultdict(set);need=set()
for i,c in enumerate(cs):
    a,b=cel(*c['centro'])
    for x in range(-3,4):
        for y in range(-3,4):grid[a+x,b+y].add(i)
near=collections.defaultdict(list);geo=collections.defaultdict(list);aud=collections.defaultdict(list)
otras=[];AUTO={'motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service','track','road','motorway_link','trunk_link','primary_link','secondary_link','tertiary_link'}
for w in osmium.FileProcessor(d+'/argentina.osm.pbf',osmium.osm.NODE|osmium.osm.WAY).with_locations().with_filter(KeyFilter('highway','waterway')):
    if not w.is_way():continue
    n0=w.nodes[0]
    if not n0.location.valid():continue
    zs=grid.get(cel(n0.lat,n0.lon))
    if not zs and w.id not in Zw:continue
    if 'highway' in w.tags and w.tags['highway'] not in AUTO:
        otras.append((w.id,w.tags['highway'],w.tags.get('access','-'),{n.ref for n in w.nodes},zs))
    if w.tags.get('highway') in NO:continue
    g=[(n.ref,n.lat,n.lon) for n in w.nodes if n.location.valid()];t=dict(w.tags)
    if w.id in Zw:geo[Zw[w.id]].append((w.id,g,t))
    else:
        for i in zs:near[i].append((w.id,g,t))
for i,c in enumerate(cs): # vias que no son para autos y tocan la zona
    toca=set(c['nodos']) if c.get('una_esquina') else {n[0] for _,g,_ in geo[i] for n in g}
    for w,h,a,ns,zs in otras:
        if i in(zs or()) and not toca.isdisjoint(ns):aud[i].append((w,h,a))
def dseg(p,a,b,k):
    px,py=p[2]*k,p[1]*111320;ax,ay=a[2]*k,a[1]*111320;bx,by=b[2]*k,b[1]*111320
    dx,dy=bx-ax,by-ay;L=dx*dx+dy*dy;u=max(0,min(1,((px-ax)*dx+(py-ay)*dy)/L)) if L else 0
    return math.hypot(px-ax-u*dx,py-ay-u*dy)
out={}
for i,c in enumerate(cs):
    k=111320*math.cos(math.radians(c['centro'][0]));zn={n[0] for _,g,_ in geo[i] for n in g};zs=[(g[j],g[j+1]) for _,g,_ in geo[i] for j in range(len(g)-1)]
    nom={t.get('name','').split(' - ')[-1] for _,_,t in geo[i]}-{''};L=[]
    if c.get('una_esquina'): # solo importa que haya al lado de la esquina, no a lo largo de la calle que llega
        zn=set(c['nodos']);zs=[(n,n) for _,g,_ in geo[i] for n in g if n[0] in zn][:1]
    for w,g,t in near[i]:
        if any(n[0] in zn for n in g):continue
        m=min([dseg(p,a,b,k) for p in g for a,b in zs]+[dseg(p,a,b,k) for a0,b0 in zs for p in(a0,b0) for a,b in zip(g,g[1:])] or [9e9])
        if m<=R:L.append((round(m,1),t.get('highway') or 'AGUA:'+t['waterway'],t.get('name','-'),t.get('oneway','-'),t.get('layer','-'),w,t.get('name','').split(' - ')[-1] in nom))
    out[c['modulo']]=sorted(L)
json.dump(out,open(d+'/cabos.json','w',encoding='utf-8'),ensure_ascii=False);json.dump(aud,open(d+'/auditoria.json','w'))
for c in cs:
    if c['privadas'] or(c['tramos']<4):continue
    print('\n##',c['modulo'],c['tramos'],*['\n   '+str(x) for x in out[c['modulo']][:9]])
print('\nzonas',len(cs),'con calle suelta a <=25 m',sum(any(x[0]<=25 and 'AGUA' not in x[1] for x in v) for v in out.values()),'sin nada a 60 m',sum(not [x for x in v if 'AGUA' not in x[1]] for v in out.values()))

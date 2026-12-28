"""Arma web/fronteras.js: contorno de la Argentina y limites provinciales (IGN, con las Islas Malvinas) y paises vecinos (Natural Earth).
Uso: fronteras.py <provincia.json del IGN> <paises.json de Natural Earth> <salida.js>
Sale en puntos de la lamina (1500 de ancho, Mercator), por cuatro, en diferencias."""
import sys,json,numpy as np,shapely
from shapely import affinity
from shapely.geometry import shape,box
from shapely.ops import unary_union
L0,L1,B0,B1=-73.7,-53.5,-55.2,-21.7;m=lambda a:np.degrees(np.arcsinh(np.tan(np.radians(a))));K=1500/(L1-L0);M1=m(B1)
lam=lambda g:shapely.transform(g,lambda p:np.column_stack([(p[:,0]-L0)*K,(M1-m(p[:,1]))*K]))
marco=box(-95,-57,-30,-8)
P={f['properties'].get('nam') or f['properties'].get('fna'):f for f in json.load(open(sys.argv[1],encoding='utf-8'))['features']}
nom=sorted(P);prov=[lam(shapely.make_valid(shape(P[n]['geometry'])).intersection(box(-75,-55.5,-53,-21))) for n in nom]
prov=[unary_union([q for q in(g.geoms if hasattr(g,'geoms') else [g]) if q.geom_type in('Polygon','MultiPolygon')]) for g in prov]
T=.5;prov=list(shapely.coverage_simplify(np.array(prov),T));print('provincias',len(prov),'puntos',sum(shapely.get_num_coordinates(p) for p in prov))
arg=unary_union([p.buffer(.05) for p in prov]).buffer(-.05);part=[q for q in arg.geoms if q.area>1.2];arg=shapely.MultiPolygon([shapely.Polygon(q.exterior,[h for h in q.interiors if shapely.Polygon(h).area>4]) for q in part])
mal=box(*lam(box(-61.8,-52.6,-57.5,-50.9)).bounds);isl=[q for q in arg.geoms if q.intersects(mal)];print('islas del grupo Malvinas dibujadas',len(isl),'area',round(sum(q.area for q in isl)),'centro',[round(x) for x in unary_union(isl).centroid.coords[0]])
# Georgias, Sandwich y Orcadas del Sur: argentinas, asi que nunca van como vecino. La Antartida queda fuera del mapa
tdf=shapely.make_valid(shape(next(P[n] for n in nom if n.startswith('Tierra'))['geometry']));sur=[q for q in lam(tdf.intersection(box(-48,-61,-24,-52.8))).geoms if q.geom_type=='Polygon' and q.area>1.2]
sur=[q.simplify(.5) for q in sur];print('islas del Atlantico Sur',len(sur),'area',round(sum(q.area for q in sur)))
lim=shapely.line_merge(unary_union([p.boundary for p in prov]).difference(arg.boundary.buffer(1.5)).simplify(.5)) # solo los limites entre provincias, sin la costa
lim=[l for l in(lim.geoms if hasattr(lim,'geoms') else [lim]) if l.length>4]
F=json.load(open(sys.argv[2],encoding='utf-8'))['features'];ne={};sep=[]
for f in F:
    a=f['properties']['ADM0_A3'];g=shape(f['geometry'])
    if a not in('FLK','SGS') and g.intersects(marco):ne[a]=lam(shapely.make_valid(g).intersection(marco))
na=ne.pop('ARG');vec=[]
for a,g in ne.items(): # se estira cada vecino hasta el limite argentino para que no quede mar entre medio
    g=unary_union([g,g.buffer(7).intersection(na)]).simplify(.8).buffer(0);vec.append(g)
vecinos=[q for g in vec for q in(g.geoms if hasattr(g,'geoms') else [g]) if q.geom_type=='Polygon' and q.area>9 and not q.intersects(mal)]
def cod(r):
    p=np.round(np.asarray(r)[:,:2]*4).astype(int);d=[p[0]];[d.append(q) for q in p[1:] if (q!=d[-1]).any()];d=np.array(d);return [int(x) for x in np.vstack([d[:1],np.diff(d,axis=0)]).ravel()]
an=lambda qs:[cod(r.coords) for q in qs for r in(q.exterior,*q.interiors)]
pol=lambda g:[q for q in(g.geoms if hasattr(g,'geoms') else [g]) if q.geom_type=='Polygon' and q.area>1.2]
formas={}
for n,g in zip(nom,prov): # las Malvinas van aparte para poder elegirlas; son parte de Tierra del Fuego
    c=n.split(',')[0];c='Ciudad de Buenos Aires' if 'Autónoma' in c else c;formas[c]=[q for q in pol(g) if not q.intersects(mal)]
formas['Islas Malvinas']=isl
cen=lambda qs:[round(x) for x in shapely.maximum_inscribed_circle(max(qs,key=lambda q:q.area)).coords[0]]
# de lejos la costa recortada se empasta: una version lisa, con las islas chicas pegadas a las grandes
resto=shapely.MultiPolygon([q for q in arg.geoms if not q.intersects(mal)]).buffer(4).buffer(-4).simplify(1.6)
grandes=sorted(isl,key=lambda q:-q.area);gran=[g.buffer(3).buffer(-6).buffer(3).simplify(1) for g in grandes[:2]] # Soledad y Gran Malvina, sin fiordos y sin unirlas
lisa=[q for q in resto.geoms if q.area>90]+[max(getattr(g,'geoms',[g]),key=lambda q:q.area) for g in gran];print('version lisa',len(lisa),'islas Malvinas',sum(q.intersects(mal) for q in lisa),'area',round(sum(q.area for q in lisa if q.intersects(mal))))
o=dict(lejos=an(sorted(lisa+[max(getattr(g,'geoms',[g]),key=lambda q:q.area) for g in((q.buffer(3).buffer(-6).buffer(3).simplify(1) if q.area>1500 else q.simplify(1.2)) for q in sur)],key=lambda q:-q.area)),argentina=an(sorted([*arg.geoms,*sur],key=lambda q:-q.area)),provincias=[[n,*cen(q),an(q)] for n,q in formas.items()],limites=[cod(l.coords) for l in lim],vecinos=an(vecinos))
js='window.FRONTERAS='+json.dumps(o,separators=(',',':'))+';\n';open(sys.argv[3],'w').write(js)
print('fronteras.js',len(js)//1024,'KB',[(n,x,y,len(q)) for n,x,y,q in o['provincias']],'caja argentina',[round(x) for x in arg.bounds])

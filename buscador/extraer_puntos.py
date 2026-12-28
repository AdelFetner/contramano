"""Saca del .pbf, con coordenadas, todo lo que la ley nombra y no es una calle.
Uso: extraer_puntos.py vias|lugares <pbf> <salida.pkl>   (los dos modos son independientes: se corren en paralelo)
vias   : calles para autos con la posicion de cada punto.
lugares: escuelas, hospitales, clubes, paradas, semaforos, carteles, pasos a nivel y vias de tren."""
import sys,pickle,time,osmium
from osmium.filter import KeyFilter,EmptyTagFilter
import numpy as np
modo,pbf,sal=sys.argv[1:4];t0=time.time();N=osmium.osm.NODE;W=osmium.osm.WAY
if modo=='vias':
    AUTO={'motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service','track','road',
          'motorway_link','trunk_link','primary_link','secondary_link','tertiary_link'}
    K=('name','highway','oneway','junction','access','vehicle','motor_vehicle','motorcar','service','surface','oneway:conditional','maxspeed','minspeed','maxspeed:type','source:maxspeed','lanes','dual_carriageway','bridge','tunnel','layer','ref','alt_name','width','parking:both','parking:left','parking:right','turn:lanes','turn:lanes:forward','turn:lanes:backward')
    out=[];XY=[];REF=[]
    for w in osmium.FileProcessor(pbf,N|W).with_locations().with_filter(KeyFilter('highway')):
        if not w.is_way():continue
        t=w.tags;h=t.get('highway')
        if h not in AUTO or t.get('area')=='yes':continue
        ok=[(n.ref,n.x,n.y) for n in w.nodes if n.location.valid()]
        if len(ok)<2:continue
        out.append((w.id,len(ok),{k:t.get(k) for k in K if k in t}))
        for r,x,y in ok:REF.append(r);XY.append((x,y))
    out=(out,np.array(REF,np.int64),np.array(XY,np.int32))
    print(modo,len(out[0]),len(REF))
else:
    CL=('amenity','highway','railway','public_transport','leisure','barrier','crossing','landuse','shop','building','tourism')
    P=[];L=[];R=[]
    AM={'school','kindergarten','hospital','clinic','college','university','police','fire_station','cinema','theatre','bus_station','place_of_worship','townhall','courthouse','doctors'}
    for o in osmium.FileProcessor(pbf,N|W).with_locations().with_filter(KeyFilter('amenity','highway','railway','leisure','public_transport')):
        t=o.tags;a=t.get('amenity');h=t.get('highway');r=t.get('railway');l=t.get('leisure');p=t.get('public_transport')
        if o.is_node():
            if a in AM or h in('traffic_signals','stop','give_way','bus_stop','crossing','speed_camera') or r in('level_crossing','tram_level_crossing') or l in('stadium','sports_centre') or p=='platform':
                P.append((o.id,o.location.x,o.location.y,dict(t)))
        else:
            if a in AM or l in('stadium','sports_centre') or r in('rail','light_rail','narrow_gauge','disused','abandoned','tram','razed') or h=='bus_stop' or p=='platform':
                g=[(n.ref,n.x,n.y) for n in o.nodes if n.location.valid()]
                if g:L.append((o.id,g,dict(t)))
    out=(P,L);print(modo,len(P),len(L))
pickle.dump(out,open(sal,'wb'),5);print(f'{time.time()-t0:.0f}s')

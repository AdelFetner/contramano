"""Puntos por donde un peaton puede llegar a la calzada: sendas, veredas, escaleras y ciclovias. Uso: extraer_veredas.py <pbf> <salida.npy>"""
import sys,time,osmium
from osmium.filter import TagFilter
import numpy as np
t0=time.time();pie=[('highway',k) for k in('footway','path','pedestrian','steps','cycleway','crossing','corridor','bridleway')];r=[]
for w in osmium.FileProcessor(sys.argv[1],osmium.osm.WAY).with_filter(TagFilter(*pie)):r.extend(n.ref for n in w.nodes)
r=np.unique(np.array(r,np.int64));np.save(sys.argv[2],r);print(len(r),f'{time.time()-t0:.0f}s')

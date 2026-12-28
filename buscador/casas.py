"""Baja las huellas reales de casas (Overture Maps) alrededor de las zonas. Uso: casas.py <partes.txt> <casos.json> <salida.json> [segundos]"""
import sys,json,duckdb,time,concurrent.futures as cf
partes=[l.strip() for l in open(sys.argv[1])];cs=json.load(open(sys.argv[2],encoding='utf-8'));T=time.time();lim=float(sys.argv[4]) if len(sys.argv)>4 else 100
U=lambda p:'https://overturemaps-us-west-2.s3.amazonaws.com/'+p
con=duckdb.connect();con.execute("install httpfs;load httpfs;install spatial;load spatial;set enable_progress_bar=false;set threads=8")
# 1) el pie de cada archivo dice que caja cubre: solo se leen los que tocan la Argentina
def pie(p):
    c=con.cursor()
    try:
        r=c.execute(f"select path_in_schema,min(try_cast(stats_min as double)),max(try_cast(stats_max as double)) from parquet_metadata('{U(p)}') where path_in_schema in('bbox, xmin','bbox, xmax','bbox, ymin','bbox, ymax') group by 1").fetchall();d={a:(b,e) for a,b,e in r}
        return p,(d['bbox, xmin'][0],d['bbox, xmax'][1],d['bbox, ymin'][0],d['bbox, ymax'][1])
    except Exception as e:return p,str(e)[:200]
with cf.ThreadPoolExecutor(16) as ex:P=list(ex.map(pie,partes))
mal=[x for x in P if isinstance(x[1],str)];print('pies',len(P),'errores',len(mal),mal[:1],f'{time.time()-T:.0f}s',flush=True)
cajas=[(i,c['centro'][1],c['centro'][0]) for i,c in enumerate(cs)];M=.009
usa={p:[k for k in cajas if b[0]<=k[1]+M and b[1]>=k[1]-M and b[2]<=k[2]+M and b[3]>=k[2]-M] for p,b in P if not isinstance(b,str)};usa={p:k for p,k in usa.items() if k}
print('archivos utiles',len(usa),[len(k) for k in usa.values()],flush=True)
def leer(a):
    p,ks=a;c=con.cursor();out=[]
    if time.time()-T>lim:return p,None
    w=' or '.join(f'(bbox.xmin between {x-M} and {x+M} and bbox.ymin between {y-M} and {y+M})' for _,x,y in ks)
    try:return p,c.execute(f"select st_astext(geometry),sources[1].dataset from read_parquet('{U(p)}') where {w}").fetchall()
    except Exception as e:return p,str(e)[:200]
res=[]
with cf.ThreadPoolExecutor(6) as ex:
    for p,r in ex.map(leer,usa.items()):
        if isinstance(r,list):res+=r
        else:print('sin leer',p[-40:],r)
json.dump(res,open(sys.argv[3],'w'));import collections;print('casas',len(res),collections.Counter(x[1] for x in res).most_common(5),f'{time.time()-T:.0f}s')

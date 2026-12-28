"""Arma web/datos.js con las zonas jugables, las localidades y las pruebas.
Uso: armar_web.py <dir exportado> <dir salida> <reglas.pkl> <localidades.json> <proyecto lean> <web>"""
import sys,json,pickle,math,collections,re,unicodedata
ex,sal,reg,loc,lean,web=sys.argv[1:7]
cs=json.load(open(sal+'/casos.json',encoding='utf-8'));cab=json.load(open(sal+'/cabos.json',encoding='utf-8'));aud=json.load(open(sal+'/auditoria.json'))
cer=pickle.load(open(ex+'/cerca.pkl','rb'));ent=pickle.load(open(ex+'/entorno.pkl','rb'));rel,nod=pickle.load(open(reg,'rb'))
pro=collections.defaultdict(list)
for _,t,m in rel:
    if t.get('restriction','').startswith('no_'):
        for v in m:
            if v[2]=='via':pro[v[1]]+=[(f[1],v[1],g[1]) for f in m if f[2]=='from' for g in m if g[2]=='to']
def acceso(t):
    for k in('motorcar','motor_vehicle','vehicle','access'):
        if k in t:return t[k]
    return ''
def sentido(t):
    o=t.get('oneway','')
    if 'oneway:conditional' in t or o in('reversible','alternating'):return 0
    if o in('yes','true','1'):return 1
    if o in('-1','reverse'):return -1
    if o=='no':return 0
    return 1 if t.get('junction') in('roundabout','circular') or t['highway']=='motorway' else 0
ANCHO={'motorway':12,'trunk':11,'primary':10,'secondary':9,'tertiary':8,'service':4.5,'track':3.5}
slug=lambda s:re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()).strip('-')
PUB={'residential','living_street','unclassified','tertiary','secondary','primary'}
zonas=[];vistos=collections.Counter()
for i,c in enumerate(cs):
    W={w:(g,t) for w,g,t in cer[i]};la0,lo0=c['centro'];k=math.cos(math.radians(la0))*111320
    P=lambda la,lo:(round((lo-lo0)*k*5),round((la0-la)*111320*5))   # unidades de 20 cm, y hacia abajo
    zp=[P(la,lo) for w in c['ways'] if w in W for _,la,lo in W[w][0]]
    zn=set(c['nodos']);pz=[P(la,lo) for w in c['ways'] if w in W for r,la,lo in W[w][0] if r in zn] or zp
    M=420*5;x0,x1,y0,y1=min(p[0] for p in pz)-M,max(p[0] for p in pz)+M,min(p[1] for p in pz)-M,max(p[1] for p in pz)+M
    en=lambda p:x0<=p[0]<=x1 and y0<=p[1]<=y1
    uso=collections.Counter()
    for g,t in W.values():
        if acceso(t)=='no':continue
        uso.update(r for r,_,_ in g);uso[g[0][0]]+=1;uso[g[-1][0]]+=1
    ni={};nx=[];nom=[''];ndx={'':0};calles=[];ways=[];wi={}
    def nodo(r,p):
        if r not in ni:ni[r]=len(nx);nx.append(p)
        return ni[r]
    for w,(g,t) in W.items():
        cerr=acceso(t)=='no';n=t.get('name','').split(' - ')[-1];ini=0
        for q in range(1,len(g)):
            if q==len(g)-1 or(not cerr and uso[g[q][0]]>1):
                pts=[P(la,lo) for _,la,lo in g[ini:q+1]]
                if any(map(en,pts)) or g[ini][0] in zn or g[q][0] in zn:
                    if n not in ndx:ndx[n]=len(nom);nom.append(n)
                    if w not in wi:wi[w]=len(ways);ways.append(w)
                    a,b=nodo(g[ini][0],pts[0]),nodo(g[q][0],pts[-1]);d=[]
                    for u,v in zip(pts,pts[1:-1]):d+=[v[0]-u[0],v[1]-u[1]]
                    calles.append([a,b,2 if cerr else sentido(t),ndx[n],ANCHO.get(t['highway'].replace('_link',''),7),wi[w],d])
                ini=q
    cas=[];ver=[];agu=[]
    for t,g in ent.get(i,[]):
        p=[P(*q) for q in g]
        if not any(map(en,p)):continue
        f=[*p[0]]
        for u,v in zip(p,p[1:]):f+=[v[0]-u[0],v[1]-u[1]]
        if 'building' in t:cas.append(f)
        elif t.get('natural') in('wood','scrub','water') or t.get('landuse') in('forest','orchard','grass','recreation_ground') or t.get('leisure') in('park','pitch','garden','golf_course'):
            (agu if t.get('natural')=='water' else ver).append(f)
        elif 'waterway' in t and t['waterway'] in('river','canal','stream','drain','ditch'):agu.append(f+['l'])
    suelta=[x for x in cab[c['modulo']] if 'AGUA' not in x[1] and x[0]<=25]
    obra=[x for x in aud.get(str(i),[]) if x[1] in('construction','raceway')]
    pred=c['privadas']>0 or not set(c['tipos'])<=PUB
    # una calle que muere en una barrera o sigue como peatonal puede tener una salida que el mapa no muestra
    corta=c.get('una_esquina') and(nod.get(c['nodos'][0],(0,0,{}))[2].get('barrier') or any(x[1]=='pedestrian' for x in aud.get(str(i),[])))
    est='predio' if pred else 'dudosa' if suelta or obra or c['salidas_sin_paso'] or corta else 'calle'
    s=slug(c['muni'] or c['prov']);vistos[s]+=1
    if vistos[s]>1:s+=f'-{vistos[s]}'
    src=open(f"{lean}/Transito/Casos/{c['modulo']}.lean",encoding='utf-8').read()
    mu=c['muni'];caba='Autónoma' in c['prov']
    zonas.append(dict(id=s,muni=mu,prov='Ciudad de Buenos Aires' if caba else c['prov'],j='caba' if caba else 'cordoba' if c['prov']=='Córdoba' else 'nacion',est=est,
      suelta=round(suelta[0][0]) if suelta else None,c=[round(la0,5),round(lo0,5)],nombres=[x.split(' - ')[-1] for x in c['nombres']],
      n=nx,nom=nom,k=calles,z=[ni[r] for r in c['nodos'] if r in ni],sem=[ni[r] for r in ni if r in nod and nod[r][2].get('highway')=='traffic_signals'],
      pro=[[wi[a],ni[v],wi[b]] for r in ni for a,v,b in pro.get(r,()) if a in wi and b in wi],cas=cas,ver=ver,agu=agu,mod=c['modulo'],lin=src.count('⟩'),
      faltan=len(set(c['nodos'])-set(ni))))
L=json.load(open(loc,encoding='utf-8'))['localidades'];pv=sorted({x['provincia_nombre'] for x in L});res=[]
for x in L:
    if x['centroide_lat'] is None:continue
    caba='Autónoma' in x['provincia_nombre'];
    if caba:continue
    res.append([x['nombre'],pv.index(x['provincia_nombre']),x['municipio_nombre'] or x['departamento_nombre'] or '',round(x['centroide_lat'],3),round(x['centroide_lon'],3)])
res=[r if r[2]!=r[0] else [r[0],r[1],'',r[3],r[4]] for r in res]
res.append(['Ciudad de Buenos Aires',pv.index(next(p for p in pv if 'Autónoma' in p)),'*',-34.609,-58.444])
js='window.ZONAS='+json.dumps(zonas,ensure_ascii=False,separators=(',',':'))+';\n';open(web+'/zonas.js','w',encoding='utf-8').write(js)
j2='window.PROVINCIAS='+json.dumps(['Ciudad de Buenos Aires' if 'Autónoma' in p else p for p in pv],ensure_ascii=False)+';\nwindow.LOCALIDADES='+json.dumps(res,ensure_ascii=False,separators=(',',':'))+';\n';open(web+'/localidades.js','w',encoding='utf-8').write(j2)
print('zonas.js',len(js)//1024,'KB localidades.js',len(j2)//1024,'KB');print(collections.Counter(z['est'] for z in zonas),'nodos de zona faltantes',sum(z['faltan'] for z in zonas),'semaforos en zona',sum(len(set(z['sem'])&set(z['z'])) for z in zonas),'carteles en zona',sum(any(p[1] in z['z'] for p in z['pro']) for z in zonas))
for z in zonas:
    if z['est']=='calle':print(z['id'],z['prov'],'esquinas',len(z['z']),'casas',len(z['cas']),z['nombres'][:3])

"""Arma lo que baja el sitio con los hallazgos: puntos.js (todos los puntos, por municipio) y d/<municipio>.json (nombres y detalles).
Uso: armar_puntos.py <elegidos.pkl> <veredas.pkl> <localidades.js> <web>"""
import sys,pickle,json,math,re,unicodedata,collections,os,glob,shutil
fe,fp,fl,web=sys.argv[1:5];D=pickle.load(open(fe,'rb'));W=pickle.load(open(fp,'rb'))
t=open(fl,encoding='utf-8').read();PROV=json.loads(re.search(r'window.PROVINCIAS=(\[.*?\]);',t)[1]);LOC=json.loads(re.search(r'window.LOCALIDADES=(\[.*\]);',t,re.S)[1])
merc=lambda a:math.degrees(math.asinh(math.tan(math.radians(a))));L0,L1=-73.7,-53.5;B0,B1=merc(-55.2),merc(-21.7);Q=400
xy=lambda la,lo:(round((lo-L0)/(L1-L0)*1500*Q),round((B1-merc(la))/(B1-B0)*3285*Q))
corto=lambda p:p.split(',')[0]
def pr(p):
    if 'Autónoma' in p:return 'Ciudad de Buenos Aires'
    return corto(p)
IX={corto(p):i for i,p in enumerate(PROV)};slug=lambda s:re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()).strip('-')
M=collections.defaultdict(lambda:{'v':[],'i':[],'t':[],'c':[],'p':[]})
def limpio(s): # el padron abrevia de mil maneras
    s=re.sub(r'(?i)\bj\.? ?de ?inf\.?(?=\s|$)','Jardín de Infantes',s);s=re.sub(r'(?i)\bnro\.?\s*','N° ',s);s=re.sub(r'(?i)\bn[°º]\s*','N° ',s);s=re.sub(r'(?i)\besc\.\s*','Escuela ',s);s=re.sub(r'\bJardin\b','Jardín',s);s=re.sub(r'\bEducacion\b','Educación',s);s=re.sub(r'\bCapacitacion En Transporte y Transito\b','Capacitación en Transporte y Tránsito',s);s=re.sub(r'\bFisica\b','Física',s);s=re.sub(r'\bTecnica\b','Técnica',s)
    s=' '.join(w.upper() if w.count('.')>1 or re.fullmatch(r'(?i)[ivx]{2,}',w) else w[:1]+w[1:].lower() if re.fullmatch(r'[A-ZÁÉÍÓÚ]{2,}\.',w) else w for w in s.split(' '));return re.sub(r'\s+',' ',s).strip().replace('Imec. S.R.L','IMEC S.R.L.')
def poner(k,x,det):
    p=pr(x['prov']);m='Buenos Aires' if p.startswith('Ciudad') else x['muni'];M[p,m][k].append((xy(x['la'],x['lo']),det))
for x in D['vel']:poner('v',x,[limpio(x['n']),x['av'],0 if x['t']=='escuela' else 1,x['otras'],round(x['d']),1 if x['esav'] else 0] if x['t']=='paso' else [limpio(x['n']),x['av'],0,x['otras'],round(x['d'])])
for x in D['izq']:poner('i',x,x['n'])
for x in D['tra']:poner('t',x,x['n'])
def lindo(s):
    s=re.sub(r'\s+',' ',s).strip(' .-"')
    return ' '.join(w if (re.search(r'\d',w) or w in('II','III','IV','I','V')) else (w.lower() if i and w.lower() in('de','del','la','las','los','el','y') else w[:1].upper()+w[1:].lower()) for i,w in enumerate(s.split(' ')))
for x in W['pea']:
    g=[xy(a/1e7,b/1e7) for a,b in x['geo']];o=[*g[0]];[o.extend((b[0]-a[0],b[1]-a[1])) for a,b in zip(g,g[1:])];poner('c',x,[x['n'].split(' - ')[-1].strip(),round(x['l']),o])
for x in W['par']:poner('p',x,[limpio(lindo(x['n'])),x['calle'],round(x['d'])])
una=collections.Counter(('Ciudad de Buenos Aires','Buenos Aires') if 'Autónoma' in p else (pr(p),m) for _,_,p,m in D['una'])
TODO={};shutil.rmtree(web+'/d',ignore_errors=True);os.makedirs(web+'/d');sal=[]
for (p,m),c in sorted(M.items()):
    if p not in IX:print('provincia rara',p);continue
    ident=slug(m+' '+p);fila=[m,IX[p],ident,una[p,m]];det={}
    for k in 'vitcp':
        z=c[k]
        if k=='c':z.sort(key=lambda q:-q[1][1])
        else:z.sort(key=lambda q:(q[0][0]//1200,q[0][1]))
        o=[];a=(0,0)
        for q,_ in z:o+=[q[0]-a[0],q[1]-a[1]];a=q
        fila.append(o);TODO[ident,k]=det[k]=[q[1] for q in z]
    json.dump(det,open(f'{web}/d/{ident}.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'));sal.append(fila)
assert len({f[2] for f in sal})==len(sal)
open(web+'/puntos.js','w',encoding='utf-8').write('window.PUNTOS='+json.dumps(sal,ensure_ascii=False,separators=(',',':'))+';\n')
def joya(m,k,pat,t,d):
    i=next(i for i,x in enumerate(TODO[m,k]) if re.search(pat,str(x[0])));return {'m':m,'k':k,'i':i,'t':t,'d':d}
J=[joya('san-rafael-mendoza','v','Conductores','Una escuela de conductores donde toda velocidad es multa','San Rafael, Mendoza'),
   joya('cordoba-cordoba','p','Tránsito','Un centro de capacitación en tránsito donde es multa frenar en la puerta','Córdoba'),
   {'p':'provincia/mendoza','k':'v','t':'En Mendoza, cruzar cualquier avenida sin semáforo es multa','d':'Vayas a la velocidad que vayas'},
   joya('godoy-cruz-mendoza','c','Mariano Moreno','590 metros caminando para cruzar la calle','Godoy Cruz, Mendoza'),
   joya('cordoba-cordoba','v','Turing','La Escuela Alan Turing tiene un problema sin solución','Córdoba'),
   {'z':'san-ramon-de-la-nueva-oran','k':'s','t':'Un barrio del que no podés salir manejando','d':'Orán, Salta'}]
assert TODO['godoy-cruz-mendoza','c'][J[3]['i']][1]==590
open(web+'/puntos.js','a',encoding='utf-8').write('window.JOYAS='+json.dumps(J,ensure_ascii=False,separators=(',',':'))+';\n')
print('municipios',len(sal),'puntos.js',os.path.getsize(web+'/puntos.js')//1024,'KB','detalles',sum(os.path.getsize(f) for f in glob.glob(web+'/d/*'))//1024,'KB')
hay={(corto(PROV[l[1]]),l[2] or l[0]) for l in LOC};hay|={(p,m) for p,m in hay};falta=[(f[0],PROV[f[1]],sum(map(len,f[4:]))//2) for f in sal if (corto(PROV[f[1]]),f[0]) not in hay and not PROV[f[1]].startswith('Ciudad')]
print('sin localidad con ese municipio',len(falta),sorted(falta,key=lambda x:-x[2])[:25])

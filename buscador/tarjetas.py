"""Una imagen para compartir por municipio y por provincia, con sus calles y sus puntos, y la pagina que la anuncia.
Uso: tarjetas.py <web> <Figtree.ttf> <carpeta con los carteles en png> [solo estos ids]"""
import sys,json,os,re,html,math,collections,time,unicodedata
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont
web,ttf,car=sys.argv[1:4];solo=set(sys.argv[4:]);URL='https://contramano.adelfetner.com'
W,H,X0,S=1200,630,520,2;PISO,MAR,VERDE,TINTA,GRIS,ROJO,AZUL='#eff4f6','#c3e1f0','#d9ebdc','#10293a','#566b78','#dc2430','#1565a5'
P=json.JSONDecoder().raw_decode(open(web+'/puntos.js',encoding='utf-8').read()[len('window.PUNTOS='):])[0]
hay={d:set(re.search(d+r":'([^']*)'",open(web+'/cuadros.js').read())[1].split()) for d in 'tg'}
CIUDAD=json.loads(re.search(r'const CIUDAD = (\{.*?\});',open(web+'/juego.js',encoding='utf-8').read())[1])
_s=open(web+'/localidades.js',encoding='utf-8').read();LOC=json.JSONDecoder().raw_decode(_s[re.search(r'LOCALIDADES\s*=\s*',_s).end():])[0]
_m=lambda a:math.degrees(math.asinh(math.tan(math.radians(a))));lam=lambda la,lo:((lo+73.7)/20.2*1500,(_m(-21.7)-_m(la))/(_m(-21.7)-_m(-55.2))*3285)
POS={}
for l in LOC:POS.setdefault((l[1],l[0]),lam(l[3],l[4]))
mil=lambda n:f'{n:,}'.replace(',','.')
slug=lambda s:re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()).strip('-')
def letra(t,p):f=ImageFont.truetype(ttf,t);f.set_variation_by_axes([p]);return f
def suma(l,k):
    o=[];x=y=0
    for i in range(0,len(l),2):x+=l[i];y+=l[i+1];o.append((x/k,y/k))
    return o
def grupo(P,pos=None):
    C=collections.defaultdict(list)
    for p in P:C[int(p[0]//1.6),int(p[1]//1.6)].append(p)
    v=set();mejor=[];tope=0
    for c in list(C):
        if c in v:continue
        v.add(c);q=[c];g=[]
        while q:
            a,b=q.pop();g+=C[a,b]
            for i in(-1,0,1):
                for j in(-1,0,1):
                    s=(a+i,b+j)
                    if s in C and s not in v:v.add(s);q.append(s)
        d=min(math.dist(p,pos) for p in g) if pos else 99;w=len(g)+(1e6 if len(g)>2 and d<5 else 0)
        if w>tope:tope,mejor=w,g
    return mejor
def mapa(pts,caja,tope,fondo=None):
    w,h=(W-X0)*S,H*S;I=Image.new('RGB',(w,h),PISO if not fondo else MAR);D=ImageDraw.Draw(I);x0,y0,x1,y1=caja;e=min((w-130*S)/max(x1-x0,.01),(h-130*S)/max(y1-y0,.01),tope*S);cx,cy=(x0+x1)/2,(y0+y1)/2
    T=lambda p:((p[0]-cx)*e+w/2,(p[1]-cy)*e+h/2)
    if fondo:
        for nom,fs in fondo:
            for f in fs:D.polygon([T(p) for p in f],fill='#fff' if nom!=fondo[-1][0] else '#dceefa',outline='#c3d0d6')
    else:
        n,Z,K=('t',4,1000) if e/S>=45 else ('g',32,60);cs=[]
        for i in range(int((cx-w/2/e)//Z),int((cx+w/2/e)//Z)+1):
            for j in range(int((cy-h/2/e)//Z),int((cy+h/2/e)//Z)+1):
                if f'{i}-{j}' in hay[n]:cs.append((i,j,json.load(open(f'{web}/{n}/{i}-{j}.json',encoding='utf-8'))))
        U=lambda l,i,j:[T((p[0]+i*Z,p[1]+j*Z)) for p in suma(l,K)]
        def llena(k,col):
            for i,j,d in cs:
                for g in d.get(k,[]):
                    M=Image.new('1',(w,h));m=ImageDraw.Draw(M)
                    for r in g:
                        u=U(r,i,j)
                        if len(u)>2:
                            N=Image.new('1',(w,h)) if len(g)>1 else M;ImageDraw.Draw(N).polygon(u,fill=1)
                            if N is not M:from_=__import__('PIL.ImageChops',fromlist=['x']);M=from_.logical_xor(M,N)
                    D.bitmap((0,0),M,fill=col)
        for k,col in(('m',MAR),('v',VERDE),('a',MAR)):llena(k,col)
        an=[max(a*e/S,b)*S for a,b in((.0125,2.4),(.0095,1.6),(.0068,.9))];L=[(h_,U(l,i,j)) for i,j,d in cs for h_ in(2,1,0) for l in d['c'][h_]];L.sort(key=lambda q:-q[0])
        for h_,u in L:
            if len(u)>1:D.line(u,fill='#c0cfd7',width=round(an[h_]+2.4),joint='curve')
        for h_,u in L:
            if len(u)>1:D.line(u,fill='#fff',width=max(1,round(an[h_])),joint='curve')
    r=(4.6 if len(pts)<400 else 3.6 if not fondo else 2.2)*S
    for p in pts:
        a,b=T(p)
        if -9<a<w+9 and -9<b<h+9:D.ellipse((a-r,b-r,a+r,b+r),fill=ROJO)
    return I.resize((W-X0,H),Image.LANCZOS)
TEXTO={'s':('lugar del que no podés salir','lugares de los que no podés salir'),'v':('lugar donde toda velocidad es multa','lugares donde toda velocidad es multa'),'i':('semáforo donde doblar a la izquierda es multa','semáforos donde doblar a la izquierda es multa')}
manda=lambda n:next(k for k in 'svi' if n.get(k)) # el hallazgo que va en grande, igual que en juego.js
frase=lambda nom,n:f'{nom} tiene {mil(n[manda(n)])} {TEXTO[manda(n)][n[manda(n)]!=1]}'
def partir(D,t,f,w):
    r=[];l=''
    for p in t.split():
        if D.textlength((l+' '+p).strip(),font=f)<=w or not l:l=(l+' '+p).strip()
        else:r.append(l);l=p
    return r+[l]
def tarjeta(sal,nom,n,pts,caja,tope,fondo=None):
    I=Image.new('RGB',(W,H),'#fff');I.paste(mapa(pts,caja,tope,fondo),(X0,0));D=ImageDraw.Draw(I);k=manda(n);tot=n[k]
    D.ellipse((56,52,84,80),fill=ROJO);D.rectangle((61,63,79,69),fill='#fff');D.text((94,66),'Contramano',font=letra(25,600),fill=TINTA,anchor='lm')
    t=60
    while True:
        f=letra(t,600);r=partir(D,f'{nom} tiene',f,X0-92)
        if (len(r)<=3 and max(D.textlength(q,font=f) for q in r)<=X0-92) or t<34:break
        t-=2
    y=122
    for q in r:D.text((54,y),q,font=f,fill=TINTA);y+=round(t*1.08)
    g=letra(150,600);D.text((48,y-14),mil(tot),font=g,fill=ROJO);y+=148;h=letra(36,600)
    for q in partir(D,TEXTO[k][tot!=1],h,X0-96):D.text((56,y),q,font=h,fill=TINTA);y+=43
    I.save(sal,quality=74,optimize=True,progressive=True)
def pagina(sal,titulo,desc,img,hash_,url):
    e=lambda s:html.escape(s,quote=True)
    open(sal,'w',encoding='utf-8').write(f'<!DOCTYPE html><html lang="es-AR"><head><meta charset="utf-8"><title>{e(titulo)}</title><meta name="description" content="{e(desc)}"><meta property="og:title" content="{e(titulo)}"><meta property="og:description" content="{e(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="{URL}{url}"><meta property="og:image" content="{URL}{img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="viewport" content="width=device-width,initial-scale=1"><script>location.replace("/"+(location.hash||"#{hash_}"))</script></head><body><a href="/#{hash_}">{e(titulo)}</a></body></html>')
DESC='Barrios de los que no podés salir manejando y escuelas donde cualquier velocidad es multa. Está demostrado en Lean. Buscá tu ciudad.'
def puntos(q,k):return suma(q[4+'vi'.index(k)],400)
def uno(a):
    q,prov,zs=a;caba=prov.startswith('Ciudad');nom='La Ciudad de Buenos Aires' if caba else CIUDAD.get(q[2],q[0]);n={'s':len(zs),'v':len(q[4])//2,'i':len(q[5])//2};d=f'{web}/c/{q[2]}'
    if zs:pagina(d+'.html',frase(nom,n),DESC,f'/salir/{zs[0]["id"]}.jpg',f'ciudad/{q[2]}',f'/c/{q[2]}');return 0 # la imagen es la de la trampa
    pts=puntos(q,manda(n));g=grupo(puntos(q,'v')+puntos(q,'i'),POS.get((q[1],nom))) or pts;xs=sorted(p[0] for p in g);ys=sorted(p[1] for p in g);c=.05 if len(g)>20 else 0;z=lambda l,t:l[round((len(l)-1)*t)]
    tarjeta(d+'.jpg',nom,n,pts,(z(xs,c)-.1,z(ys,c)-.1,z(xs,1-c)+.1,z(ys,1-c)+.1),420);pagina(d+'.html',frase(nom,n),DESC,f'/c/{q[2]}.jpg',f'ciudad/{q[2]}',f'/c/{q[2]}');return os.path.getsize(d+'.jpg')
def provincia(a):
    nom,ms,formas,zs=a;n={'s':len(zs),**{k:sum(len(q[4+i])//2 for q in ms) for i,k in enumerate('vi')}};s=slug(nom)
    if zs:pagina(f'{web}/p/{s}.html',frase(nom,n),DESC,f'/salir/{zs[0]["id"]}.jpg',f'provincia/{s}',f'/p/{s}');return
    pts=[p for q in ms for p in puntos(q,manda(n))]
    fs=[[nm,[suma(f,4) for f in g]] for nm,g in formas if nm!=nom]+[[nm,[suma(f,4) for f in g]] for nm,g in formas if nm==nom];v=[p for f in fs[-1][1] for p in f];xs=[p[0] for p in v];ys=[p[1] for p in v]
    tarjeta(f'{web}/p/{s}.jpg',nom,n,pts,(min(xs),min(ys),max(xs),max(ys)),60,fs);pagina(f'{web}/p/{s}.html',frase(nom,n),DESC,f'/p/{s}.jpg',f'provincia/{s}',f'/p/{s}')
if __name__=='__main__':
    t0=time.time();os.makedirs(web+'/c',exist_ok=True);pr=json.load(open(car+'/prov.json',encoding='utf-8'));_z=open(web+'/zonas.js',encoding='utf-8').read();ZONAS=json.JSONDecoder().raw_decode(_z[_z.index('=')+1:])[0]
    A=[(q,pr[q[1]],zs) for q in P for zs in [[z for z in ZONAS if z['muni']==q[0] and z['prov'].split(',')[0]==pr[q[1]]]] if (q[4] or q[5] or zs) and (not solo or q[2] in solo)]
    fo=json.load(open(car+'/formas.json',encoding='utf-8'));os.makedirs(web+'/p',exist_ok=True)
    pagina(web+'/papa-noel.html','Papá Noel debe 1.050 litros de nafta en multas','Trineo sin patente, exceso de velocidad y una nariz que no está homologada. La boleta completa, artículo por artículo.','/papa-noel.png','papa-noel','/papa-noel')
    for z in ZONAS:pagina(f"{web}/salir/{z['id']}.html",f"Entrás manejando a este lugar de {z['muni']} y no podés salir",f"{str(z['dentro'])+' construcciones quedan adentro. ' if z['dentro']>4 else ''}Según el mapa, no hay forma legal de salir. Probá vos.",f"/salir/{z['id']}.jpg",z['id'],f"/salir/{z['id']}")
    pagina(web+'/multas.html','¿Cuánto debés en multas?','Tocar bocina para saludar, bajarte por la puerta del conductor: 18 boludeces que son multa en la Argentina. Sumá las tuyas.','/multas.png','multas','/multas')
    with Pool(5) as po:
        po.map(provincia,[(n,[q for q in P if pr[q[1]]==n],fo,[z for z in ZONAS if z['prov'].split(',')[0]==n]) for i,n in enumerate(pr) if not n.startswith('Ciudad') and any(q[1]==i for q in P)] if not solo else [],1)
        b=list(po.imap_unordered(uno,A,8))
    print(len(b),'municipios',sum(b)//1048576,'MB, la mas pesada',max(b)//1024,'KB',f'{time.time()-t0:.0f}s')

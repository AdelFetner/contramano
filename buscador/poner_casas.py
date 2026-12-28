"""Reparte las huellas de casas por zona y cuenta las que solo dan a calles atrapadas.
Uso: poner_casas.py <casas.json> <web>. Reescribe web/zonas.js (campo `dentro`) y web/casas/<zona>.js"""
import sys,json,math,os,re,glob
W=sys.argv[2];src=open(W+'/zonas.js',encoding='utf-8').read();Z=json.loads(src[src.index('=')+1:].rstrip().rstrip(';'))
H=[]
for w,_ in json.load(open(sys.argv[1])):
    m=re.search(r'\(\(([^()]*)\)',w)
    if m:
        p=[tuple(map(float,q.split()[:2])) for q in m[1].split(',')];H.append((sum(a for a,_ in p)/len(p),sum(b for _,b in p)/len(p),p))
H.sort(key=lambda h:h[1]);import bisect;ys=[h[1] for h in H]
os.makedirs(W+'/casas',exist_ok=True);[os.remove(f) for f in glob.glob(W+'/casas/*.js')];tot=0
def dist(px,py,s):
    ax,ay,bx,by=s;dx,dy=bx-ax,by-ay;L=dx*dx+dy*dy;t=max(0,min(1,((px-ax)*dx+(py-ay)*dy)/L)) if L else 0;return math.hypot(px-ax-t*dx,py-ay-t*dy)
for z in Z:
    la0,lo0=z['c'];k=math.cos(math.radians(la0))*111320;zn=set(z['z']);seg=[]
    for a,b,s,_,_,_,d in z['k']:
        if s==2:continue
        p=[z['n'][a]]
        for i in range(0,len(d),2):p.append([p[-1][0]+d[i],p[-1][1]+d[i+1]])
        p.append(z['n'][b]);seg+=[(u[0],u[1],v[0],v[1],a in zn and b in zn) for u,v in zip(p,p[1:])]
    xs=[z['n'][i][0] for i in zn];yy=[z['n'][i][1] for i in zn];M=(330 if z['est']!='predio' else 230)*5
    x0,x1,y0,y1=min(xs)-M,max(xs)+M,min(yy)-M,max(yy)+M;fu=[];de=[]
    for q in H[bisect.bisect_left(ys,la0-y1/5/111320):bisect.bisect_right(ys,la0-y0/5/111320)]:
        cx,cy=(q[0]-lo0)*k*5,(la0-q[1])*111320*5
        if not(x0<=cx<=x1 and y0<=cy<=y1):continue
        g=[(round((a-lo0)*k*5),round((la0-b)*111320*5)) for a,b in q[2]];f=[*g[0]]
        if len(g)>12:g=g[::max(1,len(g)//10)]
        for u,v in zip(g,g[1:]):
            if u!=v:f+=[v[0]-u[0],v[1]-u[1]]
        if len(f)<6:continue
        m,ad=min(((dist(cx,cy,s[:4]),s[4]) for s in seg),default=(9e9,False));(de if ad and m<=40*5 else fu).append(f)
    z['dentro']=len(de);z['cas']=[];js=f'(window.CASAS=window.CASAS||{{}})[{json.dumps(z["id"])}]='+json.dumps([fu,de],separators=(',',':'))+';\n';tot+=len(js);open(f"{W}/casas/{z['id']}.js",'w').write(js)
open(W+'/zonas.js','w',encoding='utf-8').write('window.ZONAS='+json.dumps(Z,ensure_ascii=False,separators=(',',':'))+';\n')
print('casas/',tot//1024,'KB en',len(Z),'archivos');print({z['id']:z['dentro'] for z in Z if z['est']=='calle'})

"""Dibuja las calles de la Argentina como puntos azules. Uso: dibujar_pais.py <pais.npz> <carpeta web>
Hace pais.webp (1500 de ancho, siempre visible) y pais/<columna>-<fila>.webp (6000 de ancho en partes de 1000), que se cargan solas al acercar."""
import sys,os,shutil,numpy as np;from PIL import Image
d=np.load(sys.argv[1]);W=sys.argv[2];m=lambda a:np.degrees(np.arcsinh(np.tan(np.radians(a))))
L0,L1,B0,B1=-73.7,-53.5,-55.2,-21.7;la,lo=m(B1)-m(d['lat'].astype(float)),d['lon'].astype(float)-L0
def pintar(w,tope,g):
    h=round(w*(m(B1)-m(B0))/(L1-L0));n,_,_=np.histogram2d(la,lo,bins=(h,w),range=((0,m(B1)-m(B0)),(0,L1-L0)));return (np.clip(np.log1p(n)/np.log1p(tope),0,1)**g*255).astype(np.uint8)
def guardar(a,f):
    im=np.empty((*a.shape,4),np.uint8);im[...,:3]=(47,120,165);im[...,3]=a;Image.fromarray(im).save(f,quality=60,alpha_quality=70,method=6)
guardar(pintar(1500,60,.62),W+'/pais.webp');a=pintar(6000,9,.7);shutil.rmtree(W+'/pais',ignore_errors=True);os.makedirs(W+'/pais');t=0;hay=[]
for y in range(0,a.shape[0],1000):
    for x in range(0,6000,1000):
        p=a[y:y+1000,x:x+1000]
        if p.shape[0]<1000:p=np.vstack([p,np.zeros((1000-p.shape[0],1000),np.uint8)])
        if p.any():f=f'{x//1000}-{y//1000}';guardar(p,f'{W}/pais/{f}.webp');t+=os.path.getsize(f'{W}/pais/{f}.webp');hay.append(f)
open(W+'/pais/partes.js','w').write('window.PARTES='+repr(' '.join(hay))+';\n');print(a.shape,len(hay),'partes',t//1024,'KB; maxima',max(os.path.getsize(f'{W}/pais/{f}.webp') for f in hay)//1024,'KB');print(' '.join(hay))

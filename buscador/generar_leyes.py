"""Escribe en Lean los hallazgos de todo el pais y el control del plano de cada trampa.
Uso: generar_leyes.py <elegidos.pkl> <casos.json> <cerca.pkl> <trampas.json> <proyecto lean> <veredas.pkl>"""
import sys,pickle,json,math,os,glob
fe,fc,fr,ft,L,fp=sys.argv[1:7];W2=pickle.load(open(fp,'rb'));D=pickle.load(open(fe,'rb'));cs=json.load(open(fc,encoding='utf-8'));cer=pickle.load(open(fr,'rb'));ok=json.load(open(ft,encoding='utf-8'))['modulos']
J={'Santa Fe':'santaFe','Buenos Aires':'buenosAires','Córdoba':'cordoba','Mendoza':'mendoza'};jur=lambda p:'caba' if 'Autónoma' in p else J.get(p,'nacion');B=lambda x:'true' if x else 'false'
os.makedirs(L+'/Transito/Datos',exist_ok=True)
for f in glob.glob(L+'/Transito/Datos/*.lean'):os.remove(f)
idx=[]
def partes(nom,imp,filas,tipo,teo,n):
    for i in range(0,len(filas),n):
        m=f'{nom}{i//n+1}';idx.append(f'Transito.Datos.{m}')
        open(f'{L}/Transito/Datos/{m}.lean','w',encoding='utf-8').write(f'import Transito.{imp}\n/-! Generado por generar_leyes.py. No editar a mano. -/\nnamespace Transito.Datos.{m}\n\ndef lista : List {tipo} := [\n  '+',\n  '.join(filas[i:i+n])+f']\n\n{teo}\n\nend Transito.Datos.{m}\n')
vel=[]
for x in D['vel']:
    if x['t']=='escuela':v,p='avenida','escuela'
    else:v='avenida' if x['esav'] else 'camino';p='pasoLibre' if x['b']=='no' and x['l']=='no' else 'pasoConBarrera'
    vel.append(f"⟨{int(x['cue'])}, .{jur(x['prov'])}, .{v}, .{p}, {math.ceil(x['d']*100)}⟩")
partes('Velocidad','Velocidad',vel,'Lugar','/-- En ninguno de estos lugares hay una velocidad legal. -/\ntheorem ninguna : ∀ l ∈ lista, Imposible l := imposible_de_chequeo (by decide +kernel)',500)
partes('Traba','Prioridad',[f"({x['nodo']}, {x['rumbos']})" for x in D['tra']],'(Nat × Bocas)','/-- Todas estas esquinas se traban si llegan cuatro autos. -/\ntheorem todas : ∀ l ∈ lista, SeTraba l.2 := todas_se_traban (by decide +kernel)',500)
partes('Izquierda','Izquierda',[f"({x['nodo']}, [{', '.join(f'⟨{r}, {B(l)}, {B(s)}⟩' for r,l,s in x['bocas'])}])" for x in D['izq']],'(Nat × List Boca)','/-- En todos estos semaforos hay un giro a la izquierda prohibido sin que lo diga ningun cartel. -/\ntheorem todos : ∀ l ∈ lista, IzquierdaProhibida (redDeCruce l.2) := todas_prohibidas (by decide +kernel)',600)
partes('Cuadra','Peaton',[f"({x['ways'][0]}, {int(x['l']*5)*2})" for x in W2['pea']],'(Nat × Nat)','/-- Via de OpenStreetMap y largo en decimetros. En todas hay un punto desde donde cruzar enfrente obliga a caminar 300 metros o mas. -/\ntheorem todas : ∀ l ∈ lista, CuadraEterna 300 l.2 := eterna_de_chequeo (by decide +kernel)',500)
partes('Parada','Peaton',[f"({int(x['cue'])}, {math.ceil(x['d']*100)})" for x in W2['par']],'(Nat × Nat)','/-- Escuela y centimetros hasta la parada. En la puerta de todas esta prohibido hasta frenar. -/\ntheorem todas : ∀ l ∈ lista, ¬ SePuedeFrenar l.2 0 := no_frenes_de_chequeo (by decide +kernel)',500)
# el plano de cada trampa: tramos de la zona contra toda calle suelta a la vista
os.makedirs(L+'/Transito/Planos',exist_ok=True)
for f in glob.glob(L+'/Transito/Planos/*.lean'):os.remove(f)
NO={'footway','path','cycleway','steps','pedestrian','corridor','bridleway','platform','proposed','raceway','construction'}
for i,c in enumerate(cs):
    m=c['modulo']
    if m not in ok:continue
    la0,lo0=c['centro'];k=math.cos(math.radians(la0))*1113200;P=lambda la,lo:(round((lo-lo0)*k),round((la-la0)*1113200))
    zn=set(c['nodos']);W=set(c['ways']);suyos={r for w,g,_ in cer[i] if any(n in zn for n,_,_ in g) for r,_,_ in g};zona=[];otras=[]
    pz={r:P(la,lo) for w,g,_ in cer[i] for r,la,lo in g if r in zn}
    for w,g,t in cer[i]: # tramos con las dos puntas en la zona; si es una sola esquina, la esquina
        ks=[q for q,(r,_,_) in enumerate(g) if r in zn]
        if w in W and len(ks)>1:
            for q in range(ks[0],ks[-1]):zona.append(P(*g[q][1:])+P(*g[q+1][1:]))
    if not zona:zona=[p+p for p in pz.values()]
    for w,g,t in cer[i]:
        if t.get('highway') in NO or any(r in suyos for r,_,_ in g):continue # las que tocan a las de la zona ya estan en la red
        for a,b in zip(g,g[1:]):
            a,b=P(*a[1:]),P(*b[1:])
            if min(math.hypot(x-(a[0]+(b[0]-a[0])*u/8),y-(a[1]+(b[1]-a[1])*u/8)) for s in zona for x,y in(s[:2],s[2:]) for u in range(9))<2000:otras.append(a+b)
    T=lambda S:'['+', '.join('⟨'+', '.join(map(str,s))+'⟩' for s in S)+']'
    idx.append(f'Transito.Planos.{m}')
    open(f'{L}/Transito/Planos/{m}.lean','w',encoding='utf-8').write(f'import Transito.Mapa\nimport Transito.Casos.{m}\n/-! {c["muni"]}, {c["prov"]}. Generado por generar_leyes.py. No editar a mano. -/\nnamespace Transito.Planos.{m}\n\n/-- Los tramos de la trampa, en decimetros desde su centro. -/\ndef zona : List Tramo := {T(zona)}\n\n/-- Las calles a menos de 200 m que no se unen con ninguna calle de la trampa. -/\ndef otras : List Tramo := {T(otras)}\n\n/-- Ninguna pasa a menos de 40 metros: no hay una salida que el plano se haya olvidado de unir. -/\ntheorem aislada : Aislada 400 zona otras := aislada_de_chequeo (by decide +kernel)\n\nend Transito.Planos.{m}\n')
    print(m,'zona',len(zona),'otras',len(otras))
open(L+'/Transito/Planos/Descartada.lean','w',encoding='utf-8').write('''import Transito.Mapa
/-!
# Por qué la trampa de la Comuna 10 no vale

En OpenStreetMap, la calle 679108075 y la 666938078 se cruzan sin compartir ningún punto. En la calle de verdad se pasa de una a la otra.
-/
namespace Transito.Planos.Descartada

def zona : Tramo := ⟨-75, 30, -113, 47⟩
def otra : Tramo := ⟨-76, 88, -128, -35⟩

theorem se_cruzan : SeTocan zona otra := ⟨TT, UU, by decide +kernel, by decide +kernel, by decide +kernel, by decide +kernel, by decide +kernel, by decide +kernel⟩

/-- El control nuevo la rechaza: no está aislada ni siquiera a un metro. -/
theorem no_aislada : ¬ Aislada 10 [zona] [otra] := by
  intro h
  have := h zona (by simp) otra (by simp) TT UU (by decide +kernel) (by decide +kernel) (by decide +kernel) (by decide +kernel)
  exact absurd this (by decide +kernel)

end Transito.Planos.Descartada
''')
from fractions import Fraction as F
ax,ay,bx,by=-75,30,-113,47;cx,cy,dx,dy=-76,88,-128,-35;den=(bx-ax)*(dy-cy)-(by-ay)*(dx-cx);t=F((cx-ax)*(dy-cy)-(cy-ay)*(dx-cx),den);u=F((cx-ax)*(by-ay)-(cy-ay)*(bx-ax),den);print('cruce',t,u);assert 0<=t<=1 and 0<=u<=1
f=L+'/Transito/Planos/Descartada.lean';s=open(f,encoding='utf-8').read().replace('TT',f'({t})').replace('UU',f'({u})');open(f,'w',encoding='utf-8').write(s);idx.append('Transito.Planos.Descartada')
sobran=[f for f in glob.glob(L+'/Transito/Casos/*.lean') if os.path.basename(f)[:-5] not in ok]
for f in sobran:os.remove(f)
open(L+'/Transito.lean','w',encoding='utf-8').write(''.join(f'import {x}\n' for x in ['Transito.Ley','Transito.Trampa','Transito.Mapa','Transito.Velocidad','Transito.Prioridad','Transito.Izquierda','Transito.Peaton','Transito.Controles']+[f'Transito.Casos.{m}' for m in ok]+idx))
print('modulos',len(idx),'casos sacados',len(sobran))

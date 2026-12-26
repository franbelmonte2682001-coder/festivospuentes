# Municipios que lindan entre sí, a partir de los límites del IGN (es-atlas, CC BY 4.0). Escribe data/vecinos.json {id: [ids]}.
# Uso: python3 herramientas/vecinos.py /ruta/municipalities.json   (con dist/ ya generado: saca los municipios del mapa del sitio)
import json,re,sys,unicodedata,collections
PROV={'andalucia':'04 11 14 18 21 23 29 41','aragon':'22 44 50','asturias':'33','baleares':'07','canarias':'35 38','cantabria':'39','castilla-la-mancha':'02 13 16 19 45','castilla-y-leon':'05 09 24 34 37 40 42 47 49','cataluna':'08 17 25 43','extremadura':'06 10','galicia':'15 27 32 36','madrid':'28','murcia':'30','navarra':'31','pais-vasco':'01 20 48','la-rioja':'26','comunidad-valenciana':'03 12 46','ceuta':'51','melilla':'52'}
CC={p:c for c,v in PROV.items() for p in v.split()}
def sl(s):
    s=unicodedata.normalize('NFD',s.lower());s=''.join(c for c in s if unicodedata.category(c)!='Mn')
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')
def formas(n):
    o=[]
    for x in [n]+re.split(r'\s*/\s*',n):
        m=re.match(r"^(.*), (.*)$",x)
        if m: x=(m[2]+m[1]) if m[2].endswith("'") else f'{m[2]} {m[1]}'
        o+=[sl(x),sl(x)+'-capital']
    return o
t=json.load(open(sys.argv[1]));g=t['objects']['municipalities']['geometries']
ids=set()
for f in('ciudades','municipios'):
    ids|={tuple(u.strip('/').split('/')[-2:]) for u in re.findall(r'<loc>https://festivospuentes.com(/calendario-laboral-2027/[^<]+)</loc>',open(f'dist/sitemap-{f}.xml').read())}
gi={}
for k,x in enumerate(g):
    c=CC.get(x['id'][:2]);
    if not c: continue
    for f in formas(x['properties']['name']):
        if (c,f) in ids: gi.setdefault((c,f),[]).append(k);break
uno={v[0]:f'{k[0]}-{k[1]}' for k,v in gi.items() if len(v)==1}
arcs=collections.defaultdict(set)
def rec(a,k):
    for x in a:
        if isinstance(x,list): rec(x,k)
        else: arcs[x if x>=0 else ~x].add(k)
for k,x in enumerate(g): rec(x.get('arcs',[]),k)
v=collections.defaultdict(set)
for s in arcs.values():
    for a in s:
        for b in s:
            if a!=b and a in uno and b in uno: v[uno[a]].add(uno[b])
json.dump({k:sorted(x) for k,x in sorted(v.items())},open('data/vecinos.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(ids),'municipios;',len(uno),'casados;',len(v),'con vecinos')
n=[k for k in ids if f'{k[0]}-{k[1]}' not in v];print(len(n),n[:25])
for k in open('data/municipios-a-fondo.txt').read().split(): print(k[9:],len(v.get(k,[])),end='; ')
print('\n',v['cataluna-viladecans'],v['cataluna-tortosa'])

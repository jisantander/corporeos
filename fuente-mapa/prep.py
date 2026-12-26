import pyarrow.parquet as pq, json, math, random, re
from shapely import wkb, box
from shapely.ops import unary_union
LON0,LAT0=-70.6200,-33.4289
KX=111320*math.cos(math.radians(LAT0)); KY=110900
B=(-70.640,-33.449,-70.595,-33.412); bb=box(*B)
def xy(lon,lat): return round((lon-LON0)*KX*10),round((lat-LAT0)*KY*10)   # decimetros, y=norte
def ring(cs):
    out=[];px=py=0
    for i,(a,b,*_) in enumerate(cs):
        x,y=xy(a,b)
        if i and x==px and y==py: continue
        out+= [x-px,y-py]; px,py=x,y
    return out
def tags(x): return dict(x.get('source_tags') or [])
def polys(g):
    if g.geom_type=='Polygon': return [g]
    if g.geom_type in('MultiPolygon','GeometryCollection'): return [p for q in g.geoms for p in polys(q)]
    return []
def rows(name,rs):
    open(f'app/mapa/{name}.json','w').write('[\n'+',\n'.join(json.dumps(r,separators=(',',':'),ensure_ascii=False) for r in rs)+'\n]')
    print(name,len(rs))
import os; os.makedirs('app/mapa',exist_ok=True)
random.seed(4)
R=[]
for x in pq.read_table('data/building.parquet',columns=['geometry','height','num_floors','names']).to_pylist():
    for g in polys(wkb.loads(x['geometry'])):
        g=g.simplify(4e-6)
        if not g.exterior: continue
        area=g.area*KX*KY
        if area<18 or not g.centroid.within(bb): continue
        h=x['height'] or (x['num_floors'] or 0)*3
        real=1 if h else 0
        if not h: h=random.choice([4,5,6]) if area<260 else random.choice([6,9,12,15,21]) if area<900 else random.choice([9,12,15])
        cs=list(g.exterior.coords)[:-1]
        if g.exterior.is_ccw is False: cs=cs[::-1]
        R.append([round(h)]+ring(cs))
rows('edificios',R)
cls={'primary':4,'secondary':3,'tertiary':2,'residential':1,'living_street':1,'unclassified':1,'unknown':1,'motorway':4,'pedestrian':1,'service':0,'footway':-1,'path':-1,'steps':-1,'track':-1,'cycleway':-1}
R=[]
for x in pq.read_table('data/segment.parquet').to_pylist():
    if x['subtype']!='road' : continue
    fl=x.get('road_flags') or []
    tun=any('is_tunnel' in (f['values'] or []) for f in fl); 
    g=wkb.loads(x['geometry'])
    if tun or not g.intersects(bb): continue
    cs=list(g.coords)
    r=ring(cs)
    R.append([cls.get(x['class'],0) , (x['names'] or {}).get('primary') or '' if cls.get(x['class'],0)>0 else '']+r)
rows('calles',R)
R=[]
for x in pq.read_table('data/land_use.parquet').to_pylist():
    k={'park':'p','garden':'p','grass':'p','dog_park':'p','plaza':'z','pedestrian':'z','pitch':'c','playground':'p','theme_park':'p','nature_reserve':'','flowerbed':'p','zoo':'p'}.get(x['class'],'')
    if not k: continue
    for g in polys(wkb.loads(x['geometry']).intersection(bb)):
        if g.area*KX*KY<30: continue
        R.append([k]+ring(list(g.simplify(5e-6).exterior.coords)[:-1]))
for t in ('land','water'):
  for x in pq.read_table(f'data/{t}.parquet').to_pylist():
    k={'wood':'p','forest':'p','grassland':'p'}.get(x['class'],'') if t=='land' else ('' if x['class'] in('swimming_pool',) else 'a')
    if not k: continue
    for g in polys(wkb.loads(x['geometry']).intersection(bb)):
        if g.area*KX*KY<30: continue
        R.append([k]+ring(list(g.simplify(5e-6).exterior.coords)[:-1]))
R.sort(key=lambda r:'pzca'.index(r[0]))
rows('suelo',R)
W=[x for x in pq.read_table('data/water.parquet').to_pylist()]
for x in W:
    g=wkb.loads(x['geometry']); 
    if x['class'] in('river','canal','water'): print(x['class'],g.geom_type,(x['names'] or {}).get('primary'),round(g.intersection(bb).area*KX*KY))
SP={'jubaea':'j','phoenix':'d','washingtonia':'d','trachycarpus':'d','jacaranda':'v','jacarandá':'v','araucaria':'r','quillaja':'q','vachellia caven':'e','acacia caven':'e','schinus':'s','erythrina':'c','brachychiton disc':'b','platanus':'o','liquidambar':'l'}
R=[];flo={}
for x in pq.read_table('data/land.parquet').to_pylist():
    if x['subtype']!='tree': continue
    g=wkb.loads(x['geometry'])
    if g.geom_type!='Point' or not g.within(bb): continue
    t=tags(x); s=(t.get('species') or t.get('species:es') or t.get('genus') or '').lower()
    k=next((v for a,v in SP.items() if s.startswith(a)),'')
    X,Y=xy(g.x,g.y); R.append([X,Y,k]); flo.setdefault(s,[]).append((round(X/10),round(Y/10)))
rows('arboles',R)
for s in flo:
    if re.match('jubaea|jacar|quilla|vachellia|acacia caven|araucaria|schinus molle|erythrina|maytenus|phytolacca|beilsch|crypto',s): print(s,len(flo[s]),flo[s][:40])
# puntos de flora: árboles con especie registrada en OpenStreetMap
ID=[('jubaea chil','palma'),('quillaja','quillay'),('araucaria araucana','araucaria'),('cryptocarya alba','peumo'),('vachellia caven','espino'),('acacia caven','espino'),('schinus molle','pimiento'),('jacarand','jacaranda'),('platanus','platano')]
rows('flora',[[i,x,y] for s in flo for a,i in ID if s.startswith(a) for x,y in flo[s]])
# árboles decorativos dentro de los bosques del cerro
from shapely.geometry import Point
E2=[]
for x in pq.read_table('data/land.parquet').to_pylist():
    if x['class'] in('wood','forest'):
        for g in polys(wkb.loads(x['geometry']).intersection(bb)):
            n=min(900,int(g.area*KX*KY/260)); a,b,c,d=g.bounds; k=0
            for _ in range(n*3):
                if k>=n: break
                p=Point(random.uniform(a,c),random.uniform(b,d))
                if g.contains(p): X,Y=xy(p.x,p.y); E2.append([X,Y,'']); k+=1
rows('bosque',E2[:6000])
# árboles decorativos en las veredas (no están en OpenStreetMap; solo dan ambiente)
from shapely.strtree import STRtree
gs=[g for x in pq.read_table('data/building.parquet',columns=['geometry']).to_pylist() for g in polys(wkb.loads(x['geometry']))]
tr=STRtree(gs)
for x in pq.read_table('data/segment.parquet').to_pylist():
    c=x['class']
    if x['subtype']!='road' or c not in('residential','tertiary','secondary','primary') or random.random()<.12: continue
    g=wkb.loads(x['geometry']).intersection(bb)
    if g.geom_type!='LineString': continue
    P=[((a-LON0)*KX,(b-LAT0)*KY) for a,b,*_ in g.coords]; off={'residential':7.4,'tertiary':8.8,'secondary':10.4,'primary':12}[c]; r=12
    for (ax,ay),(bx,by) in zip(P,P[1:]):
        l=math.hypot(bx-ax,by-ay)
        while r<l-8:
            for s in(-1,1):
                if random.random()<.25: continue
                X=ax+(bx-ax)*r/l-(by-ay)/l*off*s; Y=ay+(by-ay)*r/l+(bx-ax)/l*off*s
                q=Point(X/KX+LON0,Y/KY+LAT0)
                if not len(tr.query(q,predicate='within')): E2.append([round(X*10),round(Y*10),random.choice(['','o','o','b','l'])])
            r+=random.uniform(17,30)
        r=max(6,r-l)
rows('bosque',E2)

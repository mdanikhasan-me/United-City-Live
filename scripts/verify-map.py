"""Check the triangulated surfaces and the published footprints together."""
import json
from pathlib import Path
import numpy as np
from shapely import Point, Polygon, LineString, union_all, box, transform, get_parts
from shapely.affinity import rotate
from shapely.geometry import shape

data=json.loads(Path('assets/data.json').read_text())
rows=json.loads(Path('assets/UnitedCity.geojson').read_text())['features']
def local(row):
    return transform(shape(row['geometry']),lambda v:(v-np.array([90.44967,23.79877]))*np.array([101896,110755]))
def polygon(key):
    return union_all([Polygon(np.array(t).reshape(3,2)) for t in data[key]])
def rect(x,y,w,h,a):
    return rotate(box(x-w/2,y-h/2,x+w/2,y+h/2),a)

brick=polygon('brickRoad')
mud=polygon('mudRoad')
roads=polygon('road').union(brick)
for p in [(-274,-153),(-46,-118),(-120,-169),(-38,-185),(-115,89),(-525,-250),(-178,-235)]:
    assert brick.contains(Point(*p)), ('Missing brick', p)
for p in [(-142,-88),(-154,-36),(-269,38),(-267,8),(-227,-95),(-142,56)]:
    assert mud.contains(Point(*p)), ('Missing earth', p)
assert mud.intersection(roads).area<.001
assert roads.contains(Point(-107,311)) and roads.contains(Point(-170,3442))
assert not brick.intersects(Point(-100,168))
water=polygon('water')
homes=[local(r) for r in rows if r['properties']['kind']=='design envelope']
background=[rect(*p[:5]) for p in data['skyline']]
assert len(homes)==6+sum(len(data[k]) for k in ("blocks","village","towers")) and len(background)>800
assert all(p.intersection(roads).area<.01 for p in homes+background)
assert all(p.disjoint(water) for p in background)
assert max(g.area for g in get_parts(roads))>roads.area*.999
print(len(homes),'design envelopes and',len(background),'background footprints clear of pavement')
# The same open channel must reach both sides of the university, the
# western crossing, L Block basin and the bend beyond the palace.
through=[(-477,69),(-424,185),(-101,220),(39,192),(70,0),(13,275),(206,471),(466,521),(647,582),(733,698)]
assert any(all(g.contains(Point(*p)) for p in through) for g in get_parts(water.buffer(-3.6)))
assert polygon('ground').intersection(water).area < .01
for p in [(205,203),(206,192),(561,328),(743,356),(1150,356),(572,81)]:
    assert roads.contains(Point(*p)), ('Missing approach',p)
west=Point(-435,123.5)
axis=local(rows[5])
divider=union_all([rect(x,y,l+.025,width,a) for x,y,a,l,width in data['median'] if width==3.45])
for sample in np.arange(-22,22,.12):
    assert divider.contains(axis.interpolate(axis.project(west)+sample))
assert roads.intersection(rect(-431,124,45,44,7.07)).difference(axis.buffer(13.02)).area<.01
assert any(g.contains(Point(-477,69)) and g.contains(Point(-424,185)) for g in get_parts(water))
for x,y,a,l,width,id_ in data['decks']:
    deck=rect(x,y,l,width,a)
    assert roads.intersection(deck).area/deck.area>.99,id_
    assert deck.intersection(water).area>60,id_
for key in ['blocks','village','towers']:
    assert all(rect(*p[:5]).intersection(roads).area<.01 for p in data[key]),key
for x in np.arange(151,299,.5):
    probe=LineString([(x,-445),(x,-378)])
    cut=roads.intersection(probe)
    assert cut.geom_type=='LineString' and cut.length>5.5,(x,cut)
assert len(data['decks'])==7
# Include the widened divider and shoulders at each bridge. All other
# streets and sidewalks must stay on the dry side of the bank.
crossings=union_all([rect(x,y,length+16,width+5,a) for x,y,a,length,width,_ in data['decks']])
off_bridge=water.difference(crossings)
for surface in (roads,polygon('walk'),polygon('raisedWalk'),mud):
    overlap=surface.intersection(off_bridge)
    assert overlap.area<.01,('Street over water',overlap.area,overlap.bounds)
print('No road or sidewalk over open water outside the bridge approaches')
joined=LineString([(-146,219),(-68,221)]).buffer(11)
assert water.contains(joined) and polygon('ground').intersection(joined).area<.001
assert all(not joined.contains(Point(*t[:2])) for t in data['trees']+data['reed'])
print('All seven decks span water, continuous western median and one through road at south approach')


junction=axis.project(Point(-99.5,171))
for delta in np.arange(-23,23,.2):
    assert divider.contains(axis.interpolate(junction+delta))
lanes=roads.difference(union_all([rect(x,y,l,w,a)for x,y,a,l,w in data['median']]))
queue=data['parkedRickshaws'][:8]+data['parkedRickshaws'][15:19]
parked=[rect(x,y,w,h,a) for rows,w,h in [(queue,1,2.5),(data['opposite'],3.01,10.62),(data['privateCars'],2.04,4.97)] for x,y,a in rows]
assert len(parked)==25
sidewalk=polygon('walk')
for i,footprint in enumerate(parked):
    assert lanes.contains(footprint) and sidewalk.disjoint(footprint),i
    assert all(g.disjoint(footprint) for g in parked[:i])
assert all(-31<x<-20 and -172<y<-134 for x,y,a in queue)
for ident,kind,pts in data['lanes']:
    path=LineString(pts)
    buffer=.67 if ident in (3,7) or kind=='pedal' else 1.29
    assert path.difference(lanes.buffer(-buffer)).length<.01,(ident,kind)
    assert min(path.distance(g) for g in parked)>buffer,(ident,kind)
for direction in [-1,1]:
    a=np.radians(17.35)
    for offset,y,w,h in [(4.5,0,.91,1.05),(5.95,-3,2,.74)]:
        x=direction*offset
        assert roads.disjoint(rect(-109.15+x*np.cos(a)-y*np.sin(a),132+x*np.sin(a)+y*np.cos(a),w,h,17.35))
assert polygon('parkPath').disjoint(water)
print('Madani divider, lane clearances, roadside queue, gate posts and park paths OK')

walks=polygon("parkPath")
assert "benches" not in data
clearing=Point(*data["canalGroup"])
assert walks.distance(clearing)>1.8 and water.distance(clearing)>3
from shapely import contains_xy
brush=np.array(data['brush'])
assert set(brush[:,3])=={0,1,2,3}
assert not any(contains_xy(walks.union(water).union(roads),brush[:,0]*.1,brush[:,1]*.1))
assert min(np.linalg.norm(brush[:,:2]*.1-data['canalGroup'],axis=1))>3.2
print(len(brush),'scrub and reed clumps clear of the paths, roads, canal and gathering spot')

raised=polygon('raisedWalk')
practice=polygon('loop')
assert raised.difference(sidewalk.buffer(.007)).area<.01
assert raised.intersection(polygon('earth')).area==0
assert raised.difference(axis.buffer(14.19).union(local(rows[6]).buffer(8.48))).area<.01
assert practice.distance(roads)<.01 and practice.disjoint(raised)
assert practice.disjoint(polygon('circuit')) and len(practice.interiors)==1
assert min(practice.distance(Point(*t[:2])) for t in data['trees'])>=2
print('Two main roads have raised slabs. Practice loop is connected and clear of trees.')

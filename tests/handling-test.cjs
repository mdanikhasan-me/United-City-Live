const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require('../.build/three.cjs');
const code=['traffic','terrain','handling'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n');
const boundary=fs.readFileSync('src/drains.js','utf8').split('function drains()')[0];
const run=new Function('THREE','mapData','edges',code+'\n'+boundary+';const car=makeCar(edges);return {car,drivers,junctions,drive,madaniDecks,deckPoint,register(){playerObstacle=car.c}}');
const map=require('../assets/data.json'),edges=require('../assets/edges.json');
const scene=run(THREE,structuredClone(map),edges),{car,drivers,drive}=scene,c=car.c;
const dt=1/120;
// Both directions on both bridges. Remove live vehicles for this static
// clearance check so a rider ahead cannot be mistaken for a hidden kerb.
{
 const {car,drivers,madaniDecks,deckPoint}=run(THREE,structuredClone(map),edges);
 drivers.length=0;
 assert.equal(madaniDecks.length,4);
 for(const d of madaniDecks){
  const c=car.c;
  car.spawn();
  function place(u,n){
   [c.x,c.y]=deckPoint(d,u,n);c.angle=Math.atan2(-d.c,d.s)
  }
  for(let i=-d.half-4;i<=d.half+4;i+=.25)for(const n of [6.01,6.39,6.77]){
   place(i,n);assert(!car.blocked(),'Rickshaw lane obstruction '+[d.id,i,n]);
   assert(car.paved(c.x,c.y),'Missing asphalt '+[d.id,i,n])
  }
  for(const n of [4.5,8.28]){place(0,n);assert(car.blocked(),'Missing barrier '+[d.id,n])}
  place(-d.half-4,6.39);c.v=10;
  for(let i=0;i<2200&&c.distance<2*d.half+8;i++){
   car.step(dt,.19,0,0,0);
   assert(!c.hit&&c.dirt<.01,'Kerb contact or unpaved deck '+[d.id,c.distance,c.hit,c.dirt])
  }
  assert(c.distance>=2*d.half+8,'Car did not clear deck '+d.id);
 }
}
car.spawn();scene.register();assert(!car.blocked());assert.equal(c.x,-76.5);
const initial=[c.x,c.y,c.angle];
for(const [x,y] of [[-275,-153],[-115,89],[-107,311],[-83,2400],[-174,3442],[-636,122]])assert(car.paved(x,y),'Grip at '+[x,y]);
for(const [x,y] of [[-153,-36],[-268,38],[-142,-88]])assert(!car.paved(x,y),'Construction track at '+[x,y]);
for(let i=0;i<1200;i++){
 if(i%2===0){drive(1/60);car.refresh()}
 car.step(dt,0,0,0,0);
}
assert.deepEqual([c.x,c.y,c.angle],initial);
for(let i=0;i<120*8;i++){
 if(i%2===0){drive(1/60);car.refresh()}
 car.step(dt,1,0,0,0)
}
assert(c.distance>45);
car.spawn();assert.deepEqual([c.x,c.y,c.angle],initial);
// The centreline of the practice loop is packed earth, even on the map.
Object.assign(c,{x:358.817,y:205.287,angle:-Math.PI/2,v:0,dirt:0});
car.refresh();
for(let i=0;i<60;i++)car.step(dt,0,0,0,0);
assert(c.dirt>.97,'Dirt loop should lower grip');
// Isolate motion and contacts from traffic by running on an empty test straight.
const testMap=structuredClone(map);
testMap.trees=[];testMap.raisedWalk=[];testMap.road=[[500,500,940,500,940,540],[940,540,500,540,500,500]];
const straight=run(THREE,testMap,[[500,500,940,500]]);
straight.drivers.length=0;
const racer=straight.car,r=racer.c;
function reset(y=510,speed=0,heading=-Math.PI/2){
 racer.spawn();Object.assign(r,{x:500,y,v:speed,angle:heading,gear:speed>21?2:1});racer.refresh()
}
function simulate(seconds,gas,brake,turn,hand=0){
 for(let n=0;n<Math.round(seconds*120);n++)racer.step(dt,gas,brake,turn,hand,true)
}
reset();r.x+=10;simulate(.1,1,0,0);
assert(r.v>.25,'Throttle should build force on a short tap');
reset(510,20);r.x+=10;simulate(.1,0,1,0);
assert(r.v<19.2,'A short brake press should already be slowing the car');
reset();simulate(6.7,1,0,0);
assert(r.gear===2&&r.v>27&&r.v<33);
const top=r.v,from=r.x;
for(let i=0;i<120*5&&r.v>.2;i++)racer.step(dt,0,1,0,0);
const distance=r.x-from;
assert(distance>29&&distance<60&&r.v<.3);
reset(510,20);simulate(.22,.38,0,1);simulate(.55,.38,0,0);
const laneChange=r.y-510;
assert(laneChange>0&&laneChange<3.5&&Math.abs(r.yaw)<.15);
reset(501.22,20,-Math.PI/2-.1);simulate(.42,0,0,0);
const scrape=r.v;
assert(r.y>500.89&&scrape>17&&!racer.blocked(),'Scrape retains momentum');
reset(505,20,-Math.PI);simulate(.6,0,0,0);
assert(r.y>=502.12&&Math.abs(r.v)<1.6,'Do not cross a road boundary');
reset(510,20);racer.near.push({x:505,y:510,angle:r.angle,width:.92,half:2.1,speed:12});
simulate(.05,0,0,0);
assert(r.v>10.8&&r.v<12.25,'Front contact with a moving car');
// Unlike the fixed velocity proxy above, actors belonging to a lane can
// be pushed. Replay impacts in free space without an AI braking input.
function contactRun(type,offset=0){
 reset(519,22);r.x=570;
 const other={x:575.4,y:519+offset,speed:10,angle:r.angle,width:.94,half:2.19,lane:{},type};
 racer.near.push(other);
 let hit,tilt=0;
 for(let i=0;i<180;i++){
  other.x+=other.speed*dt;
  racer.step(dt,0,0,0,0);
  if(r.hit&&!hit)hit={speed:r.v,other:other.speed,yaw:r.yaw};
  tilt=Math.max(tilt,Math.abs(r.pitch));
  assert(!racer.overlap(other),'Penetration after traffic impact');
 }
 assert(hit&&r.strike===1&&other.reaction>0&&other.braking,'A single impact moves both vehicles');
 assert(tilt>.01&&Math.abs(r.pitch)<.01&&Math.abs(r.yaw)<.01,'Suspension and rotation settle');
 return hit
}
const sedan=contactRun(0),coach=contactRun(4),motorcycle=contactRun(7);
assert(coach.speed<sedan.speed&&sedan.speed<motorcycle.speed&&sedan.speed>13);
assert(sedan.other>sedan.speed&&sedan.other<22&&Math.abs(sedan.yaw)<.001);
const left=contactRun(0,.85),right=contactRun(0,-.85);
assert(left.yaw>.25&&Math.abs(left.yaw+right.yaw)<1e-5,'Mirrored hits rotate in opposite directions');
for(const a of [.065,.1,.23,.6]){
 reset(501.8,22,-Math.PI/2-a);r.x=550;
 let peak=0;
 for(let i=0;i<180;i++){
  racer.step(dt,0,0,0,0);peak=Math.max(peak,r.yaw);
  assert(!racer.blocked()&&r.y>500.89,'A scrape stays on the road')
 }
 assert(peak>.12&&r.strike===1&&r.v>22*Math.cos(a)*.66,'A scrape carries speed without repeated crash effects')
}
reset(516,61,-Math.PI);r.x=550;simulate(.7,0,0,0);
assert(r.y>502.12&&r.strike===1&&Math.abs(r.v)<2.6,'High speed impact has limited rebound');
reset();assert(!r.strike&&!r.settling&&!r.scrub&&!r.hit,'Reset clears shock and scrape');
reset(538,16,0);r.x=530;simulate(.8,0,0,0);
console.log("dirt",r.v,r.y,r.dirt);assert(r.y>547&&r.v>8&&r.v<15&&r.dirt>.94,'Dirt slows the car without blocking the shoulder');
reset(510,14);simulate(1,0,0,1,1);assert(r.slip>.45&&r.v<13);
reset(520);r.x+=10;simulate(.7,1,0,0);simulate(.3,1,0,1);
simulate(.6,1,0,0,1);
assert.equal(r.v,0,'Handbrake should hold the car at parking speed, even with W held');
// A powered corner must remain recoverable without lifting or using the handbrake.
for(const direction of [-1,1]){
 reset(520,12);r.x+=10;simulate(.8,1,0,0);simulate(1,1,0,direction);
 assert(!r.hit&&!r.dirt&&r.yaw*direction>.28,'Turn under power on asphalt');
 assert(Math.abs(r.lateral)<3,'Rear axle breaks away under power: '+r.lateral);
 simulate(.7,1,0,0);
 assert(Math.abs(r.lateral)<.45&&Math.abs(r.yaw)<.045,'Settle on releasing steering')
}
// At highway speed a quick key press should trim the line without a large swerve.
reset(520,25);simulate(10/120,.4,0,1);simulate(110/120,.4,0,0);
assert(r.y-520>.19&&r.y-520<.51,'Short correction: '+(r.y-520));
reset(520,20);simulate(.4,.4,0,1);simulate(.5,0,1,1);
assert(r.yaw>.2&&Math.abs(r.lateral)<3&&r.v<17,'Braking should leave grip for steering');
reset(520,12);simulate(.5,1,0,0);simulate(.7,0,0,0);
assert(r.spin>2*Math.PI,'Wheel interpolation must not run backwards at a revolution');
console.log({fixedStart:initial,topKmh:top*3.6,stopMetres:distance,tapMetres:laneChange,scrapeKmh:scrape*3.6});

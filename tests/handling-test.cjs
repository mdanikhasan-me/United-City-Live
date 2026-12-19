const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require('../.build/three.cjs');
const code=['traffic','handling'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n');
const boundary=fs.readFileSync('src/drains.js','utf8').split('function drains()')[0];
const run=new Function('THREE','mapData','edges',boundary+code+';const car=makeCar(edges);return {car,drivers,junctions,drive,register(){playerObstacle=car.c}}');
const map=require('../assets/data.json'),edges=require('../assets/edges.json');
const scene=run(THREE,structuredClone(map),edges),{car,drivers,drive}=scene,c=car.c;
const dt=1/120;
car.spawn();scene.register();assert(!car.blocked());assert.equal(c.x,-76.5);
const initial=[c.x,c.y,c.angle];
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
 for(let n=0;n<Math.round(seconds*120);n++)racer.step(dt,gas,brake,turn,hand)
}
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
reset(538,16,0);r.x=530;simulate(.8,0,0,0);
console.log("dirt",r.v,r.y,r.dirt);assert(r.y>547&&r.v>8&&r.v<15&&r.dirt>.94,'Dirt slows the car without blocking the shoulder');
reset(510,14);simulate(1,0,0,1,1);assert(r.slip>.45&&r.v<13);
console.log({fixedStart:initial,topKmh:top*3.6,stopMetres:distance,tapMetres:laneChange,scrapeKmh:scrape*3.6});

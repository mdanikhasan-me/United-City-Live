const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require('../.build/three.cjs');
function test(){
 const total=drivers.length+busDepot.length;
 const id=Number(process.argv[2]||0),kind=process.argv[3]||'main',lane=junctions[id][kind];
 const v=lane.queue[Math.floor(lane.queue.length*.45)];
 playerObstacle={x:v.x,y:v.y,angle:v.angle,v:0,width:.91,half:2.13,lateral:0};
 // Place it in the gap ahead of an existing vehicle.
 playerObstacle.x-=Math.sin(v.angle)*10; playerObstacle.y+=Math.cos(v.angle)*10;
 const start=playerObstacle;
 let peak=0,maxRun=0,late=0,stored=0,snapshot=[];
 for(let t=0;t<30*420;t++){
  if(t===30*300)playerObstacle=null;
  drive(1/30);
  if(t%30)continue;
  const queue=lane.queue.filter(u=>u.speed<1.1&&u.waiting>4);
  const n=queue.length;
  peak=Math.max(n,peak);if(t>30*180&&t<9000)late=Math.max(late,n);
  const all=[...drivers,...offDuty,...busDepot,...(typeof heldDrivers!=='undefined'?heldDrivers:[])];
  assert.equal(new Set(all).size,total);assert.equal(all.length,total);
  assert.equal(lanes.reduce((sum,l)=>sum+l.queue.length,0),drivers.length);
  stored=Math.max(stored,total-drivers.length-busDepot.length-offDuty.length);
  if(!(t%900))snapshot.push(n);
  for(let l of lanes)for(let i=1;i<l.queue.length;i++)assert(l.queue[i].s>=l.queue[i-1].s);
 }
 console.log({id,kind,total,peak,late,stored,snapshot,active:drivers.length});
 assert(late<=12,'A parked player should not fill the road');
 assert.equal(drivers.length+busDepot.length,total,'Drivers must return after clearance')
}
new Function('mapData','THREE','assert','process',fs.readFileSync('src/traffic.js','utf8')+'\n('+test.toString()+')()')(require('../assets/data.json'),THREE,assert,process);

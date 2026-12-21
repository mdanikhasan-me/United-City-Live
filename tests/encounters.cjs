const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require('../.build/three.cjs');
const code=['traffic','terrain','handling'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n');
const boundary=fs.readFileSync('src/drains.js','utf8').split('function drains()')[0];
const execute=new Function('THREE','mapData','assert',code+'\n'+boundary+'\n('+test.toString()+')()');
execute(THREE,structuredClone(require('../assets/data.json')),assert);
function test(){
 const dt=1/30,source=junctions[0].main,dest=junctions[1].main;
 const actor=source.queue.find(v=>v.type===0),blocker=dest.queue[0];
 const rest={...actor};
 const car=makeCar([]),c=car.c;
 function arrange(type,speed=5){
  for(const l of lanes)l.queue.length=0;
  drivers.length=0;trafficClock=0;playerObstacle=null;
  Object.assign(actor,rest,{type,speed,lane:source,s:laneAt(source,162).s,side:0,lean:0,segment:1,
   half:[2.16,2.475,2.7,3.785,5.05,1.4,1.265,1.045][type],change:null,filtering:false,
   recoil:null,braking:false,waiting:0,reactedAt:-10,cooldown:0});
  drivers.push(actor);source.queue.push(actor);placeDriver(actor);
  const a=actor.angle,x=-Math.sin(a),y=Math.cos(a);
  return {a,x,y}
 }
 function strike(type,closing=13,off=.3){
  const {a,x,y}=arrange(type);
  car.spawn();
  const d=actor.half+c.half-.016;
  Object.assign(c,{x:actor.x-x*d-y*off,y:actor.y-y*d+x*off,angle:a,v:actor.speed+closing,gear:2});
  car.refresh();car.step(1/120,0,0,0,0);
  assert.equal(c.strike,1);
  const after=c.v,launch=actor.speed;
  let yaw=0,roll=0,travel=0,slow=Infinity,flash=0;
  for(let j=0;j<180;j++){
   drive(dt);
   if(actor.recoil){
    yaw=Math.max(yaw,Math.abs(actor.recoil.yaw));roll=Math.max(roll,Math.abs(actor.recoil.bank));
    travel=Math.max(travel,Math.abs(actor.recoil.shift));
   }
   if(actor.braking)flash++;
   slow=Math.min(slow,actor.speed);
   assert(Number.isFinite(actor.x+actor.y+actor.speed)&&actor.speed>=0);
  }
  assert(!actor.recoil&&flash>1&&actor.speed>slow,'Must brake, settle and restart');
  return {after,launch,yaw,roll,travel,slow,flash}
 }
 const bike=strike(7),cycle=strike(6),cng=strike(5),carHit=strike(0),truck=strike(4);
 const gentle=strike(7,3);
 console.table({bike,cycle,cng,carHit,truck,gentle});
 assert(bike.roll>.35&&bike.yaw>.07&&bike.travel>.15&&cycle.roll>.12,'Light vehicles should visibly wobble');
 assert(bike.roll>cycle.roll&&cycle.roll>cng.roll&&cng.roll>carHit.roll&&carHit.roll>truck.roll);
 assert(bike.after>cycle.after&&cycle.after>carHit.after&&carHit.after>truck.after);
 assert(bike.roll>gentle.roll*1.8&&bike.flash>gentle.flash);
 // A red queue can stop a merge halfway through. Its side position must
 // stay fixed while it has no forward travel.
 arrange(0,0);
 actor.lane=dest;actor.s=laneAt(dest,actor.x).s;actor.segment=1;
 actor.change={from:source,seconds:2.16,progress:.35,offset:2.78};
 const ease=.35**3*(10+.35*(-15+6*.35));
 actor.side=2.78*(1-ease);placeDriver(actor);
 Object.assign(blocker,{lane:dest,s:actor.s+actor.half+blocker.half+.47,speed:0,segment:1,side:0,lean:0});
 placeDriver(blocker);
 const stopped=actor.side;
 for(let i=0;i<12;i++){trafficClock+=dt;plan(actor,blocker,dt)}
 assert.equal(actor.move,0);assert.equal(actor.change.progress,.35);
 assert(Math.abs(actor.side-stopped)<1e-9,'A stopped merge must not slide sideways');
 // A slow car in the same lane can be passed. A fast car approaching in
 // the target lane must veto the identical manoeuvre.
 for(const blocked of [false,true]){
  const {a,x,y}=arrange(0,10);
  playerObstacle={x:actor.x+x*23,y:actor.y+y*23,angle:a,v:0,lateral:0,width:.91,half:2.13};
  if(blocked){
   Object.assign(blocker,{lane:dest,s:laneAt(dest,actor.x-12).s,segment:1,speed:21,side:0,lean:0,change:null});
   dest.queue.push(blocker);drivers.push(blocker);placeDriver(blocker)
  }
  for(let i=0;i<10;i++){trafficClock+=dt;plan(actor,null,dt);considerPass(actor)}
  assert.equal(actor.lane===dest,!blocked,'Overtake only in a safe gap');
  if(!blocked){
   for(let i=0;i<140;i++)drive(dt);
   assert(actor.x>playerObstacle.x+5&&!actor.change,'Pass must complete and straighten')
  }
 }
}

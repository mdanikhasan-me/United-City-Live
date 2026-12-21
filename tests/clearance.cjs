// Drive between actual fitted Dhaka models. Do not infer the available
// space from their collision shapes, which is exactly what this test checks.
const assert=require('node:assert/strict'),fs=require('node:fs');
const THREE=require('../.build/three.cjs'),map=structuredClone(require('../assets/data.json'));
const catalog=require('../assets/dhaka.json');
map.road=[[460,430,1080,430,1080,700],[1080,700,460,700,460,430]];
map.trees=[];map.raisedWalk=[];
const source=f=>fs.readFileSync('src/'+f+'.js','utf8');
const scene=new Function('THREE','mapData','catalog','assert',[
 'const rad=Math.PI/180,parkedShadows=[];',source('traffic'),source('terrain'),
 source('dispatch').replace('DHAKA_CATALOG','catalog'),source('handling'),
 source('drains').split('function drains()')[0],'('+verify.toString()+')()'
].join('\n'));
scene(THREE,map,catalog,assert);
function verify(){
 const fleet=Array.from(driverAt.values()),dt=1/120;
 const template=id=>fleet.find(v=>v.asset===id);
 for(const l of lanes)l.queue.length=0;
 drivers.length=0;
 const bike=makeCar([],true),car=makeCar([]),c=bike.c;
 function start(p,speed){
  p.spawn();Object.assign(p.c,{x:560,y:540,v:speed,angle:-Math.PI/2,gear:speed>44?4:speed>22?2:1});
  p.refresh()
 }
 function pass(p,id,gap,speed){
  start(p,speed);
  const asset=template(id),spec=catalog[id],half=(spec.body?.[1]??spec.size[0])*asset.fit/2;
  for(const sign of [-1,1])p.near.push({...asset,x:570,y:540+sign*(half+gap*.5),angle:p.c.angle,speed:0});
  for(let i=0;i<Math.ceil(20/(speed*dt));i++)p.step(dt,.8,0,0,0);
  return {speed:p.c.v,hits:p.c.strike,travel:p.c.distance}
 }
 const checks=new Set();
 for(const row of fleet){
  if(checks.has(row.asset))continue;
  checks.add(row.asset);
  for(const [p,gap] of [[bike,.98],[car,1.94]]){
   const r=pass(p,row.asset,gap,32);
   assert(r.hits===0&&r.travel>18&&r.speed>30,row.asset+' '+JSON.stringify(r))
  }
 }
 const clean=pass(bike,'prius',.98,32),tight=pass(bike,'prius',.68,32);
 assert(tight.hits>0&&tight.speed<clean.speed*.5);
 assert(pass(car,'prius',1.6,32).hits>0);
 // The front tyre clears a side panel before the handlebars arrive.
 start(bike,0);
 const post={x:c.x+.88,y:c.y+.31,angle:c.angle,width:.08,half:.06};
 assert(!bike.overlap(post));post.x=c.x+.28;assert(bike.overlap(post));
 // A minibus has a shorter actual bumper than the reserved coach slot.
 const van=template('coaster'),other={...van,x:c.x+5.1,y:c.y,angle:c.angle};
 assert(!bike.overlap(other));other.x=c.x+4.4;assert(bike.overlap(other));
 // A crossing car moves into the rider's path partway through one plan.
 const crossing={...template('prius'),angle:0,lastAngle:0,x:c.x,lastX:c.x,y:c.y+2.25,lastY:c.y+3.15};
 assert(!bike.overlap(crossing,.25)&&bike.overlap(crossing,1));
 const wrapped=trafficPose({...crossing,lastX:-900},.2,{});
 assert.equal(wrapped.x,c.x);
 // Braking and release after a lane change must work on either lock.
 for(const controller of [bike,car])for(const speed of [14,27,44,57]){
  const values=[];
  for(const side of [-1,1]){
   start(controller,speed);const q=controller.c;
   for(let i=0;i<120;i++)controller.step(dt,.38,0,i<10?side:0,0,true);
   assert(Math.abs(q.yaw)<.045&&Math.abs(q.roll)<.03,'Steering did not settle at '+speed);
   assert((q.y-540)*side>.09&&Math.abs(q.y-540)<.77,'Uncontrolled tap at '+speed);
   values.push(q.y-540)
  }
  assert(Math.abs(values[0]+values[1])<.002,'Asymmetric steering');
 }
 // Force the control to hit a physical barrier at maximum test speed.
 for(const isBike of [true,false]){
  const barrier=makeCar([[570,510,570,580]],isBike);
  start(barrier,64);
  let peak=0;
  for(let i=0;i<140;i++){
   barrier.step(dt,0,0,0,0);peak=Math.max(peak,Math.abs(barrier.c.pitch));
   assert(barrier.c.x<570)
  }
  assert(barrier.c.strike===1&&peak>.02&&Math.abs(barrier.c.pitch)<.004);
  barrier.spawn();assert.equal(barrier.c.impactAge,1)
 }
 // A car alongside a splitting bike should hold or yield its line.
 const v=template('axio'),lane=junctions[0].main;
 manageOpening();
 function react(ahead,side,speed,drift,ax=0){
  Object.assign(v,{lane,s:laneAt(lane,-225).s,speed:12,side:0,lean:0,line:1,segment:1,change:null,filtering:false});
  placeDriver(v);
  const x=-Math.sin(v.angle),y=Math.cos(v.angle);
  playerObstacle={x:v.x+x*ahead-y*side,y:v.y+y*ahead+x*side,angle:v.angle,width:.406,half:1.044,v:speed,lateral:drift,ax};
  plan(v,null,1/30,false);return {side:v.side,travel:v.move}
 }
 const yielding=react(-5,1.39,31,0),alongside=react(1,1.39,29,0);
 assert(yielding.side<0&&alongside.side<=0&&alongside.travel>.37);
 const merging=react(14,2.1,3,-1.65),leaving=react(14,.97,3,2.6);
 assert(merging.travel<leaving.travel&&leaving.travel>.39);
 assert(react(17,0,11,0,-8).travel<react(17,0,11,0,0).travel);
 console.log({fittedModels:checks.size,clean,tight,yielding,merging,leaving})
}

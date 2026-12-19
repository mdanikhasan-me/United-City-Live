// Distance along each directed lane increases with travel. Queues stay sorted
// from back to front. The two sides of Madani never connect across its median.
let playerObstacle=null;
const passingBikes=[];
const vehicleWidths=[.97,.91,.99,1.11,1.23,.72,.49,.4];
let live=false,trafficClock=0,quietHours=false;
// The rear loop turns through the two end gates.
const court=[];
for(const [x,y,a] of [[30,-62,-90],[-40,-62,90]]){
 for(let j=0;j<=24;j++){
  const t=(a+j*7.5)*Math.PI/180,u=x+3.8*Math.cos(t),n=y+3.8*Math.sin(t),r=12.95*Math.PI/180;
  court.push([19.45+u*Math.cos(r)-n*Math.sin(r),-104.16+n*Math.cos(r)+u*Math.sin(r)])
 }
}
court.push(court[0]);court.reverse();
mapData.lanes.push([8,'court',court]);
const drivers=[],driverAt=new Map(),movingBatches=new Map(),junctions={};
const lanes=mapData.lanes.map(([id,kind,path])=>{
 let length=0;
 const points=path.map(([x,y],j)=>{
  if(j)length+=Math.hypot(x-path[j-1][0],y-path[j-1][1]);
  return {x,y,s:length}
 });
 const cycle=id===3||id===7;
 const group=junctions[id]??={count:0};
 const lane={id,kind,points,length,group,cycle,queue:[]};
 group[kind]=lane;
 return lane
});
const merges=Object.values(junctions).filter(g=>g.feed);
function placeDriver(v){
 const p=v.lane.points;
 let k=v.segment;
 while(k<p.length-1&&p[k].s<v.s)k++;
 while(k>1&&p[k-1].s>v.s)k--;
 v.segment=k;
 const a=p[k-1],b=p[k],t=(v.s-a.s)/(b.s-a.s);
 const dx=(b.x-a.x)/(b.s-a.s),dy=(b.y-a.y)/(b.s-a.s);
 v.x=a.x+t*(b.x-a.x)-dy*v.side;v.y=a.y+t*(b.y-a.y)+dx*v.side;
 // Steer toward the next segment over the last metres on each side of a bend.
 const a0=p[Math.max(0,k-2)],b1=p[Math.min(k+1,p.length-1)];
 let hx=dx,hy=dy;
 if(a.s>a0.s&&v.s-a.s<1.8){
  const u=(1-(v.s-a.s)/1.8)*.5;
  hx+=u*((a.x-a0.x)/(a.s-a0.s)-dx);hy+=u*((a.y-a0.y)/(a.s-a0.s)-dy)
 }
 if(b1.s>b.s&&b.s-v.s<1.8){
  const u=(1-(b.s-v.s)/1.8)*.5;
  hx+=u*((b1.x-b.x)/(b1.s-b.s)-dx);hy+=u*((b1.y-b.y)/(b1.s-b.s)-dy)
 }
 v.angle=Math.atan2(-hx,hy)+v.lean;
 v.pose.makeRotationY(v.angle).setPosition(-v.x,v.lane.kind==='court'?.04:0,v.y)
}

mapData.traffic=[];mapData.rickshaws=mapData.parkedRickshaws.slice();
function enqueue(lane,v){
 v.lane=lane;v.segment=1;
 if(lane.kind==='approach')v.turn=lane.group.count++%2===0;
 lane.queue.unshift(v)
}
{
 // Long coaches and lorries stay on the arterial. Their rear overhang
 // would swing into the next lane on the tight campus turn.
 const heavy=mapData.fleet.filter(k=>k===3||k===4);
 const short=mapData.fleet.filter(k=>k!==3&&k!==4);
 const lengths=[4.32,4.95,5.4,7.57,10.1,2.8,2.53,2.09];
 for(const cycle of [false,true]){
  const list=lanes.filter(l=>l.cycle===cycle&&l.kind!=='through'&&l.kind!=='court');
  const count=cycle?mapData.ridingCount:mapData.fleet.length;
  let budget=0,used=0;
  const weight=l=>l.length*(l.kind==='approach'?1.35:l.kind==='turn'||l.kind==='feed'?.92:1);
  const total=list.reduce((n,l)=>n+weight(l),0);
  if(!cycle)list.push(lanes.at(-1));
  for(const lane of list){
   budget+=count*weight(lane)/total;
   const loop=lane.kind==='court';
   const n=loop?4:Math.round(budget)-used;
   for(let j=n-1;j>=0;j--){
    const arterial=lane.kind==='main'&&heavy.length&&used%3===1;
    const type=loop?[7,0,7,0][j]:cycle?6:arterial?heavy.pop():short.pop(),id=drivers.length,seed=(id*.618033989)%1;
    const s=16+(j+.2+.6*((id*.4271)%1))*(lane.length-32)/n;
    const factor=(.85+.31*seed)*(type===3||type===4?.94:1);
    const v={id,type,s,factor,speed:loop?2.8:cycle?3.6:6.9,half:lengths[type]/2,headway:cycle?.66:1.04+seed*.35,
     pose:new THREE.Matrix4(),side:0,lean:0,phase:seed*19,move:0,cooldown:0};
    enqueue(lane,v);drivers.push(v);placeDriver(v);
    // Seed the shared bus-side stretch with the same headway as moving traffic.
    if(lane.id===7&&lane.kind==='feed'&&v.y> -331&&v.y< -167){
     for(const car of junctions[6].feed.queue){
      const lead=v.y-car.y,space=car.half+v.half+2;
      if(Math.abs(lead)<space){v.s+=space-lead;placeDriver(v)}
     }
    }
    v.inverse=v.pose.clone().setPosition(-v.x,0,v.y).invert();
    driverAt.set(v.x+','+v.y,v);
    const pos=[v.x,v.y,v.angle*180/Math.PI];
    if(cycle)mapData.rickshaws.push(pos);else mapData.traffic.push([...pos,type]);
    used++
   }
  }
 }
}
// Courtside median break, between the rounded ends. A seven-of-ten decision belongs
// to the car until that same driver takes the southbound UIU turn.
const opening={count:0,chosen:0,entered:0,returned:0,owner:null,clear:false,batch:0,resume:0};
const receive=junctions[6].approach;
function laneAt(l,x){
 const j=l.points.findIndex((b,i)=>i&&(l.points[i-1].x-x)*(b.x-x)<=0);
 const a=l.points[j-1],b=l.points[j],t=(x-a.x)/(b.x-a.x);
 return {x,y:a.y+(b.y-a.y)*t,s:a.s+(b.s-a.s)*t}
}
const east=[junctions[0].main,junctions[1].main,junctions[2].exit];
const west=[junctions[4].main,junctions[5].main,receive];
const approaches=[...east,...west];
for(const lane of west)lane.stop=laneAt(lane,485).s;
for(const lane of east){
 const start=laneAt(lane,468),end=laneAt(receive,468);
 const a=8*Math.PI/180,tx=Math.cos(a),ty=Math.sin(a);
 const radius=(start.y-end.y)*tx/2;
 const enter=start.s-5,leave=end.s-ty*(start.y-end.y);
 const points=[{x:start.x-5*tx,y:start.y-5*ty,s:0}];
 for(let i=0;i<=40;i++){
  const t=Math.PI*i/40,u=radius*Math.sin(t),v=radius*(Math.cos(t)-1);
  points.push({x:start.x+tx*u-ty*v,y:start.y+ty*u+tx*v,s:5+radius*t})
 }
 const last=points.at(-1);
 points.push({x:last.x-6*tx,y:last.y-6*ty,s:last.s+6});
 const path={id:9+lane.id,kind:'uturn',cycle:false,points,length:points.at(-1).s,queue:[],group:{},leave:leave+6};
 lane.branch=path;lane.stop=enter;
 lanes.push(path)
}
function manageOpening(){
 const o=opening;
 // Ease approaching traffic off the throttle early when a queue is forming.
 if(trafficClock>=(o.checkAt||0)){
  o.checkAt=trafficClock+.5;
  for(const l of approaches){
   let waiting=0;
   for(const v of l.queue)if(v.speed<4&&v.s<=l.stop&&v.s>l.stop-180)waiting++;
   l.pace=Math.max(5.5,14-waiting*1.2)
  }
 }
 let best=-Infinity,next=null;
 for(const lane of east){
  const q=lane.queue;
  for(let i=q.length-1;i>=0;i--){
   const v=q[i],left=lane.stop-v.s;
   if(left<0)continue;
   if(left>50)break;
   if(v.type<=2&&v.routeChoice===undefined){
    v.routeChoice=(o.count++*7)%10<7;
    v.arrival=trafficClock;
    if(v.routeChoice)o.chosen++
   }
   const score=trafficClock-v.arrival-left*.18+Math.max(0,14-lane.pace)*1.35;
   if(v.routeChoice&&left<19&&!v.change&&score>best){best=score;next=v}
   break
  }
 }
 const active=east.some(l=>l.branch.queue.some(u=>l.branch.length-u.s>22||u.speed<4));
 if(o.batch&&!active&&(!next||o.batch>=6)&&!o.owner){
  o.resume=trafficClock+6.4;o.batch=0
 }
 const playerHere=playerObstacle&&Math.abs(playerObstacle.x-471)<12&&Math.abs(playerObstacle.y-249)<13;
 if(playerHere&&!o.clear)o.owner=null;
 if(!o.owner&&next&&o.batch<6&&trafficClock>=o.resume&&!playerHere){
  o.owner=next;o.clear=false
 }
 if(!o.owner||o.clear||playerHere)return;
 // Flush vehicles already beyond their yield lines before committing a driver.
 for(const l of west)for(const u of l.queue){
  if(u.s>l.stop-u.half+.42&&u.x-Math.min(21,u.speed*2.25)>(l===receive?461:465)-u.half)return
 }
 for(const l of east){
  if(l.id>o.owner.lane.id)continue;
  for(const u of l.queue)if(u!==o.owner&&u.s>l.stop-u.half+.42&&u.x+Math.min(12,u.speed)<480+u.half)return
 }
 o.clear=true
}
function transfer(v,lane,s){
 const old=v.lane;
 old.queue.splice(old.queue.indexOf(v),1);
 v.lane=lane;v.s=s;v.segment=1;v.side=0;v.lean=0;v.filtering=false;
 const i=lane.queue.findIndex(u=>u.s>s);
 lane.queue.splice(i<0?lane.queue.length:i,0,v)
}

// Take drivers out of the lane queues as well as the renderer. Finish turns
// already in progress and keep the immediate area around the Porsche stable.
const offDuty=[];
function setNightTraffic(dark){
 quietHours=dark;
 if(dark){
  for(let i=drivers.length-1;i>=0;i--){
   const v=drivers[i],l=v.lane;
   if(v.id%5<2||v.origin||v.change||v.filtering||v.routeChoice!==undefined||
      v===opening.owner||v===l.group.owner||v===l.group.crossing||
      v.s<15||l.length-v.s<25||l.kind==='through')continue;
   if(playerObstacle&&Math.hypot(playerObstacle.x-v.x,playerObstacle.y-v.y)<24)continue;
   l.queue.splice(l.queue.indexOf(v),1);drivers.splice(i,1);
   v.visible=false;offDuty.push(v)
  }
 }else{
  restoreTraffic()
 }
}
let nextRestore=0;
function restoreTraffic(){
 nextRestore=trafficClock+1;
 function clear(v){
  const sin=Math.sin(v.angle),cos=Math.cos(v.angle);
  if(playerObstacle&&Math.hypot(playerObstacle.x-v.x,playerObstacle.y-v.y)<35)return false;
  for(const u of drivers){
   const x=u.x-v.x,y=u.y-v.y;
   if(Math.abs(x)>16||Math.abs(y)>16)continue;
   const side=Math.abs(x*cos+y*sin);
   const span=vehicleWidths[u.type]+vehicleWidths[v.type]+u.half*Math.abs(Math.sin(v.angle-u.angle));
   if(side<span+(u.change||u.filtering?3:.21)&&Math.abs(y*cos-x*sin)<u.half+v.half+4)return false
  }
  return true
 }
 for(let i=offDuty.length-1;i>=0;i--){
  const v=offDuty[i],l=v.lane,q=l.queue;
  let best=0,s=0,index=-1;
  // At dawn fit returning vehicles between the current leaders. Avoid
  // crosswalks, the shared bus lane and the player's braking distance.
  for(let j=0;j<=q.length;j++){
   const a=j?q[j-1].s+q[j-1].half:10,b=q[j]?q[j].s-q[j].half:l.length-20;
   const d=b-a;
   if(d<2*v.half+9||d<=best)continue;
   const mid=(a+b)*.5;
   if(Math.abs(mid-l.stop)<35)continue;
   v.s=mid;v.side=v.lean=0;placeDriver(v);
   if(l.kind==='feed'&&l.id>=6&&v.y> -350&&v.y< -150)continue;
   if(!clear(v))continue;
   best=d;s=mid;index=j
  }
  if(index<0)continue;
  v.s=s;v.speed=Math.min(7,q[index]?.speed??7);v.waiting=0;placeDriver(v);
  q.splice(index,0,v);drivers.push(v);offDuty.splice(i,1)
 }
}



function nextLane(v){
 const l=v.lane,g=l.group;
 switch(l.kind){
  case 'approach':return v.turn?g.turn:g.through;
  case 'through':case 'feed':return g.exit;
  case 'exit':{
   if(v.origin&&l.id===6){
    const home=v.origin;v.origin=null;
    return home.id===2?junctions[2].approach:home
   }
   return g.approach
  }
  case 'turn':return g.feed;
  default:return l
 }
}
// Reserve the merge for one lead driver at a time, including the length
// of the vehicle leaving the bend. Other traffic keeps moving independently.
function arbitrate(g){
 if(g.owner)return;
 let best=Infinity;
 for(const l of [g.through,g.feed]){
  const v=l.queue.at(-1);
  if(!v)continue;
  const distance=l.length-v.s-v.half;
  const eta=distance/Math.max(v.speed,2);
  if(distance<20&&eta<best){g.owner=v;best=eta}
 }
}
// A straight-going rickshaw crosses the path of left-turning traffic.
function giveWay(motor,cycle){
 const riding=cycle.approach.queue.at(-1);
 const entering=motor.approach.queue.at(-1),leaving=motor.feed.queue.at(-1);
 const near=(v,d)=>v&&v.lane.length-v.s-v.half<d;
 const busy=near(leaving,12.5)||entering?.turn&&near(entering,6.5)||motor.turn.queue[0]?.s<11;
 const crossing=cycle.crossing;
 if(crossing&&crossing.lane===cycle.exit&&crossing.s>=5)cycle.crossing=null;
 if(!cycle.crossing&&!busy&&near(riding,9)&&!riding.turn)cycle.crossing=riding;
 motor.hold=!!cycle.crossing||near(riding,10)&&!riding.turn&&riding.waiting>3
}
// A motorcycle can pass a slow queue only while a continuous bike-width strip exists.
// Distances are measured along and across its lane, including the player's heading.
function filterTraffic(v,dt){
 const l=v.lane;
 if(v.x>365&&v.x<555&&!v.filtering)return false;
 if(v.type!==7||v.change||!playerObstacle||l.cycle||!['main','approach','exit'].includes(l.kind))return false;
 const a=v.angle-v.lean,fx=-Math.sin(a),fy=Math.cos(a);
 const dir=l.id%4===0?1:-1;
 let inner=.92,outer=1.8,nearest=50,need=false,blocked=false,lead=30;
 function check(u){
  if(u===v)return;
  const x=u.x-v.x,y=u.y-v.y;
  if(Math.abs(x)>31||Math.abs(y)>31)return;
  const forward=x*fx+y*fy,side=(-x*fy+y*fx+v.side)*dir;
  if(side< -1.9||side>4.4||forward< -10||forward>28)return;
  const co=Math.abs(Math.cos(u.angle-a)),si=Math.abs(Math.sin(u.angle-a));
  const w=(u.width??vehicleWidths[u.type])*co+u.half*si;
  const gap=forward-u.half*co-(u.width??vehicleWidths[u.type])*si-v.half;
  if(gap<19&&forward>0&&Math.abs(side)<1.04&&(u.speed??u.v)<10.5){
   need=true;lead=Math.min(lead,Math.max(0,(u.speed??u.v)))
  }
  if(gap>11||forward< -u.half-3-Math.min(13,Math.max(0,(u.speed??u.v)-v.speed)*1.3))return;
  if(forward< -u.half-2&&v.filtering)return;
  if(side<=1.25)inner=Math.max(inner,side+w+.455);
  else outer=Math.min(outer,side-w-.455);
  if(gap<4&&forward>0&&Math.abs(v.side*dir-side)<w+.43)nearest=Math.min(nearest,gap);
  if(forward>0&&gap<6&&Math.abs(side-1.4)<w+.45)blocked=true
 }
 if(!v.filtering&&(v.s<26||v.s>l.length-44||Math.abs(v.x-playerObstacle.x)>155||Math.abs(v.y-playerObstacle.y)>155))return false;
 for(const u of drivers)check(u);check(playerObstacle);
 if(!v.filtering){
  if(!need||inner>outer||blocked&&nearest<2.2)return false;
  v.filtering=true
 }
 const clear=inner<1&&nearest>6;
 const returnToLane=clear&&(!need||v.s>l.length-29);
 const goal=returnToLane?0:Math.min(outer,Math.max(inner,1.38))*dir;
 const rate=Math.max(-1.8,Math.min(1.8,(goal-v.side)*4));
 const space=inner<=outer&&nearest>1.5;
 const cruise=returnToLane?10:space?Math.max(5.4,Math.min(13.6,lead+5.2)):0;
 const travel=space?nearest:Math.min(nearest,.58);
 const speed=Math.max(0,v.speed+Math.max(-6,Math.min(3.6,(cruise-v.speed)*3))*dt);
 v.move=Math.min(speed*dt,Math.max(0,travel-.21));
 v.braking=speed<v.speed-.4*dt;
 if(inner<=outer||returnToLane)v.side+=rate*dt;
 v.lean+=(Math.atan2((inner<=outer||returnToLane)?rate:0,Math.max(v.speed,4))*.77-v.lean)*Math.min(1,12*dt);
 if(returnToLane&&Math.abs(v.side)<.06){v.filtering=false;v.cooldown=trafficClock+3}
 return true
}

function plan(v,leader,dt){
 v.waiting=v.speed<2.8?(v.waiting||0)+dt:0;
 if(filterTraffic(v,dt))return;
 const l=v.lane,g=l.group,cycle=l.cycle,remaining=l.length-v.s;
 const merging=l.kind==='feed'||l.kind==='through';
 const bending=l.kind==='feed'&&remaining<30||l.kind==='turn'&&v.s<13||l.kind==='approach'&&v.turn&&remaining<24;
 const local=l.kind==='feed'||l.kind==='turn';
 let gap=(leader?leader.s-v.s:1e4),ahead=leader;
 if(!leader){
  const next=l.kind==='uturn'?receive:l.kind==='exit'&&v.origin?null:nextLane(v);
  ahead=next?.queue[0];gap=remaining+(ahead?ahead.s:1e4);
  if(l.kind==='uturn'){
   ahead=receive.queue.find(u=>u.s>=l.leave);gap=remaining+(ahead?ahead.s-l.leave:1e4)
  }
  if(l.kind==='approach'){
   const other=(v.turn?g.through:g.turn).queue[0];
   if(other&&other.s<13&&remaining+other.s-3<gap){ahead=other;gap=remaining+other.s-3}
  }
 }
 // A long car can still straddle the fork after its centre changes lanes.
 if((l.kind==='through'||l.kind==='turn')&&v.s<10){
  const other=(l.kind==='through'?g.turn:g.through).queue;
  for(const u of other){
   if(u.s>12)break;
   if(u.s>v.s&&u.s-v.s-1<gap){gap=u.s-v.s-1;ahead=u}
  }
 }
 // Where the AC buses occupy the outer lane, two queues share one opening.
 // Project both lanes along UIU Road so the nearest leader sets the gap.
 if(l.kind==='feed'&&l.id>=6&&v.y> -331&&v.y< -167){
  const other=junctions[cycle?6:7].feed.queue;
  for(const u of other){
   const along=(u.y-v.y)*.9802-(u.x-v.x)*.1981;
   if(along>0&&along<gap){gap=along;ahead=u}
  }
 }
 // Keep the tail of a turning car in its old lane until the following car can pass.
 if(l.branch&&v.s<l.stop+12){
  for(const u of l.branch.queue){
   const room=l.stop-v.s+u.s;
   if(u.s<12&&room<gap){gap=room;ahead=u}
  }
 }
 const bendingIn=l.kind==='uturn',joining=v===opening.owner&&opening.clear;
 // Reserve space for the tail of the convoy while the other two lanes restart.
 if(l===receive&&v.s<l.stop+22){
  for(const lane of east)for(const u of lane.branch.queue){
   const left=u.lane.length-u.s,room=u.lane.leave-left-v.s;
   if(left<19&&room>0&&room<gap){gap=room;ahead=u}
  }
 }
 if(bendingIn||joining){
  const path=bendingIn?l:l.branch;
  const toExit=bendingIn?remaining:path.length+l.stop-v.s;
  ahead=receive.queue.find(u=>u.s>=path.leave);
  gap=toExit+(ahead?ahead.s-path.leave:1e4);
  for(const lane of east)for(const u of lane.branch.queue){
   if(bendingIn&&u.turnNumber>=v.turnNumber)continue;
   const space=toExit-(u.lane.length-u.s);
   if(space<gap){gap=space;ahead=u}
  }
 }
 gap-=v.half+(ahead?.half||0);
 let closing=v.speed-(ahead?.speed||0);
 if(playerObstacle&&Math.abs(playerObstacle.x-v.x)<46&&Math.abs(playerObstacle.y-v.y)<46){
  const p=playerObstacle,x=p.x-v.x,y=p.y-v.y,a=Math.sin(v.angle),b=Math.cos(v.angle);
  const co=Math.cos(p.angle-v.angle),si=Math.abs(Math.sin(p.angle-v.angle));
  const along=y*b-x*a,side=Math.abs(x*b+y*a),room=along-v.half-p.half*Math.abs(co)-p.width*si;
  const width=vehicleWidths[v.type];
  if(along>0&&side<width+p.width*Math.abs(co)+p.half*si+.13&&room<gap){
   gap=room;closing=v.speed-Math.max(0,p.v*co)
  }
 }
 // A filtering rider also occupies the edge of the adjoining lane.
 for(const u of passingBikes){
  if(u===v||Math.abs(u.x-v.x)>28||Math.abs(u.y-v.y)>28)continue;
  const x=u.x-v.x,y=u.y-v.y,a=Math.sin(v.angle),b=Math.cos(v.angle);
  const along=y*b-x*a,side=Math.abs(x*b+y*a);
  const room=along-v.half-u.half;
  if(along>0&&side<vehicleWidths[v.type]+.61&&room<gap){
   gap=room;closing=v.speed-u.speed
  }
 }
 if(l.stop!==undefined){
  const left=l.stop-v.s-v.half;
  const owner=opening.owner;
  const yieldHere=l.branch?v.routeChoice||owner&&l.id<owner.lane.id||
   east.some(src=>src.id>l.id&&src.branch.queue.some(u=>u.s<16)):
   owner||opening.batch||l===receive&&east.some(src=>src.branch.queue.some(u=>u.lane.length-u.s>11));
  if(yieldHere&&(owner!==v||!opening.clear)&&left>=-.42&&left<gap){gap=left;closing=v.speed}
 }
 if(merging&&g.owner!==v&&remaining-10-v.half<gap){
  gap=remaining-10-v.half;closing=v.speed
 }
 const wait=cycle?l.kind==='approach'&&!v.turn&&g.crossing!==v:
  g.hold&&(l.kind==='feed'||l.kind==='approach'&&v.turn);
 if(wait){
  const available=remaining-v.half-(cycle?4:l.kind==='feed'?13:7);
  if(available>=-.42&&available<gap){gap=available;closing=v.speed}
 }
 const u=(trafficClock+v.phase)%(cycle?6+v.id%6:14+v.id%7);
 const parked=l.id>=6&&local&&v.y> -292&&v.y< -117;
 const bold=cycle&&!parked&&!bending&&v.id%6!==0;
 const burst=cycle&&!parked&&gap>(bold?7:10)&&!bending&&remaining>35&&v.s>18&&u<3.6?Math.sin(u*Math.PI/3.6)**2:0;
 const cruise=l.kind==='uturn'||v.routeChoice&&l.stop-v.s<18?7.4:l.kind==='court'?3.6:cycle?(bending?4.4:7.15):bending?6.55:local?10.5:[13.4,11.6,10.5][l.id%4];
 const distance=l.stop-v.s;
 const pace=distance>80&&distance<600?l.pace:Infinity;
 const maxSpeed=Math.min(pace,l.branch&&distance>0&&distance<500?Math.min(10,cruise):cruise)*v.factor*(v.type===7&&!bending?1.28:1)*(1+burst*(bold?.68:.32));
 // Intelligent Driver Model using bumper gap, relative speed and headway.
 const across=!cycle&&(l.stop!==undefined&&l.stop-v.s<350&&v.s-l.stop<190||l.id>=2&&l.kind!=='main'&&l.kind!=='court');
 const accel=cycle?2.65:v.type===7?3.65:bendingIn||joining?3.8:across?(v.type>=3&&v.type<=4?2.35:3.3):v.type===4?1.17:1.9;
 const wanted=bendingIn||joining?1.1+Math.max(0,v.speed*(.56+closing/5.8)):across?1.15+Math.max(0,v.speed*(.59+closing/5.4)):(bold?.72:cycle?.96:1.8)+Math.max(0,v.speed*((bold?.53:v.headway)+closing/(2*Math.sqrt(accel*2.5))));
 const brake=accel*(1-(v.speed/maxSpeed)**4-(wanted/Math.max(.1,gap))**2);
 const speed=Math.max(0,v.speed+Math.max(-5,brake)*dt);
 v.move=Math.min(speed*dt,Math.max(0,gap-.45));
 v.braking=brake<-.65||speed<.45;
 if(v.change){
  const c=v.change,t=Math.min(1,(trafficClock-c.start)/c.seconds);
  v.side=c.offset*(1-t*t*(3-2*t));
  // Limit coach overhang while the wheels settle into a narrow lane.
  const yaw=Math.atan2(-6*c.offset*t*(1-t)/c.seconds,Math.max(3,v.speed));
  const limit=(.24+Math.abs(v.side))/v.half;
  v.lean=THREE.MathUtils.clamp(yaw,-limit,limit);
  if(t>=1)v.change=null;
  return
 }
 // Cycle rickshaws sometimes cut the inside of a bend or dart toward a gap.
 const cutting=cycle&&v.id%3!==0&&(l.kind==='feed'||l.kind==='turn');
 const arc=l.kind==='feed'?remaining:v.s;
 const cut=cutting&&arc<9?.43*Math.sin(arc*Math.PI/9)**2:0;
 // Motor rickshaws dart into an open strip, then tuck back before a bend or oncoming queue.
 let goal=.084*Math.sin(v.phase+trafficClock*.47);
 if(cycle){
  const room=burst>0&&bold&&v.speed>4&&v.x<350&&remaining>70&&v.s>55&&
   !junctions[l.id-1][l.kind].queue.some(car=>Math.abs(car.x-v.x)<23&&Math.abs(car.y-v.y)<23)&&
   !(playerObstacle&&Math.hypot(playerObstacle.x-v.x,playerObstacle.y-v.y)<16);
  goal=cut+(room?-1.37*burst:burst*.18*Math.sin(1.745*u))
 }
 const rate=THREE.MathUtils.clamp((goal-v.side)*(cycle?6:1.3),-1.95,1.95);
 v.side+=rate*dt;v.lean+=(Math.atan2(rate,Math.max(3,v.speed))*(cycle?.88:.65)-v.lean)*Math.min(1,16*dt)
}
// Check one driver at a time. The destination queue owns the space during
// the manoeuvre. Only accept a gap if both following drivers can hold speed.
let nextCheck=0,candidate=0;
const adjacent=[1,0,null,null,5,4];
function considerPass(v){
 const l=v.lane;
 if(v.x>350&&v.x<593)return;
 if(v.filtering||l.kind!=='main'||v.speed<3||trafficClock<v.cooldown)return;
 if(passingBikes.some(u=>Math.abs(v.x-u.x)<32&&Math.abs(v.y-u.y)<15))return;
 const from=l.queue,i=from.indexOf(v),ahead=from[i+1],back=from[i-1];
 if(!ahead||v.s<55||l.length-v.s<65||back&&v.s-back.s<20)return;
 const gap=ahead.s-v.s-ahead.half-v.half;
 if(gap<9||gap>41||v.speed+.7<ahead.speed||ahead.change||back?.change)return;
 const inner=l.id%4===0;
 if(!inner&&gap>26&&v.type!==7)return;
 const to=junctions[adjacent[l.id]].main;
 const p=to.points;
 let best=Infinity,s=0,offset=0;
 for(let j=1;j<p.length;j++){
  const a=p[j-1],b=p[j],len=b.s-a.s;
  const dx=(b.x-a.x)/len,dy=(b.y-a.y)/len;
  const along=(v.x-a.x)*dx+(v.y-a.y)*dy;
  if(along<0||along>len)continue;
  const side=(v.y-a.y)*dx-(v.x-a.x)*dy;
  if(Math.abs(side)<best){best=Math.abs(side);offset=side;s=a.s+along}
 }
 if(best<2.3||best>3.18||s<56||to.length-s<60)return;
 const q=to.queue;
 let at=0;
 while(at<q.length&&q[at].s<s)at++;
 const rear=q[at-1],front=q[at];
 if(rear&&(rear.change||s-rear.s<rear.half+v.half+12+Math.max(0,rear.speed-v.speed)*2))return;
 if(front&&(front.change||front.s-s<front.half+v.half+Math.max(21,gap+6)))return;
 from.splice(i,1);q.splice(at,0,v);
 v.lane=to;v.s=s;v.segment=1;v.side=offset;
 v.change={offset,start:trafficClock,seconds:v.type===7?1.16:v.half>3?2.65:1.95};
 v.cooldown=trafficClock+(v.type===7?4:10)
}

function drive(dt){
 trafficClock+=dt;
 if(!quietHours&&offDuty.length&&trafficClock>=nextRestore)restoreTraffic();
 passingBikes.length=0;
 if(playerObstacle)for(const v of drivers)if(v.filtering)passingBikes.push(v);
 if(trafficClock>=nextCheck){
  nextCheck=trafficClock+.13;
  for(let j=0;j<15;j++)considerPass(drivers[candidate++%drivers.length])
 }
 manageOpening();
 for(const g of merges)arbitrate(g);
 giveWay(junctions[2],junctions[3]);giveWay(junctions[6],junctions[7]);
 for(const lane of lanes){
  const q=lane.queue;
  for(let i=0;i<q.length;i++){
   let next=i+1;
   while(q[next]?.filtering&&Math.abs(q[next].side-q[i].side)>vehicleWidths[q[i].type]+.44)next++;
   plan(q[i],q[next],dt)
  }
 }
 for(const v of drivers){
  const l=v.lane;
  v.s+=v.move;v.speed=v.move/dt;
  if(l.branch&&v===opening.owner&&opening.clear&&v.s>=l.stop){
   v.origin=l;v.routeChoice=undefined;v.turnNumber=++opening.entered;
   opening.owner=null;opening.clear=false;opening.batch++;
   transfer(v,l.branch,v.s-l.stop)
  }else if(l.kind==='uturn'&&v.s>=l.length){
   transfer(v,receive,l.leave+v.s-l.length);v.turn=true;
  }else if(v.s>=l.length){
   if(v.origin&&l===receive)opening.returned++;
   if(l.branch)v.routeChoice=undefined;
   v.s-=l.length;
   if(l.queue.at(-1)===v)l.queue.pop();else l.queue.splice(l.queue.indexOf(v),1);
   v.filtering=false;
   if(l.group.owner===v)l.group.owner=null;
   enqueue(nextLane(v),v)
  }
  if(l.branch&&v.routeChoice===false&&v.s>l.stop)v.routeChoice=undefined;
  placeDriver(v)
 }
 if(playerObstacle)for(const l of lanes){
  const q=l.queue;
  for(let i=1;i<q.length;i++)if(q[i].s<q[i-1].s){q.sort((a,b)=>a.s-b.s);break}
 }
}

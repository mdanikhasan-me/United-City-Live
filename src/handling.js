// Coordinates are east/north in metres. Positive steering turns left.
// Keep the tyre simulation independent of camera cadence.
function makeCar(roadEdges){
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 const c={x:0,y:0,angle:0,half:2.13,width:.91,v:0,lateral:0,yaw:0,steer:0,rpm:900,
  throttle:0,brake:0,boost:0,brakeHold:0,shift:0,gear:1,roll:0,pitch:0,spin:0,dirt:0,slip:0,hit:0,distance:0};
 const cells=new Map(),byCell=(x,y)=>Math.floor(x/16)*4096+Math.floor(y/16);
 function obstacle(x,y,a,h,w,parked=false){
  const o={x,y,angle:a,half:h,width:w,parked};
  const r=Math.hypot(h,w)+3;
  for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++)
   for(let j=Math.floor((y-r)/16);j<=Math.floor((y+r)/16);j++){
    const k=i*4096+j;
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(o)
   }
 }
 for(const [x,y,u,v] of roadEdges)obstacle((x+u)*.5,(y+v)*.5,Math.atan2(x-u,v-y),Math.hypot(x-u,y-v)*.5,.012);
 // A raised concrete lip carries a hard contact. Unpaved ground has only tyre drag.
 if(typeof walkway!=='undefined')for(const [x,y,u,v]of walkway){
  const length=Math.hypot(x-u,y-v),n=Math.ceil(length/16);
  for(let j=0;j<n;j++){
   const t=(j+.5)/n;obstacle(x+(u-x)*t,y+(v-y)*t,Math.atan2(x-u,v-y),length/(2*n),.014)
  }
 }
 for(const [x,y,a,l,w] of mapData.median)obstacle(x,y,(a-90)*Math.PI/180,l/2,w/2);
 for(const [x,y,a,l,w] of mapData.decks){
  for(const side of [-1,1]){
   if(w>10&&w<16&&side<0)continue;
   const offset=w>10&&w<16?(w>12?6.28:6.11):(w/2-.18)*side,r=a*Math.PI/180;
   obstacle(x-Math.sin(r)*offset,y+Math.cos(r)*offset,r-Math.PI/2,l/2,.27)
  }
 }
 for(const [x,y,a] of [[462.27,247.7,8.03],[486.34,251.03,7.69],[-637.04,96.56,7.52],[-612.95,99.76,7.52]]){
  obstacle(x,y,a*Math.PI/180,1.42,1.42)
 }
 for(const [rows,h,w,parked] of [[mapData.parkedRickshaws,1.29,.52,true],[mapData.opposite,5.31,1.39],[mapData.privateCars,2.45,1.02,true],
  [[[22.4,-175,102.95]],6.06,1.44],[[[37.02,-171.64,102.95],[51.64,-168.28,102.95]],6.06,1.44,true]]){
  for(const [x,y,a] of rows)obstacle(x,y,a*Math.PI/180,h,w,parked)
 }
 // Pavement is a grip surface, never a wall. Sample both wheel tracks at both axles.
 const patches=new Map();
 for(const tri of [...mapData.road,...mapData.circuit,...mapData.loop]){
  const [x,y,a,b,u,v]=tri;
  for(let i=Math.floor(Math.min(x,a,u)/16);i<=Math.floor(Math.max(x,a,u)/16);i++)
   for(let j=Math.floor(Math.min(y,b,v)/16);j<=Math.floor(Math.max(y,b,v)/16);j++){
    const k=i*4096+j;
    if(!patches.has(k))patches.set(k,[]);
    patches.get(k).push(tri)
   }
 }
 const cos=Math.cos(12.95*Math.PI/180),sin=Math.sin(12.95*Math.PI/180);
 function paved(x,y){
  const list=patches.get(byCell(x,y));
  if(list)for(const t of list){
   const a=(t[2]-t[0])*(y-t[1])-(t[3]-t[1])*(x-t[0]);
   const b=(t[4]-t[2])*(y-t[3])-(t[5]-t[3])*(x-t[2]);
   const z=(t[0]-t[4])*(y-t[5])-(t[1]-t[5])*(x-t[4]);
   if(a>=0&&b>=0&&z>=0||a<=0&&b<=0&&z<=0)return true
  }
  const e=(x-19.45)*cos+(y+104.16)*sin,n=(y+104.16)*cos-(x-19.45)*sin;
  return e> -53&&e<38&&n> -73.5&&n< -55.65
 }
 function loose(e,n){
  const x=-Math.sin(c.angle),y=Math.cos(c.angle);
  return +!paved(c.x+x*e-y*n,c.y+y*e+x*n)
 }
 for(const [x,y,a,l,k] of mapData.walls)if(!(k===0&&y>144&&x< -47))obstacle(x,y,(a-90)*Math.PI/180,l/2,.15);
 for(const [x,y,u,v] of mapData.fieldRing)obstacle((x+u)*.5,(y+v)*.5,Math.atan2(x-u,v-y),Math.hypot(x-u,y-v)*.5,.15);
 for(const [x,y,h] of mapData.trees){
  if(x>222&&x<272&&y>170&&y<187||paved(x,y))continue;
  const r=clamp(.016*h,.07,.27);obstacle(x,y,0,r,r)
 }
 for(const [x,y,a] of mapData.lamp)obstacle(x,y,0,.08,.08);
 // The camera has extra clearance around buildings. Use the physical footprint here.
 if(typeof solids!=='undefined')for(const b of solids){
  if(b.base>1.5||b.h<1.9)continue;
  obstacle(b.x,b.y,b.angle*Math.PI/180,b.d-.88,b.w-.88,b.parked)
 }
 for(const [x,y,w,h,a] of mapData.skyline)obstacle(x,y,a*Math.PI/180,h/2,w/2);
 obstacle(19.45-4.395*cos+61.86*sin,-104.16-4.395*sin-61.86*cos,12.95*Math.PI/180,.855,31.745);
 const halfWidth=[.97,.91,.99,1.11,1.23,.72,.49,.4];
 // Minimum translation along one of the two vehicles' four separating axes.
 let nx=0,ny=0,depth=0;
 function overlap(o){
  if(o.parked&&quietHours)return false;
  const x=c.x-o.x,y=c.y-o.y,r=o.half+(o.width??halfWidth[o.type])+2.5;
  if(Math.abs(x)>r||Math.abs(y)>r)return false;
  const a=-Math.sin(c.angle),b=Math.cos(c.angle),u=-Math.sin(o.angle),v=Math.cos(o.angle);
  const co=Math.abs(a*u+b*v),si=Math.abs(a*v-b*u);
  depth=Infinity;
  function axis(i,j,radius){
   const proj=x*i+y*j,d=radius-Math.abs(proj);
   if(d<=0)return false;
   if(d<depth){depth=d;const sign=proj<0?-1:1;nx=sign*i;ny=sign*j}
   return true
  }
  const w=o.width??halfWidth[o.type];
  return axis(a,b,c.half+co*o.half+si*w)&&axis(-b,a,c.width+si*o.half+co*w)&&
   axis(u,v,o.half+co*c.half+si*c.width)&&axis(-v,u,w+si*c.half+co*c.width)
 }
 function blocked(){
  return cells.get(byCell(c.x,c.y))?.some(overlap)||drivers.some(v=>Math.abs(c.x-v.x)<10&&Math.abs(c.y-v.y)<10&&overlap(v))
 }
 function spawn(){
  // Eastbound on Madani Avenue, just beyond the north bridge junction.
  const [a,b]=junctions[2].exit.points;
  c.x=-76.5;c.y=a.y+(c.x-a.x)*(b.y-a.y)/(b.x-a.x);
  c.angle=Math.atan2(a.x-b.x,b.y-a.y);
  Object.assign(c,{v:0,lateral:0,yaw:0,steer:0,rpm:900,gear:1,shift:0,throttle:0,brake:0,boost:0,brakeHold:0,roll:0,pitch:0,spin:0,dirt:0,hit:0,slip:0});
  near.length=0;refresh()
 }
 const near=[];
 function refresh(){
  near.length=0;
  for(const v of drivers)if(Math.abs(v.x-c.x)<19&&Math.abs(v.y-c.y)<19)near.push(v)
 }
 function resolve(o,fx,fy){
  if(!overlap(o))return;
  c.x+=nx*(depth+.001);c.y+=ny*(depth+.001);
  const forward=nx*fx+ny*fy,left=-nx*fy+ny*fx;
  // Resolve closing speed at the contact normal. Glancing contact preserves momentum along the road.
  const other=o.speed?o.speed*(-Math.sin(o.angle)*nx+Math.cos(o.angle)*ny):0;
  const inward=c.v*forward+c.lateral*left-other;
  if(inward<0){
   c.hit=Math.max(c.hit,-inward);
   const impulse=-inward*(inward< -4?1.04:1);
   c.v+=forward*impulse;c.lateral+=left*impulse;
   // Align the wheels with the barrier after a sideswipe, instead of repeatedly braking.
   const tangent=-c.v*left+c.lateral*forward;
   const rub=Math.min(Math.abs(tangent),impulse*.12);
   c.v+=Math.sign(tangent)*left*rub;c.lateral-=Math.sign(tangent)*forward*rub;
   if(Math.abs(forward)<.68&&Math.abs(c.v)>2){
    c.angle+=clamp(-forward*left*.14,-.035,.035);
    c.yaw*=.76
   }
  }
 }
 const gears=[0,2.25,1.304,.893,.656];
 const wheelRPM=60/(Math.PI*2*.315)*4.22;
 // Rear-biased bicycle model. Both axles share their grip between turning and acceleration.
 function step(dt,gas,slow,turn,hand){
  const speed=Math.abs(c.v),reverse=c.gear===-1;
  const smooth=(a,b,t)=>a+(b-a)*(1-Math.exp(-dt*t));
  const dirt=(loose(1.22,.73)+loose(1.22,-.73)+loose(-1.06,.8)+loose(-1.06,-.8))*.25;
  c.dirt=smooth(c.dirt,dirt,9);
  const grip=1.06-.41*c.dirt;
  const demand=gas-slow;
  // Let a brake tap stop the car without immediately engaging reverse.
  if(slow&&c.v>.5&&!reverse)c.brakeHold=.26;
  else c.brakeHold=slow?Math.max(0,c.brakeHold-dt):0;
  if(speed<.3&&Math.abs(demand)>.2&&!hand&&!c.brakeHold){
   if((demand<0)!==reverse){c.gear=demand<0?-1:1;c.v=0;c.shift=.12;c.throttle=0}
  }
  const back=c.gear===-1;
  c.brake=smooth(c.brake,back?gas:slow,20);
  c.throttle=smooth(c.throttle,hand||c.brake>.15?0:back?slow:gas,10);
  c.shift=Math.max(0,c.shift-dt);c.hit=Math.max(0,c.hit-26*dt);
  const ratio=back?2.75:gears[c.gear],rev=speed*wheelRPM*ratio;
  if(!back&&!c.shift){
   if(rev>5940&&c.gear<4){c.gear++;c.shift=.215}
   else if(c.gear>1&&rev<1900+930*c.throttle){c.gear--;c.shift=.15}
  }
  c.rpm=smooth(c.rpm,clamp(Math.max(900+(540+speed*72)*c.throttle,rev),900,6800),c.shift?14:23);
  c.boost=smooth(c.boost,clamp((c.rpm-2100)/1600,0,1)*c.throttle,c.throttle>.45?3.3:9);
  const torque=(238+124*c.boost)*(1-.15*Math.pow((c.rpm-4200)/2700,2));
  const pull=(1-.31*c.dirt)*torque*ratio*4.22*.88/.315*c.throttle*(c.shift||rev>6480?0:1)*(back?-1:1);
  const mass=1230,sign=Math.sign(c.v),drag=.425*c.v*speed+sign*(175+speed*11+c.dirt*(470+9.7*speed*speed)+(1-c.throttle)*rev*.115);
  const braking=sign*c.brake*mass*10.2;
  const load=clamp((pull-drag-braking)/mass*.49/2.28,-2.1,1.35);
  const frontLimit=mass*(9.81*.412-load)*grip,rearLimit=mass*(9.81*.588+load)*grip;
  const frontX=clamp(-braking*.61,-frontLimit*.96,frontLimit*.96);
  const rearX=clamp(pull-braking*.39-sign*hand*rearLimit,-rearLimit*.98,rearLimit*.98);
  // Full lock in tight turns. Reduce lock at speed and smooth digital taps around centre.
  const lock=.55/(1+.0175*speed*speed)+.0075;
  const steerRate=turn===0?15:c.steer*turn<0?16:9.4-speed*.065;
  c.steer=smooth(c.steer,turn*lock,steerRate*(1-.25*c.dirt));
  const wheelbase=2.28,lf=1.34,lr=wheelbase-lf;
  const slipF=c.steer*sign-Math.atan2(c.lateral+lf*c.yaw,Math.max(speed,2));
  const slipR=-Math.atan2(c.lateral-lr*c.yaw,Math.max(speed,2));
  const fy=Math.sqrt(Math.max(1,frontLimit**2-frontX**2))*Math.tanh(slipF*12.3);
  const ry=Math.sqrt(Math.max(1,rearLimit**2-rearX**2))*Math.tanh(slipR*13.4)*(1-hand*.62);
  const ax=(frontX+rearX-drag-fy*Math.sin(c.steer))/mass;
  const ay=(fy*Math.cos(c.steer)+ry)/mass;
  const low=clamp((speed-2)/3,0,1);
  const geometric=c.v*Math.tan(c.steer)/wheelbase;
  const yawTarget=clamp(geometric,-9.7/Math.max(speed,1),9.7/Math.max(speed,1));
  const correction=(yawTarget-c.yaw)*clamp((speed-6)*.56,0,8.4)*(1-hand*.91);
  const angular=(lf*fy*Math.cos(c.steer)-lr*ry)/1540+correction;
  c.yaw=clamp((c.yaw+angular*dt)*low+geometric*(1-low),-2.15,2.15);
  c.lateral=clamp((c.lateral+(ay-c.yaw*c.v)*dt)*low+lr*geometric*(1-low),-10,10);
  if(!hand&&!turn&&speed>7)c.lateral*=Math.exp(-dt*1.65);
  const v=c.v+(ax+c.yaw*c.lateral*low)*dt;
  c.v=clamp((v*c.v<0&&Math.abs(pull)<500||Math.abs(v)<.055&&Math.abs(pull)<220)?0:v,-10,65);
  c.angle+=c.yaw*dt;
  const x=-Math.sin(c.angle),y=Math.cos(c.angle);
  c.x+=(x*c.v-y*c.lateral)*dt;c.y+=(y*c.v+x*c.lateral)*dt;
  // Keep the player within the finite district.
  if(c.x< -1212||c.x>1212||c.y< -735||c.y>910){
   c.x=clamp(c.x,-1212,1212);c.y=clamp(c.y,-735,910);c.v*=.45;c.lateral*=.45
  }
  const obstacles=cells.get(byCell(c.x,c.y));
  if(obstacles)for(const o of obstacles)resolve(o,x,y);
  for(const v of near)resolve(v,x,y);
  if(obstacles)for(const o of obstacles)resolve(o,x,y);
  c.roll=smooth(c.roll,clamp(ay*.006,-.068,.068),7);
  c.pitch=smooth(c.pitch,clamp(-ax*.0045,-.045,.045),8);
  c.slip=smooth(c.slip,clamp((Math.max(Math.abs(slipR),Math.abs(slipF))-.073)*5+hand,0,1)*low,12);
  c.spin=(c.spin+c.v*dt/.315)%(2*Math.PI);c.distance+=Math.abs(c.v)*dt
 }
 return {c,step,spawn,refresh,blocked,overlap,near,paved}
}

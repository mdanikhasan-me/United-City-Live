// Coordinates are east/north in metres. Positive steering turns left.
// Keep the tyre simulation independent of camera cadence.
function makeCar(roadEdges,bike=false){
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 const rest={lower:false,v:0,lateral:0,yaw:0,steer:0,keyTime:0,cornerIntent:0,rpm:900,ax:0,ay:0,grade:0,
  throttle:0,brake:0,boost:0,brakeHold:0,shift:0,gear:1,roll:0,pitch:0,
  rollRate:0,pitchRate:0,spin:0,dirt:0,slip:0,hit:0,distance:0,
  strike:0,impactX:0,impactY:0,impactSide:0,impactFront:0,impactPower:0,impactType:-1,impactLoss:0,
  settling:0,scrub:0,contactTime:0,loadShift:0,frontSlip:0,rearSlip:0,impactAge:1,impactTurn:0};
 const c={x:0,y:0,angle:0,half:bike?1.044:2.13,width:bike?.406:.91,...rest};
 const cells=new Map(),byCell=(x,y)=>Math.floor(x/16)*4096+Math.floor(y/16);
 function obstacle(x,y,a,h,w,parked=false,contact=null,curb=false,level=0){
  const o={x,y,angle:a,half:h,width:w,parked,contact,curb,level};
  const r=Math.hypot(h,w)+3;
  for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++)
   for(let j=Math.floor((y-r)/16);j<=Math.floor((y+r)/16);j++){
    const k=i*4096+j;
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(o)
   }
 }
 for(const [x,y,u,v] of roadEdges){
  // The survey follows the old pavement edge beneath the widened deck.
  if(madaniDecks.some(d=>[[x,y],[u,v]].some(([e,n])=>{
   const offset=(n-d.y)*d.c-(e-d.x)*d.s;
   return offset>5.5&&offset<8.5&&Math.abs((e-d.x)*d.c+(n-d.y)*d.s)<d.half+bridgeSection.taper
  })))continue;
  obstacle((x+u)*.5,(y+v)*.5,Math.atan2(x-u,v-y),Math.hypot(x-u,y-v)*.5,.012,false,null,true)
 }
 // A raised concrete lip carries a hard contact. Unpaved ground has only tyre drag.
 if(typeof walkway!=='undefined')for(const [x,y,u,v]of walkway){
  const length=Math.hypot(x-u,y-v),n=Math.ceil(length/16);
  for(let j=0;j<n;j++){
   const t=(j+.5)/n;obstacle(x+(u-x)*t,y+(v-y)*t,Math.atan2(x-u,v-y),length/(2*n),.014,false,null,true)
  }
 }
 for(const [x,y,a,l,w] of mapData.median)obstacle(x,y,(a-90)*Math.PI/180,l/2,(bridgeMedian(x,y,w)?bridgeSection.median:w)/2);
 for(const [x,y,a,l,w] of mapData.decks){
  for(const side of [-1,1]){
   if(w>10&&w<16&&side<0)continue;
   const divided=w>10&&w<16,offset=divided?bridgeSection.divider:(w/2-.18)*side,r=a*Math.PI/180;
   obstacle(x-Math.sin(r)*offset,y+Math.cos(r)*offset,r-Math.PI/2,l/2,divided?.18:.27)
   if(divided){
    const {outer}=bridgeSection;
    obstacle(x-Math.sin(r)*outer,y+Math.cos(r)*outer,r-Math.PI/2,l/2,.195);
    for(const sign of [-1,1])for(const n of [outer,offset]){
     const t=sign*(l/2-.325);
     obstacle(x+t*Math.cos(r)-n*Math.sin(r),y+t*Math.sin(r)+n*Math.cos(r),r-Math.PI/2,.325,n===outer?.285:.27)
    }
   }
  }
 }
 for(const [x,y,a] of [[462.27,247.7,8.03],[486.34,251.03,7.69],[-637.04,96.56,7.52],[-612.95,99.76,7.52]]){
  obstacle(x,y,a*Math.PI/180,1.42,1.42)
 }
 // Match the rendered parking row and its day/night schedule. Cars on
 // the elevated garage floor don't block the road underneath.
 if(typeof parking!=='undefined'){
  for(const p of parking)if(p.elevation<1.5&&p.elevation>garageLevel-.15)
   obstacle(p.x,p.y,p.angle,p.contact.half,p.contact.width,!p.night,p.contact,false,p.elevation< -1?-1:1)
 }else for(const [rows,h,w,parked] of [[mapData.parkedRickshaws,1.29,.52,true],[mapData.opposite,5.31,1.39],[mapData.privateCars,2.45,1.02,true],
  [[[22.4,-175,102.95]],6.06,1.44],[[[37.02,-171.64,102.95],[51.64,-168.28,102.95]],6.06,1.44,true]]){
  for(const [x,y,a] of rows)obstacle(x,y,a*Math.PI/180,h,w,parked)
 }
 // Pavement is a grip surface, never a wall. Sample both wheel tracks at both axles.
 const patches=new Map();
 for(const tri of [...mapData.road,...bridgeAprons,...mapData.brickRoad,...mapData.circuit]){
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
  if(hospitalSurface(x,y,c.lower)!==undefined)return true;
  if(x> -144&&x< -112&&y>181&&y<205){
   const dx=x+126,dy=y-193;
   const e=.99144486*dx+.13052619*dy,n=.99144486*dy-.13052619*dx;
   if(e> -16&&e<12&&Math.abs(n)<8.9)return true
  }
  for(const d of madaniDecks)if(Math.abs(x-d.x)<d.half+2&&Math.abs(y-d.y)<21){
   const n=(y-d.y)*d.c-(x-d.x)*d.s;
   if(n> -6.6&&n<bridgeSection.outer&&Math.abs((x-d.x)*d.c+(y-d.y)*d.s)<=d.half+.05)return true
  }
  const list=patches.get(byCell(x,y));
  if(list)for(const t of list){
   const a=(t[2]-t[0])*(y-t[1])-(t[3]-t[1])*(x-t[0]);
   const b=(t[4]-t[2])*(y-t[3])-(t[5]-t[3])*(x-t[2]);
   const z=(t[0]-t[4])*(y-t[5])-(t[1]-t[5])*(x-t[4]);
   if(a>=0&&b>=0&&z>=0||a<=0&&b<=0&&z<=0)return true
  }
  const e=(x-19.45)*cos+(y+104.16)*sin,n=(y+104.16)*cos-(x-19.45)*sin;
  return e> -53&&e<40&&n> -73.5&&n< -55.1
 }
 function loose(e,n,x,y){
  return +!paved(c.x+x*e-y*n,c.y+y*e+x*n)
 }
 for(const [x,y,a,l,k] of mapData.walls)if(!(k===0&&y>144&&x< -47)&&!canteenOpening(x,y,k))obstacle(x,y,(a-90)*Math.PI/180,l/2,.15);
 // A single collider per straight run of tyres, split at the two gates.
 for(let i=0;i<mapData.tire.length;){
  const [x,y,a,l]=mapData.tire[i++],yaw=a*Math.PI/180;
  let end=l*.5;
  while(i<mapData.tire.length){
   const [u,v,b,w]=mapData.tire[i];
   if(b!==a)break;
   const d=(u-x)*Math.cos(yaw)+(v-y)*Math.sin(yaw);
   if(d<end-.015||d>end+w*.5+.075||d>10)break;
   end=d+w*.5;i++
  }
  const mid=(end-l*.5)*.5;
  obstacle(x+mid*Math.cos(yaw),y+mid*Math.sin(yaw),yaw-Math.PI/2,(end+l*.5)*.5,.35)
 }
 for(const [x,y,u,v] of mapData.fieldRing)obstacle((x+u)*.5,(y+v)*.5,Math.atan2(x-u,v-y),Math.hypot(x-u,y-v)*.5,.15);
 // Use only planted trees in the full scene. The isolated physics tests
 // load the map without constructing the visual district.
 const trunks=typeof plantedTrunks==='undefined'?mapData.trees.concat(mapData.linkTrees):plantedTrunks;
 for(const [x,y,h] of trunks){
  if(paved(x,y))continue;
  const r=clamp(.016*h,.07,.27);obstacle(x,y,0,r,r)
 }
 if(typeof avenueTrees!=='undefined')for(const [x,y,r] of avenueTrees)obstacle(x,y,0,r*.067,r*.067);
 for(const [x,y,a] of mapData.lamp)obstacle(x,y,0,.08,.08);
 // Gate supports are outside the two carriageways. The turnaround is open.
 for(const [x,y,a,w] of mapData.bashundhara.gates)for(const s of [-1,1]){
  const t=a*Math.PI/180;
  obstacle(x+s*(w+.65)*Math.cos(t),y+s*(w+.65)*Math.sin(t),t,.65,.52)
 }
 if(typeof streetSolids!=='undefined')for(const [x,y,w,d,a] of streetSolids)
  obstacle(x,y,a*Math.PI/180,d/2,w/2);
 const [gx,gy,ga,gw]=mapData.bashundhara.gates[0];
 const gateAngle=ga*Math.PI/180;
 obstacle(gx,gy,gateAngle-Math.PI/2,gw+11.5,.17);
 const [endX,limit,endWidth]=mapData.lBlock.at(-1);
 obstacle(endX,limit-.5,-Math.PI/2,endWidth+1,.42);
 // The camera has extra clearance around buildings. Use the physical footprint here.
 if(typeof solids!=='undefined')for(const b of solids){
  if(b.cameraOnly||b.base>1.5||b.h<1.9)continue;
  const pad=b.padding??.88;
  obstacle(b.x,b.y,b.angle*Math.PI/180,b.d-pad,b.w-pad,b.parked,null,false,b.hospital?1:0)
 }
 for(const [x,y,w,h,a] of mapData.skyline.concat(mapData.linkLots))obstacle(x,y,a*Math.PI/180,h/2,w/2);

 // Level 0 spans both storeys. +1 is the court, -1 the B1 aisle.
 function barrier(x,n,w,d,level=0,a=0){
  const [e,y]=hospitalPoint(x,n);
  obstacle(e,y,Math.PI/18+a,d/2,w/2,false,null,false,level)
 }
 // Retaining walls, basement returns, and the clear cross-aisle.
 for(const [x,from,to] of [[-45.73,-68,-26],[-39.2,-68,-39],[40.55,-61,-39],[47.66,-61,-26]])
  barrier(x,(from+to)/2,.29,to-from);
 barrier(1,-26,94,.26,-1);
 barrier(.6,-39.1,79.7,.28,-1);
 for(let x=-36;x<40;x+=8)for(const n of [-40,-24])barrier(x,n,.57,.66,-1);
 for(const [a,b] of [[-39.22,-35.59],[-29,-5.59],[1.4,35]])barrier((a+b)/2,-58,b-a,.31,1);
 for(const x of [-35.77,-28.86])barrier(x,-55.05,.29,25.9,1);
 barrier(35.12,-54,.24,24,1);barrier(40.91,-51.5,.24,19,1);
 for(const x of [-39.2,40.65])barrier(x,-35.6,.28,7.1,1);
 const [foot,top]=hospitalRoutes[1].path;
 const dx=top[0]-foot[0],dn=top[1]-foot[1];
 for(const sign of [-1,1])barrier((top[0]+foot[0])/2+sign*3.51,(top[1]+foot[1])/2,.19,Math.hypot(dx,dn),1,Math.atan2(-dx,dn));
 for(const x of [-28,-10])for(const n of [-34,-42])barrier(x,n,1.11,1.11,1);
 barrier(-18,-48.56,17.36,8.6,1);
 barrier(-18,-48.56,14,12.2,1);
 barrier(-19,-35.4,15.7,.19,1);
 barrier(18.2,-50.31,32.9,15.91,1);
 barrier(22,-34.34,36,3.15,1);
 // The painted handlebars are wide only at the rider's hands. A short
 // front tyre and a narrow tail can clear a bumper before the bars arrive.
 const bikeBody=roadHull([[-1.043,.078],[-.71,.255],[-.15,.30],[.18,.406],[.355,.406],[.56,.13]]);
 const tyres=roadHull([[-1.043,.085],[-.72,.113],[.74,.09],[1.035,.05]]);
 const porsche=roadHull([[-2.13,.624],[-1.8,.797],[-1.44,.91],[1.32,.89],[1.78,.824],[2.13,.636]]);
 let nx=0,ny=0,depth=0,hitShape,hitOffset=0;
 const otherPose={x:0,y:0,angle:0};
 function support(hull,f,l){
  let peak=-Infinity;
  const points=hull.stations;
  l=Math.abs(l);
  for(let k=0;k<points.length;k++){
   const q=points[k];
   peak=Math.max(peak,q[0]*f+q[1]*l)
  }
  return peak
 }
 // Only run polygon projections after the fast rectangle rejection.
 // Use signed support distances: tyre tips and bumper ends are asymmetric.
 function contact(shape,body,x,y,fx,fy,ox,oy,h,w,offset=0){
  let minimum=Infinity,ax=0,ay=0;
  function axis(i,j){
   const a=fx*i+fy*j,b=fx*j-fy*i,u=ox*i+oy*j,v=ox*j-oy*i;
   const t=x*i+y*j,box=h*Math.abs(u)+w*Math.abs(v);
   const pos=support(shape,-a,b)+(body?support(body,u,v):box)-t;
   if(pos<=1e-7)return false;
   const neg=support(shape,a,b)+(body?support(body,-u,v):box)+t;
   if(neg<=1e-7)return false;
   const d=Math.min(pos,neg);
   if(d<minimum){
    minimum=d;ax=pos<neg?i:-i;ay=pos<neg?j:-j
   }
   return true
  }
  function edges(hull,a,b){
   const list=hull.axes;
   for(let k=0;k<list.length;k++){
    const e=list[k],f=e[0],l=e[1];
    if(!axis(a*f-b*l,b*f+a*l)||!axis(a*f+b*l,b*f-a*l))return false
   }
   return true
  }
  if(!axis(fx,fy)||!axis(-fy,fx)||!axis(ox,oy)||!axis(-oy,ox)||
     !edges(shape,fx,fy)||body&&!edges(body,ox,oy))return;
  if(minimum>depth){depth=minimum;nx=ax;ny=ay;hitShape=shape;hitOffset=offset}
 }
 function overlap(o,phase=1){
  if(o.parked&&quietHours||o.level===1&&c.lower||o.level===-1&&!c.lower)return false;
  const body=o.contact,h=body?.half??o.half,w=body?.width??o.width??vehicleWidths[o.type];
  const pose=o.lane?trafficPose(o,phase,otherPose):o;
  const x=c.x-pose.x,y=c.y-pose.y,r=h+w+c.half+c.width+.25;
  if(Math.abs(x)>r||Math.abs(y)>r)return false;
  const fx=-Math.sin(c.angle),fy=Math.cos(c.angle),ox=-Math.sin(pose.angle),oy=Math.cos(pose.angle);
  const co=Math.abs(fx*ox+fy*oy),si=Math.abs(fx*oy-fy*ox);
  const lean=bike&&!o.curb?-.69*Math.sin(c.roll):0;
  const width=c.width+Math.abs(lean);
  if(Math.abs(x*fx+y*fy)>c.half+co*h+si*w||Math.abs(y*fx-x*fy)>width+si*h+co*w||
     Math.abs(x*ox+y*oy)>h+co*c.half+si*width||Math.abs(y*ox-x*oy)>w+si*c.half+co*width)return false;
  depth=0;
  if(bike&&!o.curb){
   contact(bikeBody,body?.hull,x-lean*fy,y+lean*fx,fx,fy,ox,oy,h,w,lean);
   contact(tyres,body?.hull,x,y,fx,fy,ox,oy,h,w)
  }else contact(bike?tyres:porsche,body?.hull,x,y,fx,fy,ox,oy,h,w);
  return depth>0
 }
 function blocked(phase=1){
  const obstacles=cells.get(byCell(c.x,c.y));
  if(obstacles)for(const o of obstacles)if(overlap(o))return true;
  for(const v of drivers)if(Math.abs(c.x-v.x)<12&&Math.abs(c.y-v.y)<12&&overlap(v,phase))return true;
  return false
 }

 function spawn(start){
  // Eastbound on Madani Avenue, just beyond the north bridge junction.
  const [a,b]=junctions[2].exit.points;
  c.x=-76.5;c.y=a.y+(c.x-a.x)*(b.y-a.y)/(b.x-a.x);
  c.angle=Math.atan2(a.x-b.x,b.y-a.y);
  if(start==='gate'||start==='north'){
   const [[x,y],[u,v]]=mapData.bashundhara[start];
   Object.assign(c,{x,y,angle:Math.atan2(x-u,v-y)})
  }
  Object.assign(c,rest);
  near.length=0;refresh()
 }
 const near=[];
 function refresh(){
  near.length=0;
  for(let i=0;i<drivers.length;i++){
   const v=drivers[i];
   if(Math.abs(v.x-c.x)<19&&Math.abs(v.y-c.y)<19)near.push(v)
  }
 }
 // Mass in kg. Moving drivers may take a longitudinal impulse within
 // their lane. The path planner retains authority over gaps and crossings.
 const edge={x:0,y:0,angle:0,half:12,width:1};
 const weights=[1270,1560,2050,3480,8700,535,360,248];
 function resolve(o,fx,fy,phase=1){
  if(!overlap(o,phase))return;
  c.x+=nx*(depth+.002);c.y+=ny*(depth+.002);
  const forward=nx*fx+ny*fy,left=-nx*fy+ny*fx;
  const moving=!!o.lane,pose=moving?otherPose:o,ox=-Math.sin(pose.angle),oy=Math.cos(pose.angle);
  const normal=ox*nx+oy*ny,cross=ox*ny-oy*nx;
  // Project the clipped contact patch onto the tangent, measured from
  // the player's centre. A centred rear-end contact has zero yaw arm.
  const w=o.contact?.width??o.width??vehicleWidths[o.type];
  const a=c.half*Math.abs(left)+c.width*Math.abs(forward);
  const b=(o.contact?.half??o.half)*Math.abs(cross)+w*Math.abs(normal);
  const t=nx*(pose.y-c.y)-ny*(pose.x-c.x);
  const middle=.5*(Math.max(-a,t-b)+Math.min(a,t+b));
  // For an oblique hit use the actual shoulder, wheel or bumper that
  // reached the plane first. A flat face uses the middle of the patch.
  let front=0,side=0,reach=-Infinity;
  for(const [z,w] of hitShape.stations){
   const distance=-forward*z+Math.abs(left)*w;
   if(distance>reach){
    reach=distance;front=z;side=hitOffset-Math.sign(left)*w
   }
  }
  const corner=front*left-side*forward;
  const flat=Math.abs(left)<.001||Math.abs(forward)<.001;
  const arm=clamp(flat||b<a+Math.abs(t)?-middle:corner,-c.half,c.half);
  const other=o.speed||0;
  const skid=moving&&o.recoil?o.recoil.slide:0;
  const inward=c.v*forward+c.lateral*left+c.yaw*arm-other*normal-skid*cross;
  if(inward>=0)return;
  const closing=-inward,tangent=-c.v*left+c.lateral*forward+other*cross;
  // Effective mass at the contact point, with a small, bounded rebound.
  // Damping in the suspension absorbs most of a square hit.
  const ratio=moving?(bike?285:1230)/(o.coach?10300:o.pedal?191:weights[o.type]||1450):0;
  const elasticity=clamp((closing-1.4)*.014,0,moving?.16:.084);
  // Only the available tyre slip can absorb a lateral impulse. A broadside
  // against a loaded coach is much stiffer than a brush with a light cycle.
  const coupled=ratio*(normal*normal+cross*cross*(o.type>=5?.62:.24));
  const rotation=bike?.71:.245;
  const impulse=closing*(1+elasticity)/(1+coupled+arm*arm*rotation);
  let kick=clamp(impulse*arm*rotation,-1.55,1.55);
  const yaw=clamp(c.yaw+kick,-1.85,1.85);
  kick=yaw-c.yaw;c.yaw=yaw;
  let transfer=0,slide=0;
  if(moving){
   const delta=impulse*ratio;
   const ceiling=o.pedal?12:o.type===6?20:o.type===5?23:o.type===7?31:28;
   transfer=clamp(-delta*normal,-other,Math.min(o.type>=5?14:9,Math.max(0,ceiling-other)));
   o.speed+=transfer;
   if(closing>1.15){
    jolt(o,delta,normal,cross,middle-t-.4*t,closing);
    slide=clamp((o.recoil.slide-skid)*cross,-closing*.65,0)
   }
  }
  // If a heavy or stopped vehicle cannot yield, the player absorbs the
  // remaining normal impulse. Friction is limited by the actual slide.
  const push=Math.max(0,closing+Math.min(2.45,closing*elasticity)+transfer*normal+slide-kick*arm);
  const rub=clamp(tangent,-push*.078,push*.078);
  c.v+=forward*push+left*rub;c.lateral+=left*push-forward*rub;
  c.hit=Math.max(c.hit,closing);
  if(Math.abs(tangent)>2.5)c.scrub=Math.max(c.scrub,Math.min(1,Math.abs(tangent)*.043)*Math.min(1,closing*2));
  if(closing<.7)return;
  c.settling=Math.max(c.settling,Math.min(.32,push*.05));
  c.pitchRate+=clamp(-forward*push*.169,-1.92,1.92);
  c.rollRate+=clamp(left*push*.206,-2.24,2.24);
  if(closing>1.3&&(!c.contactTime||closing>c.impactPower*1.45)){
   const radius=reach-hitOffset*left;
   const along=clamp(-forward*radius+arm*left,-c.half,c.half);
   const across=clamp(-left*radius-arm*forward,-c.width+hitOffset,c.width+hitOffset);
   c.impactX=c.x+fx*along-fy*across;c.impactY=c.y+fy*along+fx*across;
   c.impactSide=left;c.impactFront=forward;c.impactPower=closing;
   c.impactType=moving?o.type:-1;c.impactLoss=push;
   c.impactAge=0;c.impactTurn=kick;
   c.contactTime=.18;c.strike++
  }
 }
 const gears=bike?[0,3.22,2.34,1.83,1.48,1.24,1.05]:[0,2.25,1.304,.893,.656];
 const wheelRPM=60/(Math.PI*2*.315)*4.22;
 // Rear-biased bicycle model. Both axles share their grip between turning and acceleration.
 function step(dt,gas,slow,turn,hand,keyboard=false,phase=1,phaseSpan=0){
  c.impactAge=Math.min(1,c.impactAge+dt);
  c.settling=Math.max(0,c.settling-dt);c.contactTime=Math.max(0,c.contactTime-dt);
  c.scrub=Math.max(0,c.scrub-4.6*dt);
  const speed=Math.abs(c.v),reverse=c.gear===-1;
  const smooth=(a,b,t)=>a+(b-a)*(1-Math.exp(-dt*t));
  const headingX=-Math.sin(c.angle),headingY=Math.cos(c.angle);
  const dirt=bike?(loose(.741,0,headingX,headingY)+loose(-.741,0,headingX,headingY))*.5:(loose(1.22,.73,headingX,headingY)+loose(1.22,-.73,headingX,headingY)+loose(-1.06,.8,headingX,headingY)+loose(-1.06,-.8,headingX,headingY))*.25;
  c.dirt=smooth(c.dirt,dirt,9);
  const grip=1.06-.41*c.dirt;
  const demand=gas-slow;
  // Let a brake tap stop the car without immediately engaging reverse.
  if(slow&&c.v>.3&&!reverse)c.brakeHold=.38;
  else c.brakeHold=slow?Math.max(0,c.brakeHold-dt):0;
  if(speed<.3&&Math.abs(demand)>.2&&!hand&&!c.brakeHold){
   if((demand<0)!==reverse){c.gear=demand<0?-1:1;c.v=0;c.shift=.12;c.throttle=0}
  }
  const back=c.gear===-1;
  const brakePedal=back?gas:slow;
  c.brake=smooth(c.brake,brakePedal,brakePedal>c.brake?41:29);
  const pedal=hand||c.brake>.1?0:back?slow:gas;
  c.throttle=smooth(c.throttle,pedal,pedal>c.throttle?25:31);
  c.shift=Math.max(0,c.shift-dt);c.hit=Math.max(0,c.hit-26*dt);
  const ratio=back?2.75:gears[c.gear],rev=speed*wheelRPM*ratio;
  if(!back&&!c.shift){
   if(rev>(bike?8800:5940)&&c.gear<(bike?6:4)){c.gear++;c.shift=bike?.118:.185}
   else if(c.gear>1&&rev<(bike?3200:1900)+930*c.throttle){c.gear--;c.shift=bike?.093:.135}
  }
  c.rpm=smooth(c.rpm,clamp(Math.max((bike?1370:900)+(bike?Math.min(1960,840+speed*136):770+speed*65)*c.throttle,rev),900,bike?9850:6800),c.shift?14:23);
  c.boost=bike?0:smooth(c.boost,clamp((c.rpm-1980)/1620,0,1)*c.throttle,c.throttle>.45?4.1:9);
  const torque=bike?124*(1-.18*((c.rpm-6200)/5500)**2):(238+124*c.boost)*(1-.106*((c.rpm-4200)/2700)**2);
  // Re-engage the clutch progressively after the torque cut.
  const clutch=hand?0:clamp(1-c.shift/(bike?.077:.115),0,1);
  const pull=(1-.31*c.dirt)*torque*ratio*4.22*.88/.315*c.throttle*clutch*clutch*(3-2*clutch)*(rev>(bike?9620:6480)?0:back?-1:1);
  const mass=bike?285:1230,sign=Math.sign(c.v),drag=bike?.32*c.v*speed+sign*(37+speed*2+c.dirt*(95+1.9*speed*speed)+(1-c.throttle)*rev*.024):.425*c.v*speed+sign*(175+speed*11+c.dirt*(470+9.7*speed*speed)+(1-c.throttle)*rev*.115);
  const braking=sign*c.brake*mass*10.45;
  // Transfer load from the measured acceleration. The rider and engine
  // sit higher relative to the wheelbase than the rear-engined Porsche.
  const wheelbase=bike?1.482:2.28,lf=bike?.741:1.34,lr=wheelbase-lf;
  const staticFront=lr/wheelbase;
  const transfer=clamp(c.ax*(bike?.54:.49)/wheelbase,bike?-3.25:-2.12,bike?2.91:1.43);
  c.loadShift=smooth(c.loadShift,transfer,bike?23:17);
  const frontShare=staticFront-c.loadShift/9.81;
  const frontLimit=mass*9.81*frontShare*grip,rearLimit=mass*9.81*(1-frontShare)*grip;
  // Ease keyboard taps into full lock. Thumb steering is already analogue.
  const lock=bike?.526/(1+.026*speed*speed)+.0016:.575/(1+.0142*speed*speed)+.006;
  c.keyTime=keyboard&&turn?Math.sign(turn)*Math.min(.22,Math.max(0,c.keyTime*turn)+dt):0;
  const t=Math.abs(c.keyTime)/.22;
  const precision=clamp((speed-4)/12,0,1);
  const changing=turn*c.yaw<0&&speed>5;
  const trim=bike?.51+.24*precision:hand?.63*precision:.16+.505*precision;
  const ease=t*t*(3-2*t);
  // A rapid left-right pair should finish close to parallel. Extra lock
  // during a reversal used to leave the car turning across the next lane.
  const keyGain=1-trim*(1-ease)*(changing?1.04:1);
  const input=turn*(keyboard?keyGain:bike?.71+.29*Math.abs(turn):1);
  const steerRate=bike?(!turn?23:c.steer*turn<0?24:20-2*precision):hand?18.2-speed*.072:!turn?24:c.steer*turn<0?24:21.7-speed*.078;
  c.steer=smooth(c.steer,input*lock,steerRate*(1-.25*c.dirt));
  const geometric=c.v*Math.tan(c.steer)/wheelbase;
  const slipF=c.steer*sign-Math.atan2(c.lateral+lf*c.yaw,Math.max(speed,2));
  const slipR=-Math.atan2(c.lateral-lr*c.yaw,Math.max(speed,2));
  // Reserve lateral grip when cornering. At full throttle ease torque
  // off a slipping rear axle, but leave deliberate handbrake slides alone.
  const corner=clamp(Math.abs(geometric)*speed/(10*grip),0,1);
  const traction=clamp((Math.abs(slipR)-.035)/.095,0,1);
  const frontCap=frontLimit*(.96-.2*corner);
  // Ease rear brake pressure as the fork loads up. Reserve side force
  // before a full lean or hard trail brake can saturate the rear tyre.
  const reserve=c.brake*clamp((speed-4)/8,0,1)*Math.max(corner,traction);
  const rearCap=rearLimit*(hand?.98:.98-.22*corner-.23*traction-reserve*(bike?.23:.125));
  // Help Space hold the car in a parking manoeuvre. At driving speed
  // only the rear axle locks so the driver can still rotate the car.
  const parkingForce=sign*hand*mass*2.94*clamp((6-speed)/2,0,1);
  // Modulate brake bias with fork dive. Preserve side force under trail
  // braking instead of demanding a fixed 39% from an unloaded rear tyre.
  const bias=bike?clamp(frontShare+.035,.58,.86):clamp(.35+.43*frontShare,.54,.68);
  const frontX=clamp(-braking*bias-parkingForce,-frontCap,frontCap);
  const rearX=clamp(pull-braking*(1-bias)-sign*hand*rearLimit,-rearCap,rearCap);
  const frontGrip=Math.sqrt(Math.max(1,frontLimit**2-frontX**2));
  const rearGrip=Math.sqrt(Math.max(1,rearLimit**2-rearX**2));
  // Contact patches build lateral force over a short rolling distance.
  // Bound the lag in a parking turn and release it quickly after a slide.
  const patch=Math.max(34,speed/(bike?.18:.31));
  c.frontSlip=smooth(c.frontSlip,slipF,patch);
  c.rearSlip=smooth(c.rearSlip,slipR,patch*1.12);
  const fy=frontGrip*Math.tanh(c.frontSlip*(bike?14.4:12.6));
  const ry=rearGrip*Math.tanh(c.rearSlip*(bike?15.7:14.1))*(1-hand*.62);
  // Resolve gravity along the road tangent. Hold at rest for parking.
  const grade=speed>.3?driveGrade(c.x,c.y,-headingX,headingY,c.lower,bike?.741:1.14):0;
  c.grade=grade;
  const ax=(frontX+rearX-drag-fy*Math.sin(c.steer))/mass-9.81*grade;
  const ay=(fy*Math.cos(c.steer)+ry)/mass;
  // Preserve a lateral shove even if the longitudinal speed is near zero.
  const low=Math.max(clamp((speed-2)/3,0,1),Math.min(1,c.settling*11));
  // Match yaw to the grip actually left after braking or accelerating.
  // Reduce excess rotation progressively as the rear starts to step out.
  const yawLimit=.958*(frontGrip+rearGrip)/(mass*Math.max(speed,1));
  const yawTarget=clamp(geometric,-yawLimit,yawLimit);
  const stability=bike?12+clamp((speed-21)*.74,0,27):12;
  const stabilise=(yawTarget-c.yaw)*clamp((speed-4)*.95,0,stability)-sign*slipR*traction*5.5;
  const correction=stabilise*(1-hand*.96)*(1-Math.min(.77,c.settling*3.4));
  const angular=(lf*fy*Math.cos(c.steer)-lr*ry)/(bike?190:1540)+correction;
  c.yaw=clamp((c.yaw+angular*dt)*low+geometric*(1-low),-2.15,2.15);
  c.lateral=clamp((c.lateral+(ay-c.yaw*c.v)*dt)*low+lr*geometric*(1-low),-10,10);
  if(!hand&&speed>7){
   // Damp residual sideslip as steering is released, most strongly when
   // braking into a bend. Leave deliberate handbrake slides independent.
   const settle=2.15*(1-corner)+reserve*(bike?2.6:1.75)+traction*clamp((speed-19)/18,0,1)*1.8;
   c.lateral*=Math.exp(-dt*settle)
  }
  if(c.settling&&speed<4){c.yaw*=Math.exp(-dt*5.2);c.lateral*=Math.exp(-dt*3.1)}
  const v=c.v+(ax+c.yaw*c.lateral*low)*dt;
  c.v=clamp((v*c.v<0&&Math.abs(pull)<500||Math.abs(v)<.055&&Math.abs(pull)<220)?0:v,-10,65);
  // Resolve along the actual path, including the remaining travel after
  // a glancing blow. A fast tyre must not skip a narrow post or a mirror gap.
  const slices=Math.max(1,Math.ceil((Math.abs(c.v)+Math.abs(c.lateral)+Math.abs(c.yaw)*c.half)*dt/(bike?.16:.27)));
  const sub=dt/slices;
  for(let i=1;i<=slices;i++){
   const at=phase-phaseSpan*(1-i/slices);
   c.angle+=c.yaw*sub;
   const x=-Math.sin(c.angle),y=Math.cos(c.angle);
   c.x+=(x*c.v-y*c.lateral)*sub;c.y+=(y*c.v+x*c.lateral)*sub;
   // At the map edge resolve only the inward velocity, just as at
   // a kerb. A glancing contact should not repeatedly halve road speed.
   const maxY=limit-.92-Math.abs(y)*c.half-Math.abs(x)*c.width;
   if(Math.abs(c.x)>1212){
    const sign=Math.sign(c.x);
    edge.angle=0;edge.y=c.y;
    edge.x=sign*(1212+Math.abs(x)*c.half+Math.abs(y)*c.width+edge.width);
    resolve(edge,x,y)
   }
   if(c.y< -735||c.y>maxY){
    edge.angle=Math.PI/2;edge.x=c.x;
    edge.y=c.y>maxY?limit-.92+edge.width:-735-Math.abs(y)*c.half-Math.abs(x)*c.width-edge.width;
    resolve(edge,x,y)
   }
   c.lower=garageRoute(c.x,c.y,c.lower);
   const obstacles=cells.get(byCell(c.x,c.y));
   if(obstacles)for(const o of obstacles)resolve(o,x,y);
   for(const v of near)resolve(v,x,y,at);
   if(obstacles)for(const o of obstacles)resolve(o,x,y);
  }
  // Use tyre forces for weight transfer, excluding collision impulses.
  c.ax=ax;c.ay=ay*low+geometric*c.v*(1-low);
  // Accumulate signed corner intent on the tyre clock. A lane trim still
  // steers immediately, without a full rider animation on a key tap.
  let bank=clamp(c.ay*.0065,-.062,.062);
  if(bike){
   c.cornerIntent=smooth(c.cornerIntent,turn,turn*c.cornerIntent<0?14:turn?7.2:10);
   const demand=THREE.MathUtils.smoothstep(Math.abs(c.cornerIntent),.11,.74);
   const load=.86*c.v*c.yaw+.14*c.ay;
   bank=-clamp(.87*Math.atan(load/9.81),-.60,.60)*demand*THREE.MathUtils.smoothstep(speed,1.8,7.3)
  }
  c.rollRate+=((bank-c.roll)*(bike?131:174)-(bike?19.5:17.8)*c.rollRate)*dt;
  c.pitchRate+=(((bike?clamp(-ax*.0042,-.028,.046):clamp(-ax*.0056,-.049,.049))-c.pitch)*(bike?168:218)-(bike?16.8:20.8)*c.pitchRate)*dt;
  c.roll=clamp(c.roll+c.rollRate*dt,bike?-.61:-.112,bike?.61:.112);
  c.pitch=clamp(c.pitch+c.pitchRate*dt,-.083,.083);
  c.slip=smooth(c.slip,clamp((Math.max(Math.abs(slipR),Math.abs(slipF))-.073)*5+hand,0,1)*low,12);
  // Keep the angle continuous when a rendered frame straddles a revolution.
  c.spin+=c.v*dt/.315;c.distance+=Math.abs(c.v)*dt
 }
 return {c,step,spawn,refresh,blocked,overlap,near,paved}
}

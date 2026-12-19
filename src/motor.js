// Moving instances use vehicle-local transforms. Only visible vehicles upload
// new matrices. Moving shadows are separate from the cached building shadows.
const roadFrustum=new THREE.Frustum(),roadBound=new THREE.Sphere();
const motorMatrix=new THREE.Matrix4(),motorLocal=new THREE.Matrix4();
function motorPool(geometry,material,count,name,tint=false){
 const o=new THREE.InstancedMesh(geometry,material,count);
 if(tint)o.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage);
 o.name=name;o.frustumCulled=false;o.count=0;o.receiveShadow=true;
 o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 root.add(o);return o
}
function submitMotor(o,m){
 o.setMatrixAt(o.count++,m)
}
function uploadMotor(o){
 o.visible=o.count>0;
 if(!o.visible)return;
 for(const field of [o.instanceMatrix,o.instanceColor])if(field){
  field.updateRange.offset=0;field.updateRange.count=o.count*field.itemSize;field.needsUpdate=true
 }
}
for(const group of movingBatches.values()){
 group.mesh=motorPool(group.g,group.finish,group.rows.length,'Road traffic',group.tint);
}
const roadPlane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
// Rounded rectangular occlusion with a denser core under the chassis.
const shadowFootprint=tex(128,128,(g,n)=>{
 const a=g.createImageData(n,n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=Math.abs((x+.5)/64-1),v=Math.abs((y+.5)/64-1);
  const d=Math.hypot(Math.max(0,u-.485),Math.max(0,v-.602));
  const i=4*(y*n+x);a.data[i+3]=Math.round(255*(1-THREE.MathUtils.smoothstep(d,0,.363)))
 }
 g.putImageData(a,0,0)
});
shadowFootprint.anisotropy=2;
const contactInk=new THREE.MeshBasicMaterial({map:shadowFootprint,transparent:true,depthWrite:false,color:0x060e19,opacity:.65});
const underCars=motorPool(roadPlane,contactInk,drivers.length+parkedShadows.length,'Tire shadows');
const beams=motorPool(roadPlane,poolLight.clone(),drivers.length,'Headlights');
beams.renderOrder=3;
const brakeLamps=motorPool(unit,new THREE.MeshBasicMaterial(),drivers.length*4,'Tail lamps',true);
// Side offset, height and distance from the axle midpoint. The open goods
// carrier and private pickup share a traffic class, but have different lamps.
const trafficLamps=[
 [.615,.826,2.17,.615,.826,2.128],[.627,.91,2.44,.627,.91,2.402],
 [.686,.952,2.71,.686,.952,2.674],[.808,.984,3.83,.74,.806,3.782],
 [.859,.868,5.11,.968,.924,5.058],[.302,.789,1.162,.46,.717,1.382],
 [.54,.849,2.168,.53,.67,2.148],[0,1.048,.798,0,.899,.898]
];
const bodyLights=fleet.bodies.map(([,x,f,,,,belt],k)=>[x-.253,belt-[.167,.22,.116,.112,.074,.127,.166][k],f+.038,x-.268,belt-.069,f+.037]);
function drawTraffic(){
 roadFrustum.setFromProjectionMatrix(clipMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 underCars.count=beams.count=brakeLamps.count=halos.count=0;
 for(const {shadow,x,y,overnight} of parkedShadows){
  if(quietHours&&!overnight)continue;
  if((cam.position.x+x)**2+(cam.position.z-y)**2+cam.position.y**2<180**2)submitMotor(underCars,shadow)
 }
 const glow=skyU.night.value;
 driverLamps(glow);
 beams.material.opacity=glow*.63;
 for(const v of drivers){
  const cycle=v.lane.cycle;
  roadBound.center.set(-v.x,1,v.y);roadBound.radius=v.half+9;
  v.d2=cam.position.distanceToSquared(roadBound.center);
  v.visible=v.d2<(cycle?520*520:1050*1050)&&roadFrustum.intersectsSphere(roadBound);
  if(driving&&v.visible&&v.d2<190){
   const dx=v.x-player.c.x,dy=v.y-player.c.y;
   const tx=cam.position.x+player.c.x,ty=cam.position.z-player.c.y;
   const len=Math.hypot(tx,ty),along=(-dx*tx+dy*ty)/len;
   if(along>2&&along<len+v.half&&Math.abs(dx*ty+dy*tx)<len*(v.type===7?.72:1.57))v.visible=false
  }
  if(!v.visible)continue;
  // Smooth only the on-screen pose. Collision and route data stay at the latest step.
  if(v.lastX!==undefined&&Math.abs(v.lastX-v.x)<4&&Math.abs(v.lastY-v.y)<4){
   const u=1-trafficDebt/trafficStep;
   let yaw=v.lastAngle-v.angle;
   if(Math.abs(yaw)>Math.PI)yaw-=Math.sign(yaw)*2*Math.PI;
   v.pose.makeRotationY(v.angle+yaw*u).setPosition(-v.x+(v.x-v.lastX)*u,v.lane.kind==='court'?.04:0,v.y+(v.lastY-v.y)*u)
  }
  if(v.d2>118000)continue;
  const width=v.type===7?.82:cycle?1.15:v.type===5?1.55:v.type>=3?2.5:1.88;
  motorLocal.makeScale(width*1.48,1,v.half*2.45).setPosition(0,v.lane.kind==='court'?.147:.119,0);
  submitMotor(underCars,motorMatrix.multiplyMatrices(v.pose,motorLocal));
  const single=v.type===7||cycle;
  const lamps=bodyLights[v.style]||trafficLamps[v.body??v.type];
  if(glow>0){
   const len=cycle?7.5:single?13:v.type>=3&&v.type<=4?23:18;
   motorLocal.makeScale(width*2.6,1,len).setPosition(0,v.lane.kind==='court'?.15:.123,v.half+len*.5-.32);
   submitMotor(beams,motorMatrix.multiplyMatrices(v.pose,motorLocal));
   const front=(cam.position.x+v.x)*v.pose.elements[8]+(cam.position.z-v.y)*v.pose.elements[10]>0;
   const power=glow*(cycle?.52:1);
   if(v.d2<32000)for(const k of [-1,1]){
    if(front)lens(v.pose,cycle?0:k*lamps[0],cycle?1.045:lamps[1],cycle?.829:lamps[2],1.48,1.04,power,true);
    else lens(v.pose,cycle?k*.293:k*lamps[3],cycle?.674:lamps[4],cycle?-1.044:-lamps[5]-.047,.98,.62,power*(v.braking?1.37:.61),false);
    if(single&&!cycle||cycle&&front)break
   }
  }
  // Use the same lamp batch for signals. +X is the driver's left.
  const turning=v.lane.kind==='approach'&&v.turn&&v.lane.length-v.s<38||v.lane.kind==='turn'&&v.s<7;
  const signal=v.change?-Math.sign(v.change.offset):turning?1:0;
  if(signal&&v.style!==undefined&&v.d2<12000&&(trafficClock+v.phase)%.78<.395){
   for(const end of [-1,1]){
    const j=end>0?0:3;
    motorLocal.makeScale(.083,.054,.031).setPosition(signal*(lamps[j]+.052),lamps[j+1],end*(lamps[j+2]+.009));
    brakeLamps.setColorAt(brakeLamps.count,lampTint.setHex(0xff921d));
    submitMotor(brakeLamps,motorMatrix.multiplyMatrices(v.pose,motorLocal))
   }
  }
  if(!cycle&&(v.braking||glow>.26)){
   for(let k=-1;k<=1;k+=2){
    motorLocal.makeScale(v.type===5?.112:v.type===7?.172:v.type===4?.18:.195,.056,.021).setPosition(k*lamps[3],lamps[4],-lamps[5]);
    brakeLamps.setColorAt(brakeLamps.count,lampTint.setHex(v.braking?0xff4324:0xb00d04));
    submitMotor(brakeLamps,motorMatrix.multiplyMatrices(v.pose,motorLocal));if(v.type===7)break
   }
  }
 }
 for(const {mesh,rows,tint} of movingBatches.values()){
  mesh.count=0;
  for(const {driver,local,color,near2,far2} of rows){
   if(!driver.visible||driver.d2<=near2||driver.d2>far2)continue;
   if(tint)mesh.setColorAt(mesh.count,color);
   submitMotor(mesh,motorMatrix.multiplyMatrices(driver.pose,local))
  }
  uploadMotor(mesh)
 }
 uploadMotor(underCars);uploadMotor(beams);uploadMotor(brakeLamps);uploadMotor(halos)
}
$('live').onclick=()=>{
 live=!live;
 $('live').setAttribute('aria-pressed',String(live));
 $('live').title=live?'Pause simulated traffic':'Start simulated traffic';
 dirty=true
};

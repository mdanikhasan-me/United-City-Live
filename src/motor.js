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
const contactInk=new THREE.MeshBasicMaterial({map:lampTexture,transparent:true,blending:THREE.SubtractiveBlending,depthWrite:false,fog:false,opacity:.55});
const underCars=motorPool(roadPlane,contactInk,drivers.length,'Tire shadows');
const beams=motorPool(roadPlane,poolLight.clone(),drivers.length,'Headlights');
beams.renderOrder=3;
const brakeLamps=motorPool(unit,new THREE.MeshBasicMaterial(),drivers.length*2,'Tail lamps',true);
function drawTraffic(){
 roadFrustum.setFromProjectionMatrix(clipMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 underCars.count=beams.count=brakeLamps.count=halos.count=0;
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
  if(!v.visible||v.d2>118000)continue;
  const width=v.type===7?.82:cycle?1.15:v.type===5?1.55:v.type>=3?2.5:1.95;
  motorLocal.makeScale(width*1.8,1,v.half*3.35).setPosition(0,v.lane.kind==='court'?.147:.119,0);
  submitMotor(underCars,motorMatrix.multiplyMatrices(v.pose,motorLocal));
  const single=v.type===7||cycle;
  if(glow>0){
   const len=cycle?7.5:single?13:v.type>=3&&v.type<=4?23:18;
   motorLocal.makeScale(width*2.6,1,len).setPosition(0,v.lane.kind==='court'?.15:.123,v.half+len*.5-.32);
   submitMotor(beams,motorMatrix.multiplyMatrices(v.pose,motorLocal));
   const front=(cam.position.x+v.x)*v.pose.elements[8]+(cam.position.z-v.y)*v.pose.elements[10]>0;
   const back=[2.11,2.43,2.72,3.85,5.1,1.45,1.046,.91][v.type];
   const power=glow*(cycle?.52:1);
   if(v.d2<32000)for(const k of [-1,1]){
    const offset=single?0:k*width*(v.type===5?.21:.344);
    if(front)lens(v.pose,offset,single?1.045:.85,single?1.04:v.type===5?1.2:v.half+.09,1.48,1.04,power,true);
    else lens(v.pose,cycle?k*.26:offset,v.type===7?1.02:cycle?.68:v.type===1?.92:.84,-back,.98,.62,power*(v.braking?1.37:.61),false);
    if(single&&!cycle||cycle&&front)break
   }
  }
  if(!cycle&&(v.braking||glow>.26)){
   const back=[2.04,2.31,2.67,3.8,5.07,1.4,0,.86][v.type];
   for(let k=-1;k<=1;k+=2){
    motorLocal.makeScale(.27,.115,.075).setPosition(v.type===7?0:k*width*.33,v.type===7?1.018:v.type===1?.92:.84,-back);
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

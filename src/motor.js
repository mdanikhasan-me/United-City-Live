// Moving instances use vehicle-local transforms. Only visible vehicles upload
// new matrices. Moving shadows are separate from the cached building shadows.
const roadFrustum=new THREE.Frustum(),roadBound=new THREE.Sphere();
const motorMatrix=new THREE.Matrix4(),motorLocal=new THREE.Matrix4();
const axleRotation=new THREE.Matrix4(),groundPose=new THREE.Matrix4();
function motorPool(geometry,material,count,name,tint=false){
 const o=new THREE.InstancedMesh(geometry,material,count);
 if(tint)o.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage);
 o.name=name;o.frustumCulled=false;o.count=0;o.receiveShadow=true;o.matrixAutoUpdate=false;
 o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 root.add(o);return o
}
function submitMotor(o,m){
 o.instanceMatrix.array.set(m.elements,16*o.count++)
}
function uploadMotor(o){
 o.visible=o.count>0;
 if(!o.visible)return;
 const matrix=o.instanceMatrix,tint=o.instanceColor;
 matrix.updateRange.offset=0;matrix.updateRange.count=o.count*16;matrix.needsUpdate=true;
 if(tint){
  tint.updateRange.offset=0;tint.updateRange.count=o.count*3;tint.needsUpdate=true
 }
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
const contactInk=new THREE.MeshBasicMaterial({map:shadowFootprint,transparent:true,depthWrite:false,color:0x060e19,opacity:.72,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
// Project the cab and chassis using the same sun as the static scene.
// Expand the existing contact quad, keeping the tyre patch centred.
// World dimensions give buses, cars and bikes different shadow lengths.
function vehicleShade(shader){
 shader.uniforms.sunDir={value:sunVector};shader.uniforms.timeOfDay=skyU.night;
 const vars='varying vec2 floorUV,roofOffset; varying float cabin;\n';
 shader.vertexShader='uniform vec3 sunDir;\n'+vars+shader.vertexShader.replace('#include <begin_vertex>',`
  mat4 vehicle=modelMatrix;
  #ifdef USE_INSTANCING
   vehicle*=instanceMatrix;
  #endif
  vec3 roof=-sunDir/sunDir.y;
  float width=length(vehicle[0].xyz),span=length(vehicle[2].xyz);
  cabin=smoothstep(6.2,9.25,span);
  float height=mix(1.29,2.96,cabin);
  roofOffset=height*vec2(dot(roof,vehicle[0].xyz)/(width*width),dot(roof,vehicle[2].xyz)/(span*span));
  floorUV=position.xz*(1.+abs(roofOffset))+.5*roofOffset;
  vec3 transformed=vec3(floorUV.x,0.,floorUV.y);
 `);
 shader.fragmentShader='uniform float timeOfDay;\n'+vars+shader.fragmentShader.replace('#include <map_fragment>',`
  vec2 at=abs(floorUV);
  float contact=texture2D(map,min(at+.5,vec2(.999))).a;
  vec2 body=abs(floorUV-.41*roofOffset)-vec2(.236,.292);
  vec2 top=abs(floorUV-roofOffset)-mix(vec2(.197,.136),vec2(.25,.287),cabin);
  float shade=min(length(max(body,vec2(0.)))-.102,length(max(top,vec2(0.)))-.112);
  float projected=(1.-smoothstep(-.032,.046,shade))*(1.-smoothstep(.22,.6,timeOfDay));
  diffuseColor.a*=max(.96*contact,.46*projected);
 `)
}
contactInk.onBeforeCompile=vehicleShade;
const underCars=motorPool(roadPlane,contactInk,driverAt.size+parkedShadows.length,'Tire shadows');
const beams=motorPool(roadPlane,poolLight.clone(),driverAt.size,'Headlights');
beams.renderOrder=3;
const brakeLamps=motorPool(unit,new THREE.MeshBasicMaterial(),driverAt.size*2,'Tail lamps',true);
const drawnTrafficPose={};
function drawTraffic(){
 roadFrustum.setFromProjectionMatrix(clipMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 underCars.count=beams.count=brakeLamps.count=halos.count=0;
 for(const {shadow,x,y,overnight} of parkedShadows){
  if(quietHours&&!overnight||shadow.elements[13]< -3&&cam.position.y>garageLevel||
     shadow.elements[13]<0&&cam.position.y>hospitalDeck+.3&&Math.abs(cam.position.x-283)>87)continue;
  if((cam.position.x+x)**2+(cam.position.z-y)**2+cam.position.y**2>=180**2)continue;
  roadBound.center.set(-x,.18,y);roadBound.radius=shadow.elements[10]**2+shadow.elements[8]**2>64?11:5;
  if(roadFrustum.intersectsSphere(roadBound))submitMotor(underCars,shadow)
 }
 const glow=skyU.night.value;
 driverLamps(driving&&player.c.lower?Math.max(.69,glow):glow);
 beams.material.opacity=glow*.57;
 for(const v of drivers){
  const cycle=v.lane.cycle;
  roadBound.center.set(-v.x,1,v.y);roadBound.radius=v.half+(glow?10:2.2);
  v.d2=cam.position.distanceToSquared(roadBound.center);
  v.visible=v.d2<Math.min(cycle?520*520:1050*1050,(cam.far+roadBound.radius)**2)&&roadFrustum.intersectsSphere(roadBound);
  if(!v.visible)continue;
  const {x,y,angle,blend}=trafficPose(v,trafficDebt/trafficStep,drawnTrafficPose);
  // Only hide an occluder behind the player's bumper. A close car at
  // the side or in rear view must remain visible through the impact.
  if(driving&&v.d2<190&&!riderView){
   const px=-model.car.position.x,py=model.car.position.z;
   const dx=x-px,dy=y-py,tx=cam.position.x+px,ty=cam.position.z-py;
   const len=Math.hypot(tx,ty),along=(-dx*tx+dy*ty)/len;
   if(along>player.c.half+v.contact.half+.12&&along<len+v.contact.half&&
      Math.abs(dx*ty+dy*tx)<len*v.contact.width){v.visible=false;continue}
  }
  v.pose.makeRotationY(angle).setPosition(-x,v.lane.kind==='court'?.04:roadHeight(x,y),y);
  if(v.pose.elements[13]>0&&v.lane.kind!=='court'){
   const s=Math.sin(angle),c=Math.cos(angle);
   v.pose.multiply(axleRotation.makeRotationX(-Math.atan(roadSlope(x,y,s,c,v.half))));
   v.pose.multiply(axleRotation.makeRotationZ(Math.atan(roadSlope(x,y,c,-s))))
  }
  // Keep the ground contact and headlight pools level while the body
  // leans. The collision box already includes the lateral skid and yaw.
  const r=v.recoil,settling=(r||v.lastPitch||v.lastBank)&&!motionOff.matches;
  if(settling){
   const pitch=(r?r.pitch*r.fade:0)*(1-blend)+(v.lastPitch||0)*blend;
   const bank=(r?r.bank*r.fade:0)*(1-blend)+(v.lastBank||0)*blend;
   groundPose.copy(v.pose);
   v.pose.multiply(axleRotation.makeRotationX(pitch));
   v.pose.multiply(axleRotation.makeRotationZ(bank));
   const lever=v.type===7?.118:cycle?.392:vehicleWidths[v.type]*.72;
   v.pose.elements[13]+=lever*Math.abs(Math.sin(bank))+.55*v.half*Math.abs(pitch)
  }
  if(v.d2>118000){v.indicator=0;continue}
  const width=v.type===7?.82:cycle?1.15:v.type===5?1.55:v.type>=3?2.5:1.88;
  motorLocal.makeScale(width*1.48,1,v.contact.half*2.45).setPosition(0,v.lane.kind==='court'?.147:.119,0);
  submitMotor(underCars,motorMatrix.multiplyMatrices(settling?groundPose:v.pose,motorLocal));
  const single=v.type===7||cycle;
  const lamps=v.lens;
  // Fade only the halo as the lens becomes subpixel. The painted body,
  // actual lens and registration always use the same geometry.
  const threshold=v.type===7?bikeHaloRange:trafficHaloRange;
  const distant=cycle?1:v.type===5?0:THREE.MathUtils.smoothstep(v.d2,.62*threshold*threshold,1.44*threshold*threshold);
  if(glow>0){
   const len=cycle?7.5:single?13:v.type>=3&&v.type<=4?23:18;
   motorLocal.makeScale(width*2.6,1,len).setPosition(0,v.lane.kind==='court'?.15:.123,v.contact.half+len*.5-.32);
   submitMotor(beams,motorMatrix.multiplyMatrices(v.pose,motorLocal));
   const front=(cam.position.x+v.x)*v.pose.elements[8]+(cam.position.z-v.y)*v.pose.elements[10]>0;
   const power=glow*(cycle?.23:.19+.34*distant)*(1-THREE.MathUtils.smoothstep(v.d2,20500,32000));
   if(power>0&&(distant>0||front))for(const k of [-1,1]){
    if(front)lens(v.pose,cycle?0:k*lamps[0],cycle?1.045:lamps[1],cycle?.829:(lamps[2]),1.05,.74,power,true);
    else lens(v.pose,cycle?k*.293:k*lamps[3],cycle?.674:lamps[4],cycle?-1.044:-(lamps[5])-.047,.79,.45,power*distant*(v.braking?.96:.37),false);
    if(v.type===7||front&&(cycle||v.type===5))break
   }
  }
  // Light the actual lens, including its return around the corner.
  const turning=v.lane.kind==='approach'&&v.turn&&v.lane.length-v.s<38||v.lane.kind==='turn'&&v.s<7;
  v.indicator=(trafficClock+v.phase)%.78<.395?(r?.hazards?2:v.change?-Math.sign(v.change.offset):turning?1:0):0;
  // Distant light clusters use separate running and brake emitters.
  if(!cycle&&distant>0&&(v.braking||glow>.26)){
   for(let k=-1;k<=1;k+=2){
    motorLocal.makeScale(v.type===7?.141:v.type===5?.09:.161,.044*distant,.021).setPosition(k*lamps[3],lamps[4],-(lamps[5]));
    brakeLamps.setColorAt(brakeLamps.count,lampTint.setHex(v.braking?0xde3526:0x89170f));
    submitMotor(brakeLamps,motorMatrix.multiplyMatrices(v.pose,motorLocal));if(v.type===7)break
   }
  }
 }
 drawDhakaFleet();
 uploadMotor(underCars);uploadMotor(beams);uploadMotor(brakeLamps);uploadMotor(halos)
}
$('live').onclick=()=>{
 live=!live;
 $('live').setAttribute('aria-pressed',String(live));
 $('live').title=live?'Pause Lively mode (L)':'Start Lively mode (L)';
 dirty=true
};

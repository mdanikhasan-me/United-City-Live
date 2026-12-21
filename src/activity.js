// All distances in the two site frames are in metres. Update only the
// nearby batches, using the same clock as the weather and live traffic.
const districtLife=(()=>{
 const matte=SM({roughness:.82}),litLED=new THREE.MeshBasicMaterial();
 const boxes=motorPool(unit,matte,310,'Activity',true);
 const limbs=motorPool(cyl,matte,360,'Clothing',true);
 const faces=motorPool(round,matte,330,'People',true);
 const bikes=[];
 const lamps=motorPool(unit,litLED,25,'Access signals',true);
 const shade=motorPool(roadPlane,contactInk,36,'Contact shadows');
 const batches=[boxes,limbs,faces,lamps,shade];
 const local=new THREE.Object3D(),basis=new THREE.Matrix4(),matrix=new THREE.Matrix4();
 const up=new THREE.Vector3(0,1,0),axis=new THREE.Vector3(),color=new THREE.Color();
 const campusBase=new THREE.Matrix4().makeRotationY(12.95*rad).setPosition(-19.45,0,-104.16);
 const cafeBase=new THREE.Matrix4().makeRotationY(10*rad).setPosition(-canteenOrigin[0],0,canteenOrigin[1]);
 function place(base,x,n,h,angle=0){
  basis.multiplyMatrices(base,matrix.makeRotationY(angle).setPosition(-x,h,n))
 }
 function submit(mesh,tint){
  local.updateMatrix();
  if(mesh.instanceColor)mesh.setColorAt(mesh.count,color.setHex(tint));
  submitMotor(mesh,matrix.multiplyMatrices(basis,local.matrix))
 }
 function part(mesh,tint,x,n,z,w,d,h,roll=0,pitch=0){
  local.position.set(-x,z,n);local.rotation.set(pitch,0,roll,'YXZ');
  local.scale.set(w,h,d);submit(mesh,tint)
 }
 function bone(tint,a,b,r){
  axis.set(a[0]-b[0],b[2]-a[2],b[1]-a[1]);
  local.position.set(-(a[0]+b[0])/2,(a[2]+b[2])/2,(a[1]+b[1])/2);
  local.scale.set(r,axis.length(),r);local.quaternion.setFromUnitVectors(up,axis.normalize());
  submit(limbs,tint)
 }
 const smooth=THREE.MathUtils.smoothstep;
 const black=0x21242c,white=0xf7f3e5,red=0xe32f21,denim=0x233752;
 const shirts=[0x1a7f86,0xc84732,0xe3a344,0x3866a6,0x873c60];
 const skin=[0x965539,0xb97149,0x834830,0xb97952];
 const gates=parkingLanes.map(row=>({...row}));
 function riderAt(i,d,reach,stop){
  const shirt=shirts[i%5],tone=skin[i%4],lean=reach*d*.087;
  const bike=bikes[i];
  if(bike){bike.pose.copy(basis);bike.visible=true}
  part(shade,0,0,0,.013,1.27,2.39,1);
  part(limbs,shirt,lean*.5,-.158,1.146,.426,.294,.612,lean,.21);
  part(faces,shirt,lean,-.102,1.404,.45,.315,.217);
  part(faces,black,lean,-.026,1.654,.357,.392,.395);
  part(faces,0x456073,lean,.047,1.65,.366,.342,.246);
  part(limbs,i%2?white:red,lean,-.027,1.745,.332,.355,.035);
  part(boxes,black,lean,-.309,1.215,.321,.17,.446,0,.21);
  part(boxes,0x526271,lean,-.395,1.178,.27,.05,.211,0,.21);
  for(const k of [-1,1]){
   const tap=k===d?reach:0,foot=k===-d?stop:0;
   const knee=[k*(.214+.082*foot),.114,.736-.142*foot],ankle=[k*(.194+.144*foot),-.038,.312-.24*foot];
   bone(denim,[k*.105,-.276,.931],knee,.165);bone(denim,knee,ankle,.139);
   part(faces,black,ankle[0],.013,ankle[2],.141,.262,.117);
   const hand=[k*(.307+.224*tap),.422-.132*tap,1.044+.044*tap];
   const elbow=[k*(.252+.18*tap),.049,1.168-.097*tap];
   bone(shirt,[k*.152+lean,-.103,1.393],elbow,.139);bone(tone,elbow,hand,.091);
   part(faces,tone,...hand,.108,.13,.101);
   if(tap>.08){
    part(boxes,white,hand[0]+k*.038,hand[1],hand[2]+.044,.023,.145,.107);
    part(boxes,0x237aa0,hand[0]+k*.023,hand[1],hand[2]+.064,.014,.146,.023)
   }
  }
 }
 // Six evenly spaced riders share the three outward and two inward
 // readers. No bike disappears after a tap or crosses the wrong street gate.
 // Waypoints are in the parking frame: seconds, east, north, optional
 // tangent in m/s. The two stationary spans include the card and arm cycle.
 const rides=Array.from({length:6},(_,i)=>{
  const out=gates[2+i%3],into=gates[i%2],u=out.x-.806,v=into.x-.806;
  const path=[
   [0,-40.05,-24,0,-3.5],[3.1,-40.05,-35.1],[4.54,u,-41.15,0,-4],
   [6.06,u,-44.81,0,0],[8.14,u,-44.81,0,0],[10.2,u,-50.11,0,-4.25],
   [11.63,u+1.46,-55.08],[12.61,-33.8,-56.07,5.73,0],
   [22.13,29.9,-56.07,6,0],[23.65,36.08,-62.2,0,-6],
   [25.26,29.9,-68.98,-6,0],[34.36,-29.4,-68.98,-6,0],
   [36,-35.08,-62.2,0,5.1],[37.26,-37.66,-56.93,-4.6,1.49],
   [38.65,v+.82,-54.65,-2.5,3.24],[39.42,v,-51.72,0,4.05],
   [41.06,v,-47.67,0,0],[43.14,v,-47.67,0,0],[45.17,v,-42.73,0,4.1],
   [46.67,-43.52,-37.61,0,3.64],[52.73,-43.59,-16.22,0,2.86],
   [54.41,-42.06,-13.45,1.89,0],[56,-40.05,-16.22,0,-2.27],
   [60,-40.05,-24,0,-3.5]
  ];
  path.forEach((p,j)=>{
   if(p.length===5)return;
   const a=path[j-1],b=path[j+1];
   for(const k of [1,2])p.push((b[k]-a[k])/(b[0]-a[0]))
  });
  return {path,out,into}
 });
 function rideAt(ride,t){
  const {path}=ride;
  let j=1;while(path[j][0]<t)j++;
  const a=path[j-1],b=path[j],span=b[0]-a[0],u=(t-a[0])/span;
  const value=k=>a[k]+(b[k]-a[k])*u*u*(3-2*u)+span*u*(1-u)*((1-u)*a[k+2]-u*b[k+2]);
  const rate=k=>6*u*(1-u)*(b[k]-a[k])/span+(1-u)*(1-3*u)*a[k+2]+u*(3*u-2)*b[k+2];
  const gate=t<25?ride.out:ride.into,phase=t-(t<25?3:38);
  const angle=Math.hypot(rate(1),rate(2))>.01?-Math.atan2(rate(1),rate(2)):gate.direction<0?Math.PI:0;
  return {x:value(1),n:value(2),angle,gate,phase}
 }
 function access(t,active){
  for(const g of gates)Object.assign(g,{phase:15,reach:0,verified:false,open:0});
  if(active)for(const [i,ride] of rides.entries()){
   const {x,n,angle,gate,phase}=rideAt(ride,(t+41.84+10*i)%60);
   const reach=smooth(phase,3.17,3.74)*(1-smooth(phase,4.15,4.62));
   const verified=phase>=3.79&&phase<7.42;
   const open=smooth(phase,3.91,4.95)*(1-smooth(phase,7.42,8.43));
   if(phase>=0&&phase<9)Object.assign(gate,{phase,reach,verified,open});
   const ground=.207-.069*smooth(-n,54,56)-.036*smooth(-n,61,64);
   place(campusBase,x,n,ground,angle);
   riderAt(i,gate.direction,reach,smooth(phase,2.23,3.03)*(1-smooth(phase,4.84,5.52)))
  }
  for(const {x,n,direction:d,open,verified} of gates){
   const angle=open*1.466;
   place(campusBase,x,n,1.25);
   for(let k=0;k<6;k++){
    const r=.135+.266*k;
    part(boxes,k%2?red:white,-r*Math.cos(angle),-.06,r*Math.sin(angle),.268,.098,.115,angle)
   }
   const signal=verified?0x28ff84:0xff3725;
   part(lamps,signal,0,0,.169,.337,.358,.069);
   part(lamps,signal,-.076,-d*1.14,.234,.226,.192,.04);
   part(lamps,signal,-.216,-d*1.14,.15,.035,.149,.034)
  }
 }
 const vapor=tex(64,64,g=>{
  const wash=g.createRadialGradient(32,32,0,32,32,32);
  wash.addColorStop(0,'rgba(255,255,255,.88)');wash.addColorStop(.42,'rgba(245,245,239,.49)');
  wash.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=wash;g.fillRect(0,0,64,64)
 },false);
 const steam=new THREE.Group();root.add(steam);
 const plumes=[[-4.67,7.08,4.63],[-2.31,7.08,4.63],[-4.67,6.24,1.44],[-3.49,6.24,1.44],[-2.31,6.24,1.44]];
 for(let i=0;i<plumes.length*8;i++){
  const puff=new THREE.Sprite(new THREE.SpriteMaterial({map:vapor,transparent:true,depthWrite:false}));
  steam.add(puff)
 }
 function smoke(t){
  steam.children.forEach((p,i)=>{
   const source=i>>3,[x,n,h]=plumes[source],high=source<2;
   const f=(i/8+t/(high?4.4:1.82)+source*.397)%1;
   const s=(high?1.52:.58)*(.5+1.8*f);
   p.position.set(-x+f*(Math.sin(t*1.5+i)*.33+(high?2.2:.31)*f),h+f*(high?5.7:1.18),n+f*Math.cos(t+i)*.32).applyMatrix4(cafeBase);
   p.material.opacity=.44*Math.sin(Math.PI*f)*(1-.54*f);
   p.material.color.setScalar(1-.71*skyU.night.value);p.scale.set(s,1.35*s,1)
  })
 }
 function person(i,x,n,angle,type,t){
  const cook=type==='cook',sit=type==='sit',walking=type==='walk';
  const tone=skin[i%4],cloth=cook?white:shirts[i%5],hips=sit?.558:.878;
  const phase=t*1.85+i*2,step=walking?.36*Math.sin(t*6.8):0;
  place(cafeBase,x,n,canteenFloor,angle);
  part(shade,0,0,0,.012,.91,.67,1);
  part(limbs,cloth,0,.024,hips+.278,.438,.289,.579,0,.065);
  part(faces,cloth,0,.046,hips+.524,.452,.294,.18);
  part(limbs,tone,0,.047,hips+.593,.135,.135,.197);
  const head=.075+.017*Math.sin(phase);
  part(faces,tone,0,head,hips+.754,.233,.249,.305);
  part(faces,black,0,head-.053,hips+.808,.245,.223,.235);
  part(faces,tone,0,head+.12,hips+.748,.042,.048,.058);
  if(cook){
   part(limbs,white,0,head,hips+.892,.27,.284,.164);
   part(boxes,teal.color.getHex(),0,.167,hips+.214,.323,.056,.55);
   part(boxes,0xe1c48b,0,.201,hips+.12,.195,.024,.137)
  }
  for(const k of [-1,1]){
   part(faces,black,k*.044,head+.113,hips+.779,.022,.019,.019);
   const knee=[k*.11,sit?.406:.042+k*step*.51,sit?.52:.45];
   const foot=[k*.134,sit?.464:k*step,.057+Math.max(0,k*step*.21)];
   bone(denim,[k*.091,0,hips],knee,.165);bone(denim,knee,foot,.123);
   part(faces,black,foot[0],foot[1]+.051,foot[2],.144,.261,.113);
   const elbow=[k*.243,.16-k*step*.43,hips+.275];
   const stir=cook&&k===1;
   const hand=stir?[.14*Math.sin(phase),.48+.062*Math.cos(phase),1.364+.061*Math.sin(phase)]:
    [k*.2,walking?.08-k*step*.75:.458,walking?.894:sit?.971+.041*Math.sin(phase):1.091+.091*Math.cos(phase+k)];
   bone(cloth,[k*.157,.04,hips+.49],elbow,.149);bone(tone,elbow,hand,.099);
   part(faces,tone,...hand,.097,.143,.107);
   if(stir)bone(wood.color.getHex(),[hand[0],hand[1]-.08,hand[2]+.15],[-hand[0],.839+.076*Math.cos(phase),1.264],.044)
  }
 }
 function cafe(t){
  for(const [i,x] of [-4.67,-2.31].entries())person(i,x,7.07,Math.PI,'cook',t);
  person(2,.65,7.15,Math.PI,'serve',t);
  for(const [i,x] of [-3.52,-.86,.48].entries())person(i+4,x,5.22,.07,'queue',t);
  for(const [i,n] of [-5.48,-2.36,.76,3.88].entries()){
   person(6+i,3.02,n-.82,0,'sit',t);
   if(i!==1)person(8+i,4.04,n+.82,Math.PI,'sit',t);
   person(11+i,6.04,n-.82,0,'sit',t)
  }
  const pass=t%20;
  person(15,-1.23,-5.2+9.1*smooth(pass,0,8)-9.1*smooth(pass,10,18),Math.PI*(smooth(pass,8,10)+smooth(pass,18,20)),pass<8||pass>10&&pass<18?'walk':'queue',t)
 }
 const parkingCenter=vec(campusPoint(-43,-46,1)),kitchenCenter=vec(canteenOrigin);
 function update(time,active){
  const court=cam.position.distanceToSquared(parkingCenter)<170**2;
  const kitchen=cam.position.distanceToSquared(kitchenCenter)<215**2;
  steam.visible=kitchen&&active;
  for(const mesh of batches)mesh.count=0;
  for(const bike of bikes)bike.visible=false;
  if(court)access(time,active);
  if(kitchen){cafe(active?time:0);if(active)smoke(time)}
  for(const mesh of batches)uploadMotor(mesh)
 }
 return {update,gates,steam,bikes,rides,rideAt}
})();

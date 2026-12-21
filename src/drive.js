let driving=false,drivePaused=false,player=null,model=null,viewBefore,followYaw=0,lookAround=0;
let followDistance=6.95,stepDebt=0,miniTime=0,driveLook=null,carLoading=false,trafficSample=4;
const edges=DRIVE_EDGES;
let roadMap;
const priorPose={x:0,y:0,angle:0,spin:0,steer:0,pitch:0,roll:0};
function savePose(c){
 priorPose.x=c.x;priorPose.y=c.y;priorPose.angle=c.angle;priorPose.spin=c.spin;
 priorPose.steer=c.steer;priorPose.pitch=c.pitch;priorPose.roll=c.roll
}
/*radar*/
const touchDrive={steer:0,gas:0,brake:0,hand:0,rear:0};
const releaseDrive=[];
function drivingPad(id,field){
 const b=$(id),wheel=field==='steer';let ptr=null,box;
 function set(v){
  touchDrive[field]=v;
  if(wheel)$('wheelFace').style.transform='rotate('+(-v*113)+'deg)'
 }
 function drag(e){
  if(ptr!==e.pointerId)return;
  if(wheel){
   const raw=THREE.MathUtils.clamp((box.left+box.width*.5-e.clientX)/(.42*box.width),-1,1);
   const input=Math.max(0,(Math.abs(raw)-.057)/.943);
   set(Math.sign(raw)*input*(.46+.54*input))
  }else set(e.clientY<box.top-34||e.clientY>box.bottom+45?0:1)
 }
 function release(e){
  if(e&&ptr!==e.pointerId)return;
  ptr=null;b.classList.remove('down');set(0)
 }
 b.onpointerdown=e=>{
  if(drivePaused||ptr!==null||e.button!==0)return;
  e.preventDefault();ptr=e.pointerId;b.setPointerCapture(ptr);box=b.getBoundingClientRect();
  b.classList.add('down');drag(e)
 };
 b.onpointermove=drag;b.onpointerup=b.onpointercancel=b.onlostpointercapture=release;
 b.oncontextmenu=e=>e.preventDefault();releaseDrive.push(release)
}
drivingPad('rearPad','rear');
function beep(){
 if(drivePaused||!driving||waitingForGap||trafficClock<hornUntil-.48)return;
 hornUntil=trafficClock+.94;
 if(!sound?.horns||muted)return;
 sound.honk(1,.487,1,0,0,true)
}
$('hornPad').onclick=beep;
drivingPad('wheelPad','steer');drivingPad('gasPedal','gas');drivingPad('brakePedal','brake');drivingPad('handPedal','hand');
function clearDriveTouches(){for(const clear of releaseDrive)clear();driveLook=null}
window.addEventListener('resize',clearDriveTouches);
$('pauseDrive').onclick=()=>pauseDrive(true);

$('exitDrive').onclick=()=>leaveCar();
$('menuNight').onclick=()=>{$('time').click();$('nightLabel').textContent=night?'Day drive':'Night drive'};
$('menuScreen').onclick=()=>$('full').click();
document.addEventListener('fullscreenchange',()=>{$('fullscreenLabel').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen'});

let turnSignal=0,signalTime=0;
let waitingForGap=false,driveStart='gate';
// One small reusable set of billboards. Emit by distance on loose earth
// or under tyre slip, and once at the struck corner on a hard contact.
function tyreDust(){
 const count=constrained?8:16;
 const g=new THREE.PlaneGeometry(1,1);
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{night:skyU.night},
  vertexShader:`
   varying vec2 coord; varying vec3 tint; varying float opacity;
   void main(){
    vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
    p.xy+=position.xy*instanceMatrix[0].x;
    gl_Position=projectionMatrix*p;
    coord=position.xy*2.;tint=instanceColor;opacity=instanceMatrix[1].y;
   }`,
  fragmentShader:`
   varying vec2 coord; varying vec3 tint; varying float opacity; uniform float night;
   void main(){
    float fade=max(0.,1.-dot(coord,coord));
    gl_FragColor=vec4(tint*(1.-.69*night),opacity*fade*fade);
   }`
 });
 const cloud=motorPool(g,material,count,'Road dust',true);
 cloud.receiveShadow=false;cloud.renderOrder=4;cloud.visible=false;
 const particles=Array.from({length:count},()=>({age:1})),tone=new THREE.Color();
 let next=0,budget=0,serial=0,active=false;
 function reset(){
  for(const p of particles)p.age=1;
  cloud.count=0;cloud.visible=active=false;next=budget=serial=0
 }
 function puff(x,z,side,power,dirt){
  const k=next,p=particles[k];next=(k+1)%count;
  p.x=x;p.z=z;p.y=roadHeight(-x,z)+.226;p.age=0;
  p.dx=.46*Math.sin(4.6*k)+side*.29;p.dz=.53*Math.cos(2.7*k);
  p.power=power;p.dirt=dirt;active=true
 }
 function update(c,dt){
  if(motionOff.matches){if(cloud.visible)reset();serial=c.strike;return}
  if(dt>0&&c.strike!==serial){
   serial=c.strike;
   if(c.impactPower>2)for(let i=-1;i<=1;i++)
    puff(-c.impactX+i*.17,c.impactY+i*.13,i,Math.min(1,c.impactPower/11),.69)
  }
  const speed=Math.abs(c.v),force=Math.max(c.dirt*.79,c.slip,c.scrub);
  if(force>.13&&speed>3){
   budget+=dt*Math.min(speed,23)*force;
   if(budget>.78){
    budget%=.78;
    const s=Math.sin(c.angle),f=Math.cos(c.angle);
    if(model.bike)puff(-c.x-.741*s,c.y-.741*f,0,force,c.dirt);
    else for(const side of [-1,1])
     puff(-c.x-1.25*s+side*.8*f,c.y-1.25*f-side*.8*s,side,force,c.dirt)
   }
  }else budget=0;
  if(!active)return;
  cloud.count=0;
  for(const p of particles){
   if(p.age>=1)continue;
   const t=p.age;
   motorLocal.makeScale(.44+t*(1.35+p.power),.435*p.power*(1.-t)*(1.-t),1)
    .setPosition(p.x+p.dx*t,p.y+t*.51,p.z+p.dz*t);
   tone.setRGB(.75+.12*p.dirt,.772-.083*p.dirt,.78-.29*p.dirt);
   cloud.setColorAt(cloud.count,tone);submitMotor(cloud,motorLocal);
   p.age+=dt*(1.84-.38*p.dirt)
  }
  uploadMotor(cloud);active=cloud.visible
 }
 return {update,reset,cloud}
}
let dustWake;
// A single reusable burst of grit. No draw call, timers or allocations
// between contacts. Gravity and the road grade determine its landing.
const chips=(()=>{
 const count=constrained?7:12;
 const geometry=new THREE.BufferGeometry(),verts=new THREE.BufferAttribute(new Float32Array(count*6),3);
 geometry.setAttribute('position',verts.setUsage(THREE.DynamicDrawUsage));
 const material=new THREE.LineBasicMaterial({color:0xffce82,transparent:true,depthWrite:false});
 const streaks=new THREE.LineSegments(geometry,material);
 streaks.visible=false;streaks.frustumCulled=false;root.add(streaks);
 let serial=0,age=1,x,y,z,dx,dz,power,floor;
 function reset(){streaks.visible=false;serial=0;age=1}
 function update(c,dt){
  if(motionOff.matches){reset();return}
  if(c.strike!==serial){
   serial=c.strike;age=0;power=Math.min(1,c.impactPower/13);
   x=-c.impactX;z=c.impactY;y=(c.impactType<0?.255:model.bike?.66:.54)+roadHeight(-x,z);
   floor=.125+roadHeight(-x,z);
   material.color.setHex(c.impactType<0?0xffce82:c.impactType>=5?0xb4bebf:0xe3e9ed);
   const f=Math.cos(c.angle),s=Math.sin(c.angle);
   dx=s*c.impactFront+f*c.impactSide;dz=f*c.impactFront-s*c.impactSide;
   geometry.setDrawRange(0,2*Math.ceil(count*(.28+.72*power)))
  }
  if(age>=.44){streaks.visible=false;return}
  streaks.visible=true;material.opacity=Math.min(1,1.55-age*3.5)*(.6+.4*power);
  for(let i=0;i<count;i++){
   const side=Math.sin(i*2.4)*(.98+3.8*power),along=.81+power*(i%5);
   const vx=dx*along-dz*side,vz=dz*along+dx*side,vy=.58+(i%4)*.65*power;
   for(let j=0;j<2;j++){
    const t=Math.max(0,age+j*(.021+.009*power));
    const h=y+t*(vy-6.1*t);
    // Collapse both endpoints at touchdown instead of snapping back.
    const u=Math.min(t,(vy+Math.sqrt(vy*vy+24.4*(y-floor)))/12.2);
    verts.setXYZ(i*2+j,x+vx*u,Math.max(floor,h),z+vz*u)
   }
  }
  verts.needsUpdate=true;age+=dt
 }
 return {update,reset,streaks}
})();
function resetDrive(){
 hornUntil=0;
 chips.reset();
 dustWake??=tyreDust();dustWake.reset();
 turnSignal=signalTime=0;
 if(sound)sound.lastStrike=0;
 stopInput();clearDriveTouches();player.spawn(driveStart);savePose(player.c);waitingForGap=player.blocked();
 model.car.visible=!waitingForGap;followYaw=player.c.angle;driveLook=null;lookAround=0;
 resetChase();stepDebt=0;trafficSample=4;trafficDebt=trafficStep;miniTime=0;dirty=true;canvas.focus({preventScroll:true})
}
function pauseDrive(paused){
 if(!driving)return;
 if(cleanView)frameOnly(false);
 drivePaused=paused;stopInput();clearDriveTouches();$('driveMenu').hidden=!paused;
 $('driveOptions').inert=paused;$('pads').inert=paused;
 $('nightLabel').textContent=night?'Day drive':'Night drive';
 if(paused)$('continueDrive').focus({preventScroll:true});
 if(!paused){sound?.ctx.resume();canvas.focus({preventScroll:true})}
 mixEngine(player.c);dirty=true
}
function leaveCar(){
 chips.reset();
 dustWake.reset();
 driving=false;drivePaused=false;driveLook=null;setCockpit(false);model.car.visible=false;sound?.ctx.suspend();
 playerObstacle=null;document.body.classList.remove('racing');
 $('driveOptions').inert=$('pads').inert=false;clearDriveTouches();$('driveOptions').hidden=$('dash').hidden=$('driveMenu').hidden=true;
 $('driveLabel').textContent='Drive';$('driveToggle').setAttribute('aria-pressed','false');
 if(live!==viewBefore.live)$('live').onclick();
 mixEngine(player.c);stopInput();setOpen(viewBefore.drawer);resize();
 cam.position.copy(viewBefore.eye);previous.copy(cam.position);ctl.target.copy(viewBefore.target);
 cam.fov=viewBefore.fov;cam.far=6500;cam.lookAt(ctl.target);cam.updateProjectionMatrix();
 R.shadowMap.needsUpdate=true;dirty=true;canvas.focus({preventScroll:true})
}
const loader=$('driveLoad'),garage={},controllers={};
if(typeof location!=='undefined'){
 for(const [id,name] of [['pickCar','--carPoster'],['pickBike','--bikePoster']]){
  loader.style.setProperty(name,'url("'+$(id).querySelector('img').src+'")')
 }
}
let selectedRide='car';
function selectRide(key){
 selectedRide=key;
 const bike=key==='bike';
 $('pickBike').setAttribute('aria-pressed',String(bike));$('pickCar').setAttribute('aria-pressed',String(!bike));
 $('rideName').textContent=bike?'KTM 1290 Super Duke R':'Porsche 911 Turbo';
 $('driveStarts').setAttribute('data-choice',key)
}
let driveAudio=null,loadRequest=null;
function reportLoad(status,ratio){
 const pc=Math.round(100*ratio);
 if($('loadStatus').textContent!==status)$('loadStatus').textContent=status;
 $('loadPercent').textContent=ratio==null?'':pc+'%';
 $('loadBar').style.width=ratio==null?'100%':pc+'%';
 if(ratio==null)$('loadTrack').removeAttribute('aria-valuenow');
 else $('loadTrack').setAttribute('aria-valuenow',pc)
}
function cancelLoad(){
 loadRequest?.abort();loader.close();$('driveToggle').focus()
}
$('cancelLoad').onclick=cancelLoad;
loader.oncancel=()=>loadRequest?.abort();
async function enterCar(){
 if(driving||carLoading)return;
 carLoading=true;stopInput();
 loadRequest=new AbortController();
 const {signal}=loadRequest;
 // Unlock audio inside the actual tap, even if the download takes several seconds.
 try{driveAudio??=new AudioContext();driveAudio.resume().catch(()=>{})}catch{}
 try{
  const bike=selectedRide==='bike';
  loader.classList.toggle('bikeLoad',bike);
  $('loadMake').textContent=bike?'KTM':'Porsche  /  1975';$('loadTitle').textContent=bike?'1290 Super Duke R':'911 Turbo';
  let bikeData;
  if(!garage[selectedRide]?.prepared){
   loader.classList.remove('failed');$('cancelLoad').textContent='Cancel';
   reportLoad(bike?'Preparing Midnight Rider':carAsset?'Preparing your drive':'Loading car and audio',carAsset?null:0);
   loader.showModal();
   // Warm the map and touch controls behind the loading dialog.
   $('dash').hidden=false;document.body.classList.add('racing');
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   if(bike&&!garage[selectedRide])[bikeData]=await Promise.all([loadDuke(signal),loadDrivePack(signal,true)]);
   else await loadDrivePack(signal,bike);
   if(signal.aborted)return;
   reportLoad(bike?'Preparing the KTM and rider':'Preparing the Porsche and engine sounds')
  }
  player=controllers[selectedRide]??=makeCar(edges,bike);
  const audio=driveAudio?engineAudio(bike).catch(e=>{
   console.warn('Drive audio unavailable',e);$('muteDrive').title='Audio unavailable';sound=null
  }):null;
  const vehicle=garage[selectedRide]||(bike?buildDuke(bikeData):buildPorsche());
  [model]=await Promise.all([vehicle,audio]);
  garage[selectedRide]=model;
  if(signal.aborted)return;
  if(!model.prepared){
   reportLoad('Preparing lighting and materials');
   await preparePrograms(signal);
   if(signal.aborted)return;
   model.prepared=true
  }
  model.car.visible=false;riderView=false;
  $('pausedModel').textContent=bike?'KTM · 1290 Super Duke R':'911 Turbo · 1975';
  $('resetLabel').textContent=bike?'Reset bike':'Reset car';
  $('riderCam').hidden=!bike;setCockpit(false);

  if(loader.open)loader.close();
  viewBefore={eye:cam.position.clone(),target:ctl.target.clone(),fov:cam.fov,live,drawer:!drawer.hidden};
  tween=null;resetDrive();driving=true;
  if(!live)$('live').onclick();
  setOpen(false);document.body.classList.add('racing');
  $('dash').hidden=$('driveOptions').hidden=false;
  $('driveToggle').setAttribute('aria-pressed','true');$('driveLabel').textContent='Exit drive';
  resize();R.shadowMap.needsUpdate=true
 }catch(e){
  if(signal.aborted)return;
  loadRequest.abort();
  const spec=selectedRide==='bike'?roadPack:drivePack;
  if(spec)spec.retry=true;
  $('driveLabel').textContent='Retry drive';
  loader.classList.add('failed');reportLoad('Couldn’t load Drive. Check your connection and try again.');
  $('cancelLoad').textContent='Back to map';
  if(!loader.open)loader.showModal();
  console.warn('Drive unavailable',e)
 }finally{
  if(!driving){
   $('dash').hidden=true;document.body.classList.remove('racing');
   driveAudio?.suspend()
  }
  carLoading=false;loadRequest=null
 }
}
const starts=$('driveStarts');
let routing=false;
function garageStep(routes){
 routing=routes;
 starts.setAttribute('data-stage',routes?'route':'vehicle');
 $('stepTitle').textContent=routes?'Start from':'Select vehicle';
 $('machines').hidden=routes;
 $('origins').hidden=!routes;
 $('switchLabel').textContent=routes?'Switch starting point':'Switch vehicle';
 $('advanceLabel').textContent=routes?'Drive':'Continue';
 $('backVehicle').hidden=!routes;
 $('rideName').hidden=!routes;
 $('cancelStart').title=routes?'Close garage':'Back to map (Esc)';
 if(routes)selectRoute(driveStart);
 else $(selectedRide==='bike'?'pickBike':'pickCar').focus({preventScroll:true})
}
function selectRoute(which){
 driveStart=which;starts.setAttribute('data-route',which);
 $(which==='gate'?'fromGate':'fromNorth').focus({preventScroll:true})
}
$('driveToggle').onclick=()=>{
 if(driving)return pauseDrive(true);
 stopInput();selectRide(selectedRide);starts.showModal();garageStep(false)
};
for(const [id,key] of [['pickCar','car'],['pickBike','bike']]){
 $(id).onclick=()=>{selectRide(key);garageStep(true)};
 $(id).onfocus=()=>selectRide(key)
}
for(const [id,key] of [['fromGate','gate'],['fromNorth','north']]){
 $(id).onfocus=()=>{driveStart=key;starts.setAttribute('data-route',key)}
}
$('advanceRide').onclick=()=>{
 if(routing)$(driveStart==='gate'?'fromGate':'fromNorth').click();
 else garageStep(true)
};
$('backVehicle').onclick=()=>garageStep(false);
starts.oncancel=e=>{if(routing){e.preventDefault();garageStep(false)}};
starts.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.repeat){e.preventDefault();return}
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();
 const first=e.key==='ArrowLeft'||e.key==='ArrowUp';
 if(routing)selectRoute(first?'gate':'north');
 else $(first?'pickCar':'pickBike').focus()
});
function setCockpit(on){
 $('cameraLabel').textContent=on?'Chase view':'Cockpit view';
 riderView=on;$('riderCam').setAttribute('aria-pressed',String(on));
 lookAround=0;dirty=true
}
$('riderCam').onclick=()=>{setCockpit(!riderView);if(drivePaused)pauseDrive(false)};
$('cancelStart').onclick=()=>starts.close();
for(const [id,start] of [['fromGate','gate'],['fromNorth','north']])$(id).onclick=()=>{
 driveStart=start;roadMap=null;starts.close();enterCar()
};
$('continueDrive').onclick=()=>pauseDrive(false);
$('resetDrive').onclick=()=>{resetDrive();pauseDrive(false)};
$('muteDrive').onclick=()=>{
 muted=!muted;$('muteDrive').setAttribute('aria-pressed',String(muted));
 $('muteDrive').title=(muted?'Unmute':'Mute')+' sound (M)';mixEngine(player.c);
 if(!muted)sound?.ctx.resume();if(!drivePaused)canvas.focus({preventScroll:true})
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseDrive(true)});
window.addEventListener('blur',()=>pauseDrive(true));
function carKeys(e){
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'){
  e.preventDefault();
  if(!e.repeat){if(drivePaused)leaveCar();else pauseDrive(true)}
  return
 }
 if(e.repeat&&!keys.has(e.code))return;
 // Shift is a walking modifier, never a driving input. Keep Shift+Tab in the menu.
 if(e.key==='Shift')return;
 if(drivePaused&&e.key==='Tab'){
  const first=$('continueDrive'),last=$('driveAttribution');
  if(e.shiftKey&&e.target===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus()}
  return
 }
 if(drivePaused&&e.target===$('motorVolume')&&e.code.startsWith('Arrow'))return;
 if(e.code==='Space'&&(e.target===$('pauseDrive')||drivePaused&&e.target.closest?.('button,a')))return;
 if(!drivePaused&&e.code==='KeyH'){e.preventDefault();frameOnly(!cleanView);return}
 if(model.bike&&e.code==='KeyV'){e.preventDefault();$('riderCam').click();return}
 if(!drivePaused&&e.code==='KeyB'){e.preventDefault();beep();return}
 if(e.code==='KeyN'){e.preventDefault();$('time').click();return}
 if(!drivePaused&&['Minus','Equal','NumpadAdd','NumpadSubtract'].includes(e.code)){
  e.preventDefault();followDistance=THREE.MathUtils.clamp(followDistance+(['Minus','NumpadSubtract'].includes(e.code)?.6:-.6),5.8,10.5);return
 }
 if(e.code==='KeyM'){$('muteDrive').click();return}
 if(e.code==='KeyR'){$('resetDrive').click();return}
 if(e.code==='KeyP'){pauseDrive(!drivePaused);return}
 if(!movement.has(e.code))return;
 e.preventDefault();if(drivePaused)pauseDrive(false);
 if(sound?.ctx.state==='suspended')sound.ctx.resume();
 keys.add(e.code)
}
canvas.addEventListener('pointerdown',e=>{
 if(!driving||drivePaused)return;
 driveLook={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId)
});
canvas.addEventListener('pointermove',e=>{
 if(driveLook?.id!==e.pointerId)return;
 const angle=lookAround+(e.clientX-driveLook.x)*.008;
 lookAround=Math.atan2(Math.sin(angle),Math.cos(angle));driveLook.x=e.clientX;dirty=true
});
canvas.addEventListener('lostpointercapture',e=>{if(driveLook?.id===e.pointerId)driveLook=null});
const chaseEye=new THREE.Vector3(),chaseAnchor=new THREE.Vector3();
// Critically damped response, sampled on the same clock as the tyres.
// Interpolate both ends of each step so fast displays get a continuous view.
function chaseSpring(rate){
 const dt=1/120,decay=Math.exp(-rate*dt);
 let last=0,value=0,velocity=0;
 return {
  reset(x){last=value=x;velocity=0},
  step(target){
   last=value;
   const offset=value-target,k=velocity+rate*offset;
   value=target+(offset+k*dt)*decay;
   velocity=(velocity-rate*k*dt)*decay
  },
  at(u){return last+(value-last)*u}
 }
}
const chasePace=chaseSpring(5.6),chaseYaw=chaseSpring(8.7),chaseLead=chaseSpring(6.8);
const bikeTuck=chaseSpring(6.2),bikeKick=chaseSpring(19),bikeSide=chaseSpring(8.2);
const chaseZoom=chaseSpring(16),chaseLoad=chaseSpring(7.5),chaseSlope=chaseSpring(8);
let chaseLift=0,shockAge=1,shockSide=0,shockFront=0,shockSerial=0;
function resetChase(){
 bikeTuck.reset(0);bikeKick.reset(0);bikeSide.reset(0);
 chasePace.reset(0);chaseYaw.reset(followYaw);chaseLead.reset(0);
 chaseZoom.reset(followDistance);chaseLoad.reset(0);chaseSlope.reset(0);
 chaseLift=0;shockAge=1;shockSerial=0
}
function stepChase(c){
 // No pedal, RPM or gear input. Hold the lens at town speeds, then
 // progressively open it with sustained forward speed, even while coasting.
 if(c.strike!==shockSerial){
  shockSerial=c.strike;shockAge=0;
  const power=Math.min(1,(.44*c.impactPower+.69*c.impactLoss)/15);
  shockSide=c.impactSide*power;shockFront=c.impactFront*power
 }
 shockAge+=1/120;
 const speed=Math.max(0,c.v-7);
 if(model.bike){
  const run=Math.max(0,c.v);
  chasePace.step(run*run/(run*run+19*19));
  const push=THREE.MathUtils.clamp(c.ax*.11,-1,1);
  bikeTuck.step(.155*THREE.MathUtils.smoothstep(run,6,37)+.085*push);
  bikeKick.step(THREE.MathUtils.clamp(-c.rollRate*.033,-.054,.054));
  bikeSide.step(THREE.MathUtils.clamp(c.yaw*.21,-.23,.23))
 }else chasePace.step(speed*speed/(speed*speed+17*17));
 chaseZoom.step(followDistance);
 // Follow the heading through the spring. Look-ahead builds only when the
 // car is committed to a turn, so correcting the line doesn't whip the lens.
 const forward=THREE.MathUtils.smoothstep(c.v,4,12);
 const curve=THREE.MathUtils.smoothstep(Math.abs(c.yaw),.12,.56);
 const slip=Math.atan2(c.lateral,Math.max(4,c.v));
 chaseYaw.step(c.angle-forward*THREE.MathUtils.clamp(slip*.21,-.09,.09));
 chaseLead.step(forward*curve*THREE.MathUtils.clamp(c.yaw*.085,-.067,.067));
 chaseLoad.step(model.bike?THREE.MathUtils.clamp(c.ax*.03,-.28,.25):THREE.MathUtils.smoothstep(c.v,7,16)*THREE.MathUtils.clamp(c.ax*.028,-.26,.19));
 chaseSlope.step(c.grade)
}
function frameChase(px,py,u,dt){
 const reduced=motionOff.matches,rear=touchDrive.rear||keys.has('KeyC');
 const pace=reduced?0:chasePace.at(u);
 if(!driveLook&&!drivePaused)lookAround*=Math.exp(-dt*6);
 followYaw=chaseYaw.at(u);
 const heading=followYaw+lookAround+(rear?Math.PI:0);
 const lead=reduced||rear?0:chaseLead.at(u)*(1-THREE.MathUtils.smoothstep(Math.abs(lookAround),0,1.1));
 const load=reduced?0:chaseLoad.at(u),bike=model.bike,zoom=chaseZoom.at(u);
 const dist=bike?Math.max(3.4,zoom*.61-.36*pace+load*.6):Math.max(5.12,zoom-1.49*pace+(reduced?0:chaseLoad.at(u)));
 const sx=Math.sin(heading),sz=Math.cos(heading);
 // Gain height with speed and zoom so the rider stays below the lane ahead.
 const height=bike?2.50+.58*pace+.18*(zoom-6.95):2.83-.65*pace+.18*(zoom-6.95);
 const ground=roadHeight(px,py),slope=chaseSlope.at(u);
 chaseAnchor.set(-px,ground+1.3,py);
 chaseEye.set(-px-sx*dist,ground+height-dist*slope*.84,py-sz*dist);
 if(bike&&!reduced&&!rear){
  const offset=bikeSide.at(u);
  chaseEye.x-=offset*sz;chaseEye.z+=offset*sx
 }
 // Check the unraised sightline so the camera doesn't bob at an obstacle.
 const blocked=impact(chaseAnchor,chaseEye)<1;
 if(!drivePaused)chaseLift+=((blocked?5.5-height:0)-chaseLift)*(1-Math.exp(-dt*(blocked?15:6)));
 cam.position.copy(chaseEye);cam.position.y+=chaseLift;
 // Frame the rear tyre near the bottom as the lens opens. This leaves
 // room for the sky without lowering the eye back behind the helmet.
 const lens=bike?49+25*pace+load*6:46+23*pace;
 const halfView=Math.tan(lens*rad*.5);
 const pitch=bike
  ?Math.atan2(cam.position.y-ground-.10+.8*slope,dist-.8)-Math.atan((.82+.03*pace-.035*Math.max(0,zoom-6.95))*halfView)
  :Math.atan2(cam.position.y-ground-.5+1.65*slope,dist-1.65)-Math.atan((.535-.045*pace)*halfView);
 const reach=dist+3.6,aim=heading+lead;
 ctl.target.set(cam.position.x+Math.sin(aim)*reach,cam.position.y-Math.tan(pitch)*reach,cam.position.z+Math.cos(aim)*reach);
 cam.fov=lens+Math.max(0,1.4-innerWidth/innerHeight)*24;
 if(bike&&riderView){
  const a=model.car.rotation.y,sa=Math.sin(a),ca=Math.cos(a);
  const offset=-model.body.rotation.z*.47;
  const lock=Math.min(1,Math.abs(model.fork.rotation.y)*2.3);const reach=-.084+.064*pace-.139*lock;
  cam.position.set(-px+reach*sa+ca*offset,ground+1.565-.055*pace-model.body.rotation.x*.56,py+reach*ca-sa*offset);
  cam.fov=rear?74:76+pace*10+lock*5+Math.min(23,Math.max(0,1.55-innerWidth/innerHeight)*21);
  const dir=a+lookAround+(rear?Math.PI:0);
  ctl.target.set(cam.position.x+Math.sin(dir)*6,cam.position.y-(rear?.94:2.03+lock*.25)+6*slope,cam.position.z+Math.cos(dir)*6)
 }
 cam.far=driveRange;cam.lookAt(ctl.target);
 if(bike&&!reduced){
  cam.rotateZ(-model.body.rotation.z*(riderView?.36:.105));
  if(riderView)cam.rotateX(-model.body.rotation.x*.48)
 }
 if(lead)cam.rotateZ(lead*.043);
 if(!reduced&&shockAge<.48){
  const wave=Math.exp(-shockAge*8.1)*Math.sin(shockAge*19)*Math.min(1,shockAge*22);
  cam.rotateX(shockFront*wave*.036);cam.rotateZ(shockSide*wave*.046)
 }
 previous.copy(cam.position)
}
function drivingFrame(dt){
 const {car,body,wheels,m}=model,c=player.c;
 const pressed=(a,b)=>+(keys.has(a)||keys.has(b));
 const gas=touchDrive.gas||pressed('KeyW','ArrowUp'),slow=touchDrive.brake||pressed('KeyS','ArrowDown');
 const turn=touchDrive.steer||pressed('KeyA','ArrowLeft')-pressed('KeyD','ArrowRight');
 if(!drivePaused){
  stepDebt+=dt;
  while(stepDebt+1e-10>=1/120){
   // Plan the next 1/30 second once. Sample its motion at tyre cadence,
   // then draw both actors one tyre sample back on the very same clock.
   if(trafficSample===4){
    trafficSample=0;
    playerObstacle=waitingForGap?null:c;
    if(live&&drivers.length)drive(trafficStep);
    player.refresh()
   }
   const phase=++trafficSample/4;
   if(waitingForGap&&!player.blocked(phase)){
    waitingForGap=false;model.car.visible=true;playerObstacle=c
   }
   if(!waitingForGap){
    savePose(c);player.step(1/120,gas,slow,turn,touchDrive.hand||+keys.has('Space'),!touchDrive.steer,phase,.25);
    stepChase(c)
   }
   stepDebt=Math.max(0,stepDebt-1/120)
  }
 }
 const glow=skyU.night.value;
 // Interpolate the visual pose between 120 Hz tyre samples. This keeps
 // high-refresh screens smooth without changing time, grip or distance.
 const u=Math.min(1,stepDebt*120);
 trafficDebt=(trafficSample-1+u)/120;
 const px=priorPose.x+(c.x-priorPose.x)*u,py=priorPose.y+(c.y-priorPose.y)*u;
 const yaw=priorPose.angle+(c.angle-priorPose.angle)*u;
 car.position.set(-px,.101+roadHeight(px,py),py);
 const s=Math.sin(yaw),f=Math.cos(yaw);
 car.rotation.set(-Math.atan(roadSlope(px,py,s,f)),yaw,Math.atan(roadSlope(px,py,f,-s)),'YXZ');
 const pitch=priorPose.pitch+(c.pitch-priorPose.pitch)*u,roll=priorPose.roll+(c.roll-priorPose.roll)*u;
 const steer=Math.tan(priorPose.steer+(c.steer-priorPose.steer)*u);
 const stop=c.brake>.08||touchDrive.hand||keys.has('Space');
 if(!drivePaused){
  if(model.bike){
   // Keep the rear running light and brake independent of steering.
   turnSignal=signalTime=0
  }else if(Math.abs(turn)>.43&&Math.abs(c.steer)>.028){
   if(Math.sign(turn)!==turnSignal)signalTime=0;
   turnSignal=Math.sign(turn);signalTime+=dt
  }else if(signalTime>0){
   signalTime+=dt;
   if(signalTime%.76>=.38)signalTime=turnSignal=0
  }
 }
 // A heavy impact briefly flashes both indicators. The body settles
 // over the axles independently of the follow camera and steering rack.
 const flash=c.impactAge<.92&&c.impactLoss>6.5&&c.impactAge%.46<.24;
 const litSide=!model.bike&&signalTime%.76<.38?turnSignal:0;
 model.lamps.set(glow,+!!stop,!model.bike&&flash?2:litSide,+(c.gear<0));
 const age=c.impactAge;
 const impulse=age<.8&&!motionOff.matches?Math.min(1,c.impactLoss/13)*Math.exp(-age*6.8)*Math.sin(age*19):0;
 if(model.bike){
  model.pose(Math.atan(steer),priorPose.spin+(c.spin-priorPose.spin)*u,roll,pitch,c,chaseLoad.at(u),bikeTuck.at(u),bikeKick.at(u),impulse)
 }else{
  body.rotation.set(pitch,-impulse*c.impactTurn*.021,roll);
  body.position.set(-impulse*c.impactSide*.039,Math.abs(roll)*.12-impulse*.049,impulse*c.impactFront*.055);
  for(const w of Object.values(wheels)){
   w.spin.rotation.x=priorPose.spin+(c.spin-priorPose.spin)*u;
   if(w.front)w.steer.rotation.y=Math.atan(steer/(1-w.steer.position.x*steer/2.28))
  }
  m.rear.emissiveIntensity=stop?3.35+glow*4:.15+glow*2.55;
  m.head.emissiveIntensity=.16+glow*7.5;m.plate.emissiveIntensity=.42*glow;
  m.paint.emissiveIntensity=.11*glow;
  m.paint.envMapIntensity=.38-.153*glow;m.glass.envMapIntensity=.168-.068*glow
 }
 chips.update(c,drivePaused?0:dt);
 dustWake.update(c,drivePaused?0:dt);
 frameChase(px,py,u,dt);
 mixEngine(c);
 if(tickTime>=miniTime&&!cleanView){
  panelMap();miniTime=tickTime+(constrained?32:16)
 }
 dirty=true
}

// Each thumb owns one pointer. The canvas still handles orbit and pinch.
const moveStick=new THREE.Vector2(),lookStick=new THREE.Vector2(),releaseSticks=[];
function bindStick(id,axis){
 const node=$(id),cap=node.children[0];let pointer=null,x,y,range;
 const release=e=>{
  if(e&&e.pointerId!==pointer)return;
  pointer=null;axis.set(0,0);if(cap)cap.style.transform=''
 };
 function drag(e){
  if(e.pointerId!==pointer)return;
  axis.set((e.clientX-x)/range,(e.clientY-y)/range).clampLength(0,1);
  if(axis.lengthSq()<.008)axis.set(0,0);
  cap.style.transform='translate('+axis.x*range+'px,'+axis.y*range+'px)'
 }
 node.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return;
  e.preventDefault();const r=node.getBoundingClientRect();
  pointer=e.pointerId;node.setPointerCapture(pointer);x=r.x+r.width/2;y=r.y+r.height/2;range=r.width*.32;
  tween=null;drag(e)
 };
 node.onpointermove=drag;node.onpointerup=node.onpointercancel=node.onlostpointercapture=release;
 releaseSticks.push(release)
}
bindStick('moveStick',moveStick);bindStick('lookStick',lookStick);
// Input events accumulate distance only. Apply one camera transform per frame,
// independent of mouse polling rate and monitor refresh.
const sensitivityKnob=$('sensitivity'),zoomKnob=$('zoomRate');
function tune(knob,key,value){
 let stored;
 try{stored=Number(localStorage.getItem(key))}catch{}
 knob.value=String(stored>=20&&stored<=125?stored:value);
 const show=()=>{$(key+'Text').textContent=knob.value+'%'};
 knob.oninput=()=>{show();try{localStorage.setItem(key,knob.value)}catch{}};
 show()
}
tune(sensitivityKnob,'mouseSpeed',53);
tune(zoomKnob,'wheelSpeed',68);
let touchOrbit=false;
const pointers=new Map(),orbitDelta=new THREE.Vector2(),panDelta=new THREE.Vector2();
const forward=new THREE.Vector3(),drift=new THREE.Vector3();
let logZoom=0,lift=0,mouseLook=false,fly=false,looked=false;
// The wheel sets the pace. Movement eases up to it and glides to a stop.
let pace=1;
const glide=new THREE.Vector3(),goal=new THREE.Vector3();
function showMode(){
 const hint=$('lookHint');
 looked||=mouseLook;
 hint.hidden=!mouseLook&&(looked||driving||!matchMedia('(hover:hover) and (pointer:fine)').matches);
 hint.textContent=mouseLook?'WASD move · Q E down, up · Shift faster · Wheel speed · Esc cursor'
  :'Click the scene, then just move the mouse to look around'
}
const lookDelta=new THREE.Vector2();
function setMouseLook(enabled){
 lookDelta.set(0,0);
 if(mouseLook===enabled)return;
 mouseLook=enabled;lift=0;logZoom=0;
 if(enabled){
  fly=true;
  orbitDelta.set(0,0);panDelta.set(0,0);
  if(canvas.requestPointerLock&&navigator.userActivation?.isActive){
   // Browsers refuse for a moment after Esc. Stay on the cursor, ready for the next click.
   try{canvas.requestPointerLock()?.catch(()=>{if(!keys.size)setMouseLook(false)})}catch{}
  }
 }else{
  fly=false;glide.set(0,0,0);
  if(document.pointerLockElement===canvas)document.exitPointerLock()
 }
 canvas.style.cursor=enabled?'crosshair':'';
 showMode()
}
function stopInput(){
 setMouseLook(false);keys.clear();pointers.clear();glide.set(0,0,0);orbitDelta.set(0,0);panDelta.set(0,0);logZoom=lift=0;
 for(const release of releaseSticks)release()
}
window.addEventListener('blur',stopInput);
document.addEventListener('visibilitychange',stopInput);
window.addEventListener('resize',stopInput);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
 if(driving)return;
 if(e.button>2||pointers.size>=2)return;
 e.preventDefault();tween=null;
 if(mouseLook&&e.pointerType==='mouse'){
  if(document.pointerLockElement===canvas)return
 }
 setMouseLook(false);
 if(canvas.hasPointerCapture?.(e.pointerId)===false&&e.isTrusted)canvas.setPointerCapture(e.pointerId);
 touchOrbit=e.pointerType==='touch';
 const level=cam.position.y-approachHeight(cam.position);
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,click:e.pointerType==='mouse'&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey,x0:e.clientX,y0:e.clientY,since:e.timeStamp,inPlace:level<6,pan:e.button===2||e.ctrlKey||e.metaKey||e.shiftKey,zoom:e.button===1})
});
canvas.addEventListener('pointermove',e=>{
 if(driving)return;
 const p=pointers.get(e.pointerId);
 if(!p){
  // Ignore unlocked hover and the large cursor warp some systems send on capture.
  if(mouseLook&&document.pointerLockElement===canvas&&e.pointerType==='mouse'&&Math.hypot(e.movementX,e.movementY)<320){
   lookDelta.x+=e.movementX;lookDelta.y+=e.movementY
  }
  return
 }
 if(e.pointerType==='mouse'&&!e.buttons){pointers.delete(e.pointerId);return}
 const dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(pointers.size===2){
  const other=[...pointers.values()].find(q=>q!==p);
  const before=Math.hypot(p.x-other.x,p.y-other.y),after=Math.hypot(e.clientX-other.x,e.clientY-other.y);
  if(Math.min(before,after)>5)logZoom+=Math.log(before/after);
  panDelta.x+=dx*.5;panDelta.y+=dy*.5
 }else if(p.pan){
  panDelta.x+=dx;panDelta.y+=dy
 }else if(p.zoom)logZoom+=dy*.006;
 else if(p.inPlace){
  const scale=touchOrbit?4.1:1.7;
  lookDelta.x+=dx*scale;lookDelta.y+=dy*scale
 }else{
  orbitDelta.x+=dx;orbitDelta.y+=dy
 }
 p.x=e.clientX;p.y=e.clientY
});
canvas.addEventListener('pointerleave',()=>{if(document.pointerLockElement!==canvas)setMouseLook(false)});
document.addEventListener('pointerlockchange',()=>{
 lookDelta.set(0,0);
 if(document.pointerLockElement!==canvas&&mouseLook)stopInput();
 else if(document.pointerLockElement===canvas&&!mouseLook)document.exitPointerLock()
});
function releasePointer(e){
 const held=pointers.get(e.pointerId);
 if(!pointers.delete(e.pointerId)||pointers.size)return;
 if(e.type!=='pointerup'){orbitDelta.set(0,0);lookDelta.set(0,0);panDelta.set(0,0);logZoom=0;return}
 if(touchOrbit)return;
 // A plain click hands the mouse to the camera. A drag still orbits.
 if(held.click&&e.timeStamp-held.since<350&&Math.hypot(e.clientX-held.x0,e.clientY-held.y0)<5){orbitDelta.set(0,0);setMouseLook(true);return}
 if(['KeyW','KeyA','KeyS','KeyD'].some(k=>keys.has(k)))setMouseLook(true)
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,releasePointer);
canvas.addEventListener('wheel',e=>{
 e.preventDefault();
 tween=null;
 if(driving){followDistance=THREE.MathUtils.clamp(followDistance+e.deltaY*.004,5.8,10.5);return}
 const pixels=(e.deltaY||(e.shiftKey?e.deltaX:0))*(e.deltaMode===1?18:e.deltaMode===2?innerHeight:1);
 if(mouseLook&&!e.ctrlKey){
  pace=THREE.MathUtils.clamp(pace*Math.exp(-THREE.MathUtils.clamp(pixels,-240,240)*.0014*Number(zoomKnob.value)/68),.15,8);
  logZoom=lift=0;return
 }
 const increment=THREE.MathUtils.clamp(pixels*(e.ctrlKey?.004:.00125)*Number(zoomKnob.value)*.01,-.19,.19);
 if(e.shiftKey&&!e.ctrlKey){
  logZoom=0;
  if(increment*lift>0)lift=0;
  const step=THREE.MathUtils.clamp(cam.position.y*.72,7,120);
  lift=THREE.MathUtils.clamp(lift-increment*step,-step*.5,step*.5);
  return
 }
 lift=0;
 if(increment*logZoom<0)logZoom=0;
 logZoom=THREE.MathUtils.clamp(logZoom+increment,-.68,.68)
},{passive:false});
function walking(){return keys.size||lookDelta.lengthSq()||glide.lengthSq()||moveStick.lengthSq()||lookStick.lengthSq()}
function walkSpeed(){
 const y=Math.max(0,cam.position.y);
 // Quick over the rooftops, easy to place between buildings.
 if(fly)return THREE.MathUtils.lerp(12,34,THREE.MathUtils.smoothstep(y,2,30))*(1+y/140)*pace;
 return (approachHeight(cam.position)>3?3.05:THREE.MathUtils.clamp(5.4+Math.max(0,y-5)*.46,5.4,88))*pace
}
function walkCamera(dt){
 if(!walking()&&!orbitDelta.lengthSq()&&!panDelta.lengthSq()&&!logZoom&&!lift)return;
 const blend=motionOff.matches?1:1-Math.exp(-dt/.016);
 const zoomBlend=motionOff.matches?1:1-Math.exp(-dt/(pointers.size?.024:.044));
 const scroll=motionOff.matches||Math.abs(logZoom)<.00004?logZoom:THREE.MathUtils.clamp(logZoom*zoomBlend,-3.7*dt,3.7*dt);
 const orbiting=orbitDelta.lengthSq()>0||scroll!==0;
 forward.subVectors(ctl.target,cam.position);
 let radius=Math.max(forward.length(),.001);
 let yaw=Math.atan2(forward.x,forward.z),pitch=Math.asin(THREE.MathUtils.clamp(forward.y/radius,-1,1));
 const limit=THREE.MathUtils.clamp;
 if(orbiting){
  const radians=3.8/Math.max(480,innerHeight)*(touchOrbit?.82:Number(sensitivityKnob.value)*.0075);
  yaw-=orbitDelta.x*blend*radians;
  pitch=limit(pitch-orbitDelta.y*blend*radians,-1.5703,1.5703);
  if(scroll)radius=limit(radius*Math.exp(scroll),2,865);
  forward.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  cam.position.copy(ctl.target).addScaledVector(forward,-radius);
  orbitDelta.multiplyScalar(1-blend);logZoom-=scroll;
  if(orbitDelta.lengthSq()<.0001)orbitDelta.set(0,0);
 }
 if(panDelta.lengthSq()){
  const scale=(touchOrbit?2:1.5)*radius*blend/(cam.projectionMatrix.elements[5]*innerHeight);
  const horizontal=-Math.sin(pitch)*panDelta.y;
  drift.set(Math.cos(yaw)*panDelta.x+Math.sin(yaw)*horizontal,Math.cos(pitch)*panDelta.y,-Math.sin(yaw)*panDelta.x+Math.cos(yaw)*horizontal).multiplyScalar(scale);
  cam.position.add(drift);ctl.target.add(drift);
  panDelta.multiplyScalar(1-blend);if(panDelta.lengthSq()<.0001)panDelta.set(0,0)
 }
 if(walking()){
  const turn=Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'))-lookStick.x;
  const tilt=Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'))-lookStick.y;
  const looking=lookDelta.lengthSq()>0;
  const sensitivity=Number(sensitivityKnob.value)*.000017;
  // Spread each mouse report over a few frames. The hand feels no delay, the
  // view loses the steps.
  lookDelta.clampLength(0,.68/sensitivity);
  const settle=motionOff.matches?1:1-Math.exp(-dt/.030);
  yaw+=turn*dt*1.65-lookDelta.x*settle*sensitivity;
  pitch=limit(pitch+tilt*dt*1.5-lookDelta.y*settle*sensitivity,-1.5703,1.5703);
  lookDelta.multiplyScalar(1-settle);if(lookDelta.lengthSq()<.02)lookDelta.set(0,0);
  const strafe=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+moveStick.x,ahead=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))-moveStick.y;
  const speed=walkSpeed()*(keys.has('ShiftLeft')||keys.has('ShiftRight')?fly?3.8:2.5:1);
  const up=Number(keys.has('KeyE')||keys.has('Space'))-Number(keys.has('KeyQ')||keys.has('KeyC'));
  if(up)lift=0;
  const run=fly?ahead*Math.cos(pitch):ahead;
  goal.set(Math.sin(yaw)*run-Math.cos(yaw)*strafe,up+(fly?ahead*Math.sin(pitch):0),Math.cos(yaw)*run+Math.sin(yaw)*strafe).clampLength(0,1).multiplyScalar(speed);
  if(motionOff.matches)glide.copy(goal);else glide.lerp(goal,1-Math.exp(-dt*9));
  if(!goal.lengthSq()&&glide.lengthSq()<.0025)glide.set(0,0,0);
  drift.copy(glide).multiplyScalar(dt);
  cam.position.add(drift);ctl.target.add(drift);
  if(turn||tilt||looking)ctl.target.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(radius).add(cam.position)
 }
 if(lift){
  const dy=lift*zoomBlend;
  cam.position.y+=dy;ctl.target.y+=dy;lift-=dy;
  if(Math.abs(lift)<.001)lift=0
 }
 dirty=true
}
window.addEventListener('load',showMode);

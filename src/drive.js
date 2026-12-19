let driving=false,drivePaused=false,player=null,model=null,viewBefore,followYaw=0,lookAround=0;
let followDistance=6.95,driveFrame=0,stepDebt=0,miniTime=0,driveLook=null,carLoading=false;
const edges=DRIVE_EDGES;
let roadMap;
// Static geometry is painted once per neighbourhood. The small compass just samples that canvas.
const dialPoint=(angle,r)=>[120+Math.sin(angle*rad)*r,120-Math.cos(angle*rad)*r];
let arc='',redline='',ticks='';
for(let i=0;i<=7;i++){
 const a=-150+i*34.4,[x,y]=dialPoint(a,94);
 ticks+='<text x="'+x+'" y="'+(y+4.5)+'" text-anchor="middle" fill="'+(i>=6?'#d87068':'#fff')+'">'+i+'</text>';
 if(i<7){
  const part='M'+dialPoint(a+1.1,109).join(' ')+' A109 109 0 0 1 '+dialPoint(a+33.3,109).join(' ');
  if(i===6)redline+=part;else arc+=part
 }
}
$('revTrack').setAttribute('d',arc);$('limit').setAttribute('d',redline);$('revDigits').innerHTML=ticks;
function bakeMap(x,y){
 const tile=roadMap?.tile||document.createElement('canvas');
 tile.width=tile.height=1280;
 const ctx=tile.getContext('2d'),s=1.85;
 ctx.setTransform(s,0,0,-s,640-x*s,640+y*s);
 function area(name,fill,edge=fill,width=.33){
  ctx.beginPath();
  for(const [a,b,c,d,e,f] of mapData[name]){
   if(Math.min(a,c,e)>x+348||Math.max(a,c,e)<x-348||Math.min(b,d,f)>y+348||Math.max(b,d,f)<y-348)continue;
   ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.lineTo(e,f);ctx.closePath()
  }
  ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()
 }
 area('water','#286585');area('field','#234e4a');area('earth','#7e94a4');area('loop','#69959e');
 for(const name of ['road','circuit'])area(name,'#b3c6db','#b3c6db',.85);
 ctx.beginPath();
 for(const [e,n,a,l,w] of mapData.median){
  if(Math.abs(x-e)>350||Math.abs(y-n)>350)continue;
  const u=Math.cos(a*rad)*l/2,v=Math.sin(a*rad)*l/2;
  ctx.moveTo(e-u,n-v);ctx.lineTo(e+u,n+v)
 }
 ctx.strokeStyle='#46505e';ctx.lineWidth=2.6;ctx.stroke();
 return {tile,x,y,s}
}
function panelMap(){
 const c=player.c,g=$('mini').getContext('2d');
 if(!roadMap||Math.abs(c.x-roadMap.x)>118||Math.abs(c.y-roadMap.y)>118)roadMap=bakeMap(Math.round(c.x),Math.round(c.y));
 const {tile,x,y,s}=roadMap;
 const scale=.85/(1+Math.min(45,Math.abs(c.v))*.006);
 g.clearRect(0,0,384,384);
 g.save();g.translate(192,222);g.scale(scale,scale*.88);g.globalAlpha=.93;g.rotate(followYaw);
 g.drawImage(tile,(x-c.x)*s-640,(c.y-y)*s-640);g.restore();
 g.save();g.translate(192,222);g.rotate(followYaw-c.angle);
 g.fillStyle='#e3e7eb';g.strokeStyle='#0d1823';g.lineWidth=3.2;g.lineJoin='round';
 g.beginPath();g.moveTo(0,-25);g.lineTo(21,16);g.lineTo(0,6);g.lineTo(-21,16);g.closePath();
 g.shadowBlur=8;g.shadowColor='#06172c';g.fill();g.shadowBlur=0;g.stroke();g.restore();
 $('north').style.left=(50+47*Math.sin(followYaw))+'%';$('north').style.top=(50-47*Math.cos(followYaw))+'%';
}
const touchDrive={steer:0,gas:0,brake:0,hand:0};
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
drivingPad('wheelPad','steer');drivingPad('gasPedal','gas');drivingPad('brakePedal','brake');drivingPad('handPedal','hand');
function clearDriveTouches(){for(const clear of releaseDrive)clear();driveLook=null}
window.addEventListener('resize',clearDriveTouches);
$('pauseDrive').onclick=()=>pauseDrive(true);

$('exitDrive').onclick=()=>leaveCar();
$('menuNight').onclick=()=>{$('time').click();$('nightLabel').textContent=night?'Day drive':'Night drive'};
$('menuScreen').onclick=()=>$('full').click();
document.addEventListener('fullscreenchange',()=>{$('fullscreenLabel').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen'});

let waitingForGap=false;
function resetDrive(){
 stopInput();clearDriveTouches();player.spawn();waitingForGap=player.blocked();
 model.car.visible=!waitingForGap;followYaw=player.c.angle;driveLook=null;lookAround=0;
 stepDebt=0;miniTime=0;driveFrame=0;dirty=true;canvas.focus({preventScroll:true})
}
function pauseDrive(paused){
 if(!driving)return;
 drivePaused=paused;stopInput();clearDriveTouches();$('driveMenu').hidden=!paused;
 $('driveOptions').inert=paused;$('pads').inert=paused;
 $('nightLabel').textContent=night?'Day drive':'Night drive';
 if(paused)$('continueDrive').focus({preventScroll:true});
 if(!paused){sound?.ctx.resume();canvas.focus({preventScroll:true})}
 mixEngine(player.c);dirty=true
}
function leaveCar(){
 driving=false;drivePaused=false;driveLook=null;model.car.visible=false;sound?.ctx.suspend();
 playerObstacle=null;document.body.classList.remove('racing');
 $('driveOptions').inert=$('pads').inert=false;clearDriveTouches();$('driveOptions').hidden=$('dash').hidden=$('driveMenu').hidden=true;
 $('driveLabel').textContent='Drive';$('driveToggle').setAttribute('aria-pressed','false');
 if(live!==viewBefore.live)$('live').onclick();
 mixEngine(player.c);stopInput();setOpen(viewBefore.drawer);resize();
 cam.position.copy(viewBefore.eye);previous.copy(cam.position);ctl.target.copy(viewBefore.target);
 cam.fov=viewBefore.fov;cam.far=6500;cam.lookAt(ctl.target);cam.updateProjectionMatrix();
 R.shadowMap.needsUpdate=true;dirty=true;canvas.focus({preventScroll:true})
}
const loader=$('driveLoad');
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
  if(!model){
   loader.classList.remove('failed');$('cancelLoad').textContent='Cancel';
   reportLoad(carAsset?'Preparing your drive':'Loading car and audio',carAsset?null:0);
   loader.showModal();
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   await loadDrivePack(signal);
   if(signal.aborted)return;
   reportLoad('Preparing the Porsche and engine sounds')
  }
  if(!player)player=makeCar(edges);
  const audio=driveAudio?engineAudio().catch(e=>{
   console.warn('Car audio unavailable',e);$('muteDrive').title='Audio unavailable';sound=null
  }):null;
  if(!model){model=await buildPorsche();model.car.visible=false}
  await audio;
  if(signal.aborted)return;
  if(loader.open)loader.close();
  viewBefore={eye:cam.position.clone(),target:ctl.target.clone(),fov:cam.fov,live,drawer:!drawer.hidden};
  tween=null;resetDrive();driving=true;
  if(!live)$('live').onclick();
  setOpen(false);document.body.classList.add('racing');
  $('dash').hidden=$('driveOptions').hidden=false;
  $('driveToggle').setAttribute('aria-pressed','true');$('driveLabel').textContent='Exit drive';
  driveFrame=0;resize();R.shadowMap.needsUpdate=true
 }catch(e){
  if(signal.aborted)return;
  if(drivePack&&!carAsset)drivePack.retry=true;
  $('driveLabel').textContent='Retry drive';
  loader.classList.add('failed');reportLoad('Couldn’t load Drive. Check your connection and try again.');
  $('cancelLoad').textContent='Back to map';
  if(!loader.open)loader.showModal();
  console.warn('Drive unavailable',e)
 }finally{
  if(!driving)driveAudio?.suspend();
  carLoading=false;loadRequest=null
 }
}
$('driveToggle').onclick=()=>driving?leaveCar():enterCar();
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
 if(e.key==='Escape'){leaveCar();return}
 if(e.repeat&&!keys.has(e.code))return;
 if(drivePaused&&e.target===$('motorVolume')&&e.code.startsWith('Arrow'))return;
 if(e.code==='Space'&&(e.target===$('pauseDrive')||drivePaused&&e.target.closest?.('button')))return;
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
 lookAround+=(e.clientX-driveLook.x)*.008;driveLook.x=e.clientX;dirty=true
});
canvas.addEventListener('lostpointercapture',e=>{if(driveLook?.id===e.pointerId)driveLook=null});
const chaseEye=new THREE.Vector3(),chaseAnchor=new THREE.Vector3();
function drivingFrame(dt){
 const {car,body,wheels,m}=model,c=player.c;
 const pressed=(a,b)=>+(keys.has(a)||keys.has(b));
 const gas=touchDrive.gas||pressed('KeyW','ArrowUp'),slow=touchDrive.brake||pressed('KeyS','ArrowDown');
 const turn=touchDrive.steer||pressed('KeyA','ArrowLeft')-pressed('KeyD','ArrowRight');
 if(waitingForGap&&!player.blocked()){
  waitingForGap=false;model.car.visible=true;driveFrame=0
 }
 if(!drivePaused&&!waitingForGap){
  stepDebt+=dt;player.refresh();
  while(stepDebt>=1/120){
   player.step(1/120,gas,slow,turn,touchDrive.hand||+keys.has('Space'));stepDebt-=1/120
  }
  driveFrame+=dt;
 }
 const speed=Math.abs(c.v),glow=skyU.night.value;
 car.position.set(-c.x,.101,c.y);car.rotation.y=c.angle;
 body.rotation.set(c.pitch,0,c.roll);body.position.y=Math.abs(c.roll)*.12;
 for(const w of Object.values(wheels)){
  w.spin.rotation.x=c.spin;
  if(w.front)w.steer.rotation.y=Math.atan(Math.tan(c.steer)/(1-w.steer.position.x*Math.tan(c.steer)/2.28))
 }
 m.rear.emissiveIntensity=c.brake>.08||touchDrive.hand||keys.has('Space')?3.35+glow*4:.15+glow*2.55;
 m.head.emissiveIntensity=.16+glow*7.5;m.plate.emissiveIntensity=.42*glow;
 m.paint.emissiveIntensity=.11*glow;
 m.paint.envMapIntensity=.49-.22*glow;m.glass.envMapIntensity=.19-.092*glow;
 const blend=1-Math.exp(-dt*10);
 if(!driveLook)lookAround*=Math.exp(-dt*5.7);
 followYaw+=(c.angle-followYaw)*blend;
 const heading=followYaw+lookAround+(keys.has('KeyC')?Math.PI:0);
 const dist=followDistance+Math.min(speed*.019,1.05);
 const sx=Math.sin(heading),sz=Math.cos(heading);
 chaseAnchor.set(-c.x,1.3,c.y);chaseEye.set(-c.x-sx*dist,2.72+speed*.009,c.y-sz*dist);
 // Raise the camera if a following vehicle or parked coach blocks the chase view.
 let height=chaseEye.y;
 if(impact(chaseAnchor,chaseEye)<1)height=Math.max(height,5.5);
 cam.position.x=chaseEye.x;cam.position.z=chaseEye.z;
 cam.position.y=driveFrame<.08?height:cam.position.y+(height-cam.position.y)*blend;
 ctl.target.set(-c.x+sx*3.6,.84,c.y+sz*3.6);
 cam.fov=46+Math.min(8,speed*.245)+Math.max(0,1.4-innerWidth/innerHeight)*24;
 cam.far=driveRange;cam.lookAt(ctl.target);previous.copy(cam.position);
 mixEngine(c);
 if(tickTime>=miniTime){
  const value=String(Math.round(speed*3.6));
  if($('speed').textContent!==value)$('speed').textContent=value;
  const gear=waitingForGap?'…':c.gear<0?'R':String(c.gear);
  if($('gear').textContent!==gear)$('gear').textContent=gear;
  $('revNeedle').style.transform='rotate('+(-150+34.4*c.rpm/1000).toFixed(1)+'deg)';
  panelMap();miniTime=tickTime+40
 }
 dirty=true
}

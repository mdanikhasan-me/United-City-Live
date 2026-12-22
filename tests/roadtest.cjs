const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
const url=process.env.UIU_URL||require('url').pathToFileURL(require('path').resolve('dist/UIU.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
 for(const low of [false,true]){
  const p=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))});
  if(low)await p.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{value:4});Object.defineProperty(navigator,'deviceMemory',{value:8})});
  await p.goto(url);await p.waitForFunction('statusEl.hidden',null,{timeout:50000});
  const shot=async name=>{if(process.env.UIU_SHOTS)await p.screenshot({path:process.env.UIU_SHOTS+'/'+name+'-'+low+'.jpg',quality:93})};
  await p.evaluate(()=>setOpen(false));await p.waitForTimeout(130);
  assert(await p.evaluate(()=>!driving&&!model&&drivers.length===278&&drivers.filter(v=>v.pedal).length===9));
  const before=await p.evaluate(()=>cam.position.toArray());
  await p.click('#driveToggle');assert(await p.isVisible('#driveStarts'));
  await p.keyboard.press('Escape');assert(await p.isHidden('#driveStarts'));
  await p.click('#driveToggle');await p.click('#pickCar');await p.click('#advanceRide');await p.click('#fromNorth');await p.click('#advanceRide');await p.waitForFunction('driving && sound?.layers.length===13 && sound.ctx.state==="running"');
  if(!low){
   // Replay the same inputs on the first straight without passing traffic.
   // Measure what the lens actually projects, including the car's screen position.
   const {replays:runs,tap:steerTap}=await p.evaluate(()=>{
    const traffic=drivers.splice(0);
    function replay(hz){
     driveStart='north';resetDrive();
     const c=player.c,car=model.car;
     const advance=(seconds,key)=>{
      keys.clear();if(key)keys.add(key);
      for(let i=0;i<Math.round(hz*seconds);i++)drivingFrame(1/hz);
      cam.updateProjectionMatrix();cam.updateMatrixWorld();car.updateMatrixWorld();
      const project=h=>new THREE.Vector3(0,h,h?0:-2.03).applyMatrix4(car.matrixWorld).project(cam);
      const heading=Math.atan2(car.position.x-cam.position.x,car.position.z-cam.position.z);
      return {speed:c.v,fov:cam.fov,height:cam.position.y,offset:Math.sin(heading-car.rotation.y),
       boom:Math.hypot(cam.position.x-car.position.x,cam.position.z-car.position.z),
       roof:(1-project(1.32).y)/2,rear:(1-project(0).y)/2,hit:c.hit}
     };
     const idle=advance(.5),launch=advance(.5,'KeyW'),fast=advance(5,'KeyW'),lift=advance(.1);
     const brake=advance(.5,'KeyS');
     driveStart='gate';resetDrive();
     const taps=[];
     for(let i=0;i<14;i++)taps.push(advance(.2,i%2?'':'KeyW'));
     return {hz,idle,launch,fast,lift,brake,taps}
    }
    function steeringTap(){
     driveStart='north';resetDrive();
     const c=player.c;
     c.v=20;c.gear=2;savePose(c);
     for(let i=0;i<36;i++)drivingFrame(1/120);
     const ray=new THREE.Vector3(),heading=()=>{
      cam.getWorldDirection(ray);return Math.atan2(ray.x,ray.z)
     };
     let prev=heading(),peak=0;
     const start=c.angle;
     const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
     for(let i=0;i<96;i++){
      if(i===0)keys.add('KeyD');
      if(i===8)keys.delete('KeyD');
      drivingFrame(1/120);
      const next=heading();
      peak=Math.max(peak,Math.abs(wrap(next-prev))*120*180/Math.PI);
      prev=next
     }
     return {peak,heading:Math.abs(wrap(c.angle-start))*180/Math.PI}
    }
    try{return {replays:[30,60,144,240].map(replay),tap:steeringTap()}}
    finally{driveStart='north';drivers.push(...traffic);resetDrive()}
   });
   assert(steerTap.peak<6&&steerTap.heading>.55&&steerTap.heading<2,
    'A steering tap should turn the car with a small camera response: '+JSON.stringify(steerTap));
   const {taps,...sample}=runs[0];
   console.log('Chase replay',sample,'tapping W',taps.at(-1));
   for(const {idle,launch,fast,lift,brake,taps} of runs){
    assert(fast.speed>24&&!fast.hit&&fast.fov>idle.fov+9);
    assert(taps.at(-1).speed>3&&taps.at(-1).speed<7);
    for(const frame of [launch,...taps]){
     for(const k of ['fov','height','offset','boom','roof','rear'])assert(Math.abs(frame[k]-idle[k])<1e-6,'Tapping W should not move '+k)
    }
    assert(fast.roof>.5&&fast.rear>.79&&fast.rear<.91,'Keep road visible above the car at speed');
    assert(Math.abs(lift.fov-fast.fov)<.55,'Lifting off should not snap the field of view');
    assert(brake.fov<lift.fov&&brake.speed<lift.speed-3,'Ease back down with speed');
    for(const k of ['fov','boom','roof','rear'])assert(Math.abs(fast[k]-runs[0].fast[k])<.01,'Refresh rate changed '+k)
   }
  }
  await p.waitForTimeout(400);await shot('start');
  assert.equal(await p.locator('#revScale,#bikeMeter,#speed,#bikeKph').count(),0);
  assert(await p.locator('footer').isHidden());
  const {width,height}=p.viewportSize();
  await p.mouse.click(width-126,height-126);
  assert(await p.evaluate(()=>!drivePaused&&$('driveMenu').hidden),'The lower right corner must stay clear');
  const menu=await p.locator('#pauseDrive').boundingBox();
  assert.equal(await p.locator('#pauseDrive').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  assert(menu.x<50&&menu.y<50&&menu.width>=44&&menu.height>=44);
  await p.click('#pauseDrive');assert(await p.isVisible('#driveMenu'));
  await p.click('#continueDrive');
  await p.locator('#pauseDrive').press('Space');assert(await p.isVisible('#driveMenu'));
  await p.keyboard.press('p');assert(await p.isHidden('#driveMenu'));
  const details=await p.evaluate(()=>{
   const c=player.c,audio=sound.ctx.createAnalyser();sound.master.connect(audio);window.listen=audio;
   const car=model.car;
   for(const o of model.body.children){
    o.geometry.computeBoundingBox();
    if(o.geometry.boundingBox.max.y>1.3)throw Error('Unexpected projection above the 930 roof on '+o.name)
   }
   return [c.x,c.y,player.blocked(),car.visible,Object.keys(model.wheels).length,!!model.m.paint.map,constrained,document.getElementById('driveToggle').innerText]
  });
  console.log('Start',details);
  assert.deepEqual(details.slice(0,2),await p.evaluate(()=>mapData.bashundhara.north[0]));assert(!details[2]&&details[3]&&details[4]===4&&details[5]);assert.equal(details[6],false,'CPU hints must not switch graphics');
  const cdp=await p.context().newCDPSession(p);
  if(low)await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await p.keyboard.down('w');
  const sample=await p.evaluate(async()=>{
   const sizes=new Set(),intervals=[],triangles=[],levels=[],pcm=new Float32Array(listen.fftSize);
   let prev,begin;
   await new Promise(resolve=>requestAnimationFrame(function loop(t){
    begin??=t;
    if(prev&&t-begin>300){
     sizes.add([canvas.width,canvas.height,sun.shadow.mapSize.x].join('x'));
     intervals.push(t-prev);triangles.push(R.info.render.triangles);listen.getFloatTimeDomainData(pcm);
     levels.push(pcm.reduce((m,v)=>Math.max(m,Math.abs(v)),0))
    }
    prev=t;if(t-begin<4650)requestAnimationFrame(loop);else resolve()
   }));
   const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
   intervals.sort((a,b)=>a-b);
   return {sizes:[...sizes],frames:intervals.length,fps:Math.round(1000/mean(intervals)),p95:+intervals[Math.floor(intervals.length*.95)].toFixed(1),
    max:Math.round(Math.max(...intervals)),triangles:Math.round(mean(triangles)),peak:Math.max(...triangles),
    speed:player.c.v*3.6,gear:player.c.gear,travel:player.c.distance,level:mean(levels),peakSound:Math.max(...levels),
    heapMB:Math.round(performance.memory.usedJSHeapSize/1e6),draws:R.info.render.calls}
  });
  assert.deepEqual(sample.sizes,['1366x768x2048']);
  console.log('Accelerate',sample);await p.keyboard.up('w');await shot('move');
  assert(sample.level>.01&&sample.peakSound<1&&sample.speed>40&&sample.travel>20);
  await p.keyboard.down('s');await p.waitForTimeout(620);await shot('braking');
  assert(await p.evaluate(()=>model.m.rear.emissiveIntensity>3&&player.c.brake>.6));
  await p.waitForFunction('player.c.gear===-1 && player.c.v<-.2');await p.keyboard.up('s');
  await p.keyboard.press('p');const paused=await p.evaluate(()=>[drivePaused,trafficClock,player.c.x]);
  await p.waitForTimeout(210);assert(paused[0]);assert.deepEqual(paused,await p.evaluate(()=>[drivePaused,trafficClock,player.c.x]));
  await p.click('#continueDrive');await p.keyboard.press('m');await p.waitForTimeout(300);
  assert(await p.evaluate(()=>!drivePaused&&muted&&sound.master.gain.value<.01));
  if(low)await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
  await p.keyboard.press('r');await p.waitForTimeout(350);
  console.log('Reset',await p.evaluate(()=>[player.c.x,player.c.y,player.blocked()]));
  await p.keyboard.down('w');await p.waitForTimeout(610);await p.keyboard.down('a');await p.waitForTimeout(260);
  assert(await p.evaluate(()=>player.c.steer>.05&&model.wheels.frontL.steer.rotation.y>0&&player.c.yaw>0));
  await p.keyboard.up('a');await p.keyboard.up('w');await p.keyboard.down('Space');
  await p.waitForTimeout(600);await p.keyboard.up('Space');assert(await p.evaluate(()=>Math.abs(player.c.v)<.45));
  await p.keyboard.press('Escape');
  assert(await p.evaluate(()=>driving&&drivePaused&&model.car.visible&&!$('driveMenu').hidden));
  await p.keyboard.press('Escape');await p.waitForTimeout(140);
  const after=await p.evaluate(()=>[driving,model.car.visible,live,cam.position.toArray()]);
  assert.deepEqual(after,[false,false,false,before]);
  await p.setViewportSize({width:390,height:844});await p.click('#driveToggle');await p.click('#pickCar');await p.click('#advanceRide');await p.click('#fromGate');await p.click('#advanceRide');await p.waitForFunction('driving && !waitingForGap');await shot('mobile');
  assert(await p.evaluate(()=>driving&&model.car.visible&&root.children.filter(o=>o===model.car).length===1));
  // Inspect the final build with its actual building and curb colliders, without passing traffic.
  const geometry=await p.evaluate(()=>{
   const actors=drivers.splice(0),c=player.c,blocked=[];
   try{
    player.refresh();
    for(const d of madaniDecks){
     player.spawn();
     [c.x,c.y]=deckPoint(d,-d.half-4,6.39);
     c.angle=Math.atan2(-d.c,d.s);c.v=10;
     for(let i=0;i<2200&&c.distance<2*d.half+8;i++){
      player.step(1/120,.19,0,0,0);
      if(c.hit||c.dirt>.01||player.blocked()){
       blocked.push('bridge '+[d.id,c.distance,c.hit,c.dirt]);break
      }
     }
     if(c.distance<2*d.half+8)blocked.push('incomplete bridge '+d.id);
    }
    player.spawn();
    for(let i=0;i<360;i++){
     c.x=mapData.loopCenter[0]+27*Math.cos(i*rad);c.y=mapData.loopCenter[1]+27*Math.sin(i*rad);c.angle=i*rad;
     if(player.paved(c.x,c.y))blocked.push('unexpected asphalt '+i);
     if(player.blocked())blocked.push('circle '+i)
    }
    for(let s=27;s<55;s+=.25){
     c.x=mapData.loopCenter[0]+s*Math.cos(8.03*rad);c.y=mapData.loopCenter[1]+s*Math.sin(8.03*rad);c.angle=-Math.PI/2+8.03*rad;
     if(player.blocked())blocked.push('entry '+s)
    }
    for(let x=-2;x<=12;x+=.2){
     c.x=x;c.y=-276.6+(x-.96)*.206;c.angle=-Math.PI/2+.202;
     if(player.blocked())blocked.push('dirt '+x)
    }
    player.spawn();c.angle=0;c.v=8;
    for(let i=0;i<96;i++)player.step(1/120,0,0,0,0);
    const curbY=c.y;
    const stopped=[0,1,2].map((type,id)=>({type,id,speed:0,x:c.x+2*id,y:c.y,waiting:id}));
    const horn=jamSource(stopped,c,30);
    return {blocked,curbY,horn:horn?.id,empty:jamSource([],c,30)===null}
   }finally{drivers.push(...actors);resetDrive()}
  });
  console.log('Road checks',geometry);
  assert.deepEqual(geometry.blocked,[]);assert(geometry.curbY>184&&geometry.curbY<185.8);
  assert(geometry.horn===2&&geometry.empty);
  await p.click('#pauseDrive');await p.click('#exitDrive');assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

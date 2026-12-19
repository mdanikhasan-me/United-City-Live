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
  assert(await p.evaluate(()=>!driving&&!model&&drivers.length===450));
  const before=await p.evaluate(()=>cam.position.toArray());
  await p.click('#driveToggle');await p.waitForFunction('driving && sound?.layers.length===13 && sound.ctx.state==="running"');
  await p.waitForTimeout(400);await shot('start');
  const gauge=await p.locator('#revScale').boundingBox();
  await p.mouse.click(gauge.x+gauge.width*.5,gauge.y+gauge.height*.5);
  assert(await p.evaluate(()=>!drivePaused&&$('driveMenu').hidden),'Clicking the gauge paused the drive');
  const menu=await p.locator('#pauseDrive').boundingBox();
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
  assert.equal(details[0],-76.5);assert(!details[2]&&details[3]&&details[4]===4&&details[5]);assert.equal(details[6],low);
  const cdp=await p.context().newCDPSession(p);
  if(low)await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await p.keyboard.down('w');
  const sample=await p.evaluate(async()=>{
   const intervals=[],triangles=[],levels=[],pcm=new Float32Array(listen.fftSize);
   let prev,begin;
   await new Promise(resolve=>requestAnimationFrame(function loop(t){
    begin??=t;
    if(prev&&t-begin>300){
     intervals.push(t-prev);triangles.push(R.info.render.triangles);listen.getFloatTimeDomainData(pcm);
     levels.push(pcm.reduce((m,v)=>Math.max(m,Math.abs(v)),0))
    }
    prev=t;if(t-begin<4650)requestAnimationFrame(loop);else resolve()
   }));
   const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
   intervals.sort((a,b)=>a-b);
   return {frames:intervals.length,fps:Math.round(1000/mean(intervals)),p95:+intervals[Math.floor(intervals.length*.95)].toFixed(1),
    max:Math.round(Math.max(...intervals)),triangles:Math.round(mean(triangles)),peak:Math.max(...triangles),
    speed:player.c.v*3.6,gear:player.c.gear,travel:player.c.distance,level:mean(levels),peakSound:Math.max(...levels),
    heapMB:Math.round(performance.memory.usedJSHeapSize/1e6),draws:R.info.render.calls}
  });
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
  await p.keyboard.press('Escape');await p.waitForTimeout(140);
  const after=await p.evaluate(()=>[driving,model.car.visible,live,cam.position.toArray()]);
  assert.deepEqual(after,[false,false,false,before]);
  await p.setViewportSize({width:390,height:844});await p.click('#driveToggle');await p.waitForTimeout(400);await shot('mobile');
  assert(await p.evaluate(()=>driving&&model.car.visible&&root.children.filter(o=>o===model.car).length===1));
  // Inspect the final build with its actual building and curb colliders, without passing traffic.
  const geometry=await p.evaluate(()=>{
   const actors=drivers.splice(0),c=player.c,blocked=[];
   try{
    player.refresh();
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

// Exercise the real scene, touch capture and orientation changes. A viewport
// rotation is allowed to cancel a gesture before the app sees the change.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict');
const legacy=process.argv.includes('--webgl1');
const site=process.env.UIU_URL||pathToFileURL(path.resolve('dist/UIU.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist',...(legacy?['--disable-webgl2']:[])]});
 try{
  const p=await browser.newPage({viewport:{width:932,height:430},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:2});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_'))errors.push(m.text().slice(0,250))});
  const cdp=await p.context().newCDPSession(p);
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const point=async(id,n,delta=0)=>{
   const r=await p.locator('#'+id).boundingBox();
   assert(r&&r.width>=43&&r.height>=43,id);
   return {x:r.x+r.width*(.5+delta),y:r.y+r.height/2,id:n}
  };
  const step=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
  await p.goto(site+'?view=madani-day');
  await p.waitForFunction('statusEl.hidden&&!tween');
  assert.deepEqual(await p.evaluate(()=>[currentView,cam.fov,constrained,cam.position.distanceTo(vec([-115.7,196,9.35]))<1e-8]),['Madani Day',53.5,legacy,true]);
  await p.evaluate(()=>jump('Canal',true));await step();
  const water=await p.evaluate(()=>{
   const pixels=new Uint8Array(cloudMirror.width*cloudMirror.height*4);
   R.readRenderTargetPixels(cloudMirror,0,0,cloudMirror.width,cloudMirror.height,pixels);
   let clouds=0,clear=0;
   for(let i=3;i<pixels.length;i+=4){
    if(pixels[i]>90)clouds++;
    if(!pixels[i])clear++
   }
   const trees=allDraws.filter(t=>t.leaves);
   return {clouds,clear,species:trees.length,
    matched:trees.every(t=>t.o.instanceMatrix===t.leaves.instanceMatrix&&t.o.count===t.leaves.count),
    maxFaces:Math.max(...trees.map(t=>(t.o.geometry.index.count+t.leaves.geometry.attributes.position.count)/3)),
    gl:R.getContext().getError()}
  });
  console.log(legacy?'WebGL 1':'WebGL 2',water);
  assert(water.clouds>100&&water.clear>100&&water.matched&&water.species===11&&water.maxFaces<=100&&!water.gl);
  await p.evaluate(()=>jump('Madani Day',true));await step();
  // The credits are accessible in the controls guide, outside the map
  // and both driving states. Tapping a preview never starts a download.
  assert(!await p.isVisible('#driveAttribution'));
  await p.tap('#choose');await p.tap('#help');
  assert(await p.isVisible('#guide #driveAttribution'));
  assert.equal(await p.getAttribute('#driveAttribution','href'),'https://www.openstreetmap.org/copyright');
  await p.tap('#done');await p.tap('#driveToggle');await p.tap('#pickBike');
  assert(await p.isVisible('#machines'));
  assert.equal(await p.textContent('#previewName'),'Super Duke R');
  await p.tap('#advanceRide');await p.tap('#fromNorth');
  assert.equal(await p.textContent('#previewName'),'L Block Gate');
  await p.tap('#fromGate');
  assert(await p.evaluate(()=>!driving&&!carLoading&&starts.open&&driveStart==='gate'));
  await p.tap('#advanceRide');
  await p.waitForFunction('driving&&model.bike&&model.car.visible&&roadMap');
  assert(await p.isVisible('#handPedal .skidBike'));
  assert(!await p.isVisible('#handPedal .skidCar'));
  const gas=await point('gasPedal',1),left=await point('wheelPad',2,-.29);
  await touch('touchStart',gas,left);
  await p.waitForFunction('touchDrive.gas&&touchDrive.steer>.25');
  await touch('touchMove',{...gas,x:gas.x-160},left);
  await p.waitForFunction('!touchDrive.gas&&touchDrive.steer>.25');
  await touch('touchMove',gas,left);
  await p.waitForFunction('touchDrive.gas&&touchDrive.steer>.25');
  await p.setViewportSize({width:430,height:932});
  await p.waitForFunction('Object.values(touchDrive).every(v=>v===0)');
  await touch('touchCancel');
  await p.tap('#pauseDrive');
  assert(!await p.isVisible('#driveAttribution'));
  assert.equal(await p.textContent('#pausedModel'),'Super Duke R');
  await p.tap('#riderCam');
  await p.waitForFunction('riderView&&!drivePaused');
  await p.tap('#pauseDrive');await p.tap('#exitDrive');await step();
  assert(await p.evaluate(()=>!driving&&currentView==='Madani Day'&&cam.fov===fitFov(53.5)&&R.getContext().getError()===0));
  assert.deepEqual(errors,[]);
  console.log('Madani Day, reflected clouds, shared tree poses, KTM touch, release, rotation and return passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

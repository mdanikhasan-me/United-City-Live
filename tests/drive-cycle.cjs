const assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const url=process.env.UIU_URL||require('node:url').pathToFileURL(require('node:path').resolve('dist/UIU.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
  const p=await browser.newPage({viewport:{width:1536,height:864},reducedMotion:'no-preference'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_OPERATION'))errors.push(m.text().slice(0,180))});
  await p.goto(url);
  await p.waitForFunction('statusEl.hidden&&!tween');
  const day=await p.evaluate(()=>{
   const state=()=>[$('driveClock').textContent,skyU.night.value,quietHours,night];
   const states=[state()];
   cityClock.advance(900);states.push(state());
   $('live').click();
   for(const dt of [900,720,180,900,720,180]){
    cityClock.advance(dt);states.push(state())
   }
   $('live').click();return states
  });
  console.log('Clock at simulated active times',day);
  assert.deepEqual(day.map(d=>d[0]),['06:00','06:00','12:00','16:48','18:00','00:00','04:48','06:00']);
  assert(day[2][1]===0&&Math.abs(day[3][1]-.5)<1e-6&&day[4][1]===1&&day[4][2]&&day[4][3]&&day[5][1]===1&&day[7][1]===0&&!day[7][2]);
  await p.click('#driveToggle');await p.click('#pickBike');await p.click('#advanceRide');await p.click('#fromGate');await p.click('#advanceRide');
  await p.waitForFunction('driving&&!waitingForGap&&roadMap');
  const snapshot=async key=>{
   if(process.env.UIU_SHOTS)await p.screenshot({path:process.env.UIU_SHOTS+'/'+key+'.jpg',quality:94})
  };
  await snapshot('morning');
  const hud=await p.evaluate(()=>{
   const r=$('radar').getBoundingClientRect(),m=$('mini'),ctx=m.getContext('2d');
   return {bottom:innerHeight-r.bottom,left:r.left,top:r.top,ink:Array.from(ctx.getImageData(280,232,1,1).data),
    caption:$('radar').textContent.trim(),icons:$('driveOptions').querySelectorAll('button').length,
    camera:$('riderCam').getBoundingClientRect().width,buildings:roadMap.visible.length}
  });
  console.log('Free drive',hud);
  assert(hud.bottom<65&&hud.left<65&&hud.top>600&&hud.caption==='N'&&hud.camera===0&&hud.buildings>0&&hud.ink[3]===255);
  const clearHud=async()=>{
   assert.equal(await p.locator('#revScale,#bikeMeter,#speed,#bikeKph').count(),0);
   assert(await p.locator('footer').isHidden()&&await p.locator('#driveAttribution').isHidden());
   assert(await p.locator('#radar').isVisible()&&await p.locator('#pauseDrive').isVisible())
  };
  await clearHud();
  await p.keyboard.press('p');
  assert(await p.locator('#driveAttribution').isHidden());
  await p.keyboard.press('Shift+Tab');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'exitDrive');
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'continueDrive');
  const time=await p.evaluate(()=>{
   const first=$('driveClock').textContent;
   cityClock.advance(1200);return [first,$('driveClock').textContent,drivePaused]
  });
  assert(time[2]&&time[0]===time[1]);
  await p.click('#riderCam');
  await p.waitForFunction('riderView&&!drivePaused&&model.tft.visible&&model.tft.material.map.version>1');
  await clearHud();await snapshot('cockpit');
  await p.keyboard.press('v');await p.waitForFunction('!riderView');
  // Project the rider envelope and a point on the lane ten metres ahead.
  // The road needs to clear the helmet, even at the speed cap or under braking.
  const chase=await p.evaluate(()=>{
   const original=followDistance;
   function sample(kmh,ax,zoom=original){
    followDistance=zoom;resetDrive();
    const c=player.c;
    c.v=kmh/3.6;c.ax=ax;
    for(let i=0;i<240;i++)stepChase(c);
    drivingFrame(0);cam.updateProjectionMatrix();cam.updateMatrixWorld();model.car.updateMatrixWorld(true);
    const y=(h,d)=>(1-new THREE.Vector3(0,h,d).applyMatrix4(model.car.matrixWorld).project(cam).y)*.5;
    return {kmh,zoom,fov:cam.fov,horizon:y(0,10000),clear:y(1.66,.22)-y(0,10),tyre:y(0,-.741)}
   }
   try{return [sample(0,0),sample(102,5),sample(234,0),sample(145,-10),sample(165,0,5.8),sample(170,0,10.5)]}
   finally{followDistance=original;resetDrive()}
  });
  console.log('KTM sightlines',chase);
  assert(chase[1].fov>chase[0].fov+12&&chase[2].fov>chase[1].fov);
  for(const v of chase.slice(1)){
   assert(v.clear>.025&&v.horizon>.27&&v.horizon<.46&&v.tyre>.8&&v.tyre<.97,JSON.stringify(v))
  }
  for(const [width,height] of [[390,844],[844,390],[1536,864]]){
   await p.setViewportSize({width,height});await clearHud()
  }
  const change=async(dt,key)=>{
   const value=await p.evaluate(dt=>{
    cityClock.advance(dt);return [skyU.night.value,quietHours,$('driveClock').textContent]
   },dt);
   await p.waitForTimeout(150);await snapshot(key);return value
  };
  const dusk=await change(1620,'dusk'),night=await change(180,'night'),dawn=await change(1800,'next-day');
  assert(dusk[0]>.45&&dusk[0]<.56&&night[0]===1&&night[1]&&dawn[0]===0&&!dawn[1]);
  // Cross the streaming threshold, then reset during a second worker job.
  // Verify real bitmap delivery, not just the existence of a Worker object.
  const stream=await p.evaluate(async()=>{
   const tick=()=>new Promise(requestAnimationFrame);
   const first=roadMap;
   const move=x=>{
    const lane=laneAt(junctions[0].main,x);
    Object.assign(player.c,{x,y:lane.y,v:0});savePose(player.c);drivingFrame(0);panelMap()
   };
   const bake=bakeMap;
   let stalls=0;
   bakeMap=(...args)=>{stalls++;return bake(...args)};
   try{
    move(first.x+105);
    for(let i=0;i<240&&(painting||readyTile);i++)await tick();
    const tile=roadMap;
    const delivered=tile!==first&&Math.abs(tile.x-player.c.x)<1&&tile.buildings.length>0;
    const redraws=stalls;
    move(tile.x+105);
    const pending=!!painting;
    resetDrive();drivingFrame(0);panelMap();
    const spawn=roadMap;
    for(let i=0;i<240&&(painting||readyTile);i++)await tick();
    return {delivered,redraws,pending,reset:!painting&&spawn===roadMap&&Math.abs(spawn.x-player.c.x)<1}
   }finally{bakeMap=bake;resetDrive()}
  });
  console.log('Minimap worker',stream);
  assert.deepEqual(stream,{delivered:true,redraws:0,pending:true,reset:true});
  const impact=await p.evaluate(()=>{
   // Replay a real moving actor, using the same driver plan and render
   // clock as a live ride. Stop the isolated test with the page.
   const lane=junctions[0].main,v=drivers.find(v=>v.asset==='prius');
   for(const l of lanes)l.queue.length=0;
   drivers.length=0;drivers.push(v);lane.queue.push(v);
   Object.assign(v,{lane,segment:1,s:laneAt(lane,-260).s,side:0,lean:0,change:null,line:0,speed:7,recoil:null,filtering:false});
   placeDriver(v);v.lastX=undefined;
   resetDrive();const c=player.c;
   Object.assign(c,{x:v.x+6*Math.sin(v.angle)-.18*Math.cos(v.angle),y:v.y-6*Math.cos(v.angle)-.18*Math.sin(v.angle),angle:v.angle,v:25,gear:2});
   savePose(c);followYaw=c.angle;resetChase();player.refresh();
   let pitch=0,tuck=0,wave=0,peak=0,samples=0,phaseError=0,recoiled=false,chipped=false;
   const pose={};
   for(let n=0;n<180;n++){
    drivingFrame(1/120);
    if(n<25){
     trafficPose(v,trafficDebt/trafficStep,pose);cam.updateMatrixWorld();drawTraffic();
     if(v.visible){samples++;phaseError=Math.max(phaseError,Math.abs(v.pose.elements[12]+pose.x),Math.abs(v.pose.elements[14]-pose.y))}
    }
    if(c.strike){
     pitch=Math.max(pitch,Math.abs(c.pitch));tuck=Math.max(tuck,model.motion.x);
     peak=Math.max(peak,v.speed);wave=Math.max(wave,Math.abs(v.recoil?.pitch||0));
     recoiled||=!!v.recoil;chipped||=chips.streaks.visible
    }
   }
   return {pitch,tuck,wave,peak,recoiled,chipped,samples,phaseError,hits:c.strike,settled:c.pitch,gl:R.getContext().getError()}
  });
  console.log('Live KTM impact',impact);
  assert(impact.hits===1&&impact.recoiled&&impact.chipped&&impact.tuck>.18&&impact.pitch>.025&&impact.wave>.004&&impact.peak>8);
  assert(impact.samples>5&&impact.phaseError<1e-6&&Math.abs(impact.settled)<.015&&!impact.gl);
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

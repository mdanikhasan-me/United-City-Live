const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const url=process.env.UIU_URL||require('url').pathToFileURL(require('path').resolve('dist/UIU.html')).href;
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))});
 const cdp=await p.context().newCDPSession(p);
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 await p.goto(url);await p.waitForFunction('statusEl.hidden',null,{timeout:50000});
 await p.tap('#driveToggle');await p.waitForFunction('driving&&sound?.layers.length===13');
 await p.waitForTimeout(450);
 for(const [width,height]of [[390,844],[844,390],[320,568],[740,360]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(300);
  const point=async(id,n,offset=0)=>{
   const box=await p.locator('#'+id).boundingBox();assert(box&&box.width>=43&&box.height>=43,id);
   return {x:box.x+box.width*(.5+offset),y:box.y+box.height*.5,id:n}
  };
  const pedal=await point('gasPedal',1),steer=await point('wheelPad',2,-.24),right=await point('wheelPad',2,.35);
  const input=()=>p.evaluate(()=>({...touchDrive}));
  await touch('touchStart',pedal);await p.waitForTimeout(270);await touch('touchStart',pedal,steer);await p.waitForTimeout(170);
  let a=await input();assert(a.gas===1&&a.steer>.25&&a.steer<.85,JSON.stringify(a));
  await touch('touchMove',pedal,right);await p.waitForTimeout(85);
  a=await input();assert(a.steer<-.45&&a.gas===1);
  if(process.env.UIU_SHOTS)await p.screenshot({path:process.env.UIU_SHOTS+'/touch-'+width+'.jpg',quality:93});
  await touch('touchCancel');await p.waitForTimeout(55);
  assert.deepEqual(await input(),{steer:0,gas:0,brake:0,hand:0});
  await touch('touchStart',await point('brakePedal',3),await point('handPedal',4));await p.waitForTimeout(85);
  a=await input();assert(a.brake===1&&a.hand===1);
  await touch('touchEnd');await p.waitForTimeout(55);assert.deepEqual(await input(),{steer:0,gas:0,brake:0,hand:0});
  const gauge=await p.locator('#speed').boundingBox();
  await p.touchscreen.tap(gauge.x+gauge.width/2,gauge.y+gauge.height/2);
  assert(await p.evaluate(()=>!drivePaused&&$('driveMenu').hidden),'Tapping the speed paused the drive');
  const menu=await p.locator('#pauseDrive').boundingBox(),map=await p.locator('#radar').boundingBox();
  assert(menu.width>=44&&menu.height>=44&&menu.y<30&&menu.x+menu.width<=map.x);
  await p.tap('#pauseDrive');assert(await p.evaluate(()=>drivePaused));await p.tap('#resetDrive');
  assert(await p.evaluate(()=>!drivePaused&&player.c.x===-76.5));
  console.log(width,height,'analog, pedals, cancel and reset passed');
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

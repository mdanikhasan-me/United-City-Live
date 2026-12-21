const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
const url=process.env.UIU_URL||require('url').pathToFileURL(require('path').resolve('dist/UIU.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
 for(const low of [false,true]){
 const p=await browser.newPage({viewport:low?{width:1366,height:768}:{width:1600,height:900}}),errors=[];
 if(low)await p.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{value:2});Object.defineProperty(navigator,'deviceMemory',{value:4})});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
 await p.goto(url+'?view=uiu-junction');await p.waitForFunction('document.getElementById("status").hidden');
 const cng=await p.evaluate(()=>{
  const batch=movingBatches.get('cng');
  return {count:[...movingBatches.values()].filter(b=>b.id==='cng').length,rows:batch.slots.length,
   drivers:[...driverAt.values()].filter(v=>v.type===5).length,
   shared:!batch.studio&&batch.slots.every(v=>v.pool===batch),image:batch.material.map.image.width};
 });
 assert.deepEqual(cng,{count:1,rows:cng.drivers,drivers:cng.drivers,shared:true,image:4096});
 assert(cng.rows>0);
 const cdp=await p.context().newCDPSession(p);
 if(low)await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 const delay=()=>p.waitForTimeout(200);
 const shot=async k=>{if(process.env.UIU_SHOTS)await p.screenshot({path:process.env.UIU_SHOTS+'/'+k+'.jpg',quality:93})};
 await p.evaluate(()=>setOpen(false));await delay();
 const state=()=>p.evaluate(()=>({time:trafficClock,on:live,drivers:drivers.length,bikes:drivers.filter(v=>v.type===7).length,parked:mapData.parkedRickshaws,verts:[...movingBatches.values()].reduce((t,g)=>t+g.traffic.count,0),eye:cam.position.toArray(),q:cam.quaternion.toArray()}));
 const start=await state();assert(!start.on&&start.time===0&&start.verts>0);
 const sample=async moving=>p.evaluate(moving=>new Promise(resolve=>{
  const intervals=[];let prev=0;
  const eye=cam.position.clone(),old=R.render;
  R.render=function(scene,...args){
   const out=old.call(this,scene,...args);
   if(scene===root){
    const now=performance.now();
    if(prev)intervals.push(now-prev);prev=now;
   }
   return out
  };
  let begin;
  requestAnimationFrame(function frame(t){
   begin??=t;
   if(moving){cam.position.x=eye.x+Math.sin((t-begin)*.004)*3;dirty=true}
   if(t-begin<1700){requestAnimationFrame(frame);return}
   R.render=old;
   cam.position.copy(eye);dirty=true;
   intervals.sort((a,b)=>a-b);
   resolve({fps:Math.round(1000*intervals.length/intervals.reduce((a,b)=>a+b,0)),p95:+intervals[Math.floor(intervals.length*.95)].toFixed(2),triangles:R.info.render.triangles,draws:R.info.render.calls});
  })
 }),moving);
 const off=await sample(true);await p.locator('#live').click();await delay();
 assert.equal(await p.locator('#live').getAttribute('aria-pressed'),'true');
 const idle=await sample(false),on=await sample(true);await delay();
 const running=await state();assert(running.on&&running.time>2.5);assert.deepEqual(running.parked,start.parked);
 console.log({low,drivers:running.drivers,bikes:running.bikes,off,idle,on});await shot('traffic-'+low);
 await p.locator('#time').click();await p.waitForTimeout(2250);
 assert(await p.evaluate(()=>night&&live&&beams.count>0&&beams.material.opacity>.5&&brakeLamps.count>0));
 await shot('night-'+low);
 await p.locator('#live').click();await delay();const a=await state();await delay();assert.deepEqual(a,await state());
 await p.emulateMedia({reducedMotion:'reduce'});await p.locator('#time').click();await p.locator('#live').click();
 for(const [width,height] of [[390,844],[844,390],[320,568]]){
  await p.setViewportSize({width,height});await delay();
  const rects=await p.locator('#tools button').evaluateAll(xs=>xs.map(b=>{const r=b.getBoundingClientRect(),i=b.querySelector('svg').getBoundingClientRect(),l=b.querySelector('span').getBoundingClientRect();return [r.x,r.y,r.width,r.height,i.x+i.width/2,l.x+l.width/2]}));
  for(const [x,y,w,h,icon,label] of rects){assert(x>=0&&x+w<=width&&y>=0&&y+h<=height&&Math.abs(icon-label)<1&&w===rects[0][2]&&h===rects[0][3])}
  assert(await p.evaluate(()=>R.getContext().getError()===0&&live));
  if(!low)await shot('rail-'+width)
 }
 assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

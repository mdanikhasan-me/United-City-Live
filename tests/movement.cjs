const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const url=process.env.UIU_URL||require('url').pathToFileURL(require('path').resolve(process.argv[2]||'dist/UIU.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
  for(const low of [false,true]){
   const page=await browser.newPage({viewport:low?{width:1366,height:768}:{width:1920,height:1080}});
   const cdp=await page.context().newCDPSession(page),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
   if(low){
    await cdp.send('Emulation.setHardwareConcurrencyOverride',{hardwareConcurrency:2});
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await page.addInitScript(()=>Object.defineProperty(navigator,'deviceMemory',{value:4}))
   }
   await page.goto(url);await page.waitForFunction('document.getElementById("status").hidden',null,{timeout:45000});
   await page.waitForTimeout(600);
   console.log(await page.evaluate(()=>({low:constrained,width:canvas.width,height:canvas.height})));
   const radius=()=>page.evaluate(()=>cam.position.distanceTo(ctl.target));
   const origin=await radius();
   await page.mouse.move(784,419);await page.mouse.wheel(0,-120);await page.waitForTimeout(580);
   assert(Math.abs(await radius()/origin-Math.exp(-.15*.68))<.002);
   await page.mouse.wheel(0,120);await page.waitForTimeout(580);
   assert(Math.abs(await radius()/origin-1)<.002);
   await page.mouse.down();await page.mouse.move(877,483,{steps:15});
   await page.keyboard.down('w');await page.mouse.move(909,435,{steps:20});await page.mouse.up();await page.waitForTimeout(250);await page.keyboard.up('w');
   assert(Math.abs(await radius()-origin)<.01,'Walk changed orbit distance');
   await page.evaluate(()=>jump('UIU',true));await page.waitForTimeout(250);
   assert(await page.evaluate(()=>cam.position.distanceTo(vec(views.UIU[0]))<.001),'Preset drift');
   const report=await page.evaluate(async()=>{
    const samples=[],begin=performance.now();let last=0,j=0,lastRadius=cam.position.distanceTo(ctl.target),worst=0,peakAngle=0,bad=0;
    const quat=cam.quaternion.clone(),old=R.render;
    R.render=function(s,...a){
     if(s===root){
      const now=performance.now(),r=cam.position.distanceTo(ctl.target);
      if(last)samples.push(now-last);
      last=now;worst=Math.max(worst,Math.abs(r/lastRadius-1));lastRadius=r;
      peakAngle=Math.max(peakAngle,cam.quaternion.angleTo(quat));quat.copy(cam.quaternion);
      if(!Number.isFinite(r)||impact(cam.position,cam.position)<1)bad++;
     }
     // A cloud update draws a two-triangle quad. Sample the actual world after its draw.
     const result=old.call(this,s,...a);
     if(s===root&&R.info.render.triangles<5000)bad++;
     return result
    };
    const pointer=(name,x,y)=>canvas.dispatchEvent(new PointerEvent(name,{pointerType:'mouse',pointerId:51,clientX:x,clientY:y,button:0,buttons:1,bubbles:true}));
    pointer('pointerdown',828,383);
    const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));
    key('keydown','KeyW');
    await new Promise(resolve=>{function move(){
     let t=performance.now()-begin;
     if(t>5000){resolve();return}
     pointer('pointermove',828+Math.sin(t*.003)*48,383+Math.sin(t*.004)*10);
     if(t>1100&&j===0){key('keyup','KeyW');key('keydown','KeyA');j++}
     if(t>2200&&j===1){key('keyup','KeyA');key('keydown','ArrowRight');j++}
     if(t>2390&&j===2){key('keyup','ArrowRight');j++}
     canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:Math.sin(t*.004)*.9,bubbles:true,cancelable:true}));
     requestAnimationFrame(move)
    }requestAnimationFrame(move)});
    pointer('pointerup',828,383);
    R.render=old;
    samples.sort((a,b)=>a-b);
    return {frames:samples.length,fps:Math.round(samples.length*1000/samples.reduce((a,b)=>a+b)),p95:samples[Math.floor(samples.length*.95)],max:Math.max(...samples),worstZoom:worst,peakAngle,bad}
   });
   console.log('Mixed input',report);
   assert.equal(report.bad,0);assert(report.worstZoom<.06);assert(report.peakAngle<.3);assert.deepEqual(errors,[]);
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

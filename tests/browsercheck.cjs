const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const file=require('url').pathToFileURL(require('path').resolve(process.argv[2]||'dist/UIU.html')).href;
const url=process.env.UIU_URL||file,save=process.env.UIU_SHOTS;
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
try{
 for (const mobile of [false,true]){
  const w=mobile?390:1440,h=mobile?844:900;
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
  const cdp=await page.context().newCDPSession(page);
  if(mobile){
   await cdp.send('Emulation.setHardwareConcurrencyOverride',{hardwareConcurrency:2});
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
   await page.addInitScript(()=>Object.defineProperty(navigator,'deviceMemory',{value:4}))
  }
  const start=Date.now();
  await page.goto(url);await page.waitForFunction('document.getElementById("status").hidden',null,{timeout:45000});
  const step=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const snap=async name=>{if(save)await page.screenshot({path:save+'/'+(mobile?'phone':'desk')+'-'+name+'.jpg',quality:92,scale:'css'})};
  console.log(mobile?'phone':'desktop',Date.now()-start,await page.evaluate(()=>[constrained,navigator.hardwareConcurrency,navigator.deviceMemory,canvas.width,canvas.height]));
  await step();await snap('Home');
  const repo=page.getByRole('link',{name:'GitHub',exact:true});
  assert(await repo.isVisible());
  assert.equal(await repo.getAttribute('href'),'https://github.com/mdanikhasan-me/United-City-Live');
  const quick=async name=>{
   if(await page.locator('#drawer').isHidden())await page.locator('#choose').click();
   await page.locator('#shortcuts').getByText(name,{exact:true}).click();
   await step()
  };
  await quick('Map');
  for(let name of ['Go Kart','Courtside','UIU']){
   assert(await page.getByText(name,{exact:true}).and(page.locator('.pin')).isVisible(),name)
  }
  await snap('Map');
  const target=page.locator('.pin').filter({hasText:'Go Kart'});
  await target.click({timeout:4000});await step();
  assert.equal(await page.locator('#current').textContent(),'Go Kart');
  await snap('Go Kart');
  await quick('Courtside');assert.equal(await page.locator('#current').textContent(),'Courtside');
  await snap('Courtside');
  if(mobile){
   const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
   const left=await page.locator('#moveStick').boundingBox(),right=await page.locator('#lookStick').boundingBox();
   const a={x:left.x+left.width*.5,y:left.y+left.height*.5,id:1},b={x:right.x+right.width*.5,y:right.y+right.height*.5,id:2};
   const pose=()=>page.evaluate(()=>[...cam.position.toArray(),...cam.getWorldDirection(new THREE.Vector3()).toArray()]);
   const pre=await pose();
   await touch('touchStart',a);await touch('touchStart',a,b);
   a.y-=28;b.x+=24;await touch('touchMove',a,b);
   const state=await page.evaluate(()=>[moveStick.y,lookStick.x]);assert(state[0]<-.5&&state[1]>.5,state.join(','));
   // Simultaneous movement and turning can cross the starting X coordinate.
   // Measure horizontal travel and the change in heading before taking a screenshot.
   await page.waitForTimeout(400);
   const post=await pose();
   const travel=Math.hypot(post[0]-pre[0],post[2]-pre[2]);
   const heading=Math.hypot(post[3]-pre[3],post[5]-pre[5]);
   console.log('Two-stick travel and direction change',travel,heading);
   assert(travel>.1);assert(heading>.02);
   await snap('Sticks');
   await touch('touchEnd');await page.waitForFunction('walking()===0',null,{timeout:5000});
   await touch('touchStart',a);await touch('touchCancel');await page.waitForFunction('walking()===0',null,{timeout:5000});
   await touch('touchStart',{x:200,y:411,id:1},{x:250,y:411,id:2});
   await touch('touchMove',{x:170,y:411,id:1},{x:290,y:411,id:2});await touch('touchEnd');await step();
   const zoom=await pose();assert(Math.abs(zoom[1]-post[1])>.1);
   await page.setViewportSize({width:844,height:390});await step();await quick('Map');await snap('Landscape');
   assert(await target.isVisible());assert(await page.locator('.pin').filter({hasText:'Courtside'}).isVisible());
   await page.setViewportSize({width:w,height:h});await step();
   console.log('simultaneous sticks, touch release, cancel, pinch and rotation OK')
  }else{
   await page.keyboard.press('/');await page.locator('#search').fill('go-cart');await page.keyboard.press('Enter');await step();
   assert.equal(await page.locator('#current').textContent(),'Go Kart');
   await page.keyboard.press('Escape');await step();
   const prev=await page.evaluate(()=>R.info.render.frame);
   await page.mouse.move(753,433);await page.mouse.down();await page.mouse.move(860,462,{steps:12});await page.mouse.up();await step();
   assert((await page.evaluate(()=>R.info.render.frame))>prev);
   await page.keyboard.down('w');await page.waitForTimeout(100);await page.keyboard.up('w');await step();
   const dir=()=>page.evaluate(()=>cam.getWorldDirection(new THREE.Vector3()).toArray());
   assert(await page.evaluate(()=>mouseLook));
   const from=await dir();await page.mouse.move(961,409,{steps:14});await step();
   const to=await dir();console.log('look',from,to,await page.evaluate(()=>document.pointerLockElement===canvas));
   assert(Math.hypot(...from.map((n,i)=>n-to[i]))>.015,'Mouse-look should rotate with no buttons pressed');
   await page.keyboard.press('Escape');await step();assert(!await page.evaluate(()=>mouseLook));
   await page.keyboard.press('d');await step();await page.mouse.click(918,446);await step();
   assert(await page.evaluate(()=>mouseLook),'Click keeps mouse look');
   await page.evaluate(()=>stopInput());await step();assert(!await page.evaluate(()=>mouseLook||document.pointerLockElement===canvas));
   if(await page.locator('#drawer').isHidden())await page.locator('#choose').click();await page.locator('#help').click();assert(await page.locator('#guide').isVisible());const range=page.locator('#sensitivity');assert.equal(await range.inputValue(),'53');
   await range.focus();await page.keyboard.press('ArrowRight');assert.equal(await range.inputValue(),'54');
   await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#zoomRate').inputValue(),'68');
   await page.locator('#done').click();
  }
  await page.locator('#time').click();await step();assert(await page.evaluate(()=>night&&skyU.night.value===1));await snap('Night');
  await page.locator('#time').click();await step();assert(await page.evaluate(()=>!night&&skyU.night.value===0));
  // Exercise the shader, not just the CPU colour arrays. A white fallback
  // can leave otherwise correct per-instance paint data invisible.
  if(!mobile){
   await page.evaluate(()=>{setOpen(false);jump('Campus parking',true)});await step();
   const visiblePaint=await page.evaluate(()=>{
    const gl=R.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const read=()=>{
     R.render(root,cam);
     const pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     return pixels
    };
    const cars=[...movingBatches.values()].filter(b=>b.traffic.visible&&dhakaCatalog[b.id].alt);
    const original=read();
    for(const {traffic:o} of cars){
     const paint=o.geometry.attributes.rideData;
     for(let i=0;i<o.count;i++)paint.setX(i,1-paint.getX(i));
     paint.needsUpdate=true
    }
    const alternate=read();
    drawTraffic();
    const restored=read();
    let count=0;
    for(let j=0;j<alternate.length;j+=4){
     for(let k=j;k<j+3;k++)if(original[k]!==restored[k])throw Error('Paint was not restored');
     if(Math.max(...[0,1,2].map(i=>Math.abs(original[j+i]-alternate[j+i])))>35)count++
    }
    return count/(w*h)
   });
   assert(visiblePaint>.012,'Vehicle pixels did not respond to the alternate finish: '+visiblePaint);
   console.log('Rendered alternate paint pixel fraction',visiblePaint)
  }
  const keys=await page.evaluate(()=>Object.keys(views));
  for(const k of keys){
   await page.evaluate(k=>jump(k,true),k);await step();
   const data=await page.evaluate(()=>[impact(cam.position,cam.position),R.info.render.triangles,R.getContext().getError(),cam.position.distanceTo(vec(views[currentView][0]))]);
   assert(data[0]===1&&data[1]>1000&&data[2]===0&&data[3]<.1,k+' '+data);
   if(!mobile||['West bridge','Canal bridge','Entrance','Main gate','Lower entrance','Waterfront','Mosque','Hospital','UIU','From the track','Canal','Start line'].includes(k))await snap(k)
  }
  assert.deepEqual(errors,[]);console.log(keys.length,'views, WebGL, day/night, quick links OK');
  await page.close()
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

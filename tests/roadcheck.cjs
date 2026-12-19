const {chromium}=require('playwright-core'), assert=require('node:assert/strict');
const url=process.env.UIU_URL||require('url').pathToFileURL(require('path').resolve(process.argv[2]||'dist/UIU.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.reject(new Error('denied')));
  await p.goto(url);await p.waitForFunction('document.getElementById("status").hidden');
  await p.evaluate(()=>{setOpen(false);jump('Waterfront',true)});
  const pause=()=>p.waitForTimeout(180);
  const read=()=>p.evaluate(()=>({eye:cam.position.clone(),q:cam.quaternion.toArray()}));
  const dist=(a,b)=>Math.hypot(a.eye.x-b.eye.x,a.eye.y-b.eye.y,a.eye.z-b.eye.z);
  await pause();await p.mouse.move(600,440);
  const a=await read();
  await p.mouse.down();await p.mouse.move(740,420,{steps:8});await p.mouse.up();await pause();
  const b=await read();
  await p.keyboard.press('w');await pause();const c=await read();
  await p.mouse.move(1040,360,{steps:9});await pause();
  const d=await read();
  console.log('road drag displacement',dist(a,b),'unlocked hover drift',Math.hypot(...c.q.map((v,i)=>v-d.q[i])));
  assert.deepEqual(c.q,d.q,'uncaptured hover changed direction');
  assert(dist(a,b)<.001,'a road-level drag moved the eye');assert.notDeepEqual(a.q,b.q);
  await p.mouse.down();await p.mouse.move(987,419,{steps:8});await p.mouse.up();await pause();
  const e=await read();assert.notDeepEqual(d.q,e.q);assert(dist(d,e)<.001);
  await p.mouse.move(534,245);await pause();assert.deepEqual(await read(),e);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

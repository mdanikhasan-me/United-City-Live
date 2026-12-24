const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const url=process.env.UIU_URL||require('url').pathToFileURL(require('path').resolve(process.argv[2]||'dist/UIU.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
 await page.goto(url);await page.waitForFunction('document.getElementById("status").hidden');
 const result=await page.evaluate(()=>{
  stopInput();tween=null;setOpen(false);
  const codes=['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ShiftLeft'];
  let checked=0;
  for(const mode of [true,false])for(const dt of [1/30,1/60,1/120,1/240])for(const pitch of [-1.54,-.38,0,.5,1.54]){
   fly=mode;
   for(let bits=0;bits<128;bits++){
    const key=i=>Number(!!(bits&(1<<i)));
    keys.clear();codes.forEach((k,i)=>{if(key(i))keys.add(k)});
    glide.set(0,0,0);cam.position.set(0,20,0);ctl.target.set(0,20+Math.sin(pitch)*40,-Math.cos(pitch)*40);
    const a=key(0)-key(1),s=key(3)-key(2),u=key(4)-key(5);
    const expected=new THREE.Vector3(s,u+(fly?Math.sin(pitch)*a:0),-a*(fly?Math.cos(pitch):1)).clampLength(0,1).multiplyScalar(dt*walkSpeed()*(key(6)?fly?3.8:2.5:1));
    expected.y+=20;walkCamera(dt);
    if(cam.position.distanceTo(expected)>.00001||Math.abs(cam.position.distanceTo(ctl.target)-40)>.00001)throw Error('key mix '+[bits,pitch,dt,mode]);
    checked++
   }
  }
  fly=false;keys.clear();
  const toPos=(x,n)=>vec(hospitalPoint(x,n,9));
  previous.copy(toPos(6,-33.5));cam.position.copy(toPos(11,-31));ctl.target.copy(toPos(11,-22));
  const len=cam.position.distanceTo(ctl.target);
  keys.add('KeyW');protectCamera(false);
  const along=cam.position.distanceTo(previous);
  if(cam.position.distanceTo(toPos(11,-32.88))>.1||Math.abs(len-cam.position.distanceTo(ctl.target))>.001||impact(cam.position,cam.position)<1)throw Error('slide failed '+cam.position.toArray());
  stopInput();
  return {checked,slide:true}
 });
 console.log(result);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

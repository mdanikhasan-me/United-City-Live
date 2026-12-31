const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
const html=fs.readFileSync('dist/index.html','utf8');
const cssFile=html.match(/app-[a-f0-9]{16}\.css/)[0];
const worldFile=html.match(/world-[a-f0-9]{16}\.js/)[0];
const threeFile=html.match(/three-[a-f0-9]{16}\.js/)[0];
const worldJs=fs.readFileSync('dist/'+worldFile,'utf8');
const pack=worldJs.match(/drive-[a-f0-9]{16}\.json/)[0],body=fs.readFileSync('dist/'+pack);
assert(!html.includes(body.toString().slice(0,1024)));
assert.doesNotMatch(html,/dhaka-[a-f0-9]+\.bin/);
assert.doesNotMatch(worldJs,/dhaka-[a-f0-9]+\.bin/);
const mimeTypes={'.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.ttf':'font/ttf','.ico':'image/x-icon','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
let requests=0,finish;
const server=http.createServer((req,res)=>{
 const urlPath=new URL(req.url,'http://localhost').pathname;
 if(urlPath==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html)}
 if(urlPath==='/'+cssFile){
  const buf=fs.readFileSync('dist'+urlPath);
  res.writeHead(200,{'Content-Type':'text/css; charset=utf-8','Content-Length':buf.length});
  return res.end(buf)
 }
 if(urlPath==='/'+threeFile||urlPath==='/'+worldFile){
  const buf=fs.readFileSync('dist'+urlPath);
  res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8','Content-Length':buf.length});
  return res.end(buf)
 }
 if(urlPath.startsWith('/media/')||/^\/(?:favicon|icon-|apple-touch|site\.webmanifest|og-image)/.test(urlPath)){
  const filePath='dist'+urlPath;
  if(fs.existsSync(filePath)){
   const ext=urlPath.slice(urlPath.lastIndexOf('.'));
   const buf=fs.readFileSync(filePath);
   res.writeHead(200,{'Content-Type':mimeTypes[ext]||'application/octet-stream','Content-Length':buf.length});
   return res.end(buf)
  }
 }
 if(urlPath!=='/'+pack)return res.writeHead(404).end();
 requests++;
 if(requests===2)return res.writeHead(503).end();
 res.writeHead(200,{'Content-Type':'application/json','Content-Length':body.length,'Cache-Control':'public, max-age=31536000, immutable'});
 const split=Math.round(body.length*.43);
 res.write(body.subarray(0,split));finish=()=>res.end(body.subarray(split))
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
 const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('503'))errors.push(m.text().slice(0,200))});
 const shot=async name=>{if(process.env.UIU_SHOTS)await p.screenshot({path:process.env.UIU_SHOTS+'/'+name+'.jpg',quality:95})};
 await p.goto('http://127.0.0.1:'+server.address().port+'/');
 await p.waitForFunction('statusEl.hidden');
 assert.equal(await p.getByRole('link',{name:'GitHub',exact:true}).getAttribute('href'),'https://github.com/mdanikhasan-me/UIU-3D');
 assert.equal(requests,0);
 await p.click('#driveToggle');await p.click('#pickCar');await p.click('#advanceRide');await p.click('#fromGate');await p.click('#advanceRide');await p.waitForFunction("document.querySelector('#loadPercent').textContent==='43%'");
 assert(await p.evaluate(()=>!driving&&!model&&loader.open));
 await shot('loading');
 await p.setViewportSize({width:390,height:844});await shot('loading-portrait');
 await p.setViewportSize({width:740,height:360});await shot('loading-landscape');
 await p.click('#cancelLoad');await p.waitForFunction('!carLoading&&!loader.open');
 assert(await p.evaluate(()=>!driving&&!model));
 await p.click('#driveToggle');await p.click('#pickCar');await p.click('#advanceRide');await p.click('#fromGate');await p.click('#advanceRide');await p.waitForFunction("loader.classList.contains('failed')");
 await p.click('#cancelLoad');
 await p.setViewportSize({width:1366,height:768});
 await p.click('#driveToggle');await p.click('#pickCar');await p.click('#advanceRide');await p.click('#fromGate');await p.click('#advanceRide');await p.waitForFunction("document.querySelector('#loadPercent').textContent==='43%'");
 finish();await p.waitForFunction('driving&&model.car.visible&&!loader.open&&sound?.layers.length===13');
 await p.keyboard.press('Escape');assert(await p.isVisible('#driveMenu'));await p.keyboard.press('Escape');await p.click('#driveToggle');await p.click('#pickCar');await p.click('#advanceRide');await p.click('#fromGate');await p.click('#advanceRide');await p.waitForFunction('driving');assert.equal(requests,3);
 await p.keyboard.press('Escape');assert(await p.isVisible('#driveMenu'));await p.keyboard.press('Escape');await p.reload();await p.waitForFunction('statusEl.hidden');
 await p.click('#time');await p.click('#driveToggle');await p.click('#pickCar');await p.click('#advanceRide');await p.click('#fromGate');await p.click('#advanceRide');
 await p.waitForFunction('driving&&quietHours&&model.car.visible&&lampPower.value.x===1');
 assert.equal(requests,3,'cached pack should survive a reload');
 const result=await p.evaluate(()=>({night:drivers.length,resting:offDuty.length,halos:halos.count,beams:beams.count,gl:R.getContext().getError()}));
 console.log('Night drive',result);
 assert(result.night<215&&result.night>100&&result.night+result.resting===278&&result.halos>=2&&result.beams>0&&!result.gl);
 await shot('chase-night');
 await p.keyboard.down('c');await p.waitForTimeout(180);await shot('front-night');await p.keyboard.up('c');
 await p.keyboard.down('Space');await p.waitForFunction('lampPower.value.y===1');await shot('brake-night');await p.keyboard.up('Space');
 await p.keyboard.press('Escape');assert(await p.isVisible('#driveMenu'));await p.keyboard.press('Escape');await p.waitForFunction('lampPower.value.x===0');
 await p.evaluate(()=>setOpen(false));
 for(const view of ['Bike parking','Rickshaws','Shuttles','AC shuttle','Shuttle bays','Bus stand','Café Neptune']){
  await p.evaluate(view=>jump(view,true),view);await p.waitForTimeout(175);
  const n=await p.evaluate(()=>parking.filter(v=>v.visible&&!v.night).length);
  assert.equal(n,0,view);
  // Shuttles looks at the two daytime bays. The overnight UIU AC coaches
  // are at the AC stop and the other end of the row.
  if(view==='AC shuttle'||view==='Shuttle bays'){
   assert(await p.evaluate(()=>parking.some(v=>v.night&&v.visible&&v.asset==='uiuAC'&&v.pool.traffic.visible)),view)
  }
  await shot('night-'+view)
 }
 const parking=()=>p.evaluate(()=>{
  const saved=drivers.splice(0);
  try{
   const blocked=([x,y,a])=>{Object.assign(player.c,{x,y,angle:a*rad});return player.blocked()};
   return {cars:mapData.privateCars.map(blocked),ac:mapData.opposite.map(blocked),shuttle:blocked([37.02,-171.64,102.95])}
  }finally{drivers.push(...saved);player.spawn()}
 });
 const dark=await parking();console.log('After dark',dark);
 assert(dark.cars.every(v=>!v)&&dark.ac.every(Boolean)&&!dark.shuttle);
 await p.click('#time');await p.waitForFunction('!quietHours');
 const day=await parking();assert(day.cars.every(Boolean)&&day.ac.every(Boolean)&&day.shuttle);
 await p.evaluate(()=>jump('Bike parking',true));await p.waitForTimeout(200);await shot('day-bikes');
 assert(await p.evaluate(()=>parking.some(v=>!v.night&&v.visible&&v.asset.startsWith('m'))));
 const sunrise=await p.evaluate(()=>({active:drivers.length,offDuty:offDuty.length,gl:R.getContext().getError()}));
 console.log('At sunrise',sunrise);
 assert.equal(sunrise.active+sunrise.offDuty,result.night+result.resting);
 assert(sunrise.active>(result.night+result.resting)*.91&&!sunrise.gl);
 assert.deepEqual(errors,[]);console.log('Loading, cancel, retry, warm start, cache reuse, lights and parking passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())

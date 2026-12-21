// Exercise the actual Web Audio graph on both loading paths. Headless
// Chromium mutes speakers but the analyser still sees the post-limiter mix.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
const offline=require('node:url').pathToFileURL(require('node:path').resolve('dist/UIU.html')).href;
const requested=[];
const server=http.createServer((req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!/^(index\.html|(?:road|drive|ktm)-[0-9a-f]{16}\.(?:glb|json))$/.test(file))return res.writeHead(404).end();
 requested.push(file);
 const buf=fs.readFileSync('dist/'+file);
 res.writeHead(200,{'Content-Type':file==='index.html'?'text/html; charset=utf-8':'application/octet-stream','Content-Length':buf.length});
 res.end(buf)
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
  for(const buffered of [false,true]){
   const p=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
   p.on('download',d=>errors.push('Unexpected download: '+d.suggestedFilename()));
   p.on('request',r=>{if(/\.bin(?:$|[?#])/i.test(r.url()))errors.push('Unexpected binary request')});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'||m.text().includes('Drive audio unavailable'))errors.push(m.text().slice(0,240))});
   await p.addInitScript(buffered=>{
    localStorage.setItem('uiuSound','100');
    if(buffered)Object.defineProperty(AudioContext.prototype,'audioWorklet',{get:()=>undefined});
    else Object.defineProperty(navigator,'hardwareConcurrency',{value:4})
   },buffered);
   await p.goto((buffered?offline:'http://127.0.0.1:'+server.address().port+'/')+'?ride=bike');
   await p.waitForFunction('statusEl.hidden');
   const enter=async choice=>{
    await p.click('#'+choice);await p.click('#fromNorth');
    await p.waitForFunction('driving&&!waitingForGap&&sound?.ctx.state==="running"');
    await p.waitForTimeout(340)
   };
   const leave=async()=>{
    await p.keyboard.press('Escape');await p.keyboard.press('Escape');
    await p.waitForFunction('!driving');await p.click('#driveToggle')
   };
   await enter('pickBike');
   if(!buffered){
    assert(requested.some(f=>f.startsWith('road-'))&&!requested.some(f=>f.startsWith('drive-')));
    const size=await p.evaluate(()=>{let max=0;model.car.traverse(o=>{if(o.material?.map)max=Math.max(max,o.material.map.image.width)});return max});
    assert(size<=1024&&size>=512);
    // Each distant triangle must use the same transform slot at all
    // three vertices. Verify the reduced draw against the visible fleet.
    const coverage=await p.evaluate(()=>{
     const active=[...drivers,...parking,...districtLife.bikes].filter(v=>v.visible);
     const g=distant.mesh.geometry,ids=g.attributes.serial.array,idx=g.index.array;
     const actual=new Set();
     for(let i=0;i<g.drawRange.count;i+=3){
      const id=ids[idx[i]];
      if(id!==ids[idx[i+1]]||id!==ids[idx[i+2]])throw Error('Mixed vehicle transforms');
      actual.add(id)
     }
     const near=[...movingBatches.values()].reduce((n,{traffic})=>n+traffic.count,0);
     const far=active.filter(v=>v.distant);
     return [near+actual.size,active.length,far.every(v=>actual.has(v.serial)),actual.size]
    });
    assert(coverage[0]===coverage[1]&&coverage[2]&&coverage[3]>0,JSON.stringify(coverage))
   }
   const stats=await p.evaluate(async()=>{
    const meter=window.rideMeter=sound.ctx.createAnalyser();meter.fftSize=2048;
    sound.limiter.connect(meter);
    const buf=new Float32Array(meter.fftSize);
    window.level=()=>{
     meter.getFloatTimeDomainData(buf);
     let power=0;for(const s of buf)power+=s*s;
     return Math.sqrt(power/buf.length)
    };
    const start=performance.now();let peak=0,min=1,gear=0;
    keys.add('KeyW');
    while(performance.now()-start<3950){
     await new Promise(requestAnimationFrame);
     const rms=level();if(performance.now()-start>550)min=Math.min(min,rms);
     for(const s of buf)peak=Math.max(peak,Math.abs(s));
     gear=Math.max(gear,player.c.gear)
    }
    keys.clear();
    return {type:sound.bikeNode.constructor.name,volume:driveVolume,gain:sound.master.gain.value,peak,min,gear,gl:R.getContext().getError()}
   });
   console.log('KTM',stats);
   assert.equal(stats.type,buffered?'ScriptProcessorNode':'AudioWorkletNode');
   assert.equal(stats.volume,1);assert(Math.abs(stats.gain-.119)<.0001);
   assert(stats.min>.003&&stats.peak>.025&&stats.peak<.35&&stats.gear>=2&&!stats.gl);
   await p.keyboard.press('v');await p.keyboard.press('b');await p.waitForTimeout(170);
   assert(await p.evaluate(()=>riderView&&level()>.002));
   await p.keyboard.press('m');await p.waitForTimeout(270);
   assert(await p.evaluate(()=>muted&&level()<.0001));
   await p.keyboard.press('m');await p.waitForTimeout(280);
   assert(await p.evaluate(()=>!muted&&level()>.002));
   await p.keyboard.press('p');await p.waitForTimeout(260);
   assert(await p.evaluate(()=>drivePaused&&level()<.0001));
   await p.evaluate(()=>{const slider=$('motorVolume');slider.value=42;slider.dispatchEvent(new Event('input'))});
   await p.click('#continueDrive');await p.waitForTimeout(300);
   assert(await p.evaluate(()=>level()>.001&&Math.abs(sound.master.gain.value-.119*.42)<.0001&&localStorage.getItem('uiuSound')==='42'));
   if(!buffered){
    await leave();await enter('pickCar');
    assert(await p.evaluate(()=>!sound.bike&&sound.layers.length===13&&level()>.0001));
    await leave();await enter('pickBike');await p.waitForTimeout(800);
    assert(await p.evaluate(()=>sound.bike&&model.bike&&level()>.001));
    assert.equal(requested.filter(f=>f.startsWith('road-')).length,1)
   }
   assert.deepEqual(errors,[]);await p.close()
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>server.close())

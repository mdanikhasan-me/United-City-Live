// Exercise the actual GPU texture upload. WebGL can link a cloud shader
// successfully but reject a 3D texture, leaving a completely empty sky.
const assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const url=process.env.UIU_URL||require('node:url').pathToFileURL(require('node:path').resolve('dist/UIU.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
  for(const fallback of [false,true]){
   const p=await browser.newPage({viewport:{width:1216,height:684},reducedMotion:'reduce'}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'||/INVALID_(VALUE|OPERATION|ENUM)/.test(m.text()))errors.push(m.text().slice(0,240))});
   if(fallback)await p.addInitScript(()=>{
    Object.defineProperty(navigator,'hardwareConcurrency',{value:4});
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(name,...args){return name==='webgl2'?null:get.call(this,name,...args)}
   });
   await p.goto(url+'?view=madani-avenue&lively=1');
   await p.waitForFunction('statusEl.hidden&&!tween&&live');
   await p.keyboard.press('h');
   await p.keyboard.press('l');
   await p.waitForFunction('!dirty&&!live&&cleanView');
   const clock=await p.evaluate(()=>skyU.clock.value);
   await p.waitForTimeout(200);
   assert.equal(await p.evaluate(()=>skyU.clock.value),clock);
   const stats=await p.evaluate(()=>{
    const gl=R.getContext(),w=gl.drawingBufferWidth,h=Math.floor(gl.drawingBufferHeight*.39);
    const read=()=>{
     R.render(root,cam);
     const rgb=new Uint8Array(w*h*4);
     gl.readPixels(0,gl.drawingBufferHeight-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgb);
     return rgb
    };
    const mesh=cumulus.mesh;
    mesh.visible=false;const blue=read();
    mesh.visible=true;const still=read(),match=read();
    cumulus.update(weatherTime+18);skyU.clock.value=weatherTime+18;
    const later=read();
    cumulus.update(weatherTime);skyU.clock.value=weatherTime;
    let clouds=0,drift=0,unstable=0;
    for(let j=0;j<blue.length;j+=4){
     if(still[j]>blue[j]+35)clouds++;
     if(Math.abs(still[j]-later[j])>11)drift++;
     if(Math.abs(still[j]-match[j])>2)unstable++
    }
    return {webgl2:R.capabilities.isWebGL2,clouds:clouds/(w*h),drift:drift/(w*h),unstable,gl:gl.getError()}
   });
   console.log('Cloud coverage and motion',stats);
   assert.equal(stats.webgl2,!fallback);
   assert(stats.clouds>.075&&stats.clouds<.88&&stats.drift>.005&&stats.drift<.57);
   assert.equal(stats.unstable,0);assert.equal(stats.gl,0);
   await p.keyboard.press('Escape');await p.keyboard.press('l');
   await p.waitForFunction(t=>!cleanView&&live&&skyU.clock.value>t,clock);
   assert.deepEqual(errors,[]);
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

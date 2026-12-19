const {chromium}=require('playwright-core');
const [mode='site',task='perf',...list]=process.argv.slice(2);
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-renderer-backgrounding']});
try{
const page=await browser.newPage({viewport:mode==='low'?{width:1366,height:768}:{width:1920,height:1080},reducedMotion:task==='perf'?'no-preference':'reduce'});
page.on('pageerror',e=>console.log('ERROR',e.message.slice(0,200)));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,300))});
if(mode==='low')await page.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{value:2});Object.defineProperty(navigator,'deviceMemory',{value:4})});
const start=Date.now();
await page.goto(process.env.UIU_URL||require('url').pathToFileURL(require('path').resolve('dist/UIU.html')).href);
await page.waitForFunction('document.getElementById("status").hidden');
console.log('loaded',Date.now()-start,await page.evaluate(()=>{let gl=R.getContext();return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),R.info.memory,Math.round(performance.memory.usedJSHeapSize/1e6),allDraws.length,allDraws.reduce((n,b)=>n+(b.raw?.length/16||0),0)]}));
if(mode==='low'){const cdp=await page.context().newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})}
await page.waitForTimeout(700);
await page.evaluate(()=>{window.sampler=[];let prev;window.inFlight=false;let r=R.render;R.render=function(scene,...args){const t=performance.now();const v=r.call(this,scene,...args);if(scene===root){if(prev&&inFlight)sampler.push([t-prev,performance.now()-t,R.info.render.triangles]);inFlight=!!tween||pointers.size>0;prev=t}return v}});
for(let key of (list.length?list:['Map','Main gate','Campus','UIU','Entrance','Karting','Courtside','Waterfront'])){
 await page.evaluate(()=>{sampler.length=0});
 await page.locator('[data-view="'+key+'"]').click();
 await page.waitForFunction('!tween');await page.waitForTimeout(50);
 console.log(key,'flight + drag',await page.evaluate(async()=>{
 const stats=a=>{const ts=a.map(e=>e[0]).sort((a,b)=>a-b);return [a.length,Math.round(1000*ts.length/ts.reduce((s,t)=>s+t,0)),+ts[Math.floor(ts.length*.95)]?.toFixed(1),+Math.max(...ts).toFixed(1),Math.round(Math.max(...a.map(e=>e[2]))/1e3)]};
 let flight=stats(sampler);sampler.length=0;
 const pt=(type,x,y)=>canvas.dispatchEvent(new PointerEvent(type,{pointerId:44,pointerType:'mouse',clientX:x,clientY:y,button:0,buttons:1,bubbles:true}));
 pt('pointerdown',988,506);let then=performance.now();await new Promise(done=>{function move(){
 const t=performance.now()-then;
 if(t>2100){done();return}
 pt('pointermove',988+Math.sin(t*.004)*144,506+Math.sin(t*.003)*28);requestAnimationFrame(move)
 }requestAnimationFrame(move)});pt('pointerup',988,506);
 return [flight,stats(sampler)]
 }))
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

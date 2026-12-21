// Run with the packaged 1290 sample bank. Simulate missed control updates,
// acceleration, lifting off, shifting and pausing at common hardware rates.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const bank=JSON.parse(fs.readFileSync('assets/duke.json','utf8'));
const make=vm.runInThisContext('(DUKE_SAMPLES)=>{'+fs.readFileSync('src/twin.js','utf8')+'\nreturn makeTwin}')(bank);
assert.equal(bank.length,12);
assert(bank[0].starter&&bank[2].rpm.at(-1)>9800&&bank[3].rpm[0]>bank[3].rpm.at(-1));
const clips=bank.map(c=>{
 assert(c.rpm.length>=10);
 const b=Buffer.from(c.data,'base64');
 assert.equal(b.byteLength,c.rpm.length*768*2);
 return {rpm:c.rpm,data:Float32Array.from(new Int16Array(b.buffer,b.byteOffset,b.length/2),v=>v/32768)}
});
for(const hz of [44100,48000,96000]){
 const run=make(hz,clips),out=new Float32Array(128);
 // Hold each band beyond the grain length with no control updates.
 for(const rpm of [1370,2100,3000,3650,4950,5800,6700,7700,8800,9850]){
  const state=[rpm,rpm>1400?.82:0,0,3,0];
  for(let i=0;i<hz*.65;i+=out.length){
   run(out,state);
   if(i>hz*.12)assert(out.some(x=>Math.abs(x)>.005)&&out.every(Number.isFinite),'Lost sustained note at '+rpm)
  }
 }
 let abs=0,energy=0,n=0,min=1,max=0,prior=0,maxStep=0;
 for(let offset=0;offset<hz*32;offset+=out.length){
  const t=offset/hz;
  let pos=t%16;
  const gear=Math.min(6,Math.floor(pos/2)+1);
  const throttle=pos>=1&&pos<12;
  const rpm=pos<1?1370:pos>=12?Math.max(1370,9710-2590*(pos-12)):gear===1?1370+7500*(pos-1):4900+2440*(pos%2);
  run(out,[rpm,+throttle,pos%2<.09,gear,t>16]);
  for(const x of out){
   assert(Number.isFinite(x));abs=Math.max(abs,Math.abs(x));energy+=x*x;
   maxStep=Math.max(maxStep,Math.abs(x-prior));prior=x;
   if(++n===Math.round(hz*.025)){
    const rms=Math.sqrt(energy/n);
    if(t>.05){min=Math.min(min,rms);max=Math.max(max,rms)}
    n=energy=0
   }
  }
 }
 for(let i=0;i<hz*.02;i+=128)run(out,[0,0,0,0,0]);
 assert(out.every(x=>!x));
 // The 33 ms start fade also runs on resume.
 for(let i=0;i<hz*.06;i+=128)run(out,[1470,0,0,1,1]);
 assert(out.some(x=>Math.abs(x)>.01));
 assert(min>.01,'Engine dropped out');assert(abs<.88,'Unexpected level before limiter');
 console.log({hz,seconds:32,min,max,abs,maxStep})
}

// Dramatic Cat's onboard and exterior recordings. Each row in the
// bank covers a full 720-degree cycle of the 1290's V-twin. Control
// updates change crank speed, never the audio clock.
const dukeSamples=DUKE_SAMPLES;
function makeTwin(rate,clips){
 const cycle=768,dt=1/rate,step=cycle/(rate*120);
 const slew=1-Math.exp(-dt*75),open=1-Math.exp(-dt*39),blend=1-Math.exp(-dt*64);

 let rpm=1370,load=0,gain=0,low=0,seed=491,shift=0,gear=0;
 let ready=false,seat=0,stable=0,previous=0,volume=0;
 let a,b,at,bt,phase,span,correction;
 // Search one engine cycle at each handover. Match the outgoing pressure
 // wave across the middle of the overlap, where cancellation is audible.
 // This runs roughly 6-20 times per second and allocates no audio buffers.
 function match(){
  const center=span*.5-384;
  let best=-2,offset=0;
  for(let p=0;p<cycle;p+=24){
   let xy=0,energy=0;
   for(let j=center;j<center+cycle;j+=12){
    const x=a[at+j],y=b[bt+j+p];
    xy+=x*y;energy+=x*x+y*y
   }
   const score=2*xy/(energy+.000001);
   if(score>best){best=score;offset=p}
  }
  bt+=offset;
  correction=2*(1-Math.max(0,Math.min(1,best)))
 }
 function choose(first){
  // Ride the exterior take off the line. Further up the range use the
  // onboard run, the separate overrun, or a sustained throttle recording.
  let k=rpm<1640?0:load<.18&&rpm>2400?3:rpm<4100?1:2;
  if(stable>.29&&rpm>=1750&&load>=.18){
   let best=Infinity;
   for(let i=4;i<clips.length;i++){
    const difference=Math.abs(clips[i].rpm[0]-rpm);
    if(difference<best){best=difference;k=i}
   }
  }
  const c=clips[k],r=c.rpm,n=r.length;
  let j=0;
  if(k>0&&k<4){
   let hi=n-1;
   while(j<hi){
    const m=(j+hi)>>1;
    if(k===3?r[m]>rpm:r[m]<rpm)j=m+1;else hi=m
   }
  }
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const rnd=seed/4294967296;
  // Keep four cycles available after the current overlap, plus a cycle
  // for phase matching and one interpolation sample.
  const length=rpm>5800?4:rpm>3400?3:2;
  span=length*cycle;
  const last=n-length-6;
  const candidate=k>0&&k<4?Math.floor(j-length+rnd*3-1.5):Math.floor(rnd*(last+1));
  b=c.data;bt=cycle*Math.min(last,Math.max(0,candidate));
  if(first){a=b;at=bt;correction=0}
  else match()
 }
 return function render(out,s){
  const rev=s[0],pedal=s[1],nextGear=s[3],cockpit=s[4];
  if(!rev&&!ready){out.fill(0);return}
  if(!ready){
   rpm=previous=rev;seat=cockpit;load=pedal;phase=0;choose(true);ready=true
  }
  if(gear>0&&nextGear>0&&gear!==nextGear)shift=nextGear>gear?.092:-.078;
  gear=nextGear;
  if(Math.abs(previous-rev)>60||s[2]){stable=0;previous=rev}
  else stable+=dt*out.length;
  for(let i=0;i<out.length;i++){
   if(!rev){
    volume=Math.max(0,volume-75*dt);
    if(!volume){
     ready=false;shift=gain=low=load=gear=stable=0;
     out.fill(0,i);return
    }
   }else volume=Math.min(1,volume+30*dt);
   if(rev)rpm+=(rev-rpm)*slew;
   load+=(pedal-load)*open;
   seat+=(cockpit-seat)*blend;
   if(phase>=span){
    phase-=span;a=b;at=bt+span;choose(false)
   }
   const j=phase|0,frac=phase-j;
   const va=a[at+j]+(a[at+j+1]-a[at+j])*frac;
   const vb=b[bt+j]+(b[bt+j+1]-b[bt+j])*frac;
   const u=phase/span,f=u*u*(3-2*u);
   const raw=(va+(vb-va)*f)/Math.sqrt(1-correction*f*(1-f));
   phase+=step*rpm;

   // Unload the exhaust for an upshift, blip on a downshift. Keep the
   // pressure wave continuous, including when a control update is late.
   const speed=Math.min(1,rpm/8900);
   const change=Math.min(1,Math.abs(shift)*14);
   const level=(.54+.37*load+.12*speed)*(1+(shift>0?-.24:.13)*change)*(1-.08*seat);
   gain+=(level-gain)*blend;
   shift-=Math.sign(shift)*Math.min(dt,Math.abs(shift));
   low+=(raw-low)*Math.min(.86,48000/rate*(.105+.17*load+.048*speed));
   const edge=.24+.4*load+.14*seat-.12*change;
   const pressure=low+(raw-low)*edge;
   out[i]=pressure*gain*.64*volume
  }
 }
}

function decodeTwin(bank){
 function pcm(s){
  const src=new Int16Array(unpack64(s).buffer),data=new Float32Array(src.length);
  for(let j=0;j<src.length;j++)data[j]=src[j]/32768;
  return data
 }
 return bank.map(({rpm,data})=>({rpm,data:pcm(data)}))
}
async function motorcycleAudio(bank,samples){
 const ctx=bank.ctx,clips=decodeTwin(samples);
 const state=[0,0,0,0,0];
 const starter=unpack64(samples[0].starter);
 const wave=new Int16Array(starter.buffer,starter.byteOffset,starter.byteLength/2);
 bank.starter=ctx.createBuffer(1,wave.length,24000);
 const samplesOut=bank.starter.getChannelData(0);
 for(let i=0;i<wave.length;i++)samplesOut[i]=wave[i]/32768;
 let node;
 if(ctx.audioWorklet){
  const source=makeTwin.toString()+`
   class Twin extends AudioWorkletProcessor {
    constructor(o){super();this.s=[0,0,0,0,0];this.run=makeTwin(sampleRate,o.processorOptions.clips);
     this.port.onmessage=e=>this.s=e.data}
    process(inputs,outputs){this.run(outputs[0][0],this.s);return true}
   }
   registerProcessor('duke-twin',Twin);`;
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
  try{
   await ctx.audioWorklet.addModule(url);
   node=new AudioWorkletNode(ctx,'duke-twin',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{clips}});
  }catch(e){console.warn('Using buffered engine audio',e)}
  finally{URL.revokeObjectURL(url)}
 }
 if(!node){
  const run=makeTwin(ctx.sampleRate,clips);
  node=ctx.createScriptProcessor(1024,0,1);
  node.onaudioprocess=e=>run(e.outputBuffer.getChannelData(0),state)
 }
 const trim=ctx.createGain();trim.gain.value=0;
 node.connect(trim).connect(bank.filter);
 bank.startBike=(t,ignition)=>{
  trim.gain.cancelScheduledValues(t);
  trim.gain.setValueAtTime(0,t);
  trim.gain.linearRampToValueAtTime(1,t+(ignition?.68:.04))
 };
 bank.bikeNode=node;
 bank.bikeMix=(c,cockpit)=>{
  const rpm=c?c.rpm:0,throttle=c?c.throttle:0,cut=c&&c.shift>.023?1:0,gear=c?c.gear:0;
  if(!rpm&&!state[0]||gear===state[3]&&cut===state[2]&&Number(!!cockpit)===state[4]&&
     Math.abs(state[0]-rpm)<.5&&Math.abs(state[1]-throttle)<.001)return;
  state[0]=rpm;state[1]=throttle;state[2]=cut;state[3]=gear;state[4]=+!!cockpit;
  node.port?.postMessage(state)
 }
}

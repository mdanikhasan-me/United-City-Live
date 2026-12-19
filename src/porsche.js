// Lionsharp Studios, 1975 Porsche 911 (930) Turbo. See credits in the viewer.
let carAsset=CAR_ASSET;
const drivePack=DRIVE_PACK;
async function loadDrivePack(signal){
 if(carAsset)return;
 // Revalidate on a retry, even when a proxy or browser cached an error page.
 const response=await fetch(drivePack.path,{signal,cache:drivePack.retry?'reload':'force-cache'});
 if(!response.ok)throw Error('Drive download failed ('+response.status+')');
 const bytes=new Uint8Array(drivePack.size),reader=response.body.getReader();
 let count=0;
 for(;;){
  const {done,value}=await reader.read();
  if(done)break;
  bytes.set(value,count);count+=value.length;
  reportLoad('Loading car and audio',count/bytes.length)
 }
 if(count!==bytes.length)throw Error('Incomplete Drive download');
 const pack=JSON.parse(new TextDecoder().decode(bytes));
 if(!pack.mesh||!pack.maps||!pack.sounds)throw Error('Incomplete Drive data');
 carAsset=pack
}
const unpack64=s=>Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function buildPorsche(){
 const source=new Blob([unpack64(carAsset.mesh)]).stream().pipeThrough(new DecompressionStream('gzip'));
 const mesh=new Int16Array(await new Response(source).arrayBuffer());
 const car=new THREE.Group(),body=new THREE.Group(),wheels={},textures={};
 car.add(body);
 const ready=[];
 for(const [key,b64]of Object.entries(carAsset.maps)){
  const im=new Image(),t=new THREE.Texture(im);
  im.src='data:image/webp;base64,'+b64;t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());
  ready.push(im.decode().then(()=>{
   if(key==='plate'){
    const plate=document.createElement('canvas');plate.width=1024;plate.height=256;
    const g=plate.getContext('2d');g.scale(2,2);g.drawImage(im,0,0,512,128);
    g.fillStyle='#fffef9';g.fillRect(65,12,438,104);
    g.font='900 119px Arial';g.fillStyle='#080a0a';g.textAlign='center';g.textBaseline='middle';
    const label='SAWLPER';
    for(let i=0;i<label.length;i++)g.fillText(label[i],94.5+63*i,68,54);
    t.image=plate
   }
   t.needsUpdate=true
  }));textures[key]=t
 }
 const material=(color,roughness,metalness,map,reflect=.32)=>SM({color,roughness,metalness,map:map||null,envMap:env,envMapIntensity:reflect});
 const m={
  paint:material(0xffffff,.195,.39,textures.paint,.49),glass:material(0x101e25,.14,.62,null,.19),
  plastics:material(0xe8e8e8,.58,.08,textures.plastics,.09),vent:material(0x1c1c1c,.53,.05,null,.08),
  chromes:material(0xc8c4bc,.19,.82,null,.86),black:material(0x101114,.87,0,null,.02),
  rim:material(0xffffff,.24,.51,textures.rim,.75),tire:material(0xd6d4d1,.86,0,textures.tire,.04),
  rear:material(0xffffff,.28,.08,textures.lights,.16),head:material(0xffffff,.23,.19,textures.lights,.35),
  stickers:material(0xffffff,.56,0,textures.stickers,.11),plate:material(0xffffff,.49,.1,textures.plate)
 };
 m.stickers.alphaTest=.43;m.stickers.polygonOffset=true;m.stickers.polygonOffsetFactor=-1;
 m.rear.emissiveMap=m.head.emissiveMap=textures.lights;
 m.rear.emissive.set(0xff1a0b);m.head.emissive.set(0xffefd4);
 m.plate.emissiveMap=textures.plate;m.plate.emissive.set(0xfff1d9);
 m.paint.emissiveMap=textures.paint;m.paint.emissive.set(0xabbad2);
 let ptr=0;
 for(const [part,n,count] of carAsset.groups){
  const id=part.split('_')[0],type=part.split('_').at(-1),g=new THREE.BufferGeometry();
  const p=new Float32Array(n*3),normal=new Float32Array(n*3),uv=new Float32Array(n*2);
  for(let i=0;i<n;i++){
   for(let j=0;j<3;j++)p[3*i+j]=mesh[ptr++]/12000;
   for(let j=0;j<3;j++)normal[3*i+j]=mesh[ptr++]/32000;
   uv[2*i]=mesh[ptr++]/8192;uv[2*i+1]=mesh[ptr++]/8192
  }
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(normal,3));
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(new Uint16Array(mesh.buffer,ptr*2,count),1));ptr+=count;
  const o=new THREE.Mesh(g,m[type]);o.name='930 '+part;o.receiveShadow=true;
  if(id==='body')body.add(o);
  else{
   if(!wheels[id]){
    const steer=new THREE.Group(),spin=new THREE.Group(),front=id.startsWith('front');
    steer.position.set((id.endsWith('L')?-1:1)*(front?.728:.832),.315,front?1.216:-1.062);
    wheels[id]={steer,spin,front};steer.add(spin);car.add(steer)
   }
   const w=wheels[id];o.position.copy(w.steer.position).negate();w.spin.add(o)
  }
 }
 if(ptr!==mesh.length)throw Error('Incomplete Porsche geometry');
 const shadow=new THREE.Mesh(roadPlane,contactInk.clone());
 shadow.scale.set(2.81,1,5.34);shadow.position.y=.035;shadow.material.opacity=.71;car.add(shadow);
 await Promise.all(ready);root.add(car);
 return {car,body,wheels,m}
}

// Crossfade real samples, smoothing automation to avoid zipper noise at low frame rates.
let sound=null,muted=false,driveVolume=.35;
try{
 const value=localStorage.getItem('uiuSound');
 if(value!==null&&Number(value)>=0&&Number(value)<=100)driveVolume=Number(value)/100
}catch{}
$('motorVolume').value=Math.round(driveVolume*100);
$('volumePercent').textContent=$('motorVolume').value+'%';
$('motorVolume').oninput=()=>{
 driveVolume=Number($('motorVolume').value)/100;$('volumePercent').textContent=$('motorVolume').value+'%';
 try{localStorage.setItem('uiuSound',$('motorVolume').value)}catch{}
};
function jamSource(near,c,t){
 let count=0,candidate=null;
 for(const v of near){
  if(v.speed>2.8||Math.hypot(c.x-v.x,c.y-v.y)>18)continue;
  count++;
  if((v.lastHorn??-20)+11<t&&(!candidate||v.waiting>candidate.waiting))candidate=v
 }
 return count>=3?candidate:null
}
async function engineAudio(){
 if(sound){sound.start=undefined;sound.ctx.resume();return}
 const ctx=driveAudio,master=ctx.createGain(),filter=ctx.createBiquadFilter();
 const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=32;
 filter.type='lowpass';filter.frequency.value=6400;
 const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-9;limiter.ratio.value=5;
 master.gain.value=0;
 filter.connect(hp).connect(master).connect(limiter).connect(ctx.destination);
 const bank=sound={ctx,master,filter,layers:[],nextHit:0};
 const buffers=await Promise.all(carAsset.sounds.map(s=>ctx.decodeAudioData(unpack64(s).buffer)));
 bank.horns=buffers.splice(17,4);bank.dump=buffers.pop();const spool=buffers.pop();
 bank.nextHorn=0;bank.nextTurbo=0;bank.hornCount=0;bank.dumpCount=0;
 bank.shift=buffers.pop();bank.ignition=buffers.pop();
 bank.crash=buffers.splice(9,1)[0];buffers.push(spool);
 for(const buf of buffers){
  const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buf;src.loop=true;
  // Join the tail and head of each recording using a short equal-power crossfade.
  const n=Math.floor(buf.sampleRate*(bank.layers.length<6?.024:.085)),a=buf.getChannelData(0);
  for(let j=0;j<n;j++){
   const t=j/n*Math.PI*.5;a[a.length-n+j]=a[a.length-n+j]*Math.cos(t)+a[j]*Math.sin(t)
  }
  src.loopStart=n/buf.sampleRate;src.loopEnd=buf.duration;
  gain.gain.value=0;src.connect(gain).connect(filter);src.start();bank.layers.push({src,gain})
 }
}
function mixEngine(c){
 if(!sound)return;
 const {ctx,master,filter,layers,crash}=sound,t=ctx.currentTime;
 const on=driving&&!muted&&!document.hidden&&!drivePaused&&!waitingForGap;
 const target=on?driveVolume*.88:0;
 if(sound.target!==target){master.gain.setTargetAtTime(target,t,.018);sound.target=target}
 if(!on||!crash||t<sound.nextMix)return;
 sound.nextMix=t+.013;
 function play(buf,level,pitch=1,pan=0){
  const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buf;
  src.playbackRate.value=pitch;gain.gain.value=level;src.connect(gain);
  if(pan){const stereo=ctx.createStereoPanner();stereo.pan.value=pan;gain.connect(stereo).connect(master)}
  else gain.connect(master);
  src.start()
 }
 if(sound.start===undefined){sound.start=t;play(sound.ignition,.52);sound.gear=c.gear}
 if(sound.gear!==c.gear){
  play(sound.shift,.26,c.gear>sound.gear?1.03:.86);sound.gear=c.gear
 }
 const load=c.throttle*(c.shift?.13:1),rpm=c.rpm,speed=Math.abs(c.v);
 // Release pressure on shifts and abrupt lift-off. Do not retrigger until the turbo has rebuilt boost.
 if(c.boost>.42&&load>.78&&t>sound.nextTurbo)sound.charged=true;
 if(sound.charged&&load<.55&&t>sound.nextTurbo){
  play(sound.dump,.165+.125*c.boost,1.01+.12*c.boost);
  sound.nextTurbo=t+1.48;sound.charged=false;sound.dumpCount++
 }
 if(t>sound.nextHorn){
  const v=jamSource(player.near,c,t);
  if(v){
   const i=v.type===7?1:v.type===5?2:v.type===6?3:0;
   const x=v.x-c.x,y=v.y-c.y,distance=Math.hypot(x,y);
   const pan=THREE.MathUtils.clamp((x*Math.cos(c.angle)+y*Math.sin(c.angle))/12,-.84,.84);
   play(sound.horns[i],.34/(1+distance*.095),.95+v.id%9*.014,pan);
   v.lastHorn=t;sound.hornCount++;sound.nextHorn=t+2.1+v.id%5*.48
  }else sound.nextHorn=t+.45
 }
 const band=Math.max(0,Math.min(5,Math.log(rpm/920)*2.71));
 const fade=THREE.MathUtils.smoothstep(t-sound.start,.45,1.43);
 const idle=1-THREE.MathUtils.smoothstep(rpm,1100,2300);
 const high=THREE.MathUtils.smoothstep(rpm,3250,4800);
 filter.frequency.setTargetAtTime(4300+6100*load+speed*42,t,.065);
 for(let i=0;i<layers.length;i++){
  let level,rate;
  if(i<6){
   level=Math.cos(Math.min(1,Math.abs(i-band))*Math.PI*.5)*(.083+.154*load+c.boost*.03+rpm*.000007);
   rate=Math.max(.7,Math.min(2.66,43*Math.pow(rpm/900,.76)/[43,60,64.5,70,73,76][i]))
  }else if(i===6){level=Math.min(.066+c.dirt*.37,speed*(.003+c.dirt*.018));rate=.75+speed*.016}
  else if(i===7){level=Math.min(.15,speed*.0033);rate=.8+speed*.009}
  else if(i===8){level=c.slip*.18*(1-c.dirt);rate=.91+.16*c.slip}
  else if(i===12){level=c.boost*(.10+.18*load);rate=.68+.48*c.boost+.46*rpm/6100}
  else if(i===9){level=.34*idle+.041;rate=Math.min(1.65,.98+(rpm-900)*.00021)}
  else{
   const weight=i===10?Math.cos(high*Math.PI*.5):Math.sin(high*Math.PI*.5);
   level=weight*(1-idle)*(.145+.24*load+.08*c.boost);
   rate=Math.max(.65,rpm/(i===10?2850:3230))
  }
  const l=layers[i];l.gain.gain.setTargetAtTime(level*(i<6||i>8?Math.max(fade,load*.6):1),t,.038);
  l.src.playbackRate.setTargetAtTime(rate,t,.026)
 }
 if(c.hit>3.2&&t>sound.nextHit){
  play(crash,Math.min(.36,(c.hit-2)*.026),.81+Math.min(.28,c.hit*.018));sound.nextHit=t+.68
 }
}

// Lionsharp Studios, 1975 Porsche 911 (930) Turbo. See credits in the viewer.
let carAsset=CAR_ASSET;
const drivePack=DRIVE_PACK,roadPack=ROAD_PACK;
let roadAsset=dukeSamples?{sounds:carAsset.sounds,twin:dukeSamples}:null;
async function loadDrivePack(signal,bike){
 if(bike?roadAsset:carAsset)return;
 const spec=bike?roadPack:drivePack;
 // Revalidate on a retry, even when a proxy or browser cached an error page.
 const response=await fetch(spec.path,{signal,cache:spec.retry?'reload':'force-cache'});
 if(!response.ok)throw Error('Drive download failed ('+response.status+')');
 const bytes=new Uint8Array(spec.size),reader=response.body.getReader();
 let count=0;
 for(;;){
  const {done,value}=await reader.read();
  if(done)break;
  bytes.set(value,count);count+=value.length;
  reportLoad(selectedRide==='bike'?'Loading road audio':'Loading car and audio',count/bytes.length)
 }
 if(count!==bytes.length)throw Error('Incomplete Drive download');
 const pack=JSON.parse(new TextDecoder().decode(bytes));
 if(bike){
  if(!pack.sounds||!pack.twin?.[0].starter||pack.twin.length!==12)throw Error('Incomplete KTM audio');
  roadAsset=pack;
  return
 }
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
   t.needsUpdate=true;R.initTexture?.(t)
  }));textures[key]=t
 }
 const material=(color,roughness,metalness,map,reflect=.32)=>SM({color,roughness,metalness,map:map||null,envMap:env,envMapIntensity:reflect});
 const m={
  paint:material(0xffffff,.28,.32,textures.paint,.38),glass:material(0x162832,.23,.51,null,.168),
  plastics:material(0xe8e8e8,.58,.08,textures.plastics,.09),vent:material(0x1c1c1c,.53,.05,null,.08),
  chromes:material(0xc8c4bc,.19,.82,null,.86),black:material(0x101114,.87,0,null,.02),
  rim:material(0xffffff,.24,.51,textures.rim,.75),tire:material(0xd6d4d1,.86,0,textures.tire,.04),
  rear:material(0xffffff,.28,.08,textures.lights,.16),head:material(0xffffff,.23,.19,textures.lights,.35),
  stickers:material(0xffffff,.56,0,textures.stickers,.11),plate:material(0xffffff,.49,.1,textures.plate)
 };
 m.stickers.alphaTest=.43;m.stickers.polygonOffset=true;m.stickers.polygonOffsetFactor=-1;
 // Use the local lens coordinates on the original car. The source atlas
 // contains lettering, reflectors and bumper inserts in the same draw.
 const lamps=new THREE.Vector4();
 for(const lens of [m.rear,m.head]){
  lens.defines={...lens.defines,PLAYER_REAR:lens===m.rear?1:0};
  lens.onBeforeCompile=shader=>{
   shader.uniforms.lamps={value:lamps};
   shader.vertexShader='varying vec3 lensPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n lensPoint=position;');
   shader.fragmentShader='varying vec3 lensPoint; uniform vec4 lamps;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    float x=abs(lensPoint.x),y=lensPoint.y;
    float flash=max(step(1.5,lamps.z),step(.5,sign(lensPoint.x)*lamps.z));
    float ribs=.86+.14*sin(362.*x);
    float night=lamps.x;
    #if PLAYER_REAR == 1
     float activeLens=step(.437,y)*smoothstep(.437,.461,x);
     float amber=smoothstep(.605,.618,x);
     float clear=smoothstep(.558,.569,x)*(1.-amber);
     // The 930's original emissive atlas lights the full red bar, including
     // the centre section. Only the clear and amber overlays are masked.
     #include <emissivemap_fragment>
     float edge=1.-smoothstep(.031,.065,abs(y-.523));
     vec3 lamp=vec3(.96,.91,.79)*clear*lamps.w*.97;
     lamp+=vec3(1.,.365,.025)*amber*flash*(.42+.69*edge);
     totalEmissiveRadiance+=lamp*activeLens*ribs;
    #else
     float bowl=step(.487,y)*step(1.58,lensPoint.z);
     float r=length(vec2(x-.631,y-.636));
     float filament=1.-smoothstep(.015,.14,r);
     float lens=dot(diffuseColor.rgb,vec3(.28,.49,.23));
     float indicator=step(.339,y)*(1.-bowl);
     totalEmissiveRadiance=vec3(1.,.926,.785)*bowl*(.11+.064*filament+night*(.26+.24*lens+.58*filament));
     totalEmissiveRadiance+=vec3(1.,.362,.027)*indicator*ribs*(.042*night+.91*flash);
    #endif
   `)
  }
 }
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
 shadow.material.onBeforeCompile=vehicleShade;
 shadow.scale.set(2.81,1,5.34);shadow.position.y=.035;shadow.material.opacity=.71;car.add(shadow);
 await Promise.all(ready);car.visible=false;root.add(car);
 return {car,body,wheels,m,lamps}
}

// Crossfade real samples, smoothing automation to avoid zipper noise at low frame rates.
// Every channel, including horns and collisions, passes this gain.
const maxDriveGain=.119;
let sound=null,muted=false,driveVolume=.65;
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
// Reuse the decoded recordings. A fixed four-voice bank follows nearby
// vehicles. Do not allocate nodes per car, per frame or per pass.
function streetAudio(bank){
 const {ctx,master,buffers,loopStart}=bank;
 const street=ctx.createGain(),echo=ctx.createDelay(.15),reflections=ctx.createGain(),wall=ctx.createBiquadFilter();
 street.gain.value=.68;wall.frequency.value=3150;echo.delayTime.value=.061;reflections.gain.value=.126;
 street.connect(master);street.connect(echo).connect(wall).connect(reflections).connect(master);
 const voices=Array.from({length:4},(_,i)=>{
  const src=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner(),tone=ctx.createBiquadFilter();
  const sample=[10,1,3,6][i];
  src.buffer=buffers[sample];src.loop=true;src.loopStart=loopStart[sample];
  gain.gain.value=0;tone.type='lowpass';tone.Q.value=.46;
  src.connect(tone).connect(gain).connect(pan).connect(street);src.start(0,.195*i);
  return {src,gain,pan,tone}
 });
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const hornTone=ctx.createBiquadFilter();hornTone.type='peaking';hornTone.frequency.value=2680;hornTone.Q.value=1.22;hornTone.gain.value=-3.8;hornTone.connect(street);
 bank.honk=(index,level,pitch,side,range,own=false)=>{
  const now=ctx.currentTime;
  function one(buffer,offset,rate,gain,span){
   const src=ctx.createBufferSource(),amp=ctx.createGain(),pan=ctx.createStereoPanner(),tone=ctx.createBiquadFilter();
   const t=now+offset,duration=Math.min(buffer.duration/rate,span);
   src.buffer=buffer;src.playbackRate.value=rate;pan.pan.value=clamp(side,-1,1);
   amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(gain,t+.008);
   amp.gain.setValueAtTime(gain,t+duration-.047);amp.gain.linearRampToValueAtTime(0,t+duration);
   tone.frequency.value=clamp(10500-range*295,2450,10500);tone.Q.value=.48;
   src.connect(amp).connect(tone).connect(pan).connect(hornTone);
   src.onended=()=>{src.disconnect();amp.disconnect();tone.disconnect();pan.disconnect()};
   src.start(t);src.stop(t+duration)
  }
  if(own){
   // Two physical horn notes. Smooth the attack without blurring short taps.
   one(bank.horns[1],0,.971,level*.65,.46);one(bank.horns[1],.011,.814,level*.54,.448)
  }else{
   one(bank.horns[index],0,pitch,level,index===3?1.55:index===0?.61:.56)
  }
 };
 bank.streetUpdate=(c,t)=>{
  if(t<(bank.nextStreet||0))return;
  bank.nextStreet=t+.043;
  if(bank.streetBike!==!!model.bike){
   bank.streetBike=!!model.bike;
   reflections.gain.setTargetAtTime(model.bike?0:.126,t,.035)
  }
  const best=[null,null,null],sq=[38*38,38*38,38*38];
  for(const v of drivers){
   if(!v.lane||v.type===6)continue;
   const x=v.x-c.x,y=v.y-c.y,d=x*x+y*y;if(d>1444)continue;
   const k=v.type===3||v.type===4?0:v.type===7||v.type===5?2:1;
   if(d<sq[k]){sq[k]=d;best[k]=v}
  }
  const sin=Math.sin(c.angle),cos=Math.cos(c.angle);
  for(let i=0;i<voices.length;i++){
   const voice=voices[i],k=i===3?sq.indexOf(Math.min(...sq)):i,v=best[k];
   if(!v){voice.gain.gain.setTargetAtTime(0,t,.11);continue}
   const d=Math.max(1,Math.sqrt(sq[k])),x=(v.x-c.x)/d,y=(v.y-c.y)/d;
   const radial=(x*(c.v*sin-v.speed*Math.sin(v.angle))+y*(v.speed*Math.cos(v.angle)-c.v*cos));
   const doppler=clamp(343/(343+radial),.81,1.23);
   const pace=Math.min(v.speed,29),power=clamp((pace-(v.streetSpeed??pace))*4,0,1);
   v.streetSpeed=pace;
   const level=(i===3?pace*.0033:[.102,.045,.061][k]*(.59+pace*.027+.38*power))*
     Math.max(0,1-d/38)**2/(1+d*.092);
   const rpm=[.74,.852,1.19][k]+pace*[.045,.052,.076][k]+.19*power+(v.id%9)*.009;
   voice.src.playbackRate.setTargetAtTime(doppler*(i===3?.92+pace*.017:rpm),t,.072);
   voice.pan.pan.setTargetAtTime(clamp((x*cos+y*sin)*.922,-.94,.94),t,.052);
   voice.tone.frequency.setTargetAtTime((i===3?6900:k===0?1500:3700)/(1+d*.042),t,.08);
   voice.gain.gain.setTargetAtTime(level,t,.074)
  }
 };
 bank.streetVoices=voices
}


function jamSource(near,c,t){
 let count=0,candidate=null;
 for(const v of near){
  if(v.speed>2.8||Math.hypot(c.x-v.x,c.y-v.y)>18)continue;
  count++;
  if((v.lastHorn??-20)+11<t&&(!candidate||v.waiting>candidate.waiting))candidate=v
 }
 return count>=3?candidate:null
}
async function engineAudio(bike){
 if(sound){
  sound.start=undefined;sound.ctx.resume();
  await prepareRideAudio(sound,bike);return
 }
 const ctx=driveAudio,master=ctx.createGain(),filter=ctx.createBiquadFilter();
 const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=32;
 filter.type='lowpass';filter.frequency.value=10400;
 const limiter=ctx.createDynamicsCompressor();
 limiter.threshold.value=-10;limiter.knee.value=8;limiter.ratio.value=10;
 limiter.attack.value=.002;limiter.release.value=.118;
 master.gain.value=0;
 filter.connect(hp).connect(master).connect(limiter).connect(ctx.destination);
 const bank={ctx,master,filter,limiter,layers:[],buffers:[],loopStart:[],nextHit:0,nextHorn:0,nextTurbo:0,hornCount:0,dumpCount:0};
 await prepareRideAudio(bank,bike);
 streetAudio(bank);
 sound=bank
}
function porscheExhaust(bank){
 const {ctx,filter}=bank;
 // Drive the two exhaust recordings into a soft knee, then roll off the
 // brittle upper harmonics. Road noise, tyres and voices bypass this stage.
 const drive=ctx.createGain(),saturate=ctx.createWaveShaper(),body=ctx.createBiquadFilter();
 const exhaust=ctx.createBiquadFilter(),trim=ctx.createGain();
 saturate.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh(1.55*(i/512-1)));
 saturate.oversample='2x';
 body.type='peaking';body.frequency.value=134;body.Q.value=.83;body.gain.value=2.4;
 exhaust.type='lowpass';exhaust.Q.value=.45;exhaust.frequency.value=2600;
 drive.gain.value=1;trim.gain.value=.34;
 // Keep the original exhaust transients in parallel with the saturated bass.
 const detail=ctx.createBiquadFilter(),definition=ctx.createGain();
 detail.type='highpass';detail.frequency.value=465;detail.Q.value=.55;definition.gain.value=.42;
 drive.connect(detail).connect(definition).connect(filter);
 drive.connect(saturate).connect(body).connect(exhaust).connect(trim).connect(filter);
 // Six uneven exhaust pulses per two crank turns. A long, deterministic
 // noise bed adds a rasp that follows the crank even during a gear change.
 const pulse=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),wave=pulse.getChannelData(0);
 let noise=381;
 for(let i=0;i<wave.length;i++){
  const beat=120*i/wave.length,j=Math.floor(beat),u=beat-j;
  noise=Math.imul(noise,1664525)+1013904223|0;
  const pressure=[1,.65,.83,.96,.61,.79][j%6];
  wave[i]=pressure*Math.sin(Math.PI*u)*Math.exp(-3*u)*
   (Math.sin(2*Math.PI*u)+.63*Math.sin(4*Math.PI*u)+.7*noise/2147483648)
 }
 const firing=ctx.createBufferSource(),rumble=ctx.createGain();
 firing.buffer=pulse;firing.loop=true;rumble.gain.value=0;
 firing.connect(rumble).connect(drive);firing.start();
 Object.assign(bank,{drive,exhaust,firing,rumble});
}

async function prepareRideAudio(bank,bike){
 const {ctx,layers,buffers}=bank;
 if(bank.bike===bike)return;
 const source=bike?roadAsset:carAsset;
 const road=[1,3,6,7,8,9,10,17,18,19,20];
 const slots=bike?road:source.sounds.map((_,i)=>i);
 await Promise.all(slots.map(async i=>{
  if(buffers[i])return;
  const buf=buffers[i]=await ctx.decodeAudioData(unpack64(source.sounds[i]).buffer);
  if(i===9||i>=13&&i!==15)return;
  // Blend each loop seam once, including sources used only by street traffic.
  const n=Math.min(Math.floor(buf.length/5),Math.floor(buf.sampleRate*(i<6?.042:.089)));
  for(let channel=0;channel<buf.numberOfChannels;channel++){
   const a=buf.getChannelData(channel);
   for(let j=0;j<n;j++){
    const t=j/n*Math.PI*.5;a[a.length-n+j]=a[a.length-n+j]*Math.cos(t)+a[j]*Math.sin(t)
   }
  }
  bank.loopStart[i]=n/buf.sampleRate
 }));
 bank.horns=buffers.slice(17,21);bank.crash=buffers[9];
 if(bike){
  if(!bank.bikeMix)await motorcycleAudio(bank,source.twin);
  if(bank.firing){
   bank.rumble.gain.cancelScheduledValues(ctx.currentTime);
   bank.rumble.gain.value=0;bank.firing.disconnect();
   for(let i=0;i<layers.length;i++)if(i<6||i>8){
    layers[i].gain.gain.cancelScheduledValues(ctx.currentTime);
    layers[i].gain.gain.value=0;layers[i].src.disconnect()
   }
  }
 }else{
  if(!bank.drive)porscheExhaust(bank);
  else{
   bank.firing.connect(bank.rumble);
   for(let i=0;i<layers.length;i++)if(i<6||i>8)layers[i].src.connect(layers[i].gain)
  }
  bank.ignition=buffers[13];bank.shift=buffers[14];bank.dump=buffers[16]
 }
 // The street voices share the same prepared loop points. Only start
 // the three road layers on a bike, even after switching from the car.
 const loopSlots=[0,1,2,3,4,5,6,7,8,10,11,12,15];
 for(let i=0;i<loopSlots.length;i++){
  if(layers[i]||bike&&(i<6||i>8))continue;
  const buf=buffers[loopSlots[i]],src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=buf;src.loop=true;src.loopStart=bank.loopStart[loopSlots[i]];src.loopEnd=buf.duration;
  gain.gain.value=0;src.connect(gain).connect(i===10||i===11?bank.drive:bank.filter);
  src.start();layers[i]={src,gain}
 }
 bank.bike=bike
}
function mixEngine(c){
 if(!sound)return;
 const {ctx,master,filter,layers,crash}=sound,t=ctx.currentTime;
 const on=driving&&!muted&&!document.hidden&&!drivePaused&&!waitingForGap;
 const target=on?driveVolume*maxDriveGain:0;
 if(sound.target!==target){master.gain.setTargetAtTime(target,t,.018);sound.target=target}
 if(!on){sound.bikeMix?.(null);return}
 if(!crash||t<sound.nextMix)return;
 sound.nextMix=t+.013;
 sound.streetUpdate(c,t);
 function play(buf,level,pitch=1,pan=0){
  const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buf;
  src.playbackRate.value=pitch;gain.gain.value=level;src.connect(gain);
  if(pan){const stereo=ctx.createStereoPanner();stereo.pan.value=pan;gain.connect(stereo).connect(master)}
  else gain.connect(master);
  src.start()
 }
 if(sound.start===undefined){
  sound.start=t;sound.gear=c.gear;
  if(model.bike){
   const ignition=Math.abs(c.v)<.5;
   sound.startBike(t,ignition);
   if(ignition)play(sound.starter,.27)
  }else play(sound.ignition,.52)
 }
 if(sound.gear!==c.gear){
  if(!model.bike)play(sound.shift,.17,c.gear>sound.gear?1.03:.86);
  sound.gear=c.gear
 }
 const load=c.throttle*(c.shift?.13:1),rpm=c.rpm,speed=Math.abs(c.v);
 // Release pressure on shifts and abrupt lift-off. Do not retrigger until the turbo has rebuilt boost.
 if(model.bike)sound.charged=false;
 if(c.boost>.42&&load>.78&&t>sound.nextTurbo)sound.charged=true;
 if(sound.charged&&load<.55&&t>sound.nextTurbo){
  play(sound.dump,.115+.09*c.boost,1.01+.12*c.boost);
  sound.nextTurbo=t+1.48;sound.charged=false;sound.dumpCount++
 }
 if(t>sound.nextHorn&&stationaryTime<19){
  const v=jamSource(player.near,c,t);
  if(v){
   const i=v.type===7?1:v.type===5?2:v.type===6?3:v.id%2;
   const x=v.x-c.x,y=v.y-c.y,distance=Math.hypot(x,y);
   const pan=THREE.MathUtils.clamp((x*Math.cos(c.angle)+y*Math.sin(c.angle))/12,-.84,.84);
   const heavy=v.type===3||v.type===4;
   sound.honk(i,.371/(1+distance*.101),(heavy?.688:v.type===7?1.115:.917)+v.id%9*.016,pan,distance);
   v.lastHorn=t;sound.hornCount++;sound.nextHorn=t+3.24+v.id%6*.532
  }else sound.nextHorn=t+.45
 }
 const band=Math.max(0,Math.min(5,Math.log(rpm/920)*2.71));
 const fade=THREE.MathUtils.smoothstep(t-sound.start,.45,1.43);
 const idle=1-THREE.MathUtils.smoothstep(rpm,1100,2300);
 const high=THREE.MathUtils.smoothstep(rpm,3250,4800);
 filter.frequency.setTargetAtTime(Math.min(11800,6500+3600*load+speed*39),t,.065);
 if(model.bike)sound.bikeMix(c,riderView);
 else{
  const pressure=load*(.66+.34*c.boost);
  sound.drive.gain.setTargetAtTime(1.02+.71*pressure,t,.045);
  sound.exhaust.frequency.setTargetAtTime(1660+2380*pressure+.178*rpm,t,.045);
  sound.firing.playbackRate.setTargetAtTime(rpm/1200,t,.023);
  sound.rumble.gain.setTargetAtTime(fade*(.042+.139*pressure+.041*high),t,.032)
 }
 for(let i=model.bike?6:0;i<(model.bike?9:layers.length);i++){
  let level,rate;
  if(i<6){
   level=Math.cos(Math.min(1,Math.abs(i-band))*Math.PI*.5)*(.052+.104*load+c.boost*.015+rpm*.000004);
   rate=Math.max(.7,Math.min(2.66,45*Math.pow(rpm/900,.719)/[43,60,64.5,70,73,76][i]))
  }else if(i===6){level=Math.min(.066+c.dirt*.37,speed*(.003+c.dirt*.018));rate=.75+speed*.016}
  else if(i===7){level=Math.min(.19,speed*(.0029+.000077*speed));rate=.78+speed*.012}
  else if(i===8){level=c.slip*.18*(1-c.dirt)+.109*c.scrub;rate=.91+.16*c.slip-.22*c.scrub}
  else if(i===12){level=c.boost*(.055+.11*load);rate=.68+.48*c.boost+.46*rpm/6100}
  else if(i===9){level=.34*idle+.041;rate=Math.min(1.65,.98+(rpm-900)*.00021)}
  else{
   const weight=i===10?Math.cos(high*Math.PI*.5):Math.sin(high*Math.PI*.5);
   level=weight*(1-idle)*(.211+.296*load+.051*c.boost);
   rate=Math.max(.65,rpm/(i===10?2380:2722))
  }
  if(model.bike&&i===7)level*=.63+high*.18;
  const l=layers[i];l.gain.gain.setTargetAtTime(level*(i<6||i>8?Math.max(fade,load*.6):1),t,.038);
  l.src.playbackRate.setTargetAtTime(rate,t,.026)
 }
 if(c.strike!==sound.lastStrike){
  sound.lastStrike=c.strike;
  if(c.strike&&c.hit>1&&t>sound.nextHit){
   const power=Math.min(1,c.impactPower/16);
   const light=c.impactType>=5,heavy=c.impactType===3||c.impactType===4;
   play(crash,.038+(light?.231:.34)*power,(light?1.49:heavy?1.02:1.23)-.36*power,c.impactSide*.69);
   sound.nextHit=t+.14
  }
 }
}

'use strict';
const $=k=>document.getElementById(k),canvas=$('c'),statusEl=$('status');
window.addEventListener('error',e=>{statusEl.hidden=false;statusEl.textContent=e.message||'This scene requires WebGL.'});
const constrained=(globalThis.navigator?.hardwareConcurrency||8)<=4||(globalThis.navigator?.deviceMemory||8)<=4;
let driveRange=constrained?445:710;
const R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const root=new THREE.Scene(),S=new THREE.Group(),cam=new THREE.PerspectiveCamera(46,1,.38,6500),ctl={target:new THREE.Vector3()};
const hemi=new THREE.HemisphereLight(0xfffaff,0xc2b6a2,.67),sun=new THREE.DirectionalLight(0xffedd1,1.01);root.add(hemi,sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.setScalar(constrained?1024:2048);sun.shadow.bias=-.00012;sun.shadow.normalBias=.047;
root.fog=new THREE.FogExp2(0xd8e4ea,.00187);
/*MODEL*/
/*lod*/

// Mottled vegetation, chalk, asphalt and field textures
function grain(scale){
 const t=tex(512,512,(ctx,w,h)=>{
 ctx.fillStyle='#ddd';ctx.fillRect(0,0,w,h);
 for(let n of [8,32,128,512]){
  let a=document.createElement('canvas');a.width=a.height=n;let g=a.getContext('2d');
  const img=g.createImageData(n,n),p=img.data;
  for(let j=0;j<p.length;j+=4){p[j]=p[j+1]=p[j+2]=rand()*135+120|0;p[j+3]=255}
  g.putImageData(img,0,0);
  ctx.globalAlpha=n===512?.42:.3;ctx.drawImage(a,0,0,w,h)
 }
 });t.repeat.set(scale,scale);return t
}
green.map=grain(.23);lawn.map=grain(.52);lawn.color.set(0x608249);green.color.set(0x5f794b);
const gritTex=grain(3.8);
const waterTex=tex(512,512,(g,w,h)=>{
 g.fillStyle='#adbab3';g.fillRect(0,0,w,h);
 for(let j=0;j<12500;j++){
  let v=rand();g.fillStyle=v<.28?'rgba(33,60,45,.22)':'rgba(230,246,238,.23)';
  g.fillRect(rand()*w,rand()*h,rr(1,23),rand()*1.9)
 }
});
waterTex.repeat.set(.73,1.36);waterM.map=waterTex;waterM.color.set(0x416b69);waterM.roughness=.37;

for(const m of new Set(world.children.map(o=>o.material)))if(['Earth track','Tyre tracks','Worn edge','Worn park path'].includes(m.name)){m.map=gritTex;m.bumpMap=gritTex;m.bumpScale=.047}
root.traverse(o=>{const t=o.material?.map;if(t?.isCanvasTexture&&(!THREE.MathUtils.isPowerOfTwo(t.image.width)||!THREE.MathUtils.isPowerOfTwo(t.image.height))){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter}});
for(const o of world.children){
 if(o.name==='Sport'&&o.material!==edge)o.castShadow=false;
}
const mosqueGlass=glass.clone();
for(const o of world.children)if(o.name==='Masjid Al Mustafa'&&o.material===glass)o.material=mosqueGlass;
// Bake aggregate and seal repairs once. Road meshes share a repeating, mipmapped tile.
dust.map=grain(.95);
// Staggered 220 x 110 mm concrete blocks with a bevel and sand joints.
// One mipmapped tile instead of separate bricks or a normal-map lookup.
pavers.map=tex(512,512,(g,n)=>{
 const saved=seed;seed=641;
 g.fillStyle='#797875';g.fillRect(0,0,n,n);
 for(let j=0;j<32;j++)for(let i=-1;i<16;i++){
  const x=i*32+16*(j%2),y=j*16,c=173+(rand()*23|0);
  g.fillStyle='#ebebe7';g.fillRect(x+.5,y+.5,31,15);
  g.fillStyle='#a3a29f';g.fillRect(x+1.6,y+1.65,30,14);
  g.fillStyle='rgb('+c+','+(c-1)+','+(c-5)+')';g.fillRect(x+1.32,y+1.45,29.28,13.14)
 }
 const pixels=g.getImageData(0,0,n,n),data=pixels.data;
 for(let i=0;i<data.length;i+=4){
  const x=i/4%n,y=Math.floor(i/4/n);
  const q=(rand()-.5)*18+3*Math.sin(x*Math.PI/64)*Math.cos(y*Math.PI/128);
  data[i]+=q;data[i+1]+=q;data[i+2]+=q
 }
 g.putImageData(pixels,0,0);seed=saved
});
pavers.map.rotation=Math.atan(.2);pavers.map.repeat.setScalar(12/3.52);
pavers.map.anisotropy=constrained?2:8;
asphalt.color.set(0x707377);
asphalt.roughness=.92;
asphalt.map=tex(512,512,(g,n)=>{
 const saved=seed;seed=733;
 g.fillStyle='#c8c8c8';g.fillRect(0,0,n,n);
 for(const size of [8,32,128,512]){
  const layer=document.createElement('canvas');layer.width=layer.height=size;
  const ctx=layer.getContext('2d'),tile=ctx.createImageData(size,size),p=tile.data;
  for(let i=0;i<p.length;i+=4){
   const l=rand()*155+100;
   p[i]=p[i+1]=p[i+2]=l;p[i+3]=255
  }
  ctx.putImageData(tile,0,0);g.globalAlpha=size===512?.36:size===128?.20:.115;
  // Wrap the bilinear edge samples.
  const span=n*size/(size-1);
  for(let y of [-n,0])for(let x of [-n,0])g.drawImage(layer,x,y,span,span)
 }
 g.globalAlpha=1;
 for(let i=0;i<6300;i++){
  g.fillStyle=i%2?'#fffbe841':'#2524233c';
  g.fillRect(rand()*n,rand()*n,rr(.42,1.82),rr(.42,1.49))
 }
 for(let i=0;i<7;i++){
  let x=rr(16,357),y=rr(40,466);
  g.beginPath();g.moveTo(x,y);
  for(let j=0;j<24;j++){x+=rr(-1,5);y+=rr(-3,3);g.lineTo(x,y)}
  g.lineWidth=2.6;g.strokeStyle='#544d4419';g.stroke();
  g.lineWidth=.75;g.strokeStyle='#231f1d54';g.stroke()
 }
 seed=saved
});
asphalt.map.repeat.set(1.27,1.27);
asphalt.map.anisotropy=constrained?2:8;
// The loop is 27 m from its centreline to the centre. Map one continuous
// footprint onto the existing triangulation so ruts follow the curve and exit.
practiceRoad.map=tex(512,512,(g,n)=>{
 const saved=seed;seed=2917;
 g.fillStyle='#bb8961';g.fillRect(0,0,n,n);
 g.translate(n/2,n/2);g.scale(n/88,n/88);
 for(let i=0;i<6800;i++){
  const a=rand()*Math.PI*2,r=rr(22,32);
  g.fillStyle=i%3?'#e3bb8926':'#5636172b';
  g.beginPath();g.ellipse(r*Math.cos(a),r*Math.sin(a),rr(.06,.58),rr(.12,1.26),a,0,Math.PI*2);g.fill()
 }
 for(let k=0;k<105;k++){
  const angle=rand()*Math.PI*2,length=rr(.13,3.14),r=rr(24.6,29.2);
  g.strokeStyle=k%3?'#5a351d2b':'#f4cca22e';g.lineWidth=rr(.08,.37);
  g.beginPath();
  for(let i=0;i<=64;i++){
   const a=angle+length*i/64,d=r+.42*Math.sin(a*3+k)+rr(-.045,.045);
   g.lineTo(d*Math.cos(a),d*Math.sin(a))
  }
  g.stroke()
 }
 for(let i=0;i<16;i++){
  const y=rr(-2.6,2.6);
  g.strokeStyle=i%2?'#6b402332':'#edbc853d';g.lineWidth=rr(.08,.41);
  g.beginPath();g.moveTo(42,y);g.bezierCurveTo(29,y,29,y,24,12*Math.sign(y));g.stroke()
 }
 seed=saved
});
practiceRoad.map.repeat.setScalar(12/88);
practiceRoad.map.offset.set(.5-358.817/88,.5-178.287/88);
practiceRoad.bumpMap=gritTex;practiceRoad.bumpScale=.065;
waterM.bumpMap=gritTex;waterM.bumpScale=.034;
const foliageTex=grain(1);
for(const m of leaves){m.flatShading=false;m.side=THREE.DoubleSide}
C.lawn.map=foliageTex;C.grass.map=foliageTex;
const pm=new THREE.PMREMGenerator(R),envScene=new THREE.Scene();envScene.background=new THREE.Color(0x9ab7ca);
const envFloor=new THREE.Mesh(new THREE.PlaneGeometry(90,90),new THREE.MeshBasicMaterial({color:0x575540}));envFloor.rotation.x=-Math.PI/2;envFloor.position.y=-2;envScene.add(envFloor);
const reflector=new THREE.Mesh(new THREE.SphereGeometry(1,16,8),new THREE.MeshBasicMaterial({color:0xffffff}));reflector.position.set(-4,3,-3);reflector.material.color.multiplyScalar(7);envScene.add(reflector);
const env=pm.fromScene(envScene).texture;pm.dispose();
for(const m of [pane,pane2,lobby,mosqueGlass,gold,brass,bronze,glass,lit,waterM,C.win,C.darkGlass,C.glass,C.galWin,C.entranceMetal]){m.envMap=env;m.envMapIntensity=m===gold?.78:m===C.entranceMetal?.93:.26}
// Ray march a finite cloud layer with a 3D noise field and self-shadowing.
const volumeNoise=new Uint8Array(256*256*4);
for(let i=0;i<65536;i++)volumeNoise[i*4]=Math.floor(rand()*256);
for(let y=0;y<256;y++)for(let x=0;x<256;x++)volumeNoise[(256*y+x)*4+1]=volumeNoise[(((y+17)&255)*256+((x+37)&255))*4];
const noiseTex=new THREE.DataTexture(volumeNoise,256,256,THREE.RGBAFormat);noiseTex.minFilter=noiseTex.magFilter=THREE.LinearFilter;noiseTex.wrapS=noiseTex.wrapT=THREE.RepeatWrapping;noiseTex.needsUpdate=true;
// Two complete skies are blended while the next light field is integrated in tiles.
const skySize=constrained?512:1024;
const cloudFrames=Array.from({length:3},()=>new THREE.WebGLRenderTarget(skySize,skySize,{depthBuffer:false}));
const skyScene=new THREE.Scene(),quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
const cloudTime={value:0},clouds={value:cloudFrames[0].texture},nextClouds={value:cloudFrames[1].texture},cloudMix={value:0};
const skyU={clouds,nextClouds,cloudMix,offset:{value:0},basis:{value:new THREE.Matrix3()},lens:{value:new THREE.Vector2()},night:{value:0},clock:{value:0},steps:{value:constrained?16:24},atlas:{value:noiseTex},eye:{value:cam.position},
 solarAxis:{value:new THREE.Vector3()},lunarAxis:{value:new THREE.Vector3()},dusk:{value:0}};
// The cloud buffer stores premultiplied sun visibility, height, moon visibility
// and opacity. Relighting those channels is independent of the volume update.
const atmosphere=`
 uniform vec3 solarAxis,lunarAxis;
 uniform float dusk;
 vec3 aerialLight(vec3 d,vec3 origin){
  float u=max(0.,d.y),s=max(0.,dot(d,solarAxis)),m=max(0.,dot(d,lunarAxis));
  float air=exp2(-u*5.45);
  vec3 horizon=mix(vec3(.855,.90,.958),vec3(.129,.165,.249),night);
  horizon=mix(horizon,mix(vec3(.88,.55,.44),vec3(1.,.718,.451),s*s),dusk*.91);
  vec3 zenith=mix(vec3(.21,.47,.721),vec3(.014,.027,.078),night);
  vec3 radiance=mix(zenith,horizon,air);
  float sunlight=1.-smoothstep(.46,.69,night);
  vec3 direct=mix(vec3(1.,.978,.934),vec3(1.,.5,.215),dusk);
  radiance+=sunlight*direct*(.16*pow(s,7.)+.42*pow(s,255.)+1.1*smoothstep(.99982,.99991,s));
  float moonlight=smoothstep(.57,.92,night);
  radiance+=moonlight*vec3(.65,.815,1.)*(.23*pow(m,62.)+.91*smoothstep(.99976,.99988,m));
  if(u>.055){
   vec3 ray=normalize(d*(1870.-origin.y)+u*vec3(origin.x,0.,origin.z));
   vec2 uv=.5+ray.xz/max(.0001,length(ray.xz))*acos(clamp(ray.y,0.,1.))*.3183099;
   vec4 c=mix(texture2D(clouds,uv),texture2D(nextClouds,uv),cloudMix);
   vec3 ambient=mix(vec3(.56,.644,.744),vec3(.065,.088,.147),night);
   vec3 rim=mix(vec3(.377,.338,.287),vec3(.104,.141,.20),night);
   float scatter=mix(c.r,c.b,moonlight);
   vec3 bank=ambient*c.a+rim*scatter+.23*c.g*(1.-night*.76);
   bank=mix(bank,vec3(.39,.32,.406)*c.a+vec3(.79,.38,.16)*c.r+vec3(.41,.28,.16)*c.g,dusk);
   bank+=direct*sunlight*pow(s,11.)*c.a*(1.-c.a)*.65;
   radiance+=mix(.48,.91,night)*smoothstep(.09,.327,u)*(bank-radiance*c.a);
  }
  return radiance;
 }`;
/*water*/
const screenVertex='varying vec2 xy;void main(){xy=position.xy;gl_Position=vec4(position.xy,1.,1.);}';
const bakeClouds=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{cloudTime,steps:skyU.steps,atlas:skyU.atlas},vertexShader:screenVertex,fragmentShader:`
varying vec2 xy;
uniform float cloudTime;
uniform int steps;
uniform sampler2D atlas;
float n3(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec2 uv=i.xy+f.xy+vec2(37.,17.)*i.z;
 vec2 v=texture2D(atlas,(uv+.5)/256.).rg;
 return mix(v.x,v.y,f.z);
}
float field(vec3 p){
 float h=(p.y-1540.)/680.;
 if(h<=0.||h>=1.)return 0.;
 // Wind advects the volume itself. Sampling the sky texture with an accumulating
 // offset instead would gradually pull every cloud down to the horizon.
 vec3 q=(p+vec3(23.,0.,10.)*cloudTime)*.00149;
 q.y+=.13*sin(q.x*.77+q.z*.67+cloudTime*.084);
 vec3 shear=vec3(.026*cloudTime+.25*h,.009*cloudTime,-.018*cloudTime);
 float f=.57*n3(q)+.265*n3(q*2.27+shear)+.117*n3(q*5.37-shear*1.81)+.048*n3(q*12.9+shear*3.2);
 float profile=smoothstep(.01,.15,h)*(1.-smoothstep(.55,1.,h));
 return max(0.,f-.475-abs(h-.38)*.23)*4.7*profile;
}
void main(){
 float r=length(xy);
 if(r>.953){gl_FragColor=vec4(0.);return;}
 vec2 azimuth=xy/max(.00001,r)*sin(r*1.5707963);
 vec3 d=vec3(azimuth.x,cos(r*1.5707963),azimuth.y);
 float lo=1540./d.y,hi=min(22000.,2220./d.y),dt=(hi-lo)/float(steps);
 float jitter=.34+.32*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
 vec3 energy=vec3(0.);float tr=1.;
 for(int i=0;i<24;i++){
  if(i>=steps||tr<.018)break;
  vec3 p=d*(lo+dt*(float(i)+jitter));
  float den=field(p);
  if(den>.002){
   float direct=exp2(-3.55*field(p+vec3(-82.,113.,-66.)));
   float moon=exp2(-4.4*field(p+vec3(63.,105.,94.)));
   float opacity=1.-exp2(-den*dt*.021);
   energy+=tr*opacity*vec3(direct,smoothstep(1540.,2140.,p.y),moon);
   tr*=1.-opacity;
  }
 }
 gl_FragColor=vec4(energy,1.-tr);
}
`});
const skyPlane=new THREE.PlaneGeometry(2,2);
skyScene.add(new THREE.Mesh(skyPlane,bakeClouds));
const sliceCount=24,cloudInterval=constrained?2.1:1.28;
let cloudEpoch=-1,cloudTile=0,cloudTarget=2*cloudInterval,secondReady=false;
function integrateClouds(target,time,row=0,rows=1){
 const top=Math.floor(row*skySize/rows),bottom=Math.floor((row+1)*skySize/rows);
 cloudTime.value=time;
 target.scissor.set(0,top,skySize,bottom-top);
 target.scissorTest=true;
 const shadows=R.shadowMap.needsUpdate;
 R.setRenderTarget(target);R.render(skyScene,quadCam);R.setRenderTarget(null);
 R.shadowMap.needsUpdate=shadows
}
function stepClouds(t){
 if(cloudEpoch<0){
  cloudEpoch=t;
  integrateClouds(cloudFrames[0],0);
 }
 if(!live||drivePaused)return;
 if(!secondReady){
  integrateClouds(cloudFrames[1],cloudInterval);
  secondReady=true
 }
 let age=(t-cloudEpoch)/cloudInterval;
 if(age>=1&&cloudTile===sliceCount){
  cloudFrames.push(cloudFrames.shift());
  clouds.value=cloudFrames[0].texture;nextClouds.value=cloudFrames[1].texture;
  cloudEpoch=t;cloudTile=0;cloudTarget+=cloudInterval;age=0
 }
 cloudMix.value=Math.min(1,age);
 if(cloudTile<sliceCount&&cloudTile<=age*sliceCount*1.35){
  integrateClouds(cloudFrames[2],cloudTarget,cloudTile++,sliceCount)
 }
}
const sky=new THREE.ShaderMaterial({depthWrite:false,uniforms:skyU,vertexShader:screenVertex,fragmentShader:`
varying vec2 xy;
uniform mat3 basis;
uniform vec2 lens;
uniform float night,offset;
uniform vec3 eye;
uniform sampler2D clouds,nextClouds;
uniform float cloudMix;
${atmosphere}
void main(){
 vec3 d=normalize(basis*vec3((xy-vec2(offset,0.))*lens,-1.));
 vec3 sky=aerialLight(d,eye);
 if(night>.55&&d.y>.04){
  vec2 grid=floor(d.xz/(d.y+.21)*485.);
  float star=fract(sin(dot(grid,vec2(127.,313.)))*43758.54);
  sky+=smoothstep(.997,1.,star)*.32*smoothstep(.55,.94,night)*smoothstep(.04,.55,d.y);
 }
 gl_FragColor=vec4(sky,1.);
}`});
// Only the unmodeled ground outside the district curves away into haze.
const rim=new THREE.RingGeometry(1500,5270,144,32).rotateX(-Math.PI/2);
const rimPos=rim.attributes.position;
for(let i=0;i<rimPos.count;i++){
 const x=rimPos.getX(i),z=rimPos.getZ(i),r=Math.hypot(x,z);
 rimPos.setY(i,-.091-(r-1500)*(r-1500)/17300);
 rim.attributes.uv.setXY(i,-x/12,z/12)
}
rim.computeVertexNormals();
const outskirts=new THREE.Mesh(rim,green);
outskirts.name='Distant terrain';outskirts.receiveShadow=false;root.add(outskirts);
const skyDome=new THREE.Mesh(skyPlane,sky);
skyDome.frustumCulled=false;skyDome.renderOrder=100;root.add(skyDome);
// Point lights never cast shadows here. Keep the loop compact on ANGLE.
const chunk=THREE.ShaderChunk.lights_fragment_begin;
THREE.ShaderChunk.lights_fragment_begin=chunk.slice(0,chunk.indexOf('#if ( NUM_POINT_LIGHTS'))+`
#if NUM_POINT_LIGHTS > 0 && defined( RE_Direct )
 if (pointLights[0].color.r>0.) {
  for(int i=0;i<NUM_POINT_LIGHTS;i++){
   PointLight source=pointLights[i];
   vec3 offset=source.position-geometry.position;
   if(dot(offset,offset)<source.distance*source.distance){
    directLight.direction=normalize(offset);
    directLight.color=source.color*pow(max(0.,1.-length(offset)/source.distance),source.decay);
    directLight.visible=true;
    RE_Direct(directLight,geometry,material,reflectedLight);
   }
  }
 }
#endif
`+chunk.slice(chunk.indexOf('#if ( NUM_SPOT_LIGHTS'));
const illumination=[];
for(const [x,n,h,power,radius,color] of [[-294,-109,7.46,1.64,33,0xffdbb4],[-262,-108,13.46,1.48,42,0xffebcc],[-281,-108,31.46,1.5,28,0xffdcaa],[-293,-121,4.46,1.4,14,0x87deff],[-124,86,7,3,36,0xffdb9a],[5,-60,5,1.81,26,0xffda97],[26,-61,8,2.5,34,0xffe1ac],[1,-244,3,2,16,0xffb671]]){
 const p=new THREE.PointLight(color,0,radius,1.6);p.position.set(-x,h,n);p.userData.power=power;root.add(p);illumination.push(p)
}
const campusPoint=(x,n,h)=>{
 const a=12.95*rad;
 return [19.45+x*Math.cos(a)-n*Math.sin(a),-104.16+n*Math.cos(a)+x*Math.sin(a),h];
};
const views={
 'Campus':[[102,263,145],[-65,-24,8],51],
 'Entrance':[campusPoint(2.44,-59.12,2.38),campusPoint(2.7,-37.58,5.94),53],
 'Canopy':[campusPoint(2,-86,26.8),campusPoint(2.39,-42.91,8.87),26],
 'Entrance sign':[campusPoint(7.58,-44.65,2.19),campusPoint(13,-42.85,1.89),49],
 'Lower entrance':[[44.2,-159.4,2.31],[37.5,-135.4,2.45],49],
 'Field entrance':[campusPoint(9.03,44.6,1.88),campusPoint(9.21,16.12,2.51),58],
 'Ground hall':[campusPoint(4.28,12.41,2.28),campusPoint(10.93,2.3,3.59),67],
 'Field approach':[[-4.66,-19.2,22.5],[10.16,-65.5,6.8],34],
 'Roof gardens':[[-.8,-29,99],[17.1,-94,46],47],
 'Rooftop':[[27.2,-195.2,94],[19.5,-105,46],46],
 'Roof plan':[[18.98,-102.09,165],[19.45,-104.16,47],44],
 'Main gate':[[56,-244,42],[27,-138,24],38],
 'Residence':[[-330,-241,79],[-238,-211,17],53],
 'Brick wing':[[-128,3,54],[18,-104,20],32],
 'UIU':[[-14,69,28],[16,-95,23],29],
 'Prayer hall entrance':[[-96,88,4],[-156,95,13],43],
 'Mosque':[[-67,38,11],[-156,95,23],43],
 'Drop-off':[hospitalPoint(-5,-54,5.22),hospitalPoint(-19,-33,5.93),59],
 'Hospital':[hospitalPoint(-69,-132,44),hospitalPoint(0,-33,16),43],
 'Hospital parking':[hospitalPoint(-56,-100,13),hospitalPoint(-29,-52,2.7),47],
 'Garage ramp':[hospitalPoint(-42.5,-69,2.72),hospitalPoint(-42.5,-37,-.27),55],
 'Hospital exit':[hospitalPoint(59,-94,19),hospitalPoint(26,-52,3.1),57],
 'Signage':[[-13,-30,38],[-13.5,-70,36.8],31],
 'Unimart HQ':[[-60,-135,17],[-89,-175,4.5],49],
 'South field':[[42,-308,55],[33,-190,5],50],
 'Café Neptune': [[-10.4,-251.7,3.25],[9,-248,1.62],45],
 'Java area':[[2,-313,49],[69,-278,2],50],
 'Canal wing':[campusPoint(70,4.5,1.86),campusPoint(40,1,6.12),51],
 'Canal bank':[[142.32,-266.86,3.52],[134.1,-259.74,1.04],39],
 'Java shop':[[16,-264,6.3],[32,-285,2],45],
 'Grove walk':[[53,-265.35,2.45],[81,-258,2.52],59],
 'Rickshaws':[[-48.52,-183.41,17],[-25.11,-151.35,1.1],46],
 'Sports hall':[[-47,-162,23],[2,-206,2.1],44],
 'AC shuttle':[[-33.7,-194,2.35],[-26.63,-204,1.65],43],
 'West gate':[campusPoint(-42.41,-72.6,4.5),campusPoint(-33,-57.5,1.55),51],
 'Drop-off loop':[[38,-207,43],[32,-164,1],45],
 'Main entry lane':[campusPoint(37.89,-69.47,2.73),campusPoint(28.37,-61.89,1.85),51],
 'Bike parking':[campusPoint(-41.29,12.14,1.98),campusPoint(-42.43,-9.3,4.14),61],
 'Bike entry':[campusPoint(-39.74,-52.79,1.76),campusPoint(-42.33,-46.1,1.33),48],
 'Flower garden':[campusPoint(-46.14,28.43,2.18),campusPoint(-50.7,24.09,1.19),54],
 'Basement':[[3.58,-173.48,3.33],[-2.245,-148.14,.24],43],
 'Bus stand':[[9,-294,35],[-16,-234,1],51],
 'Shuttles':[[27,-164.7,3.84],[37,-171.64,1.55],51],
 'Shuttle bays':[campusPoint(-21,-65.1,2.43),[22.4,-175,1.7],46],
 'UIU Road':[[-78.4,79,1.86],[-91,143,3.46],55],
 'Campus parking':[[-19.82,-192.18,1.67],[-16.33,-196.78,.93],48],
 'Village':[[-260,-369,85],[-286,-534,5],46],
 'Courtside':[[397,281,116],[474,148,4],52],
 'Dining terrace':[[511.8,206.5,2.25],[516.5,172,4.85],50],
 'Sports plaza':[[404,106,13],[463,127,2.3],53],
 'Madani U-turn':[[492,290,34],[471,250,.8],47],
 'Practice loop':[[342,283,121],[358,178,0],42],
 'Karting':[[212,102,145],[209,173,2],56],
 'Pit lane':[[219,180.7,1.62],[234,176.8,1.55],59],
 'Divider':[[-104,204,8.2],[-100,153,1.2],46],
 'Earth lane':[[31,-319,38],[29,-244,2.1],54],
 'West bridge':[[-498,46,91],[-435,123,0],54],
 'Canal bridge':[[175,-456,56],[222,-415,0],56],
 'North canal':[[-71,258,40],[-102,220,0],46],
 'North road':[[61,378,135],[-74,307,0],57],
 'UIU junction':[[-103,214,31],[-96,147,1],48],
 'Road view':[[-84,110,5.1],[-96,153,1.8],55],
 'Traffic':[[-90,137,10],[-69,24,2],34],
 'Madani Avenue':[[-58,170.34,4.12],[12,190.45,12.72],48],
 'Madani': [[-192,254,62],[-99,170,3],50],
 'Start line':[[240,193,1.56],[226,190,1.24],56],
 'From the track':[[196,183,19],[19,-104,21],34],
 'Canal':[[87,55,25],[51,-70,12],45],
 'Waterfront':[[67,18,1.63],[71,-31,3.4],59],
 'Horizon':[[165,-547,579],[-40,60,59],68],
 'Map':[[84,-86,730],[84,-85,0],64]
};
// Oriented solid building envelopes in local metres. A single swept test covers all inputs.
const solids=[];
function solid(x,y,w,d,h,a=0){
 const angle=a*rad;
 solids.push({x,y,c:Math.cos(angle),s:Math.sin(angle),w:w/2+.88,d:d/2+.88,h:h+1.16,angle:a});
}
function localSolid(e,n,a,x,y,w,d,h){
 const c=Math.cos(a*rad),s=Math.sin(a*rad);solid(e+x*c-y*s,n+x*s+y*c,w,d,h,a)
}
for(let [x,y,w,d,a,n,k] of mapData.blocks.concat(mapData.towers))solid(x,y,w+2,d+4.65,k===3?11:n*3.1+4.7,a);
for(let [x,y,w,d,a,n] of mapData.village)solid(x,y,w+1.1,d+2.44,n*3.06+1.9,a);
// Reserve the upper floors separately so the ground-level route can pass below.
for(let [x,y,w,d,h,base] of [[6.3,0,85,53,55.7,3.96],[-24.9,0,22.6,53,3.96],[30.95,0,35.7,53,3.96],[6.3,34.7,85,16.4,55.7,7.25],
 [-23.92,34.7,24.56,16.4,7.3],[30.57,34.7,36.46,16.4,7.3],[0,28,23.32,3,7.3,3.96],
 [0,33.4,9,2,3.22],[-4.8,29.04,7.7,1.45,5.9],
 [6.3,-34.7,85,16.4,55.7,7.25],[-22,-34.7,28.4,16.4,7.3],
 [31.25,-34.7,35.1,16.4,7.3],[1.8,-28.8,11.4,4.6,7.3],[3,-76,90,4.9,3.56]]){
 localSolid(19.45,-104.16,12.95,x,y,w,d,h);
 if(base)solids[solids.length-1].base=base
}
// Provide clearance around the real columns and lift cores, not an
// invisible wall across the entire academic block.
for(const x of [-9,0,9])for(const z of [-26,-17,-1,7]){
 localSolid(19.45,-104.16,12.95,-x*S.scale.x,z*S.scale.z,.54,.54,3.94);
}
for(const x of [-13.5,14.5])localSolid(19.45,-104.16,12.95,-x*S.scale.x,-8*S.scale.z,5.6*S.scale.x,5.1*S.scale.z,3.94);
for(let [x,y,w,d,h] of [[0,0,57.9,53,28],[-3,0,28,28,54],[-30,0,11.8,26,20],[22,31,7.8,7.7,61.8]])localSolid(-156,95,-6.67,x,y,w,d,h);
for(let [x,y,w,d,h,base] of [[0,0,87,64,46.3,1.23],[-19,-37,22,14,8.4,6.58],[22,-34.4,38,4.4,4.35,3.43]]){
 localSolid(-283,-75,10,x,y,w,d,h+hospitalDeck);
 solids[solids.length-1].base=base+(base>2?hospitalDeck:0)
}
solid(-89,-181.5,49,20,10.9,11.5);localSolid(-89,-181.5,11.5,-15,20,17.3,18,10);
solid(hallSite[0],hallSite[1],31.56,43.94,14.91,hallSite[2]);solid(9,-248,17.9,23.4,4.41,12);solid(32,-285,23,14.5,4.48,12);
solid(256,184,26,7.8,6.5,2);solid(228,190,3,8.5,5.9,6);
for(let [x,y] of [[516.5,172],[519,123]]){
 solid(x,y,36,36,11.1,8);
 for(let a of [40,140,215,320])localSolid(x,y,8,20*Math.cos(a*rad),20*Math.sin(a*rad),14.4,14.5,4.52)
}
solid(22.4,-175,3,12.3,4.8,102.95);
for(const [e,n,a] of mapData.opposite)solid(e,n,2.56,10.6,3.44,a);
const dayParkingStart=solids.length;
for(const [e,n,a]of [[37.02,-171.64,102.95],[51.64,-168.28,102.95]])solid(e,n,3,12.3,4.8,a);
for(const [e,n,a] of mapData.privateCars)solid(e,n,1.88,4.45,1.67,a);
for(const b of solids.slice(dayParkingStart))b.parked=true;
localSolid(19.45,-104.16,12.95,-42.4,0,13,80,55.7);
solids[solids.length-1].base=6.21;
for(const [x,north] of parkingPiers)localSolid(19.45,-104.16,12.95,x,north,.59,.68,6);
// Match the two supports at the outer corner of the canal wing.
for(const north of [-37.94,-35])localSolid(19.45,-104.16,12.95,45.74*S.scale.x,north*S.scale.z,.55,.61,6);
// Share the fence and gate footprints with both walking and driving.
for(const [x,n,w,d,h,angle=0] of gateSolids){
 const a=12.95*rad;
 solid(19.45+x*Math.cos(a)-n*Math.sin(a),-104.16+x*Math.sin(a)+n*Math.cos(a),w,d,h,12.95+angle);
}
solid(-78.5,144,2.84,1.23,14.75,10);
const grid=new Map(),cell=52;
for(const b of solids){
 const dx=Math.abs(b.c)*b.w+Math.abs(b.s)*b.d,dy=Math.abs(b.s)*b.w+Math.abs(b.c)*b.d;
 for(let x=Math.floor((b.x-dx)/cell);x<=Math.floor((b.x+dx)/cell);x++)
 for(let y=Math.floor((b.y-dy)/cell);y<=Math.floor((b.y+dy)/cell);y++){
  let key=x*500+y;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(b)
 }
}
function impact(p,q,normal){
 if(Math.min(p.y,q.y)>77)return 1;
 const dx=p.x-q.x,dy=q.z-p.z,dz=q.y-p.y;
 let hit=1;
 const right=Math.floor(Math.max(-p.x,-q.x)/cell),top=Math.floor(Math.max(p.z,q.z)/cell);
 for(let x=Math.floor(Math.min(-p.x,-q.x)/cell);x<=right;x++)for(let y=Math.floor(Math.min(p.z,q.z)/cell);y<=top;y++){
  const list=grid.get(x*500+y);if(!list)continue;
  for(const b of list){
   if(quietHours&&b.parked||Math.min(p.y,q.y)>b.h)continue;
   let a=-p.x-b.x,f=p.z-b.y,t0=0,t1=hit;
   let axis=0;
   const slab=(o,v,lo,hi,index)=>{
    if(Math.abs(v)<1e-9)return o>=lo&&o<=hi;
    let l=(lo-o)/v,r=(hi-o)/v;
    if(Math.min(l,r)>t0){axis=index;t0=Math.min(l,r)}
    t1=Math.min(t1,Math.max(l,r));
    return t0<=t1
   };
   if(slab(a*b.c+f*b.s,dx*b.c+dy*b.s,-b.w,b.w,1)&&slab(-a*b.s+f*b.c,-dx*b.s+dy*b.c,-b.d,b.d,2)&&slab(p.y,dz,b.base??-1,b.h,3)&&t0<hit){
    hit=t0;
    if(normal){
     if(axis===1)normal.set(-b.c,0,b.s);
     else if(axis===2)normal.set(b.s,0,b.c);
     else normal.set(0,1,0)
    }
   }
  }
 }
 return hit
}
// Follow grade near the entrances while leaving elevated free-roam views alone.
function approachHeight(p){
 if(p.y>11)return 0;
 const clamp=THREE.MathUtils.clamp;
 if(Math.abs(p.x+19.45)<35&&Math.abs(p.z+104.16)<62){
  const a=12.95*rad,dx=p.x+19.45,dz=p.z+104.16;
  const x=(dx*Math.cos(a)-dz*Math.sin(a))/.895,z=(dz*Math.cos(a)+dx*Math.sin(a))/.948;
  if(z>=-55.9&&z<-31&&Math.abs(x+2)<6.12){
   const d=z+53.9;
   return .34*clamp((d+2)/2,0,1)+2.01*(clamp(d/5.28,0,1)+clamp((d-6.68)/5.28,0,1))
  }
  if(x>=-21&&x<-6&&z>19.32&&z<54.75){
   const height=.14+.16;
   return (height+(POD+.016-.14)*clamp((25.93-z)/6.61,0,1))*clamp((54.75-z)/3,0,1);
  }
  if(Math.abs(x)<18&&z<=19.32&&z>=-27)return POD+.016+S.position.y;
  if(z<-27&&z>=-47&&((x>4.46&&x<8.5)||(x<-8.5&&x>-15.4))){
   return (.39+(POD+.016-.23)*clamp((z+39.75)/12.75,0,1))*clamp((z+47)/3,0,1);
  }
  if(z>=31&&z<=54.75&&x>3.66&&x<11.6){
   return .395*clamp((54.75-z)/1.74,0,1)+.88*clamp((53.01-z)/1.7,0,1)+2.3*clamp((51.31-z)/5.7,0,1)+.785*clamp((45.61-z)/2.05,0,1)
  }
 }
 if(p.x<211||p.x>348||p.z> -88||p.z< -170)return 0;
 const a=10*rad,e=283-p.x,n=p.z+75;
 const x=e*Math.cos(a)+n*Math.sin(a),z=n*Math.cos(a)-e*Math.sin(a);
 if(x>-45.75&&x< -39.25&&z>=-68&&z< -39)return .112+(garageLevel-.112)*(z+68)/29;
 if(x>40.5&&x<47.7&&z>=-61&&z< -39)return .12+(garageLevel-.12)*clamp((z+57)/18,0,1);
 if(x>=-45.75&&x<=47.7&&z>=-39&&z<=-26&&p.y<1.2)return garageLevel;
 const court=hospitalDeck+.158;
 if(x>=-35.6&&x<=-29&&z>=-68&&z< -58)return .11+(court-.11)*(z+68)/10;
 if(x>=35&&x<=41&&z>=-66&&z< -58)return .13+(court-.13)*(z+66)/8;
 if(z>=-76.8&&z< -58&&Math.abs(x+2.1-5.7*(z+58)/18.8)<3.5)return .11+(court-.11)*(z+76.8)/18.8;
 if(z>=-58&&z<=-31&&x>=-39.25&&x<40.5)return court;
 return 0
}
function safePose(p){
 const t=p.clone();t.x=THREE.MathUtils.clamp(t.x,-530,591);t.z=THREE.MathUtils.clamp(t.z,-681,436);t.y=THREE.MathUtils.clamp(t.y,1.12+approachHeight(t),835);
 while(t.y<=77&&impact(t,t)<1)t.y+=.8;
 return t
}
const previous=new THREE.Vector3(0,191,0),proposal=new THREE.Vector3(),contact=new THREE.Vector3(),slide=new THREE.Vector3();
function protectCamera(isTour){

 const q=cam.position;
 proposal.copy(q);
 const floor=approachHeight(q);
 if(!isTour&&!fly&&walking()&&!lift&&previous.y<10&&q.y===previous.y){
  const before=approachHeight(previous);
  if(previous.y-before<2.6&&Math.abs(floor-before)<.6)q.y+=floor-before
 }
 q.y=THREE.MathUtils.clamp(q.y,1.12+floor,835);q.x=THREE.MathUtils.clamp(q.x,-530,591);q.z=THREE.MathUtils.clamp(q.z,-681,436);
 if(!isTour)ctl.target.add(proposal.sub(q).negate());
 const f=impact(previous,q,contact);
 if(f<1){
  if(isTour){
   q.copy(safePose(q))
  }else{
   proposal.copy(q);
   q.lerpVectors(previous,proposal,Math.max(0,f-.047/Math.max(.048,proposal.distanceTo(previous))));
   // Keep the component parallel to the wall, including vertical travel.
   slide.subVectors(proposal,q).projectOnPlane(contact).add(q);
   if(impact(q,slide)===1)q.copy(slide);
   ctl.target.add(proposal.sub(q).negate());
   if(!walking()){orbitDelta.set(0,0);logZoom=0}
  }
 }
 if(impact(q,q)<1){ctl.target.add(proposal.subVectors(previous,q));q.copy(previous)}
 previous.copy(q);
 cam.lookAt(ctl.target)
}

const vec=([e,n,h])=>new THREE.Vector3(-e,h,n);
let panelWidth=0;let currentView;let tween,dirty=true,shadowFocus=new THREE.Vector3(1e5,0,0),lastSky=0,night=false;
function jump(key,instant=false){
 currentView=key;
 stopInput();const [from,at,baseFov]=views[key],fov=fitFov(baseFov);
 const dest=safePose(vec(from));
 const detour=impact(cam.position,dest)<1;
 const high=Math.max(86,cam.position.y,dest.y);
 tween={a:cam.position.clone(),b:dest,detour,high,c:ctl.target.clone(),d:vec(at),f:cam.fov,g:fov,start:performance.now(),ms:instant||matchMedia('(prefers-reduced-motion: reduce)').matches?0:1050};
 $('current').textContent=key==='Campus'?'Campus overview':names[key]||key;
 for(const b of $('shortcuts').children)b.setAttribute('aria-pressed',String(b.textContent===(names[key]||key)));
 for(const [,entries]of listRows)for(const [b,k]of entries)b.setAttribute('aria-pressed',String(k===key));
 dirty=true
}
const keys=new Set();
const placeGroups={'University':['Campus','Main gate','Campus parking','Entrance','Canopy','Entrance sign','Lower entrance','UIU','Field entrance','Ground hall','Field approach','Roof gardens','Rooftop','Roof plan','Signage','Canal wing','Brick wing','West gate','Main entry lane','Drop-off loop','Bike entry','Bike parking','Flower garden','Basement','South field','Sports hall','UIU Road','Shuttles','AC shuttle','Shuttle bays','Bus stand'],'Neighbourhood':['Mosque','Prayer hall entrance','Hospital','Drop-off','Hospital parking','Garage ramp','Hospital exit','Residence','Unimart HQ','Café Neptune','Java area','Java shop','Grove walk','Canal bank','Rickshaws','Village'],'Sports & roads':['Karting','Practice loop','Pit lane','Start line','From the track','Courtside','Dining terrace','Sports plaza','West bridge','Canal bridge','North canal','North road','UIU junction','Madani U-turn','Road view','Traffic','Madani Avenue','Madani','Divider','Earth lane','Canal','Waterfront','Horizon','Map']};
const compact=matchMedia('(max-width: 880px)'),motionOff=matchMedia('(prefers-reduced-motion: reduce)');
const listRows=[],places=$('nav'),drawer=$('drawer'),search=$('search');
const names={'Practice loop':'Dirt loop',Karting:'Go Kart',UIU:'Academic building','Brick wing':'West wing','Residence':'Residential area','Java area':'Jhao Bon','Divider':'Mosque junction','Earth lane':'Lane behind Neptune','Campus':'Campus overview'};
function setOpen(open){
 drawer.hidden=!open;dirty=true;
 $('choose').setAttribute('aria-expanded',String(open));
 if(open){stopInput();search.value='';filterPlaces();places.scrollTop=0}
}
let placeNumber=0;
for(const [group,keys] of Object.entries(placeGroups)){
 const title=document.createElement('h2');title.textContent=group;places.appendChild(title);
 const entries=[];
 for(const key of keys){
  const label=names[key]||key;
  const b=document.createElement('button');b.textContent=label;b.setAttribute('data-view',key);b.setAttribute('data-number',String(++placeNumber).padStart(2,'0'));b.setAttribute('aria-pressed','false');
  b.onclick=()=>{jump(key);setOpen(false);canvas.focus?.({preventScroll:true})};
  places.appendChild(b);entries.push([b,key,(label+' '+key+' '+group).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()]);
 }
 listRows.push([title,entries])
}
for(const key of ['Map','Karting','Courtside','UIU Road','AC shuttle','Shuttles']){
 const b=document.createElement('button');b.textContent=names[key]||key;
 b.onclick=()=>{jump(key);setOpen(false)};
 $('shortcuts').appendChild(b)
}
function filterPlaces(){
 const q=search.value.trim().replace(/go[ -]?(?:k|c)art(ing)?/i,'Karting').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 let n=0;
 for(const [title,entries]of listRows){
  let hits=0;
  for(const [b,key,index] of entries){b.hidden=!index.includes(q);if(!b.hidden)hits++}
  title.hidden=hits===0;n+=hits
 }
 $('none').hidden=n>0
}
search.oninput=filterPlaces;
search.onkeydown=e=>{if(e.key==='Enter'){for(const [,entries]of listRows)for(const [el]of entries)if(!el.hidden){el.onclick();return}}};
$('choose').onclick=()=>setOpen(drawer.hidden);

compact.addEventListener?.('change',()=>setOpen(false));
$('help').onclick=()=>{stopInput();$('guide').showModal()};
$('done').onclick=()=>$('guide').close();
canvas.addEventListener('pointerdown',()=>{if(!drawer.hidden)setOpen(false);canvas.focus?.({preventScroll:true})});

const movement=new Set(['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','Space','KeyC','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight']);
window.addEventListener('keydown',e=>{
 if(carLoading)return;
 if(driving){carKeys(e);return}
 if(e.key==='Escape'){if(mouseLook){stopInput();return}if(document.activeElement===search&&search.value){search.value='';filterPlaces()}else setOpen(false);return}
 if(e.ctrlKey||e.metaKey||e.altKey||$('guide').open||$('gallery')?.open||e.target===search)return;
 if(e.key==='/'){e.preventDefault();setOpen(true);search.focus?.();return}
 if(e.code==='KeyF'){
  if(!e.repeat){tween=null;setMouseLook(true);fly=!fly;showMode()}
  e.preventDefault();return
 }
 if(e.code==='Space'&&e.target?.closest?.('button,a,input'))return;
 if(e.repeat&&!keys.has(e.code))return;
 if(!movement.has(e.code))return;
 if(e.code.startsWith('Shift')){keys.add(e.code);return}
 if(!e.repeat&&!pointers.size&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code))setMouseLook(true);
 e.preventDefault();tween=null;keys.add(e.code)
});
window.addEventListener('keyup',e=>keys.delete(e.code));
/*controls*/
let tickTime=0;
function fitFov(fov){
 const a=innerWidth/innerHeight;
 if(currentView==='Map')return Math.min(145,2*Math.atan(Math.max(.65,.76/a))/rad);
 return Math.min(132,Math.atan(Math.tan(fov*rad/2)*Math.max(1,1.42/a))*2/rad)
}
function resize(){
 const w=innerWidth,h=innerHeight;
 cam.aspect=w/h;if(currentView)cam.fov=fitFov(views[currentView][2]);cam.updateProjectionMatrix();
 R.setPixelRatio(Math.min(devicePixelRatio,constrained?1.4:1.8,Math.sqrt((constrained?960000:2300000)/(w*h))));R.setSize(w,h,false);
 selectedLens=0;dirty=true;
}
window.addEventListener('resize',resize);
document.addEventListener('fullscreenchange',()=>{
 $('screenLabel').textContent=document.fullscreenElement?'Exit':'Expand';
 $('full').title=document.fullscreenElement?'Exit fullscreen':'Fullscreen'
});
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
const uiuNight=[C.win,C.galWin];
for(const m of uiuNight){m.emissiveMap=winNight;m.emissiveIntensity=0;m.needsUpdate=true}

const litSurfaces=new Map([[stairLight,.89],[C.lamp,1.21],[mosqueGlass,.41],[lit,.40],[glass,.045],[light,2],[brass,.22],[gold,.52],[limestone,.13],[signM,1.25],[C.darkGlass,.18],[lobby,.58],[lantern,1.83],[amber,.93],[pane,.26],[pane2,.084]]);
for(let m of litSurfaces.keys())if(m!==signM)m.emissive.set(0xffcb91);
for(const obj of world.children)if(obj.material.name.startsWith('Sign '))litSurfaces.set(obj.material,.81);
// Ground pools share one radial texture and one instanced draw at night.
const lampTexture=tex(128,128,g=>{
 const gradient=g.createRadialGradient(64,64,0,64,64,64);
 gradient.addColorStop(0,'#ffedc6');gradient.addColorStop(.42,'#8a7957');gradient.addColorStop(1,'#000');
 g.fillStyle=gradient;g.fillRect(0,0,128,128)
},false);
const poolLight=new THREE.MeshBasicMaterial({map:lampTexture,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
const poolsAt=[];
for(const [x,y,a] of mapData.lamp){
 if(!onMadani(a))poolsAt.push([x,y,.112,32])
}
for(const [x,,z] of avenueHeads)poolsAt.push([-x,z,.113,27]);
for(let i=0;i<mapData.track.length;i+=8){
 const [x,y]=mapData.track[i];poolsAt.push([x,y,.152,25])
}
for(let [x,y]of [[427,204],[431,171],[461,190],[436,53],[440,19]])poolsAt.push([x,y,.22,38]);
for(let [x,y]of [[516,170],[516,122],[-19,-250],[12,-162],[34,-165],[54,-157],[-15,-237],[-21,-265],[-100,103],[-76,98],[-69,67],[-62,35],[-54,4],[-47,-26],[-40,-60],[-33,-91],[-26,-122],[-19,-153]])poolsAt.push([x,y,.148,25]);
poolsAt.push([32,-278,.164,18]);
// One shared pool batch lights the canopy and the recessed landings.
for(const [x,y,z,size] of [[-11,.26,-40,9],[6,.26,-40,9],[-2,4.25,-38,10],
  [-2,.22,-54.7,8],[-10,.17,42,6],[8,4.28,38,8],[-10,.164,32,8],
  [-10,.64,12,11],[-4,.64,0,13],[5,.64,-14,12],[6,.64,-23,8],[-13,.213,-45.31,6]]){
 const at=S.localToWorld(new THREE.Vector3(x,y,z));
 poolsAt.push([-at.x,at.z,at.y,size])
}
const groundLights=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),poolLight,poolsAt.length);
groundLights.frustumCulled=false;groundLights.renderOrder=2;
poolsAt.forEach(([x,y,z,d],i)=>groundLights.setMatrixAt(i,new THREE.Matrix4().makeScale(d,1,d).setPosition(-x,z,y)));
root.add(groundLights);
// Small additive lamps use depth testing and one shared mesh. No point lights
// or per-lamp shadow maps on the avenue.
const lampBloom=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
 transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{power:{value:0}},
 vertexShader:`varying vec2 v;varying float fade;
 void main(){
  vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
  fade=1.-smoothstep(110.,340.,-center.z);
  v=position.xy*2.;
  center.xy+=position.xy*vec2(3.7,3.15);center.z+=.13;
  gl_Position=projectionMatrix*center;
 }`,
 fragmentShader:`varying vec2 v;varying float fade;uniform float power;
 void main(){
  float q=dot(v,v);
  gl_FragColor=vec4(vec3(1.,.824,.565)*(.35*exp2(-5.7*q)+.81*exp2(-58.*q)),power*fade);
 }`
}),avenueHeads.length);
avenueHeads.forEach((pos,i)=>lampBloom.setMatrixAt(i,new THREE.Matrix4().makeTranslation(...pos)));
lampBloom.frustumCulled=false;lampBloom.renderOrder=3;root.add(lampBloom);
const tones=[0xfffcf5,0xb0ccff,0xe7f2ff,0x91b2ed,0xd4e3ef,0x202a40,0xff9a52,0xffb590,0xe5d8c6,0x7584a6,0xe49473,0xb0766b].map(v=>new THREE.Color(v));
let twilight=null;
function lightAt(f){
 skyU.night.value=f;
 const smooth=THREE.MathUtils.smoothstep;
 const dusk=skyU.dusk.value=smooth(f,.15,.54)*(1-smooth(f,.54,.86));
 const solar=skyU.solarAxis.value,lunar=skyU.lunarAxis.value;
 solar.set(-.78,1.078-1.34*smooth(f,0,.68),-.627).normalize();
 lunar.set(.56,-.21+1.14*smooth(f,.51,1),.83).normalize();
 if(quietHours!==(f>=.58)){
  setNightTraffic(f>=.58);
  R.shadowMap.needsUpdate=true;
  selectedLens=0
 }
 const glow=smooth(f,.4,.8),moon=smooth(f,.61,1),day=1-smooth(f,.11,.6);
 sun.color.copy(tones[0]).lerp(tones[6],dusk).lerp(tones[1],moon);
 sun.intensity=.704*day+.245*moon;
 hemi.color.copy(tones[2]).lerp(tones[7],dusk*.52).lerp(tones[3],glow);
 hemi.groundColor.copy(tones[8]).lerp(tones[11],dusk*.49).lerp(tones[9],glow);
 hemi.intensity=.916+.122*day-.467*smooth(f,.22,.89);
 root.fog.color.copy(tones[4]).lerp(tones[5],f).lerp(tones[10],dusk*.75);
 groundLights.visible=lampBloom.visible=glow>0;
 lampBloom.material.uniforms.power.value=glow*.91;
 poolLight.opacity=glow*.38;
 for(const m of uiuNight){m.color.setScalar(1-f*.82);m.emissiveIntensity=.68*glow}
 for(const [m,v] of litSurfaces)m.emissiveIntensity=v*glow;
 signM.emissiveIntensity+=.17*(1-glow);
 for(const p of illumination)p.intensity=p.userData.power*glow;
 dirty=true
}
$('time').onclick=()=>{
 night=!night;$('lightLabel').textContent=night?'Night':'Day';$('time').title=night?'Switch to daylight':'Switch to night';$('time').setAttribute('aria-pressed',String(night));
 twilight={from:skyU.night.value,to:Number(night),start:performance.now(),ms:motionOff.matches?0:2100};
 if(!twilight.ms){lightAt(twilight.to);twilight=null}
};
function changeLight(t){
 if(!twilight)return;
 const f=THREE.MathUtils.smoothstep(t,twilight.start,twilight.start+twilight.ms);
 lightAt(THREE.MathUtils.lerp(twilight.from,twilight.to,f));if(f===1)twilight=null
}

const pins=['Courtside','Karting','UIU','Hospital','Mosque','Unimart HQ','Café Neptune','Java area','Village'].map(k=>{
 const b=document.createElement('button');b.className='pin';b.hidden=true;b.textContent=k==='Karting'?'Go Kart':k==='Java area'?'Jhao Bon':k;b.onclick=()=>{jump(k);if(compact.matches)setOpen(false)};document.body.appendChild(b);return [b,vec(views[k][1])]
});
function placePins(){
 const rects=[];
 for(const [b,anchor] of pins){
  if(currentView!=='Map'||tween||compact.matches&&!drawer.hidden){if(!b.hidden)b.hidden=true;continue}
  const pos=anchor.clone().project(cam),x=(1+pos.x)*innerWidth/2,y=(1-pos.y)*innerHeight/2;
  const hide=pos.z>1||pos.z< -1||x<panelWidth+42||x>innerWidth-42||y<101||y>innerHeight-40||compact.matches&&(y<(innerHeight<450?228:262)&&x>innerWidth-96||y>innerHeight-166&&(x<142||x>innerWidth-142))||rects.some(([u,v])=>Math.abs(u-x)<(innerWidth<360?69:82)&&Math.abs(v-y)<32);
  if(b.hidden!==hide)b.hidden=hide;
  if(!hide){
   const left=Math.round(x),top=Math.round(y);
   if(b.px!==left||b.py!==top){b.px=left;b.py=top;b.style.transform='translate3d('+left+'px,'+top+'px,0) translate(-50%,-118%)'}
   rects.push([x,y])
  }
 }
}
/*optimize*/
/*motor*/
/*headlights*/
/*handling*/
/*porsche*/
/*drive*/

let weatherTime=0;
function frame(t){
 requestAnimationFrame(frame);if(document.hidden)return;
 if(driving&&drivePaused&&!dirty&&!twilight){tickTime=t;lastSky=t;return}
 const dt=tickTime?Math.min(.067,Math.max(0,(t-tickTime)*.001)):0;
 tickTime=t;changeLight(t);if(!driving)walkCamera(dt);
 if(live&&!drivePaused)weatherTime+=dt;
 const touring=!!tween;
 if(tween){
  const v=tween,k=v.ms?Math.min(1,Math.max(0,(t-v.start)/v.ms)):1,a=k*k*(3-2*k);
  if(v.detour){
   const m=THREE.MathUtils.smoothstep(k,.26,.74);
   cam.position.lerpVectors(v.a,v.b,m);
   cam.position.y=k<.5?THREE.MathUtils.lerp(v.a.y,v.high,THREE.MathUtils.smoothstep(k,0,.26)):THREE.MathUtils.lerp(v.high,v.b.y,THREE.MathUtils.smoothstep(k,.74,1));
  }else{
   cam.position.lerpVectors(v.a,v.b,a);cam.position.y+=Math.sin(a*Math.PI)*Math.min(88,v.a.distanceTo(v.b)*.24)
  }
  ctl.target.lerpVectors(v.c,v.d,a);cam.fov=v.f+(v.g-v.f)*a;cam.updateProjectionMatrix();dirty=true;if(k>=1)tween=null
 }

 const cadence=1000/(constrained?30:60);
 if(!driving&&!dirty&&!twilight&&(!live||t-lastSky<cadence-1))return;
 playerObstacle=driving&&!waitingForGap?player.c:null;
 if(live&&!drivePaused){
  // Keep merge order and gap checks independent of monitor refresh rate.
  trafficDebt+=THREE.MathUtils.clamp((t-lastSky)*.001,0,.1);
  while(trafficDebt>=trafficStep){drive(trafficStep);trafficDebt-=trafficStep}
 }
 if(driving)drivingFrame(dt);else if(dirty)protectCamera(touring);
 const distance=cam.position.distanceTo(ctl.target);

 const broad=distance>250;
 root.fog.density=driving?1.50/driveRange:.00098/(1+.88*THREE.MathUtils.smoothstep(cam.position.y,60,830));
 cam.near=Math.min(6,Math.max(.12,cam.position.y*.019),distance*.14);
 const inset=driving||drawer.hidden||compact.matches?0:Math.min(308,Math.max(241,innerWidth*.205));
 if(inset!==panelWidth)selectedLens=0;
 panelWidth=inset;
 if(inset){
  cam.setViewOffset(innerWidth,innerHeight,-inset/2,currentView==='Map'?-30:0,innerWidth,innerHeight);
  cam.zoom=Math.min(1,(innerWidth-inset-56)/innerHeight/(currentView==='Map'?1.22:1.46));
 }else if(!driving&&currentView==='Map'){
  // Reserve the top bar when projecting labels on short landscape screens.
  cam.setViewOffset(innerWidth,innerHeight,0,-30,innerWidth,innerHeight);cam.zoom=1
 }else{cam.clearViewOffset();cam.aspect=innerWidth/innerHeight;cam.zoom=1}
 cam.updateProjectionMatrix();
 const nearCampus=distance<190&&Math.hypot(ctl.target.x+19.45,ctl.target.z+104.16)<59;
 const size=cam.position.y>460?730:broad?460:distance<45&&nearCampus?59:distance<60?85:nearCampus?102:205;
 const focus=proposal.copy(ctl.target);
 if(focus.y>80||focus.y<0)focus.lerpVectors(cam.position,ctl.target,Math.min(1,70/distance));
 focus.y=THREE.MathUtils.clamp(focus.y,0,55);
 // During a flight keep the existing shadow projection until arrival.
 if(!tween&&(sun.shadow.camera.right!==size||shadowFocus.distanceTo(focus)>size*.36||R.shadowMap.needsUpdate)){
  shadowFocus.copy(focus);sun.target.position.copy(shadowFocus);sun.position.copy(shadowFocus).add(quietHours?new THREE.Vector3(402,668,593):new THREE.Vector3(-420,580,-338));
  Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:10,far:1640});sun.shadow.camera.updateProjectionMatrix();R.shadowMap.needsUpdate=true
 }
 cam.updateMatrixWorld();
 if(dirty||R.shadowMap.needsUpdate){
  selectGeometry(R.shadowMap.needsUpdate);placePins()
 }
 if(dirty||live)drawTraffic();
 const tangent=Math.tan(cam.fov*rad/2)/cam.zoom;
 skyU.lens.value.set(innerWidth/innerHeight*tangent,tangent);
 skyU.basis.value.setFromMatrix4(cam.matrixWorld);
 skyU.offset.value=panelWidth/innerWidth;
 skyU.clock.value=weatherTime;
 stepClouds(weatherTime);
 ripples.uniforms.density.value=root.fog.density;
 R.render(root,cam);

 statusEl.hidden=true;dirty=false;lastSky=t
}
setOpen(false);lightAt(0);resize();
const requested=typeof location==='undefined'?'':new URLSearchParams(location.search).get('view');
const initialView=requested==='practice-loop'?'Practice loop':(requested==='jiaowan'||requested?.startsWith('java-area'))?'Java area':Object.keys(views).find(k=>(names[k]||k).toLowerCase().replaceAll(' ','-')===requested);
jump(initialView||'Campus',true);
if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('live')==='1')$('live').onclick();
if(typeof location!=='undefined'&&['127.0.0.1','localhost'].includes(location.hostname)){
 const stored=sessionStorage.getItem('uiuPose');sessionStorage.removeItem('uiuPose');
 if(stored&&!initialView)try{const v=JSON.parse(stored);if(Object.hasOwn(views,v.key)){jump(v.key,true);if(v.night)$('time').onclick();if(v.live)$('live').onclick();if(v.eye?.length===3&&v.at?.length===3){tween.b.copy(safePose(new THREE.Vector3(...v.eye)));tween.d.set(...v.at);tween.g=v.fov}}}catch{}
 window.getCampusPose=()=>({key:currentView,eye:cam.position.toArray(),at:ctl.target.toArray(),night,live,fov:cam.fov})
}
function startScene(){
 // Upload the bus atlas and signs before the first flight into the gate.
 if(R.initTexture){
  const textures=new Set([lampTexture]);
  for(const {o} of allDraws)for(const texture of [o.material.map,o.material.emissiveMap,o.material.bumpMap])
   if(texture?.image)textures.add(texture);
  for(const texture of textures)R.initTexture(texture)
 }
 const gl=R.getContext?.(),asyncLink=gl?.getExtension('KHR_parallel_shader_compile');
 if(!asyncLink||!R.compile){requestAnimationFrame(frame);return}
 R.deferUniforms=true;
 R.debug.checkShaderErrors=false;
 try{R.compile(root,cam)}finally{R.deferUniforms=false;R.debug.checkShaderErrors=true}
 const programs=R.info.programs.map(p=>p.program);
 function ready(){
  if(programs.some(p=>!gl.getProgramParameter(p,asyncLink.COMPLETION_STATUS_KHR))){
   requestAnimationFrame(ready);return
  }
  for(const p of programs)if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)||'Could not prepare the campus shaders.');
  requestAnimationFrame(frame)
 }
 ready()
}
startScene();

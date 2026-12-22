// Grain for moving patches of light on the road and the original scene seed.
const volumeNoise=new Uint8Array(256*256*4);
for(let i=0;i<65536;i++)volumeNoise[i*4]=Math.floor(rand()*256);
for(let y=0;y<256;y++)for(let x=0;x<256;x++)volumeNoise[(256*y+x)*4+1]=volumeNoise[(((y+17)&255)*256+((x+37)&255))*4];
const noiseTex=new THREE.DataTexture(volumeNoise,256,256,THREE.RGBAFormat);noiseTex.minFilter=noiseTex.magFilter=THREE.LinearFilter;noiseTex.wrapS=noiseTex.wrapT=THREE.RepeatWrapping;noiseTex.needsUpdate=true;
const sunVector=new THREE.Vector3(-.906,.867,.47).normalize();
const skyU={field:{value:noiseTex},wind:{value:new THREE.Vector3()},offset:{value:0},basis:{value:new THREE.Matrix3()},lens:{value:new THREE.Vector2()},
 night:{value:0},clock:{value:0},eye:{value:cam.position},skylineHaze:{value:root.fog.color},
 solarAxis:{value:new THREE.Vector3()},lunarAxis:{value:new THREE.Vector3()},dusk:{value:0}};
const atmosphere=`
 uniform vec3 solarAxis,lunarAxis;
 uniform vec3 skylineHaze;
 uniform float dusk;
 vec3 aerialLight(vec3 d,vec3 origin){
  float u=max(0.,d.y),s=max(0.,dot(d,solarAxis)),m=max(0.,dot(d,lunarAxis));
  float air=exp2(-u*6.32);
  vec3 horizon=mix(vec3(.744,.879,.954),vec3(.116,.156,.241),night);
  horizon=mix(horizon,mix(vec3(.892,.543,.46),vec3(1.,.723,.462),s*s),dusk*.94);
  vec3 zenith=mix(vec3(.088,.272,.613),vec3(.014,.027,.078),night);
  vec3 radiance=mix(zenith,horizon,air);
  radiance+=vec3(-.054,.076,.123)*(1.-night)*(1.-dusk)*smoothstep(.004,.132,u)*(1.-smoothstep(.132,.62,u));
  float sunlight=1.-smoothstep(.46,.69,night);
  vec3 direct=mix(vec3(1.,.756,.409),vec3(1.,.515,.265),dusk);
  float aureole=.142*pow(s,7.)+.362*pow(s,62.)+.8*pow(s,327.);
  radiance+=sunlight*(direct*aureole+vec3(1.,.96,.81)*1.14*smoothstep(.99972,.99991,s));
  float lunar=smoothstep(.57,.92,night);
  radiance+=lunar*vec3(.65,.815,1.)*(.23*pow(m,62.)+.91*smoothstep(.99976,.99988,m));
  if(u>.041){
   // Fine ice streaks high above the banks. Project in world space so
   // there is no angular seam or stretching at the zenith.
   vec2 p=(origin.xz*.000019+d.xz*.117/u+clock*vec2(.000104,.000052))*vec2(1.,3.4);
   vec2 wisps=texture2D(field,p*.27).rg;
   float strand=texture2D(field,p*.64+wisps.r*.003).g;
   float ice=smoothstep(.665,.97,wisps.x*.54+wisps.y*.28+strand*.18);
   radiance+=vec3(.31,.21,.123)*ice*smoothstep(.065,.45,u)*(1.-night)*.21;
  }
  // A bank of smaller, broken clouds at the edge of the district.
  if(u>.02&&u<.31){
   vec2 xz=d.xz/(u+.06)+clock*.00093;
   vec2 brush=texture2D(field,xz*vec2(.007,.013)).rg;
   float line=texture2D(field,xz*.039).g;
   float cover=smoothstep(.48,.67,brush.x*.54+brush.y*.29+line*.17);
   float depth=smoothstep(.021,.088,u)*(1.-smoothstep(.122,.31,u));
   vec3 cloud=mix(vec3(.655,.747,.872),vec3(1.,.976,.901),smoothstep(.55,.84,brush.x));
   radiance=mix(radiance,cloud,cover*depth*(1.-night)*.47);
  }
  return mix(skylineHaze,radiance,smoothstep(.0,.111,u));
 }`;
/*water*/
const screenVertex='varying vec2 xy;void main(){xy=position.xy;gl_Position=vec4(position.xy,1.,1.);}';
const skyPlane=new THREE.PlaneGeometry(2,2);


// Real world-space volumes. Each voxel holds extinction and the fraction
// of sunlight that reached it. Sampling along the view ray exposes different
// layers as the camera or wind moves. All banks share one instanced draw.
function makeCloudField(){
 const X=160,Y=80,Z=64;
 const native3D=R.capabilities.isWebGL2;
 const bytes=atob('CLOUD_VOLUME');
 const cells=new Uint8Array(X*Y*Z*3*2);
 for(let i=0,j=0;i<bytes.length;){
  const v=bytes.charCodeAt(i++);
  if(v){
   cells[j++]=(v>>4)*17;cells[j++]=Math.round((v>>4)*(v&15)*17/15)
  }else j+=2*(bytes.charCodeAt(i++)+256*bytes.charCodeAt(i++))
 }
 let texture;
 if(native3D){
  texture=new THREE.DataTexture3D(cells,X,Y,Z*3);
  texture.format=THREE.RGFormat;texture.internalFormat='RG8';
 }else{
  // WebGL 1 has no 3D texture sampler. Tile the same 192 slices and
  // interpolate adjacent slices explicitly using the two available channels.
  const tiled=new Uint8Array(cells.length);
  for(let k=0;k<Z*3;k++)for(let j=0;j<Y;j++){
   const offset=(k*Y+j)*X*2;
   tiled.set(cells.subarray(offset,offset+2*X),((Math.floor(k/12)*Y+j)*12+k%12)*X*2)
  }
  texture=new THREE.DataTexture(tiled,12*X,16*Y,THREE.LuminanceAlphaFormat)
 }
 texture.minFilter=texture.magFilter=THREE.LinearFilter;
 texture.generateMipmaps=false;texture.needsUpdate=true;
 const banks=[];
 function bank(heading,distance,base,width,height,depth,type){
  const a=heading*rad,s=Math.sin(a),c=Math.cos(a);
  const side=sunVector.x*c+sunVector.z*s;
  const near=-sunVector.x*s+sunVector.z*c;
  banks.push({distance,values:[distance*s,base+height*.5,-distance*c,type,width,height,depth,heading*.117,c,s,side>0?-1:1,near>0?1:-1]})
 }
 // Separate the formations in both azimuth and altitude.
 for(const row of [
  [17,8320,780,7040,3810,3540,0],[-12,9280,1650,3700,1670,1560,2],
  [-42,6430,1430,4860,2470,2250,1],[-80,8640,1210,3910,1890,1640,2],
  [-109,8540,1010,6370,3120,2930,0],[-146,7960,1120,4510,2200,2120,1],
  [169,7650,1350,5270,2380,2270,1],[139,9650,1360,4950,2600,2140,0],
  [112,6550,1080,3020,1670,1510,2],[72,9630,1270,6260,3420,2790,0],
  [48,5640,1290,2970,1630,1300,1],
  [-28,4210,1710,3490,1850,1620,0],[41,4300,1830,2730,1320,1360,1],
  [-132,4570,1790,3450,1720,1640,0],[97,4060,2100,2790,1470,1510,2],
  [176,3780,1680,2550,1310,1240,1],[-72,2880,2370,1740,870,920,2],
  [8,1950,2580,2940,1380,1690,1],[132,1760,2590,2480,1210,1650,0],
  [-105,1220,2910,2260,960,1540,2],[26,310,3710,2490,990,2070,0]
 ])bank(...row);
 for(let i=0;i<9;i++)bank(40.27*i-9,16300+2220*Math.sin(i*13),960+320*Math.sin(i*4),
  5450+1480*Math.cos(i*7),2830+690*Math.sin(i*5),2450,i%3);
 banks.sort((a,b)=>b.distance-a.distance);
 const box=new THREE.BoxGeometry(),geo=new THREE.InstancedBufferGeometry();
 geo.setIndex(box.index);geo.setAttribute('position',box.attributes.position);
 const batch=new THREE.InstancedInterleavedBuffer(Float32Array.from(banks.flatMap(b=>b.values)),12,1);
 for(const [i,name] of ['centre','span','axes'].entries())
  geo.setAttribute(name,new THREE.InterleavedBufferAttribute(batch,4,i*4));
 geo.instanceCount=banks.length;
 const material=new THREE.ShaderMaterial({
  uniforms:{...skyU,volume:{value:texture}},transparent:true,depthWrite:false,
  vertexShader:`
  attribute vec4 centre,span,axes;
  uniform vec3 wind;
  uniform float clock;
  varying vec3 eyeLocal,toPoint,worldRay;
  varying vec4 params;
  void main(){
   float phase=span.w;
   float swell=sin(clock*.017+phase);
   vec3 size=span.xyz*vec3(1.+.014*swell,1.+.061*swell,1.);
   vec3 origin=centre.xyz+wind*(.57+min(.86,centre.y*.00027));
   origin.y+=.5*(size.y-span.y);
   vec3 offset=cameraPosition-origin;
   vec3 side=vec3(axes.x,0.,axes.y),back=vec3(-axes.y,0.,axes.x);
   vec3 mirror=vec3(axes.z,1.,axes.w);
   eyeLocal=vec3(dot(offset,side),offset.y,dot(offset,back))/size*mirror+.5;
   vec3 bound=position;
   bound.y=(position.y+.5)*(centre.w>1.5?.68:centre.w>.5?.82:1.)-.5;
   toPoint=bound*mirror+.5-eyeLocal;
   vec3 delta=bound*size;
   worldRay=delta.x*side+delta.z*back+vec3(0.,delta.y,0.)-offset;
   params=vec4(centre.w,phase,length(offset)*.000059,swell);
   gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*worldRay,1.);
   gl_Position.z=gl_Position.w;
  }`,
  fragmentShader:`
  uniform float night,dusk,clock;
  uniform vec3 solarAxis,lunarAxis;
  uniform sampler2D field;
  varying vec3 eyeLocal,toPoint,worldRay;
  varying vec4 params;
  // Third-axis interpolation keeps detail fixed to the cloud at every angle.
  float weatherNoise(vec3 p){
   vec3 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   vec2 pair=texture2D(field,(i.xy+f.xy+vec2(37.,17.)*i.z+.5)/256.).rg;
   return mix(pair.x,pair.y,f.z)-.5;
  }
  ${native3D?`
   uniform highp sampler3D volume;
   vec2 sampleAir(vec3 p){
    return texture(volume,vec3(p.xy,(p.z+params.x)/3.)).rg;
   }`:`
   uniform sampler2D volume;
   vec2 slice(vec2 p,float i){
    return texture2D(volume,(p+vec2(mod(i,12.),floor(i/12.)))/vec2(12.,16.)).ra;
   }
   vec2 sampleAir(vec3 p){
    float z=(p.z+params.x)*64.-.5;
    return mix(slice(p.xy,floor(z)),slice(p.xy,floor(z)+1.),fract(z));
   }`}
  void main(){
   vec3 ray=normalize(worldRay);
   vec3 inverseRay=1./(toPoint+vec3(.0000001));
   vec3 travel=max(-eyeLocal*inverseRay,(1.-eyeLocal)*inverseRay);
   float extent=min(min(travel.x,travel.y),travel.z)-1.;
   if(extent<=.001||ray.y<.008)discard;
   vec3 line=toPoint*extent;
   vec3 nearPoint=eyeLocal+toPoint;
   vec3 metric=vec3(2.,1.,.8);
   float shape=length(line*metric);
   const int steps=${native3D?(constrained?12:21):10};
   float samples=float(steps)-smoothstep(.6,.9,params.z)*4.;
   vec3 stride=line/samples;
   vec3 at=nearPoint+stride*.5;
   vec3 shear=vec3(.017,0.,.026)*params.w;
   at+=shear*at.y;
   stride+=shear*stride.y;
   vec3 flow=vec3(-.062,-.104,.031)*clock+vec3(params.y*2.);
   float amount=min(1.,shape*(23./samples));
   float alpha=0.,light=0.,layer=0.;
   for(int i=0;i<steps;i++){
    vec3 p=at;

    vec2 voxel=sampleAir(clamp(p,vec3(.004,.008,.009),vec3(.996,.992,.991)));
    if(voxel.x>.007){
     vec3 local=p*metric;
     float erosion=weatherNoise(local*32.+flow);
     ${constrained?'':'erosion+=.32*weatherNoise(local*81.+flow*1.72);'}
     float density=smoothstep(.076,.93,voxel.x+erosion*.55);
     float weight=(1.-alpha)*density*amount;
     alpha+=weight;
     layer+=weight*at.y;
     light+=weight*(voxel.y/max(.08,voxel.x)+.133*erosion);
     if(alpha>.987)break;
    }
    if(float(i)+1.>=samples)break;
    at+=stride;
   }
   if(alpha<.008)discard;
   float level=layer/alpha;
   // The broad painted shadow and smaller lit planes share the volume
   // coordinates. No texture projection at the horizon or zenith.
   float energy=light/alpha+.205*level;
   energy+=.072*weatherNoise((nearPoint+.26*line)*metric*9.+flow*.29);
   alpha=mix(alpha,smoothstep(.045,.801,alpha),.47);
   float sun=max(0.,dot(solarAxis,ray));
   float silver=pow(sun,15.)*(1.-alpha*.74);
   float lit=.41*smoothstep(.035,.96,energy)+.335*smoothstep(.48,.62,energy)+.255*smoothstep(.167,.324,energy);
   vec3 color=mix(vec3(.507,.627,.786),vec3(.94,.948,.975),lit);
   color=mix(color,vec3(1.,.982,.909),smoothstep(.647,.929,energy));
   color+=vec3(.498,.336,.171)*silver;
   color+=vec3(.052,.051,.046)*(1.-alpha);
   color=mix(color,vec3(.431,.337,.507)+vec3(.583,.429,.232)*lit,dusk);
   vec3 moon=vec3(.049,.072,.124)+vec3(.107,.133,.186)*lit;
   moon+=vec3(.18,.21,.266)*pow(max(0.,dot(lunarAxis,ray)),16.)*(1.-.78*alpha);
   color=mix(color,moon,smoothstep(.56,.93,night));
   vec3 air=mix(vec3(.619,.815,.955),vec3(.115,.157,.232),night);
   air=mix(air,vec3(.938,.612,.468),dusk*.91);
   float distanceFade=smoothstep(.46,1.13,params.z);
   float lower=1.-smoothstep(.045,.195,ray.y);
   alpha*=smoothstep(.036,.112,ray.y)*(.997-.22*distanceFade)*(1.-.26*night);
   gl_FragColor=vec4(mix(color,air,.188*distanceFade+.48*lower),alpha);
  }`
 });
 const mesh=new THREE.Mesh(geo,material);
 mesh.name='Cumulus';mesh.renderOrder=-100;mesh.frustumCulled=false;root.add(mesh);
 function update(t){
  skyU.wind.value.set(1510*Math.sin(.00105*t),0,910*Math.sin(.00113*t))
 }
 return {update,mesh}
}
const cumulus=makeCloudField();
const updateCanalSky=makeCloudMirror(cumulus.mesh);

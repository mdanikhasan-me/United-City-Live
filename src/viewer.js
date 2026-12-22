'use strict';
const $=k=>document.getElementById(k),canvas=$('c'),statusEl=$('status');
window.addEventListener('error',e=>{statusEl.hidden=false;statusEl.textContent=e.message||'This scene requires WebGL.'});
const driveRange=677;
const R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
// Only WebGL 1 needs the compatibility path. Device hints and frame
// timings never change a running game's rendering settings.
const constrained=R.capabilities.isWebGL2===false;
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const root=new THREE.Scene(),S=new THREE.Group(),cam=new THREE.PerspectiveCamera(46,1,.38,6500),ctl={target:new THREE.Vector3()};
const hemi=new THREE.HemisphereLight(0xfffaff,0xc2b6a2,.67),sun=new THREE.DirectionalLight(0xffedd1,1.01);root.add(hemi,sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.setScalar(constrained?1024:2048);sun.shadow.bias=-.00012;sun.shadow.normalBias=.047;
// Interpolate the four adjacent depth comparisons on WebGL 1.
// This keeps a filtered edge without r128's sixteen-tap PCF kernel.
if(constrained){
 const source=THREE.ShaderChunk.shadowmap_pars_fragment;
 const start=source.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
 const end=source.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',start);
 if(start>=0&&end>start)THREE.ShaderChunk.shadowmap_pars_fragment=source.slice(0,start)+`
  #elif defined( SHADOWMAP_TYPE_PCF_SOFT )
   vec2 texel=1./shadowMapSize;
   vec2 f=fract(shadowCoord.xy*shadowMapSize-.5);
   vec2 uv=shadowCoord.xy-f*texel;
   float z=shadowCoord.z;
   shadow=mix(
    mix(texture2DCompare(shadowMap,uv,z),texture2DCompare(shadowMap,uv+vec2(texel.x,0.),z),f.x),
    mix(texture2DCompare(shadowMap,uv+vec2(0.,texel.y),z),texture2DCompare(shadowMap,uv+texel,z),f.x),f.y);
  `+source.slice(end)
}

const haze={value:new THREE.Vector2(650,1490)};
root.fog=new THREE.Fog(0xb5d0e0,haze.value.x,haze.value.y);
// Camera depth alone leaves an extra strip of city visible at both edges
// of an ultrawide shot. Use the actual eye distance, evaluated per pixel
// for large surfaces so a wide road triangle cannot fog the foreground.
THREE.ShaderChunk.fog_fragment=THREE.ShaderChunk.fog_fragment.replace(
 'smoothstep( fogNear, fogFar, fogDepth )',
 `smoothstep( fogNear, fogFar,
 #ifdef STANDARD
 length(vViewPosition)
 #else
 fogDepth
 #endif
 )`);
/*MODEL*/


// Mottled vegetation, chalk, asphalt and field textures
function grain(scale){
 const t=tex(512,512,(ctx,w,h)=>{
 ctx.fillStyle='#ddd';ctx.fillRect(0,0,w,h);
 for(let n of [8,32,128,512]){
  let a=document.createElement('canvas');a.width=a.height=n;let g=a.getContext('2d');
  const img=g.createImageData(n,n),p=img.data;
  for(let j=0;j<p.length;j+=4){p[j]=p[j+1]=p[j+2]=rand()*135+120|0;p[j+3]=255}
  g.putImageData(img,0,0);
  ctx.globalAlpha=n===512?.32:.28;ctx.drawImage(a,0,0,w,h)
 }
 });t.repeat.set(scale,scale);return t
}
green.map=grain(.23);lawn.map=grain(.52);lawn.color.set(0x69903c);green.color.set(0x5b8041);
const gritTex=grain(3.8);
const parkTrail=world.children.find(o=>o.name==='Jhao Bon trails').material;
parkTrail.map=gritTex;parkTrail.color.set(0xb2966e);
// Map the wheel marks once in metres. The finer earth grain repeats independently.
workRoad.map=workRoad.bumpMap=gritTex;workRoad.bumpScale=.064;
workRoad.aoMap=tex(constrained?1024:2048,constrained?512:1024,(g,w,h)=>{
 const saved=seed;seed=729;
 g.fillStyle='#b1a191';g.fillRect(0,0,w,h);
 g.setTransform(w/320,0,0,-h/200,380*w/320,64*h/200);
 g.lineJoin=g.lineCap='round';
 for(const route of [
  [[-134.5,-131],[-142,-88],[-153,-37],[-154,2],[-151,44],[-142,57]],
  [[-66,-35],[-102,-38],[-153,-37],[-198,1],[-244,32],[-270,38],[-316,36],[-367,31]],
  [[-226,-124],[-229,-97],[-238,-54],[-244,-29],[-245,-16],[-269,9],[-324,21]]
 ]){
  for(let k=-1;k<12;k++){
   const shift=k<0?0:(k%2?1:-1)*rr(.71,1.02)+rr(-.24,.24);
   g.beginPath();
   for(let j=1;j<route.length;j++){
    const [x,y]=route[j-1],[X,Y]=route[j],dx=X-x,dy=Y-y,l=Math.hypot(dx,dy);
    for(let i=0;i<=Math.ceil(l);i++){
     const t=i/Math.ceil(l),v=shift+.16*Math.sin((x+dx*t+y+dy*t)*.27)+rr(-.065,.065);
     g.lineTo(x+dx*t-v*dy/l,y+dy*t+v*dx/l)
    }
   }
   g.lineWidth=k<0?4.4:rr(.12,.55);
   g.strokeStyle=k<0?'#ffffffbc':k%3?'#140e072e':'#fff0cc42';g.stroke()
  }
 }
 seed=saved
});
workRoad.aoMap.flipY=true;
// The canal now shares the sky and current field. Preserve the original
// seeded street and sky patterns without drawing a second unused water map.
for(let i=0;i<50000;i++)rand();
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
 g.fillStyle='#807971';g.fillRect(0,0,n,n);
 for(let j=0;j<32;j++)for(let i=-1;i<16;i++){
  const x=i*32+16*(j%2),y=j*16,c=165+(rand()*29|0);
  g.fillStyle='#dfd8c7';g.fillRect(x+.5,y+.5,31,15);
  g.fillStyle='#88847f';g.fillRect(x+1.6,y+1.65,30,14);
  g.fillStyle='rgb('+c+','+(c-5)+','+(c-12)+')';g.fillRect(x+1.32,y+1.45,28.85,12.8)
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
const foliageTex=grain(1);
for(const m of leaves){m.flatShading=false;m.side=THREE.DoubleSide}
C.lawn.map=foliageTex;C.grass.map=foliageTex;
const pm=new THREE.PMREMGenerator(R),envScene=new THREE.Scene();envScene.background=new THREE.Color(0x9ab7ca);
const envFloor=new THREE.Mesh(new THREE.PlaneGeometry(90,90),new THREE.MeshBasicMaterial({color:0x575540}));envFloor.rotation.x=-Math.PI/2;envFloor.position.y=-2;envScene.add(envFloor);
const reflector=new THREE.Mesh(new THREE.SphereGeometry(1,16,8),new THREE.MeshBasicMaterial({color:0xffffff}));reflector.position.set(-4,3,-3);reflector.material.color.multiplyScalar(2.56);envScene.add(reflector);
const env=pm.fromScene(envScene).texture;pm.dispose();
for(const m of [pane,pane2,lobby,mosqueGlass,gold,brass,bronze,glass,lit,C.win,C.darkGlass,C.glass,C.galWin,C.entranceMetal]){m.envMap=env;m.envMapIntensity=m===gold?.406:m===C.entranceMetal?.44:.19}
/*sky*/
/*bloom*/
const sky=new THREE.ShaderMaterial({depthWrite:false,uniforms:skyU,vertexShader:screenVertex,fragmentShader:`
varying vec2 xy;
uniform mat3 basis;
uniform vec2 lens;
uniform float night,offset;
uniform vec3 eye;
uniform sampler2D field;
uniform float clock;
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
const rim=new THREE.RingGeometry(1490,8500,96,18).rotateX(-Math.PI/2);
const rimPos=rim.attributes.position;
for(let i=0;i<rimPos.count;i++){
 const x=rimPos.getX(i),z=rimPos.getZ(i),r=Math.hypot(x,z);
 // Continue the flat northern extension past both sides, then drop into haze.
 const outside=Math.hypot(Math.max(0,Math.abs(x)-1440),Math.max(0,Math.abs(z-1650)-3100));
 rimPos.setY(i,-.21-Math.min((r-1490)**2, outside**2)/24000);
 rim.attributes.uv.setXY(i,-x/12,z/12)
}
rim.computeVertexNormals();
const outskirts=new THREE.Mesh(rim,green);
outskirts.name='Distant terrain';outskirts.receiveShadow=false;root.add(outskirts);
const skyDome=new THREE.Mesh(skyPlane,sky);
skyDome.frustumCulled=false;skyDome.renderOrder=100;root.add(skyDome);
// Grade the daylight in the material pass, before fog and output encoding.
// The blue channel of the key light falls away at sunset.
// Sample the cached sun shadow along short sightlines through the grove.
// This is tied to real gaps in the canopy, with no light sprites on trees.
// Skip the extra texture reads on the lightweight path.
if(!constrained){
 const header=`
 #if defined(STANDARD) && defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  varying vec3 eyeShadow;
 #endif
 `;
 THREE.ShaderChunk.shadowmap_pars_vertex+=header;
 THREE.ShaderChunk.shadowmap_pars_fragment+=header;
 THREE.ShaderChunk.shadowmap_vertex+=`
 #if defined(STANDARD) && defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  eyeShadow=(directionalShadowMatrix[0]*vec4(cameraPosition,1.)).xyz;
 #endif
 `
}
THREE.ShaderChunk.tonemapping_fragment+=`
#if defined( STANDARD ) && NUM_DIR_LIGHTS > 0
 // Soft shoulder on sunlit masonry. Keep a trace of sky light on dark surfaces.
 float daylight=smoothstep(.11,.69,directionalLights[0].color.r);
 vec3 rgb=gl_FragColor.rgb;
 float lum=dot(rgb,vec3(.2126,.7152,.0722));
 // The amount of direct light, including occlusion, determines the warmth
 // on each surface. Keep cool skylight in contact shadows and under trees.
 float directY=dot(reflectedLight.directDiffuse,vec3(.28,.59,.13));
 float baseY=dot(diffuseColor.rgb,vec3(.28,.59,.13));
 float sunlit=smoothstep(.044,.682,directY/max(.035,baseY));
 vec3 cDay=mix(vec3(lum),rgb,.961);
 cDay*=mix(vec3(.929,.994,1.107),vec3(1.087,1.027,.935),sunlit);
 // Soft glints also run on the single-pass path for phones.
 float bright=smoothstep(.37,.84,lum);
 cDay+=sunlit*(vec3(.025,.013,.004)+vec3(.068,.037,.009)*bright);
 float toSun=max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction));
 cDay+=vec3(.067,.039,.012)*smoothstep(.78,1.,toSun)*(.28+.72*sunlit);
 vec3 excess=max(cDay-.705,vec3(0.));
 cDay-=excess*excess/(excess+.299);
 cDay=cDay*.981+vec3(.008,.012,.021);
 // A small amount of cool skylight between buildings separates distant
 // tiers long before the skyline blends into the full fog colour.
 float airDepth=smoothstep(32.,490.,length(vViewPosition));
 cDay=mix(cDay,vec3(.572,.744,.871),.116*airDepth);
 ${constrained?'':`
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  float woods=(1.-smoothstep(43.,63.,abs(cameraPosition.z+270.)))*
    (1.-smoothstep(48.,69.,abs(cameraPosition.x+94.)))*
    (1.-smoothstep(7.,15.,cameraPosition.y));
  if(woods*daylight>.002){
   float distanceEye=length(vViewPosition);
   float cosine=dot(-vViewPosition/distanceEye,directionalLights[0].direction);
   float weight=smoothstep(.55,.963,cosine)*smoothstep(1.6,11.,distanceEye);
   if(weight>.001){
    vec3 stepRay=(vDirectionalShadowCoord[0].xyz-eyeShadow)*min(1.,18./distanceEye)/7.;
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
    vec3 march=eyeShadow+stepRay*(.32+.45*jitter);
    float shaft=0.;
    for(int j=0;j<7;j++){
     shaft+=texture2DCompare(directionalShadowMap[0],march.xy,march.z-.00012);
     march+=stepRay;
    }
    cDay+=vec3(1.,.838,.549)*weight*woods*shaft*.017;
   }
  }
 #endif`}
 gl_FragColor.rgb=mix(rgb,cDay,daylight);
#endif
`;
// All ten lamps are fixed to the buildings. Share a packed array of
// world-space positions, radii, colours and falloffs across materials.
const illumination=[];
for(const [x,n,h,power,radius,color] of [[...canteenPoint(-1.9,-.86,4.15),1.48,14,0xffb567],[...canteenPoint(4.84,0,2.91),1.1,12,0xffefd4],[-294,-109,7.46,1.64,33,0xffdbb4],[-262,-108,13.46,1.48,42,0xffebcc],[-281,-108,31.46,1.5,28,0xffdcaa],[-293,-121,4.46,1.4,14,0x87deff],[-124,86,7,3,36,0xffdb9a],[5,-60,5,1.81,26,0xffda97],[26,-61,8,2.5,34,0xffe1ac],[1,-244,3,2,16,0xffb671]]){
 const p=new THREE.PointLight(color,0,radius,1.6);p.position.set(-x,h,n);p.userData.power=power;illumination.push(p)
}
const lampData=new Float32Array(illumination.length*8);
for(const shader of Object.values(THREE.ShaderLib)){
 if(shader.uniforms.pointLights)shader.uniforms.siteLights={value:lampData}
}
THREE.ShaderChunk.lights_pars_begin+='\nuniform vec4 siteLights['+illumination.length*2+'];\n';
const chunk=THREE.ShaderChunk.lights_fragment_begin;
THREE.ShaderChunk.lights_fragment_begin=chunk.slice(0,chunk.indexOf('#if ( NUM_POINT_LIGHTS'))+`
#if defined( RE_Direct )
 if (siteLights[1].r>0.) {
  vec3 worldPoint=cameraPosition+geometry.position*mat3(viewMatrix);
  for(int i=0;i<${illumination.length};i++){
   vec4 lamp=siteLights[i*2];
   vec3 offset=lamp.xyz-worldPoint;
   if(dot(offset,offset)<lamp.w*lamp.w){
    vec4 energy=siteLights[i*2+1];
    directLight.direction=mat3(viewMatrix)*normalize(offset);
    directLight.color=energy.rgb*pow(max(0.,1.-length(offset)/lamp.w),energy.w);
    directLight.visible=true;
    RE_Direct(directLight,geometry,material,reflectedLight);
   }
  }
 }
#endif
`+chunk.slice(chunk.indexOf('#if ( NUM_SPOT_LIGHTS'));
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
 'West sky bridges':[campusPoint(-13.3,30.8,9.39),campusPoint(-13.4,18.72,14.43),59],
 'Lift lobby':[campusPoint(-1.42,-22,2.38),campusPoint(-1.25,-7.9,2.31),67],
 'Field gallery':[campusPoint(6.53,39.21,20.39),campusPoint(6.54,22,19.46),68],
 'Side corridor':[campusPoint(25.6,16.71,16.81),campusPoint(18.7,19.58,16.21),66],
 'Inside landing':[campusPoint(19.29,16.49,16.79),campusPoint(19.39,22.22,15.58),64],
 'Connecting bridge':[campusPoint(-12.98,25.33,20.39),campusPoint(-12.98,15.48,18.97),63],
 'Gallery stairs':[campusPoint(19.04,30.13,19.92),campusPoint(19.44,21.04,17.39),62],
 'East stairwell':[campusPoint(15.85,35.58,18.23),campusPoint(15.94,21.4,17.51),57],
 'Stair courts':[campusPoint(7,75,21),campusPoint(2,20,21),49],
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
 'Drop-off':[hospitalPoint(-18.6,-65,10.6),hospitalPoint(-18.6,-43,5.47),56],
 'Hospital':[hospitalPoint(-69,-132,44),hospitalPoint(0,-33,16),43],
 'Hospital parking':[hospitalPoint(-56,-100,13),hospitalPoint(-29,-52,2.7),47],
 'Garage ramp':[hospitalPoint(-42.5,-69,2.72),hospitalPoint(-42.5,-37,-.27),55],
 'Hospital canteen':[canteenPoint(-16,-6.29,2.29),canteenPoint(-1,-4.11,1.73),51],
 'Canteen courtyard':[canteenPoint(-4.58,-5.49,1.94),canteenPoint(.59,1.88,2.06),65],
 'Canteen kitchen':[canteenPoint(-4.44,1.49,2.16),canteenPoint(-2.19,6.74,1.55),57],
 'Hospital exit':[hospitalPoint(59,-94,19),hospitalPoint(26,-52,3.1),57],
 'Signage':[[-13,-30,38],[-13.5,-70,36.8],31],
 'Unimart HQ':[[-35,-165,6.5],[-72,-146,4.5],49],
 'A.K. Palace':[[566,289,8],[557,355,12.75],43],
 'United Group':[[765,357,6.8],[848,354,10.4],36],
 'United House courtyard':[[871,347,3],[873,373,7],68],
 'United House from Madani':[[821,262,34],[872,352,9],39],
 'Canal junction':[[180,248,82],[41,224,0],53],
 'Chef’s Table entrance':[[501,231,21],[518,165,4],38],
 'United City east':[[655,-193,694],[663,242,0],64],
 'Palace canal':[[395,307,192],[560,535,0],54],
 'Bashundhara LPG':[[-138,179.2,3.35],[-125.6,193.6,2.34],57],
 'Executive apartments':[[-173,-183,73],[-220,-289,18],49],
 'Therap BD Ltd Playground':[[78,-260,39],[51,-198,1],58],
 'Construction site':[[-41,-97,54],[-166,-40,0],57],
 'Bridge workers’ quarters':[[-407,142,40],[-369,61,1.6],45],
 'GoKart entrance':[[204.31,209.5,2.14],[206,194.3,2.57],42],
 'South field':[[42,-308,55],[33,-190,5],50],
 'Café Neptune': [[-10.4,-251.7,3.25],[9,-248,1.62],45],
 'Java area':[[2,-313,49],[69,-278,2],50],
 'Canal wing':[campusPoint(70,4.5,1.86),campusPoint(40,1,6.12),51],
 'Canal singalong':[[140.8,-296.5,2.44],[133.55,-296.2,.84],39],
 'Canal clearing':[[138.2,-262.7,1.69],[134.1,-259.74,1.11],42],
 'Grove bend':[[136.96,-254.29,1.55],[133.1,-254.85,.61],38],
 'Inside the grove':[[129.6,-249.7,1.65],[125.38,-246.84,.97],38],
 'Canal bank':[[142.32,-266.86,3.52],[134.1,-259.74,1.04],39],
 'Java shop':[[16,-264,6.3],[32,-285,2],45],
 'Sunlit trail':[[61,-264,2.3],[81,-253,9.5],66],
 'Grove walk':[[53,-265.35,2.45],[81,-258,2.52],59],
 'Rickshaws':[[-48.52,-183.41,17],[-25.11,-151.35,1.1],46],
 'Sports hall':[[-47,-162,23],[2,-206,2.1],44],
 'AC shuttle':[[-33.7,-194,2.35],[-26.63,-204,1.65],43],
 'West gate':[campusPoint(-42.41,-72.6,4.5),campusPoint(-33,-57.5,1.55),51],
 'Drop-off loop':[[38,-207,43],[32,-164,1],45],
 'Main entry lane':[campusPoint(-34.36,-71.68,2.73),campusPoint(-32.75,-59,1.47),51],
 'East exit':[campusPoint(38,-70.54,3.46),campusPoint(33.5,-61.35,1.44),54],
 'Bike parking':[campusPoint(-41.29,12.14,1.98),campusPoint(-42.43,-9.3,4.14),61],
 'Bike entry':[campusPoint(-43.4,-55.6,3.18),campusPoint(-43.24,-46.2,1.15),46],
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
 'Playard':[[508,82,16],[530,21,3],49],
 'Meghbon wetland':[[740,-96,157],[925,18,0],53],
 'Sports plaza':[[404,106,13],[463,127,2.3],53],
 'Madani U-turn':[[492,290,34],[471,250,.8],47],
 'Practice loop':[[342,283,121],[358,178,0],42],
 'Karting':[[212,102,145],[209,173,2],56],
 'Pit lane':[[219,180.7,1.62],[234,176.8,1.55],59],
 'Divider':[[-104,204,8.2],[-100,153,1.2],46],
 'Earth lane':[[31,-319,38],[29,-244,2.1],54],
 'West bridge':[[-462,80,14],[-435,123,0],49],
 'Madani bridge':[[105,139,22],[47,191,0],52],
 'Canal bridge':[[175,-456,56],[222,-415,0],56],
 'L Block entrance':[[-139,161,34],[-101,236,2],53],
 'Bitumin Gate':[[-662,58,42],[-630,126,1],52],
 'L Block Gate':[[-203,3342,43],[-169,3417,1],52],
 'North canal':[[-71,258,40],[-102,220,0],46],
 'North road':[[61,378,135],[-74,307,0],57],
 'Campus portrait':[[-120.53,201.34,9.46],[-86,55.37,15.67],52.6],
 'UIU junction':[[-103,214,31],[-96,147,1],48],
 'Road view':[[-84,110,5.1],[-96,153,1.8],55],
 'Traffic':[[-90,137,10],[-69,24,2],34],
 'CNG traffic':[[17.248,187.771,4.4],[14.173,183.832,2.75],40],
 'Madani Day':[[-115.7,196,9.35],[-74,0,12.32],53.5],
 'Madani Avenue':[[-58,170.34,4.12],[12,190.45,12.72],48],
 'Madani': [[-192,254,62],[-99,170,3],50],
 'Start line':[[240,193,1.56],[226,190,1.24],56],
 'From the track':[[196,183,19],[19,-104,21],34],
 'Canal':[[87,55,25],[51,-70,12],45],
 'Waterfront':[[67,18,1.63],[71,-31,3.4],59],
 'Horizon':[[165,-547,579],[-40,60,59],68],
 'Map':[[291,83,832],[291,84,0],74]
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
// The model's X points west. This outline uses scaled metres east.
 // Leave the two stair courts and the interior corridors accessible.
for(let [x,y,w,d,h,base] of [
 [6.3,-24,85,5,55.7,3.96],
 [-33.3,0,18.4,53,55.7,3.96],[40.5,0,16.6,53,55.7,3.96],
 [27.23,24.39,9.76,4.22,55.7,7.25],
 [-24.9,0,22.6,53,3.96],[30.95,0,35.7,53,3.96],
 [-29.75,34.7,25.48,16.4,55.7,7.25],[-1.79,34.7,14.32,16.4,55.7,7.25],[34.74,34.7,26.52,16.4,55.7,7.25],
 [-23.92,34.7,24.56,16.4,7.3],[30.57,34.7,36.46,16.4,7.3],[0,28,23.32,3,7.3,3.96],
 [0,33.4,9,2,3.22],[-4.8,29.04,7.7,1.45,5.9],
 [6.3,-34.7,85,16.4,55.7,7.25],[-22,-34.7,28.4,16.4,7.3],
 [31.25,-34.7,35.1,16.4,7.3],[1.8,-28.8,11.4,4.6,7.3],[3,-76,90,4.9,3.56]]){
 localSolid(19.45,-104.16,12.95,x,y,w,d,h);
 if(base)solids[solids.length-1].base=base
}
function campusSolid(x,z,w,d,base=0){
 localSolid(19.45,-104.16,12.95,-x*S.scale.x,z*S.scale.z,w*S.scale.x,d*S.scale.z,POD+H);
 const b=solids.at(-1);
 // Interiors only need body clearance, not the setback of a street camera.
 b.padding=.21;b.w=w*S.scale.x/2+b.padding;b.d=d*S.scale.z/2+b.padding;
 if(base)b.base=base
}
for(const [x,z] of campusColumns)campusSolid(x,z,.54,.54);
for(const {face,z,direction} of liftBanks)campusSolid(face-direction*liftDepth/2,z,liftDepth,liftLength);
for(const [x,z,w] of classroomRows)campusSolid(x,z,w,5.24,campusLevel(1));
for(const [x,a,b] of [[10,westStair.landing,westStair.bridge],[10,westStair.edge,36.15],[-6,22.68,43]])
 campusSolid(x,(a+b)/2,.34,b-a,campusLevel(2));
for(let [x,y,w,d,h] of [[0,0,57.9,53,28],[-3,0,28,28,54],[-30,0,11.8,26,20],[22,31,7.8,7.7,61.8]])localSolid(-156,95,-6.67,x,y,w,d,h);
for(let [x,y,w,d,h,base] of [[0,0,87,64,46.3,1.23],[-19,-37,22,14,8.4,6.58],[22,-34.4,38,4.4,4.35,3.43]]){
 localSolid(-283,-75,10,x,y,w,d,h+hospitalDeck);
 solids[solids.length-1].base=base+(base>2?hospitalDeck:0);
 solids[solids.length-1].hospital=true
}

solid(hallSite[0],hallSite[1],31.56,43.94,14.91,hallSite[2]);solid(9,-248,17.9,23.4,4.41,12);solid(32,-285,23,14.5,4.48,12);
solid(256,184,26,7.8,6.5,2);for(const side of [-1,1])localSolid(228,190,6,0,side*3.81,.24,.69,5.9);
for(let [x,y] of [[516.5,172],[519,123]]){
 solid(x,y,36,36,11.1,8);
 for(let a of [40,140,215,320])localSolid(x,y,8,20*Math.cos(a*rad),20*Math.sin(a*rad),14.4,14.5,4.52)
}
const cameraParkingStart=solids.length;
solid(22.4,-175,3,12.3,4.8,102.95);
for(const [e,n,a] of mapData.opposite)solid(e,n,2.56,10.6,3.44,a);
const dayParkingStart=solids.length;
for(const [e,n,a]of [[37.02,-171.64,102.95],[51.64,-168.28,102.95]])solid(e,n,3,12.3,4.8,a);
for(const [e,n,a] of mapData.privateCars)solid(e,n,1.88,4.45,1.67,a);
for(const b of solids.slice(cameraParkingStart))b.cameraOnly=true;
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
for(const [x,y,w,d,a] of mapData.gateLots)solid(x,y,w,d,5,a);
for(const [x,y,w,d,h,a] of districtSolids)solid(x,y,w,d,h,a);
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
 const clamp=THREE.MathUtils.clamp;
 if(Math.abs(p.x+19.45)<35&&Math.abs(p.z+104.16)<62){
  const a=12.95*rad,dx=p.x+19.45,dz=p.z+104.16;
  const x=(dx*Math.cos(a)-dz*Math.sin(a))/.895,z=(dz*Math.cos(a)+dx*Math.sin(a))/.948;
  if(!fly&&p.y>5.38&&z> -22&&z<43&&x> -35.1&&x<27){
   const height=p.y-1.63-S.position.y-POD;
   let f=Math.round(height/FH),rise=0;
   const {nose,turn,edge}=eastStair;
   if(x>=-23.46&&x<=-19.67&&z>=nose&&z<=edge){
    // Out on one flight, across the half landing and back on the other.
    const u=clamp((z-nose)/(turn-nose),0,1);
    rise=x< -21.59?u*FH/2:FH-u*FH/2;
    f=Math.round((height-rise)/FH);
    if(f<1||f>=10)return 0
   }else if(x>10&&x<westStair.right&&z>westStair.landing){
    if(!hasFrontBridge(f)||z<westStair.bridge||z>westStair.edge)return 0
   }else if(x>westStair.left&&x<westStair.right&&z>westStair.back){
    if(z<15.9){
     const forward=z<14.18;
     rise=FH*(x-westStair.left)/(westStair.right-westStair.left);
     if(!forward)rise=FH-rise;
     f=Math.round((height-rise)/(2*FH)-(forward?.5:0))*2+(forward?1:0);
     if(f<1||f>=10)return 0
    }else return 0
   }else if(x> -24&&x< -6&&z>eastStair.back){
    const side=x<=eastStair.inner&&z<=nose,returnBay=x>=-8.32&&z<=eastStair.galleryEnd;
    if(!side&&!returnBay&&!(f===1&&z>=22.76))return 0
   }
   if(f>=1&&f<NF&&Math.abs(height-f*FH-rise)<.68)return campusLevel(f)+S.position.y+rise
  }
  if(p.y>11)return 0;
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
 return hospitalSurface(-p.x,p.z,p.y<1.2)??roadHeight(-p.x,p.z)
}
function safePose(p){
 const t=p.clone();t.x=THREE.MathUtils.clamp(t.x,-1195,960);t.z=THREE.MathUtils.clamp(t.z,-681,3575);t.y=THREE.MathUtils.clamp(t.y,1.12+approachHeight(t),835);
 while(t.y<=77&&impact(t,t)<1)t.y+=.8;
 return t
}
const previous=new THREE.Vector3(0,191,0),proposal=new THREE.Vector3(),contact=new THREE.Vector3(),slide=new THREE.Vector3();
function protectCamera(isTour){

 const q=cam.position;
 proposal.copy(q);
 const floor=approachHeight(q);
 if(!isTour&&!fly&&walking()&&!lift&&q.y===previous.y){
  const before=approachHeight(previous);
  // Walking cannot continue through a guard and across a missing span.
  // Free flight and camera tours still reach the middle of either court.
  if(before>=campusLevel(1)&&floor<1&&Math.abs(previous.y-before-1.63)<.46){
   const local=S.worldToLocal(q.clone());
   if(local.z>12&&local.z<43&&local.x> -24&&local.x<19)q.copy(previous)
  }
  if(previous.y-before<2.6&&Math.abs(floor-before)<.6)q.y+=floor-before
 }
 q.y=THREE.MathUtils.clamp(q.y,1.12+floor,835);q.x=THREE.MathUtils.clamp(q.x,-1195,960);q.z=THREE.MathUtils.clamp(q.z,-681,3575);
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
 photoZoom=1;
 currentView=key;
 stopInput();const [from,at,baseFov]=views[key],fov=fitFov(baseFov);
 const dest=safePose(vec(from));
 const detour=impact(cam.position,dest)<1;
 const high=Math.max(86,cam.position.y,dest.y);
 tween={a:cam.position.clone(),b:dest,detour,high,c:ctl.target.clone(),d:vec(at),f:cam.fov,g:fov,start:performance.now(),ms:instant||matchMedia('(prefers-reduced-motion: reduce)').matches?0:1050};
 $('current').textContent=key==='Campus'?'Campus overview':names[key]||key;
 for(const b of $('shortcuts').children)b.setAttribute('aria-pressed',String(b.getAttribute('data-place')===key));
 for(const [,entries]of listRows)for(const [b,k]of entries)b.setAttribute('aria-pressed',String(k===key));
 dirty=true
}
const keys=new Set();
let cleanView=false,photoZoom=1;
function frameOnly(value){
 cleanView=value;document.body.classList.toggle('frameOnly',value);
 if(value){setOpen(false);canvas.focus?.({preventScroll:true})}
 dirty=true
}
// Leave the entire canvas available to the camera in clean view.
$('cleanView').onclick=()=>{$('guide').close();frameOnly(true)};
let lastTap=-1e4,touchX=0,touchY=0,touchStart=0;
canvas.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch')return;
 touchStart=e.isPrimary?e.timeStamp:-1e4;touchX=e.clientX;touchY=e.clientY
});
canvas.addEventListener('pointerup',e=>{
 if(!cleanView||e.pointerType!=='touch'||e.timeStamp-touchStart>280||Math.hypot(e.clientX-touchX,e.clientY-touchY)>10)return;
 if(e.timeStamp-lastTap<370)frameOnly(false);
 lastTap=e.timeStamp
});
const placeGroups={'University':['Campus','Campus portrait','Main gate','Campus parking','Entrance','Canopy','Entrance sign','Lower entrance','UIU','Field entrance','Ground hall','Lift lobby','Field gallery','Stair courts','West sky bridges','Connecting bridge','East stairwell','Gallery stairs','Inside landing','Side corridor','Field approach','Roof gardens','Rooftop','Roof plan','Signage','Canal wing','Brick wing','West gate','Main entry lane','East exit','Drop-off loop','Bike entry','Bike parking','Flower garden','Basement','South field','Sports hall','UIU Road','Shuttles','AC shuttle','Shuttle bays','Bus stand'],'United City':['A.K. Palace','United Group','United House courtyard','United House from Madani','United City east','Palace canal','Canal junction','Meghbon wetland','Executive apartments','Bashundhara LPG','Construction site','Bridge workers’ quarters'],'Neighbourhood':['Mosque','Prayer hall entrance','Hospital','Drop-off','Hospital parking','Garage ramp','Hospital exit','Hospital canteen','Canteen courtyard','Canteen kitchen','Residence','Unimart HQ','Café Neptune','Java area','Java shop','Grove walk','Sunlit trail','Canal bank','Canal clearing','Canal singalong','Grove bend','Inside the grove','Rickshaws','Village'],'Sports & roads':['Karting','GoKart entrance','Therap BD Ltd Playground','Practice loop','Pit lane','Start line','From the track','Courtside','Chef’s Table entrance','Dining terrace','Sports plaza','Playard','West bridge','Madani bridge','Canal bridge','Bitumin Gate','L Block entrance','L Block Gate','North canal','North road','UIU junction','Madani U-turn','Road view','Traffic','CNG traffic','Madani Day','Madani Avenue','Madani','Divider','Earth lane','Canal','Waterfront','Horizon','Map']};
const compact=matchMedia('(max-width: 880px)'),motionOff=matchMedia('(prefers-reduced-motion: reduce)');
const listRows=[],places=$('nav'),drawer=$('drawer'),search=$('search');
const aliases={
 'A.K. Palace':'ak palace a k palace',
 'Courtside':"chef's table chef’s table chefs table",
 'Unimart HQ':'indulge food beverage ifbl city bank atm',
 'GoKart entrance':'karting entrance kart gate',
 'Therap BD Ltd Playground':'therapy bd playground'
};
const names={'Unimart HQ':'Unimart Metro','United Group':'United Group · United House','Executive apartments':'United Group Executive Apartments','Hospital canteen':'United Medical College Hospital Canteen','Practice loop':'Dirt loop',Karting:'Go Kart',UIU:'Academic building','Brick wing':'West wing','Residence':'Residential area','Java area':'Jhao Bon','Divider':'Mosque junction','Earth lane':'Lane behind Neptune','Campus':'Campus overview'};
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
  places.appendChild(b);entries.push([b,key,(label+' '+key+' '+group+' '+(aliases[key]||'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()]);
 }
 listRows.push([title,entries])
}
for(const key of ['Map','Karting','Courtside','A.K. Palace','United Group','UIU Road']){
 const b=document.createElement('button');b.textContent=key==='United Group'?key:names[key]||key;b.setAttribute('data-place',key);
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
 if(carLoading||$('driveStarts').open)return;
 if(cleanView&&e.key==='Escape'){frameOnly(false);return}
 if(driving){carKeys(e);return}
 if(e.key==='Escape'){if(mouseLook){stopInput();return}if(document.activeElement===search&&search.value){search.value='';filterPlaces()}else setOpen(false);return}
 if(e.ctrlKey||e.metaKey||e.altKey||$('guide').open||$('gallery')?.open||e.target===search)return;
 if(e.code==='KeyH'){e.preventDefault();if(!e.repeat)frameOnly(!cleanView);return}
 if(e.code==='KeyL'||e.code==='KeyN'){
  e.preventDefault();if(!e.repeat)$(e.code==='KeyL'?'live':'time').click();return
 }
 if(['BracketLeft','BracketRight','Digit0'].includes(e.code)){
  e.preventDefault();photoZoom=e.code==='Digit0'?1:THREE.MathUtils.clamp(photoZoom*(e.code==='BracketRight'?1.105:1/1.105),.65,3.2);
  selectedLens=0;dirty=true;return
 }
 if(e.key==='/'){if(cleanView)frameOnly(false);e.preventDefault();setOpen(true);search.focus?.();return}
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
 if(currentView==='Map')return Math.min(145,2*Math.atan(Math.max(.71,.93/a))/rad);
 return Math.min(132,Math.atan(Math.tan(fov*rad/2)*Math.max(1,1.42/a))*2/rad)
}
// One fixed image for a given viewport, up to 2560 x 1440. No
// resizes, material swaps or postprocessing changes under frame pressure.
let pixelRatio=1;
function resize(){
 const w=innerWidth,h=innerHeight;
 cam.aspect=w/h;if(currentView)cam.fov=fitFov(views[currentView][2]);cam.updateProjectionMatrix();
 pixelRatio=Math.min(devicePixelRatio,1.8,Math.sqrt(3686400/(w*h)));
 if(R.setDrawingBufferSize)R.setDrawingBufferSize(w,h,pixelRatio);
 else{R.setPixelRatio(pixelRatio);R.setSize(w,h,false)}
 selectedLens=0;dirty=true
}
window.addEventListener('resize',resize);
document.addEventListener('fullscreenchange',()=>{
 $('screenLabel').textContent=document.fullscreenElement?'Exit':'Expand';
 $('full').title=document.fullscreenElement?'Exit fullscreen':'Fullscreen'
});
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
const uiuNight=[C.win,C.galWin];
for(const m of uiuNight){m.emissiveMap=winNight;m.emissiveIntensity=0;m.needsUpdate=true}

const litSurfaces=new Map([[stairLight,.74],[C.lamp,1.08],[mosqueGlass,.22],[lit,.176],[glass,.017],[light,1.32],[brass,.074],[gold,.252],[limestone,.019],[signM,.89],[C.darkGlass,.061],[lobby,.296],[lantern,1.26],[amber,.685],[pane,.105],[pane2,.042]]);
for(let m of litSurfaces.keys())if(m!==signM)m.emissive.set(0xffdfb8);
for(const [material,strength] of landmarkLights)litSurfaces.set(material,strength);
for(const obj of world.children)if(obj.material.name.startsWith('Sign '))litSurfaces.set(obj.material,.81);
// Short interior lights are confined to the landings.
const lampTexture=tex(128,128,g=>{
 const gradient=g.createRadialGradient(64,64,0,64,64,64);
 gradient.addColorStop(0,'#ffedc6');gradient.addColorStop(.42,'#8a7957');gradient.addColorStop(1,'#000');
 g.fillStyle=gradient;g.fillRect(0,0,128,128)
},false);
const poolLight=new THREE.MeshBasicMaterial({map:lampTexture,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
const poolsAt=[];
for(const [x,y,a] of mapData.lamp){
 if(!onMadani(a,y))poolsAt.push([x,y,.112,32])
}
for(const [x,,z] of avenueHeads)poolsAt.push([-x,z,.113,36]);
for(let i=0;i<mapData.track.length;i+=8){
 const [x,y]=mapData.track[i];poolsAt.push([x,y,.152,25])
}
for(let [x,y]of [[427,204],[431,171],[461,190],[436,53],[440,19]])poolsAt.push([x,y,.22,38]);
for(let [x,y]of [[516,170],[516,122],[-19,-250],[12,-162],[34,-165],[54,-157],[-15,-237],[-21,-265],[-100,103],[-76,98],[-69,67],[-62,35],[-54,4],[-47,-26],[-40,-60],[-33,-91],[-26,-122],[-19,-153]])poolsAt.push([x,y,.148,25]);
poolsAt.push([32,-278,.164,18]);
for(const [x,y] of [[558,330],[206,201],[827,358],[790,369],[-123,192],[-55,-143],[-227,-272],[540,191],[481,156],[748,302]])poolsAt.push([x,y,.16,26]);
// Bake street illumination in map space. Evaluate it on the actual
// pavement, deck, kerb and vehicle surfaces, including slopes. Pair the
// heads on each median with a spread along the street rather than across it.
const streetPower={value:0};
const pavementLight=(()=>{
 const w=1024,h=2048,data=new Uint8Array(w*h);
 const originX=512,originZ=385;
 for(const [x,z,,size] of poolsAt){
  const avenue=size===36;
  const cx=originX-x*.5,cy=originZ+z*.5;
  const along=avenue?16.2:size*.386,across=avenue?7.5:size*.354;
  const wide=avenue?along:across,tall=avenue?across:along;
  const strength=avenue?.48:.72;
  for(let y=Math.max(0,Math.floor(cy-tall-2));y<Math.min(h,cy+tall+2);y++){
   for(let u=Math.max(0,Math.floor(cx-wide-2));u<Math.min(w,cx+wide+2);u++){
    const dx=u+.5-cx,dz=y+.5-cy;
    const a=(dx-(avenue?.142:.092)*dz)/wide,b=(dz+(avenue?.142:.092)*dx)/tall;
    const r=a*a+b*b;
    if(r>=1)continue;
    const weight=(1-r)**2/(1+3.3*r);
    const k=y*w+u;
    data[k]=Math.min(255,data[k]+Math.round(255*strength*weight))
   }
  }
 }
 const map=new THREE.DataTexture(data,w,h,R.capabilities.isWebGL2?THREE.RedFormat:THREE.LuminanceFormat);
 map.minFilter=map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
 return {value:map}
})();
poolsAt.length=0;
// One shared pool batch lights the canopy and the recessed landings.
for(const [x,y,z,size] of [[-11,.26,-40,9],[6,.26,-40,9],[-2,4.25,-38,10],
  [-2,.22,-54.7,8],[-10,.17,42,6],[8,4.28,38,8],[-10,.164,32,8],
  [-10,.64,12,11],[-4,.64,0,13],[5,.64,-14,12],[6,.64,-23,8],[-13,.213,-45.31,6]]){
 const at=S.localToWorld(new THREE.Vector3(x,y,z));
 poolsAt.push([-at.x,at.z,at.y,size])
}
const groundLights=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),poolLight,poolsAt.length);
groundLights.frustumCulled=false;groundLights.renderOrder=2;
poolsAt.forEach(([x,y,z,d],i)=>{
 const m=new THREE.Matrix4().makeScale(d,1,d).setPosition(-x,z,y);
 liftRoadPart(m,true);groundLights.setMatrixAt(i,m)
});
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
avenueHeads.forEach(([x,h,n],i)=>lampBloom.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,h+roadHeight(-x,n),n)));
lampBloom.frustumCulled=false;lampBloom.renderOrder=3;root.add(lampBloom);
const tones=[0xffe6bc,0xadbff1,0xbad7ff,0x899dc7,0xd8e4ef,0x1c2942,0xff914e,0xfac0ad,0xd3d5cf,0x6c7894,0xe49473,0xb0766b].map(v=>new THREE.Color(v));
let twilight=null;
function lightAt(f){
 skyU.night.value=f;
 const smooth=THREE.MathUtils.smoothstep;
 const dusk=skyU.dusk.value=smooth(f,.15,.54)*(1-smooth(f,.54,.86));
 const solar=skyU.solarAxis.value,lunar=skyU.lunarAxis.value;
 solar.copy(sunVector);solar.y-=(sunVector.y+.26)*smooth(f,0,.68);solar.normalize();
 lunar.set(.56,-.21+1.14*smooth(f,.51,1),.83).normalize();
 if(quietHours!==(f>=.58)){
  setNightTraffic(f>=.58);
  R.shadowMap.needsUpdate=true;
  selectedLens=0
 }
 const glow=smooth(f,.4,.8),moon=smooth(f,.61,1),day=1-smooth(f,.11,.6);
 sun.color.copy(tones[0]).lerp(tones[6],dusk).lerp(tones[1],moon);
 sun.intensity=1.32*day+.208*moon;
 hemi.color.copy(tones[2]).lerp(tones[7],dusk*.52).lerp(tones[3],glow);
 hemi.groundColor.copy(tones[8]).lerp(tones[11],dusk*.49).lerp(tones[9],glow);
 hemi.intensity=.914-.098*day-.483*smooth(f,.22,.89);
 root.fog.color.setHex(0xd3e2eb).lerp(tones[5],f).lerp(tones[10],dusk*.75);
 distantWalls.uniforms.night.value=f;distantWalls.uniforms.dusk.value=dusk;
 groundLights.visible=lampBloom.visible=glow>0;
 badge.color.setScalar(1-.35*glow);
 lampBloom.material.uniforms.power.value=glow*.57;
 streetPower.value=glow;
 poolLight.opacity=glow*.195;
 for(const m of uiuNight){m.color.setScalar(1-f*.82);m.emissiveIntensity=.407*glow}
 for(const [m,v] of litSurfaces)m.emissiveIntensity=v*glow;
 signM.emissiveIntensity+=.38*(1-glow);
 for(let i=0;i<illumination.length;i++){
  const p=illumination[i],c=p.color;
  p.intensity=p.userData.power*glow*.706;
  p.position.toArray(lampData,8*i);
  lampData[8*i+3]=p.distance;
  lampData[8*i+4]=p.intensity*c.r;
  lampData[8*i+5]=p.intensity*c.g;
  lampData[8*i+6]=p.intensity*c.b;
  lampData[8*i+7]=p.decay
 }
 for(const [m,copy] of sharedFinishes)copy.emissiveIntensity=m.emissiveIntensity;
 dirty=true
}
// One game minute takes 2.5 active seconds. At 06:00 the road is
// already lit. The sun climbs, sets at 18:00, and rises the next morning.
const cityClock=(()=>{
 const halfDay=1800,period=2*halfDay;
 const morning=sunVector.clone(),shadowDirection=morning.clone();
 let elapsed=0,lastLight=-1,lastMinute=-1,shownLive;
 function display(){
  const running=driving||live;
  const minute=Math.floor(elapsed*1440/period+360+1e-7)%1440;
  if(minute===lastMinute&&running===shownLive)return;
  lastMinute=minute;shownLive=running;
  const time=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
  $('driveClock').textContent=time;
  $('lightLabel').textContent=running?time:night?'Night':'Day'
 }
 function mode(dark){
  night=dark;
  $('time').title=night?'Switch to daylight':'Switch to night';
  $('time').setAttribute('aria-pressed',String(night));
  $('nightLabel').textContent=night?'Day drive':'Night drive';
  lastMinute=-1
 }
 function updateSun(){
  const t=elapsed>=halfDay?0:elapsed/halfDay,arc=Math.PI*t;
  // The entire sky, fleet and shadow camera share this direction.
  sunVector.set(morning.x*Math.cos(arc),morning.y+.57*Math.sin(arc),morning.z).normalize();
  if(shadowDirection.dot(sunVector)<.99996){
   R.shadowMap.needsUpdate=true;shadowDirection.copy(sunVector)
  }
 }
 function advance(dt){
  if((driving||live)&&!drivePaused&&!document.hidden&&!twilight&&dt>0){
   elapsed=(elapsed+dt)%period;
   if(elapsed<lastLight||elapsed-lastLight>=.25||elapsed>=halfDay&&lastLight<halfDay){
    lastLight=elapsed;
    const f=elapsed<halfDay?THREE.MathUtils.smoothstep(elapsed,halfDay-360,halfDay):
     1-THREE.MathUtils.smoothstep(elapsed,period-360,period);
    if(night!==(f>=.58))mode(f>=.58);
    if(elapsed<halfDay||elapsed>=period-360)updateSun();
    if(f!==1||skyU.night.value!==1)lightAt(f)
   }
  }
  display()
 }
 function jumpTime(){
  mode(!night);elapsed=night?halfDay:0;lastLight=elapsed;display();
  if(!night)updateSun();
  twilight={from:skyU.night.value,to:Number(night),start:performance.now(),ms:motionOff.matches?0:2100};
  if(!twilight.ms){lightAt(twilight.to);twilight=null}
 }
 return {advance,jumpTime}
})();
$('time').onclick=cityClock.jumpTime;
function changeLight(t){
 if(!twilight)return;
 const f=THREE.MathUtils.smoothstep(t,twilight.start,twilight.start+twilight.ms);
 lightAt(THREE.MathUtils.lerp(twilight.from,twilight.to,f));if(f===1)twilight=null
}

const pins=['Courtside','Karting','UIU','A.K. Palace','United Group','Bashundhara LPG','Unimart HQ','Hospital','Mosque','Executive apartments','Café Neptune','Java area','Village'].map(k=>{
 const b=document.createElement('button');b.className='pin';b.hidden=true;b.textContent=k==='Executive apartments'?'Apartments':k==='Bashundhara LPG'?'LPG':k==='Unimart HQ'?'Unimart Metro':k==='Karting'?'Go Kart':k==='Java area'?'Jhao Bon':k;b.onclick=()=>{jump(k);if(compact.matches)setOpen(false)};document.body.appendChild(b);return [b,vec(views[k][1])]
});
function placePins(){
 const rects=[];
 for(const [b,anchor] of pins){
  if(currentView!=='Map'||tween||compact.matches&&!drawer.hidden){if(!b.hidden)b.hidden=true;continue}
  const pos=anchor.clone().project(cam),x=(1+pos.x)*innerWidth/2,y=(1-pos.y)*innerHeight/2;
  // Clamp the label, keeping its dot at the projection of the building.
  const w=24+b.textContent.length*(innerWidth<370?6.2:6.9);
  const u=THREE.MathUtils.clamp(x,panelWidth+w/2+5,innerWidth-w/2-5);
  let top=0;
  if(pos.z<=1&&pos.z>=-1&&x>panelWidth+8&&x<innerWidth-8&&y>94&&y<innerHeight-37){
   for(const offset of [0,-36,48]){
    const v=y+offset;
    if(v<100||v>innerHeight-29)continue;
    if(compact.matches&&(v<(innerHeight<450?228:253)&&u>innerWidth-96||v>innerHeight-166&&(u<142||u>innerWidth-142)))continue;
    if(rects.some(([X,Y,W])=>Math.abs(u-X)<(w+W)/2+3&&Math.abs(v-Y)<34))continue;
    top=Math.round(v);break
   }
  }
  const hide=!top;
  if(b.hidden!==hide)b.hidden=hide;
  if(hide)continue;
  const left=Math.round(u),dx=Math.round(x)-left,dy=Math.round(y)-top;
  if(b.px!==left||b.py!==top||b.dx!==dx||b.dy!==dy){
   b.px=left;b.py=top;b.dx=dx;b.dy=dy;
   b.style.transform='translate3d('+left+'px,'+top+'px,0) translate(-50%,-118%)';
   b.style.setProperty?.('--dx',dx+'px');b.style.setProperty?.('--dy',dy+'px');
   b.style.setProperty?.('--lead',Math.max(0,dy<0?-dy-34:dy+5)+'px');
   b.style.setProperty?.('--end',dy<0?'100%':'calc(-1 * var(--lead))')
  }
  rects.push([left,top,w]);
 }
}
/*foliage*/
/*optimize*/
/*motor*/
/*fleet*/
/*activity*/
/*grove*/
/*headlights*/
/*handling*/
/*porsche*/
/*duke*/
/*drive*/

let weatherTime=0,lastActiveFrame=0;
document.addEventListener('visibilitychange',()=>{lastActiveFrame=0});
function frame(t){
 requestAnimationFrame(frame);if(document.hidden)return;
 const active=(live||driving)&&!drivePaused;
 const elapsed=active&&lastActiveFrame?Math.max(0,t-lastActiveFrame)*.001:0;
 lastActiveFrame=active?t:0;
 if((driving&&drivePaused||starts.open)&&!dirty&&!twilight&&!tween){tickTime=t;lastSky=t;return}
 cityClock.advance(elapsed);
 const dt=tickTime?Math.min(.067,Math.max(0,(t-tickTime)*.001)):0;
 tickTime=t;changeLight(t);if(!driving)walkCamera(dt);
 if(active)weatherTime+=dt;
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
 // Idle canal and foliage motion share the same clock as Lively. Leave
 // traffic and the day cycle frozen until the player starts them.
 const breeze=!driving&&!live&&!motionOff.matches&&!starts.open;
 if(!driving&&!dirty&&!twilight&&(!live&&!breeze||t-lastSky<(live?cadence:1000/30)-1))return;
 if(breeze)weatherTime+=Math.min(.1,(t-lastSky)*.001);
 playerObstacle=driving&&!waitingForGap?player.c:null;
 if(live&&!drivePaused&&!driving){
  // Keep merge order and gap checks independent of monitor refresh rate.
  trafficDebt+=THREE.MathUtils.clamp((t-lastSky)*.001,0,.1);
  while(trafficDebt>=trafficStep){drive(trafficStep);trafficDebt-=trafficStep}
 }
 if(driving)drivingFrame(dt);else if(dirty)protectCamera(touring);
 const distance=cam.position.distanceTo(ctl.target);

 const broad=distance>250;
 // Open up the horizon continuously during takeoff, including free flight.
 // Distances are horizontal radii, converted to slant range for radial fog.
 const altitude=Math.max(0,cam.position.y);
 const aerial=THREE.MathUtils.smoothstep(altitude,12,385);
 const clarity=driving?397:570+822*Math.sqrt(aerial);
 const reach=driving?658:795+1170*Math.sqrt(aerial);
 const clear=Math.hypot(clarity,altitude),opaque=Math.hypot(reach,altitude);
 cam.far=driving?driveRange:opaque+18;
 root.fog.near=clear;root.fog.far=opaque;haze.value.set(clear,opaque);
 outskirts.visible=Math.abs(cam.position.x)+reach>1480||cam.position.z-reach< -1480||cam.position.z+reach>4690;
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
 if(!driving)cam.zoom*=photoZoom;
 cam.updateProjectionMatrix();
 const nearCampus=distance<190&&Math.hypot(ctl.target.x+19.45,ctl.target.z+104.16)<59;
 const size=cam.position.y>460?730:broad?427:distance<45&&nearCampus?59:distance<60?85:nearCampus?102:205;
 const focus=proposal.copy(ctl.target);
 if(focus.y>80||focus.y<0)focus.lerpVectors(cam.position,ctl.target,Math.min(1,70/distance));
 focus.y=THREE.MathUtils.clamp(focus.y,0,55);
 // During a flight keep the existing shadow projection until arrival.
 if(!tween&&(sun.shadow.camera.right!==size||shadowFocus.distanceTo(focus)>size*.36||R.shadowMap.needsUpdate)){
  shadowFocus.copy(focus);sun.target.position.copy(shadowFocus);sun.position.copy(shadowFocus).add(quietHours?new THREE.Vector3(402,668,593):sunVector.clone().multiplyScalar(790));
  Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:10,far:1640});sun.shadow.camera.updateProjectionMatrix();R.shadowMap.needsUpdate=true
 }
 cam.updateMatrixWorld();
 if(dirty||R.shadowMap.needsUpdate){
  selectGeometry(R.shadowMap.needsUpdate);placePins()
 }
 districtLife.update(weatherTime,live||driving);
 if(dirty||live)drawTraffic();
 groveLife.update(weatherTime);
 const tangent=Math.tan(cam.fov*rad/2)/cam.zoom;
 skyU.lens.value.set(innerWidth/innerHeight*tangent,tangent);
 skyU.basis.value.setFromMatrix4(cam.matrixWorld);
 skyU.offset.value=panelWidth/innerWidth;
 skyU.clock.value=weatherTime;cumulus.update(weatherTime);
 updateCanalSky();R.render(root,cam);dayBloom();

 statusEl.hidden=true;dirty=false;lastSky=t
}
// r128 tracks the active instancing variant on the material. Sharing one
// material between ordinary meshes and instance pools caused it to rebuild
// program keys repeatedly within a frame. Share maps and colour instead.
const sharedFinishes=new Map(),plainFinishes=new Set();
root.traverse(o=>{
 if(o.isMesh&&!o.isInstancedMesh)plainFinishes.add(o.material)
});
root.traverse(o=>{
 const m=o.material;
 if(!o.isInstancedMesh||!m.isMeshStandardMaterial||!plainFinishes.has(m))return;
 if(!sharedFinishes.has(m)){
  const copy=m.clone();
  copy.onBeforeCompile=m.onBeforeCompile;
  copy.color=m.color;copy.emissive=m.emissive;
  sharedFinishes.set(m,copy)
 }
 o.material=sharedFinishes.get(m)
});
setOpen(false);lightAt(0);resize();
const requested=typeof location==='undefined'?'':new URLSearchParams(location.search).get('view');
const namedEntries={'ak-palace':'A.K. Palace','united-house':'United Group','united-group':'United Group','kart-gate':'GoKart entrance','unimart-metro':'Unimart HQ','canal-east':'Palace canal','executive-apartments':'Executive apartments','therap':'Therap BD Ltd Playground','lpg':'Bashundhara LPG','chefs-table':'Chef’s Table entrance','united-courtyard':'United House courtyard'};
const initialView=Object.hasOwn(namedEntries,requested)?namedEntries[requested]:requested==='hospital-canteen'?'Hospital canteen':requested==='practice-loop'?'Practice loop':(requested==='jiaowan'||requested?.startsWith('java-area'))?'Java area':Object.keys(views).find(k=>(names[k]||k).toLowerCase().replaceAll(' ','-')===requested);
jump(initialView||'Campus',true);
if(typeof location!=='undefined'&&['live','lively'].some(k=>new URLSearchParams(location.search).get(k)==='1'))$('live').onclick();
if(typeof location!=='undefined'&&['127.0.0.1','localhost'].includes(location.hostname)){
 const stored=sessionStorage.getItem('uiuPose');sessionStorage.removeItem('uiuPose');
 if(stored&&!initialView)try{const v=JSON.parse(stored);if(Object.hasOwn(views,v.key)){jump(v.key,true);if(v.night)$('time').onclick();if(v.live)$('live').onclick();if(v.eye?.length===3&&v.at?.length===3){tween.b.copy(safePose(new THREE.Vector3(...v.eye)));tween.d.set(...v.at);tween.g=v.fov}}}catch{}
 window.getCampusPose=()=>({key:currentView,eye:cam.position.toArray(),at:ctl.target.toArray(),night,live,fov:cam.fov})
}
function startScene(){
 const ride=typeof location!=='undefined'&&new URLSearchParams(location.search).get('ride');
 if(ride==='car'||ride==='bike'){
  selectRide(ride);$('driveToggle').click()
 }

 // Upload the bus atlas and signs before the first flight into the gate.
 if(R.initTexture){
  const textures=new Set([lampTexture,pavementLight.value]);
  for(const {o} of allDraws)for(const texture of [o.material.map,o.material.emissiveMap,o.material.bumpMap])
   if(texture?.image)textures.add(texture);
  for(const texture of textures)R.initTexture(texture)
 }
 if(!R.compile){requestAnimationFrame(frame);return}
 preparePrograms().then(()=>requestAnimationFrame(frame),err=>{
  statusEl.hidden=false;statusEl.textContent=err.message;console.error(err)
 })
}
// Compile with the real scene lights and fog while the loading indicator
// is still visible. The bike and Porsche join the scene after startScene.
async function preparePrograms(signal){
 const gl=R.getContext(),asyncLink=gl.getExtension('KHR_parallel_shader_compile');
 if(!asyncLink){R.compile(root,cam);return}
 const check=R.debug.checkShaderErrors;
 R.deferUniforms=true;R.debug.checkShaderErrors=false;
 try{R.compile(root,cam)}finally{R.deferUniforms=false;R.debug.checkShaderErrors=check}
 const programs=R.info.programs.map(p=>p.program);
 while(!signal?.aborted&&programs.some(p=>!gl.getProgramParameter(p,asyncLink.COMPLETION_STATUS_KHR))){
  await new Promise(requestAnimationFrame)
 }
 if(signal?.aborted)return;
 for(const p of programs)if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)||'Could not prepare the scene shaders.')
}
if(typeof location==='undefined')startScene();
else loadDhakaFleet(FLEET_PACK).then(startScene,error=>{
 statusEl.hidden=false;statusEl.textContent='Could not load the Dhaka vehicle pack. Refresh to retry.';
 console.error(error)
});

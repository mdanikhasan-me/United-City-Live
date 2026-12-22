// The packaged bike is an uncompressed GLB with four named rigid assemblies.
// Keep the same source mesh in the showroom, the offline build and the hosted game.
const bikePack=BIKE_PACK;
let riderView=false;
async function loadDuke(signal){
 if(typeof bikePack==='string')return unpack64(bikePack).buffer;
 const response=await fetch(bikePack.path,{signal});
 if(!response.ok)throw Error('Bike download '+response.status);
 const data=await response.arrayBuffer();
 if(data.byteLength!==bikePack.size)throw Error('Incomplete bike');
 return data
}
async function buildDuke(data){
 const bin=new DataView(data),len=bin.getUint32(12,true),base=28+len;
 if(bin.getUint32(0,true)!==0x46546c67||bin.getUint32(8,true)!==data.byteLength)throw Error('Invalid KTM asset');
 const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,len)));
 function attribute(idx){
  const a=gltf.accessors[idx],v=gltf.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
  const Typed=a.componentType===5123?Uint16Array:Float32Array;
  return new THREE.BufferAttribute(new Typed(data,base+(v.byteOffset||0)+(a.byteOffset||0),n*a.count),n)
 }
 const maps=await Promise.all(gltf.images.map(async im=>{
  const v=gltf.bufferViews[im.bufferView],url=URL.createObjectURL(new Blob([new Uint8Array(data,base+v.byteOffset,v.byteLength)],{type:im.mimeType}));
  try{
   const image=new Image();image.src=url;await image.decode();
   const t=new THREE.Texture(image);t.flipY=false;
   t.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());
   t.needsUpdate=true;R.initTexture?.(t);return t
  }finally{URL.revokeObjectURL(url)}
 }));
 const lamps=new THREE.Vector4(),gripMatrix=new THREE.Matrix4();
 const motion=new THREE.Vector4(),forkStroke={value:0};
 const materials=gltf.materials.map((mat,i)=>{
  const p=mat.pbrMetallicRoughness,metal=maps[p.metallicRoughnessTexture.index],normal=maps[mat.normalTexture.index];
  const m=SM({map:maps[p.baseColorTexture.index],normalMap:normal,roughnessMap:metal,metalnessMap:metal,
   metalness:.86,roughness:1,envMap:env,envMapIntensity:.54,side:THREE.DoubleSide,
   alphaTest:mat.alphaCutoff||0,color:0xffffff});
  m.normalScale.setScalar(i?.75:.62);
  if(i===1){m.emissiveMap=maps[mat.emissiveTexture.index];m.emissive.set(0xffffff)}
  m.onBeforeCompile=s=>{
   if(i===2){
    s.uniforms.inside={get value(){return riderView?1:0}};s.uniforms.gripMatrix={value:gripMatrix};s.uniforms.riderMotion={value:motion};
    s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>',`
     float edgeLight=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6);
     gl_FragColor.rgb+=vec3(.12,.14,.16)*edgeLight;
     #include <tonemapping_fragment>`);
    s.vertexShader='uniform float inside; attribute float grip; uniform mat4 gripMatrix; uniform vec4 riderMotion;\n'+s.vertexShader.replace('#include <begin_vertex>', `
     #include <begin_vertex>
     // The hips stay planted. Move the torso about the saddle and look into corners.
     float torso=smoothstep(.91,1.27,position.y);
     float head=smoothstep(1.31,1.41,position.y);
     float tuck=riderMotion.x*torso;
     vec2 hip=position.xy-vec2(.39,.88);
     transformed.xy+=vec2(-hip.y*tuck,hip.x*tuck)-.5*hip*tuck*tuck;
     transformed.z+=torso*riderMotion.y*(position.y-.87);
     transformed.x+=head*position.z*riderMotion.z;
     transformed.z-=head*(position.x+.045)*riderMotion.z;
     transformed.y+=torso*riderMotion.w;
     // Flex the elbow outward as the inside grip comes back.
     vec3 reach=(gripMatrix*vec4(position,1.)).xyz;
     float elbow=4.*grip*(1.-grip)*max(0.,reach.x-position.x);
     transformed.z+=sign(position.z)*.26*elbow;
     transformed.y-=.14*elbow;
     transformed=mix(transformed,reach,grip);
     if(inside>.5){
      float cuff=1.-smoothstep(.0,.38,grip);
      transformed.xy+=vec2(.21,-.32)*cuff;
     }
    `);
    return
   }
   s.uniforms.ktmLights={value:lamps};s.uniforms.stroke=forkStroke;
   if(i===0)s.vertexShader='uniform float stroke;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    // In the fork's own space only its sliding lower, guard and calipers sit below the pivot.
    transformed.y+=stroke*(1.-smoothstep(-.33,-.185,position.y));
   `);
   s.vertexShader='varying vec3 bikeP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bikeP=position;');
   s.fragmentShader='varying vec3 bikeP; uniform vec4 ktmLights;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n'+(i?
    `if(vUv.y>.86){
      float cell=floor(vUv.x*16.);
      if(cell==7.||cell==13.){
       float brake=ktmLights.y;
       float light=cell==13. ? .76 : .28;
       diffuseColor.rgb*=.35;
       totalEmissiveRadiance=vec3(light,.008,.013)*(.86+.28*ktmLights.x)+vec3(.47,.124,.067)*brake;
      }
      if(cell==8.||(cell==5.&&bikeP.x>.91&&bikeP.y>.78)){

       diffuseColor.rgb*=.51;
       totalEmissiveRadiance=vec3(0.);
      }
    }
    if(vUv.x<.305&&vUv.y>.382&&vUv.y<.75)totalEmissiveRadiance+=diffuseColor.rgb*ktmLights.x*.29;`:
    'if(bikeP.x<-.086&&bikeP.y<.04&&abs(bikeP.z)<.126) totalEmissiveRadiance+=vec3(.78,.9,1.)*smoothstep(.55,.93,min(diffuseColor.r,diffuseColor.b))*(.27+ktmLights.x*.95);'))
  };
  m.customProgramCacheKey=()=>'duke'+i;
  return m
 });
 const nodes=gltf.nodes.map(n=>{
  const g=new THREE.Group();g.name=n.name;
  if(n.translation)g.position.fromArray(n.translation);
  if(n.rotation)g.quaternion.fromArray(n.rotation);
  if(n.mesh!=null)for(const prim of gltf.meshes[n.mesh].primitives){
   const geo=new THREE.BufferGeometry();
   for(const [key,label] of Object.entries({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',TANGENT:'tangent',_GRIP:'grip'})){
    if(prim.attributes[key]!=null)geo.setAttribute(label,attribute(prim.attributes[key]))
   }
   geo.setIndex(attribute(prim.indices));
   const mesh=new THREE.Mesh(geo,materials[prim.material]);mesh.receiveShadow=true;mesh.name=n.name+' '+prim.material;g.add(mesh)
  }
  return g
 });
 gltf.nodes.forEach((n,i)=>n.children?.forEach(j=>nodes[i].add(nodes[j])));
 const car=new THREE.Group(),body=new THREE.Group(),bike=nodes[0],fork=bike.getObjectByName('Fork'),front=bike.getObjectByName('FrontWheel'),rear=bike.getObjectByName('RearWheel');
 const steerZero=fork.quaternion.clone(),frontZero=front.quaternion.clone(),up=new THREE.Vector3(0,1,0),axis=new THREE.Vector3(0,0,1),rotation=new THREE.Quaternion();
 bike.rotation.y=Math.PI/2;car.add(body);body.add(bike);
 const shadow=new THREE.Mesh(roadPlane,contactInk.clone());shadow.material.onBeforeCompile=shader=>{
  vehicleShade(shader);
  shader.fragmentShader=shader.fragmentShader.replace('diffuseColor.a*=max(.96*contact,.46*projected);',`
   vec2 v=floorUV*vec2(3.4,2.3);
   float core=exp2(-2.6*dot(v,v));
   vec2 tyreSpots=(abs(floorUV)-vec2(0.,.27))*vec2(10.,14.);
   float tyres=exp2(-dot(tyreSpots,tyreSpots));
   vec2 cloak=(floorUV-.76*roofOffset)*vec2(3.5,3.8);
   vec2 fairing=(floorUV-.31*roofOffset)*vec2(4.4,2.6);
   float rider=max(exp2(-2.6*dot(cloak,cloak)),exp2(-2.8*dot(fairing,fairing)));
   diffuseColor.a*=max(max(.63*core,tyres),.54*rider*(1.-timeOfDay));
  `)
 };
 shadow.scale.set(1.2,1,2.74);shadow.position.y=.023;shadow.material.opacity=.77;car.add(shadow);
 const rider=bike.getObjectByName('MidnightRider');
 // Build a forearm-only index once. The cockpit shares the same skin and grip motion.
 const jacket=rider.children[0].geometry,whole=jacket.index,arms=[],weight=jacket.getAttribute('grip').array;
 for(let i=0;i<whole.count;i+=3){
  const a=whole.array[i],b=whole.array[i+1],c=whole.array[i+2];
  if(Math.max(weight[a],weight[b],weight[c])>.002)arms.push(a,b,c)
 }
 // Extend the covered end of each sleeve below the cockpit frustum at full lock.
 const sleeves=new THREE.BufferAttribute(new Uint16Array(arms),1);
 // Small screen-facing halos stay on the lens centres when the chassis leans.
 const texture=tex(64,64,(g,n)=>{
  const grad=g.createRadialGradient(32,32,1,32,32,32);
  grad.addColorStop(0,'rgba(255,255,255,.94)');grad.addColorStop(.3,'rgba(255,255,255,.37)');grad.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=grad;g.fillRect(0,0,n,n)
 });
 const brakeGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,blending:THREE.AdditiveBlending,color:0xff1506,depthWrite:false}));
 brakeGlow.position.set(.93,.877,0);brakeGlow.scale.set(.255,.125,1);bike.add(brakeGlow);
 fork.updateMatrix();const inverseFork=fork.matrix.clone().invert();
 const frontRest=front.position.clone();
 const dash=document.createElement('canvas');dash.width=768;dash.height=432;
 const glass=new THREE.CanvasTexture(dash);glass.anisotropy=2;glass.generateMipmaps=false;glass.minFilter=THREE.LinearFilter;
 const tft=new THREE.Mesh(new THREE.PlaneGeometry(.131,.075),new THREE.MeshBasicMaterial({map:glass}));
 tft.position.set(-.3912,1.0526,0);tft.rotation.set(0,Math.PI/2,.64,'ZXY');
 bike.add(tft);fork.attach(tft);
 let last=-1,lastSpeed,lastRpm,lastGear,lastMinute,lastTrip;
 function pose(steer,spin,roll,pitch,c,load,tuck,steerKick,impulse=0){
  const speed=Math.abs(c.v);
  // Keep the fork, rim, instruments and both wrists on the same axis.
  // At speed the physical lock can be below a degree. Use a bounded
  // visual ratio so a deliberate turn reads even from the chase camera.
  const rack=1.04+3.5*THREE.MathUtils.smoothstep(speed,4,22)+
   3.1*THREE.MathUtils.smoothstep(speed,22,46);
  const visual=THREE.MathUtils.clamp(steer*rack+steerKick*.71+impulse*(c.impactSide*.125-c.impactTurn*.048),-.55,.55);
  fork.quaternion.copy(steerZero).multiply(rotation.setFromAxisAngle(up,visual));
  // Pitch around the rear axle, then slide the fork to hold the front contact.
  const travel=1.482*Math.sin(pitch)/.907;
  front.position.copy(frontRest);front.position.y+=travel;
  forkStroke.value=travel;
  const look=THREE.MathUtils.clamp(.19*c.yaw+.38*visual-.19*roll,-.34,.34);
  // The rider folds against the bars on a frontal impact. A side swipe
  // displaces the shoulders first, with the hands still following the grips.
  motion.set(tuck+.48*pitch-impulse*c.impactFront*.39,
   -.225*roll+.154*visual-impulse*c.impactSide*.36,look-impulse*c.impactTurn*.09,
   -.25*pitch+load*.008-impulse*.069);
  front.quaternion.copy(frontZero).multiply(rotation.setFromAxisAngle(axis,spin*.315/.3));
  rear.rotation.z=spin*.315/.32;
  body.rotation.set(pitch,0,roll,'ZXY');
  body.position.y=-.741*Math.sin(pitch)-.22*(1-Math.cos(roll));
  brakeGlow.visible=!riderView;
  brakeGlow.material.opacity=.1+.26*lamps.x+.65*lamps.y;
  fork.updateMatrix();gripMatrix.multiplyMatrices(fork.matrix,inverseFork);rider.visible=!riderView||!(touchDrive.rear||keys.has('KeyC'));
  if(tft.visible!==riderView)jacket.setIndex(riderView?sleeves:whole);
  tft.visible=riderView;
  if(riderView&&tickTime-last>=45){
   const kph=Math.round(Math.abs(c.v)*3.6),rpm=Math.round(c.rpm),minute=$('driveClock').textContent,trip=(c.distance/1000).toFixed(1);
   if(kph!==lastSpeed||rpm!==lastRpm||minute!==lastMinute||trip!==lastTrip||c.gear!==lastGear){
    paintTFT(dash,c);glass.needsUpdate=true;
    lastSpeed=kph;lastRpm=rpm;lastGear=c.gear;lastMinute=minute;lastTrip=trip
   }
   last=tickTime
  }
 }
 car.visible=false;root.add(car);
 return {car,body,pose,motion,forkStroke,lamps,fork,front,rear,rider,tft,bike:true}
}
function paintTFT(canvas,c){
 const g=canvas.getContext('2d');
 g.fillStyle='#0a1016';g.fillRect(0,0,768,432);
 const text=(v,x,y,s,color='#f6fafb',font='Arial')=>{g.font='bold '+s+'px '+font;g.fillStyle=color;g.textAlign='center';g.fillText(v,x,y)};
 g.fillStyle='#ff700b';g.fillRect(12,12,145,49);text('SPORT',84,48,30,'#120b08');
 text('ABS   ROAD',262,46,26);text($('driveClock').textContent,685,47,31);
 for(let i=0;i<=60;i++){
  let x=27+11.85*i,y=187-92*Math.min(1,i/23);
  g.fillStyle=i<=c.rpm*.006?(i>51?'#ff3128':'#ff7613'):'#384453';g.fillRect(x,y,9,34);
  if(i%6===0)text(i/6,x+4,y-7,21,i>51?'#ff5143':'#ddd')
 }
 text(c.gear<0?'R':c.gear,105,347,112,'#ff883d','Road');text('GEAR',104,377,20);
 text(String(Math.round(Math.abs(c.v)*3.6)),416,349,238,'white','Road');text('km/h',649,340,34);
 text('MTC   ON',90,420,22);text('TRIP   '+(c.distance/1000).toFixed(1)+' km',393,420,23);text(Math.round(c.rpm)+' RPM',681,420,22)
}

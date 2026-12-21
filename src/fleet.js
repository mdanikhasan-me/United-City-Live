// Static traffic wheels. The player vehicles keep independent moving parts.
function dhakaGeometry(data,spec){
 const {v,t,s,bottom,center}=spec;
 if(data.byteLength!==v*14+t*6)throw Error('Incomplete vehicle geometry');
 const position=Float32Array.from(new Int16Array(data,0,v*3),x=>x/s);
 const normal=new Int8Array(v*3),source=new Int8Array(data,v*10,v*4);
 for(let j=0;j<v;j++){
  normal.set(source.subarray(j*4,j*4+3),j*3);
  position[j*3+1]-=bottom;
  position[j*3+2]-=center
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(position,3));
 g.setAttribute('normal',new THREE.BufferAttribute(normal,3,true));
 g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(data,v*6,v*2),2,true));
 g.setIndex(new THREE.BufferAttribute(new Uint16Array(data,v*14,t*3),1));
 g.computeBoundingSphere();
 return g
}
function registrationTexture(){
 const tags=tex(2048,1024,g=>{
  g.textAlign='center';g.font='bold 20px "Nirmala UI",sans-serif';
  for(let i=0;i<512;i++){
   const x=i%32*64,y=Math.floor(i/32)*64;
   const n=String(100000+(36791*i+47211)%900000).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
   g.fillStyle='#e5e9e5';g.fillRect(x,y,64,64);
   g.fillStyle='#101820';g.fillText('ঢাকা মেট্রো গ',x+32,y+27,57);
   g.fillText(n.slice(0,2)+'-'+n.slice(2),x+32,y+52,57)
  }
 });
 tags.flipY=false;tags.anisotropy=4;return tags
}
// Lighting for traffic is evaluated once per vertex. Paint and lamp colours
// share the same atlas and shader for every make, including parked vehicles.
function dhakaMaterial(id,spec,map,tags){
 const bike=id.startsWith('m'),kind=spec.glass?1:bike?2:id==='cng'||id==='pedal'?0:3;
 const dims=new THREE.Vector4(...spec.size,kind);
 const material=new THREE.MeshBasicMaterial({map});
 const [x,y,n]=spec.map,[u,v]=spec.alt||spec.map;
 material.name=spec.name;
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{nightDrive:skyU.night,tags:{value:tags},dimensions:{value:dims},
   vehicleSun:{value:sunVector},lampPose,lampPower,
   pane:{value:new THREE.Vector4(...(spec.glass||[0,0,0,0]))},
   bodySize:{value:new THREE.Vector4(...(spec.body||[1,1,1,1]))},
   tileA:{value:new THREE.Vector3(x,y,n)},tileB:{value:new THREE.Vector2(u,v)}});
  const common=`
   varying vec3 roadState,bodyCoord;
   varying vec2 sheetAt;
   varying float shade;
   uniform float nightDrive;
   uniform vec4 dimensions,bodySize,pane;
   uniform vec3 tileA;
   uniform vec2 tileB;
  `;
  shader.vertexShader=common+`
   attribute vec3 rideData;
   uniform vec3 vehicleSun;
   uniform vec4 lampPose;
   uniform vec2 lampPower;
  `+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    roadState=rideData;
    bodyCoord=position;
    sheetAt=mix(tileA.xy,tileB,rideData.x);
    vec3 N=normalize(mat3(instanceMatrix)*normal);
    float daylight=.66+.17*N.y+.43*max(0.,dot(N,normalize(vehicleSun)));
    shade=mix(daylight,.22+.09*N.y,nightDrive);
    if(lampPower.x>.01){
     vec2 d=(instanceMatrix*vec4(position,1.)).xz-lampPose.xy;
     float f=dot(lampPose.zw,d);
     float w=abs(dot(vec2(lampPose.w,-lampPose.z),d));
     shade+=lampPower.x*smoothstep(1.,3.,f)*(1.-smoothstep(6.,50.,f))*(1.-smoothstep(.7,1.8+.15*f,w))*.78;
    }
   `);
  shader.fragmentShader=common+'uniform sampler2D tags;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
    vec2 xy=vUv*1024.;
    vec2 atlas=vec2(4096.,2048.);
    vec3 ink=texture2D(map,(sheetAt+vUv*tileA.z)/atlas).rgb;
    vec3 rel=bodyCoord/dimensions.xyz;
    vec2 tag=vec2(2.);
    if(dimensions.w==1.){
     // A continuous glass outline in body space avoids seams where the
     // hatch crosses an old UV split. The quarter panels stay painted.
     float h=bodyCoord.y/bodySize.z;
     float rear=.5-bodyCoord.z/bodySize.x;
     float x=abs(bodyCoord.x);
     float t=(h-pane.x)/(pane.y-pane.x);
     float edge=mix(pane.z,pane.w,clamp(t,0.,1.));
     bool oldPane=xy.x>426.&&xy.x<834.&&xy.y>616.&&xy.y<785.;
     if(oldPane){
      ink=texture2D(map,(sheetAt+tileA.z*vec2(876.,900.)/1024.)/atlas).rgb;
     }
     if(rear>bodySize.w-.025&&x<edge&&t>0.&&t<1.){
      float border=min(min(t,1.-t)*.38,edge-x);
      ink=mix(vec3(.048,.065,.081),vec3(.12,.178,.22),smoothstep(.001,.014,border));
      if(t>.94&&t<.976&&x<.14)ink=vec3(.57,.072,.065);
     }
     if(xy.x>6.&&xy.x<414.&&xy.y>616.&&xy.y<784.)ink=vec3(.13,.19,.235);
     tag=(xy-vec2(344.,847.))/vec2(190.,83.);
     if(abs(xy.x-256.)<46.&&abs(xy.y-533.)<20.)tag=(xy-vec2(256.,533.))/vec2(83.,36.);
     if(abs(xy.x-768.)<46.&&abs(xy.y-470.)<20.)tag=(xy-vec2(768.,470.))/vec2(86.,38.);
    }else if(dimensions.w==2.)tag=(xy-vec2(152.,932.))/vec2(241.,106.);
    else if(dimensions.w==3.)tag=(xy-vec2(739.,951.))/vec2(185.,81.);
    if(max(abs(tag.x),abs(tag.y))<.5){
     float code=floor(roadState.z);
     vec2 tile=vec2(mod(code,32.),floor(code/32.));
     vec3 reg=texture2D(tags,(tile+.5+tag*.97)/vec2(32.,16.)).rgb;
     ink=dimensions.w==3.?mix(vec3(1.),vec3(.01,.37,.23),reg.r):reg;
    }
    diffuseColor.rgb=ink*shade;
    if(abs(rel.z)>.36&&rel.y>.2&&rel.y<.74){
     float signal=fract(roadState.z)*8.-2.;
     float blink=max(step(1.5,signal),step(.5,signal*sign(bodyCoord.x)));
     float red=smoothstep(.19,.49,ink.r-max(ink.g,ink.b));
     float amber=smoothstep(.12,.36,ink.g-ink.b)*smoothstep(.09,.31,ink.r-ink.g);
     float edge=max(step(.21,abs(rel.x)),float(dimensions.w==2.));
     if(rel.z<0.)diffuseColor.rgb+=vec3(1.,.055,.023)*edge*red*(.41*nightDrive+roadState.y*.88)*(1.-amber);
     else if(dimensions.w!=1.||(xy.y>382.&&xy.y<461.&&xy.x<506.))
      diffuseColor.rgb+=vec3(.96,.96,.91)*nightDrive*smoothstep(.42,.92,ink.b)*.77;
     diffuseColor.rgb+=vec3(1.,.38,.02)*edge*amber*blink;
    }
   `)
 };
 return material
}
const commuterData=COMMUTER_MESH;
function createCommuters(){
 const mesh=new THREE.BufferGeometry(),pos=Float32Array.from(commuterData.vertices,x=>x/1000);
 const color=new Float32Array(pos.length);
 for(let i=0;i<pos.length;i+=3){
  const y=pos[i+1],x=Math.abs(pos[i]);
  const rgb=y>1.433?(pos[i+2]>.213?0x46647a:0x242830):y<.48?0x26262e:y<.91?0x24334a:x>.255?0x262528:0x725748;
  new THREE.Color(rgb).toArray(color,i)
 }
 mesh.setAttribute('position',new THREE.BufferAttribute(pos,3));
 mesh.setAttribute('color',new THREE.BufferAttribute(color,3));
 mesh.setIndex(commuterData.indices);mesh.computeVertexNormals();
 const material=SM({vertexColors:true,roughness:.82,side:THREE.DoubleSide});
 material.onBeforeCompile=receiveHeadlights;
 return motorPool(mesh,material,driverAt.size,'Commuters',true)
}
let commuters,distant;
async function loadDhakaFleet(pack){
 const bytes=unpack64(pack);
 const textures=registrationTexture();
 async function texture([offset,length]){
  const url=URL.createObjectURL(new Blob([bytes.subarray(offset,offset+length)],{type:'image/webp'}));
  const image=new Image();
  try{image.src=url;await image.decode()}finally{URL.revokeObjectURL(url)}
  const map=new THREE.Texture(image);map.flipY=false;
  map.anisotropy=Math.min(2,R.capabilities.getMaxAnisotropy());
  map.needsUpdate=true;
  return map
 }
 for(let i=0;i<6;i++)districtLife.bikes.push({asset:commuterBikes[i],pose:new THREE.Matrix4(),fit:1,serial:rowsAssigned++,coat:i%2});
 const rows=[...driverAt.values(),...parking,...districtLife.bikes];
 if(rows.length>512)throw Error('Registration sheet is full');
 const entries=Object.entries(dhakaCatalog);
 const imageStart=Math.max(...entries.map(([,m])=>m.traffic.shape[0]+m.traffic.shape[1]));
 const map=await texture([imageStart,bytes.length-imageStart]);
 // Upload once before entering the game. No first-encounter texture uploads.
 R.initTexture?.(map);R.initTexture?.(textures);
 const queue=entries.slice();
 async function prepare(){
  while(queue.length){
   const [id,spec]=queue.shift();
   const slots=rows.filter(v=>v.asset===id);
   if(!slots.length)throw Error('No route for '+id);
   const material=dhakaMaterial(id,spec,map,textures);
   const meta=spec.traffic,[start,n]=meta.shape;
   const file=new Blob([bytes.subarray(start,start+n)]).stream().pipeThrough(new DecompressionStream('gzip'));
   const g=dhakaGeometry(await new Response(file).arrayBuffer(),meta);
   if(id==='prius'){
    // Smooth the meeting of the backlight and the hatch across UV cuts.
    const p=g.attributes.position,n=g.attributes.normal.array;
    for(let j=0;j<p.count;j++){
     const z=-p.getZ(j)/spec.size[2]+.5,h=p.getY(j)/spec.size[1];
     if(z<.65||z>.946||h<.756||Math.abs(p.getX(j))>.64)continue;
     const w=THREE.MathUtils.smoothstep(h,.756,.791);
     n[3*j]=Math.round(n[3*j]*(1-w));
     n[3*j+1]=Math.round(n[3*j+1]*(1-w)+115*w);
     n[3*j+2]=Math.round(n[3*j+2]*(1-w)-54*w)
    }
   }
   g.name=spec.name;
   const state=new THREE.InstancedBufferAttribute(new Float32Array(slots.length*3),3).setUsage(THREE.DynamicDrawUsage);
   g.setAttribute('rideData',state);
   const traffic=motorPool(g,material,slots.length,'Dhaka '+id);
   traffic.receiveShadow=false;traffic.visible=false;
   const group={id,slots,material,traffic};
   for(const v of slots)v.pool=group;
   movingBatches.set(id,group)
  }
 }
 await Promise.all(Array.from({length:6},prepare));
 commuters=createCommuters();
 distant=await distantFleet(rows,map)
}
const riderTint=new THREE.Color(),commuteCoats=[0x71acdd,0xefbb9c,0xfff1e6,0x60b799,0x9d939f];
function drawDhakaFleet(){
 if(!commuters)return;
 commuters.count=0;distant?.begin();
 for(const {traffic} of movingBatches.values())traffic.count=0;
 function show(v,base,rider){
  const id=v.asset,spec=dhakaCatalog[id],group=v.pool;
  const mesh=group.traffic;
  const m=motorMatrix.copy(v.pose),e=m.elements;
  e[13]+=base;
  if(v.fit!==1)for(let i=0;i<12;i++)e[i]*=v.fit;
  const small=distant?.submit(v,m);
  if(!small){
   const state=mesh.geometry.attributes.rideData;
   state.setXYZ(mesh.count,v.coat,+!!v.braking,v.serial+((v.indicator||0)+2)/8);
   submitMotor(mesh,m)
  }
  if(rider&&v.d2<230**2){
   const pedal=id==='pedal';
   motorLocal.makeTranslation(0,(pedal?.90:spec.seat)-.84,pedal?.39:0);
   m.multiply(motorLocal);
   const riders=small?distant.riders:commuters;
   riders.setColorAt(riders.count,riderTint.setHex(commuteCoats[v.id%5]));
   submitMotor(riders,m)
  }
 }
 for(const v of drivers)if(v.visible)show(v,.102,v.type===7||v.type===6);
 for(const v of parking){
  v.visible=false;
  if(quietHours&&!v.night)continue;
  roadBound.center.setFromMatrixPosition(v.pose);
  v.d2=roadBound.center.distanceToSquared(cam.position);
  roadBound.radius=dhakaCatalog[v.asset].size[2]*.71;
  if(v.d2>(v.night?720:v.asset.startsWith('m')?114:235)**2||!roadFrustum.intersectsSphere(roadBound))continue;
  v.visible=true;show(v,0,false)
 }
 for(const v of districtLife.bikes)if(v.visible){
  v.d2=cam.position.distanceToSquared(roadBound.center.setFromMatrixPosition(v.pose));
  show(v,0,false)
 }
 function upload(mesh){
  if(mesh.count){
   const field=mesh.geometry.attributes.rideData;
   field.updateRange.offset=0;field.updateRange.count=mesh.count*3;field.needsUpdate=true
  }
  uploadMotor(mesh)
 }
 for(const {traffic} of movingBatches.values())upload(traffic);
 uploadMotor(commuters);distant?.finish()
}

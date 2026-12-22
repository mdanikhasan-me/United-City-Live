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
// A model's constants are identical for every instance. On WebGL 2 a
// single attribute record with a divisor covering the pool lets all ordinary
// models share one material, without sending five sets of uniforms per draw.
function fleetDimensions(id,spec){
 const [x,y,w,h=w]=spec.map,[u,v]=spec.alt||spec.map;
 const kind=spec.glass?1:id.startsWith('m')?2:id==='cng'||id==='pedal'?0:3;
 return {dimensions:[...spec.size,kind],bodySize:spec.body||[1,1,1,1],pane:spec.glass||[0,0,0,0],
  tileA:[x,y,w,h],tileB:[u,v]}
}
function dhakaMaterial(id,map,tags,constants){
 const material=new THREE.MeshBasicMaterial({map});
 material.extensions={derivatives:true};
 if(id==='g63')material.defines={SPARE_COVER:1};
 material.name=id==='g63'?'G-Class spare wheel':'Dhaka fleet';
 material.customProgramCacheKey=()=>material.name+(constants?' uniforms':' attributes');
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{nightDrive:skyU.night,tags:{value:tags},vehicleSun:{value:sunVector},lampPose,lampPower});
  if(constants)for(const [k,v] of Object.entries(constants))
   shader.uniforms[k]={value:v.length===4?new THREE.Vector4(...v):new THREE.Vector2(...v)};
  const common=`
   varying vec3 roadState,bodyCoord;
   varying vec2 sheetAt;
   varying float shade;
   varying vec3 bodyNormal;
   uniform float nightDrive;
   ${constants?'uniform':'flat varying'} vec4 dimensions,bodySize,pane;
   ${constants?'uniform':'flat varying'} vec4 tileA;
  `;
  shader.vertexShader=common+`
   attribute vec3 rideData;
   ${constants?'uniform vec2 tileB;':'attribute vec4 modelDimensions,modelBody,modelPane,modelTile; attribute vec2 modelAlt;'}
   uniform vec3 vehicleSun;
   uniform vec4 lampPose;
   uniform vec2 lampPower;
  `+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    roadState=rideData;
    bodyCoord=position;bodyNormal=normal;
    ${constants?'':'dimensions=modelDimensions;bodySize=modelBody;pane=modelPane;tileA=modelTile;vec2 tileB=modelAlt;'}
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
    vec2 atlas=vec2(4096.);
    vec3 ink=texture2D(map,(sheetAt+vUv*tileA.zw)/atlas).rgb;
    vec3 rel=bodyCoord/dimensions.xyz;
    vec2 tag=vec2(2.);
    vec3 norm=normalize(bodyNormal);
    float gloss=0.;
    if(dimensions.w==1.){
     // A continuous glass outline in body space avoids seams where the
     // hatch crosses an old UV split. The quarter panels stay painted.
     float h=bodyCoord.y/bodySize.z;
     float rear=.5-bodyCoord.z/bodySize.x;
     float x=abs(bodyCoord.x);
     float t=(h-pane.x)/(pane.y-pane.x);
     float edge=mix(pane.z,pane.w,clamp(t,0.,1.));
     bool oldPane=xy.x>426.&&xy.x<834.&&xy.y>616.&&xy.y<785.;
     vec3 bodyPaint=texture2D(map,(sheetAt+tileA.z*vec2(876.,900.)/1024.)/atlas).rgb;
     if(oldPane)ink=bodyPaint;
     float glassEdge=min((.997-abs(t*2.-1.))*.5*(pane.y-pane.x)*bodySize.z,edge-x);
     float edgeAA=max(.002,fwidth(glassEdge)*.62);
     if(rear>bodySize.w-.025&&glassEdge>-edgeAA){
      float v=clamp(t,0.,1.);
      vec3 paneInk=mix(vec3(.050,.085,.116),vec3(.24,.32,.385),v*v);
      paneInk+=.035*exp(-32.*(v-.65)*(v-.65));
      paneInk=mix(vec3(.026,.036,.047),paneInk,smoothstep(.01-edgeAA,.022+edgeAA,glassEdge));
      float bar=1.-smoothstep(.011-edgeAA,.011+edgeAA,abs((t-.916)*(pane.y-pane.x)*bodySize.z));
      paneInk=mix(paneInk,vec3(.59,.05,.055),bar*(1.-smoothstep(.125,.142,x)));
      ink=mix(ink,paneInk,smoothstep(-edgeAA,edgeAA,glassEdge));
     }
     #ifdef SPARE_COVER
      if(abs(xy.x-288.)<49.&&abs(xy.y-962.)<49.){
       vec2 p=(xy-vec2(288.,962.))/48.;
       float radius=length(p),aa=max(.002,fwidth(radius)*.55);
       float spoke=max(-p.y,.5*p.y+abs(p.x)*.8660254);
       float lateral=sqrt(max(0.,dot(p,p)-spoke*spoke));
       float d=min(abs(radius-.477)-.023,max(radius-.48,lateral+.134*spoke-.069));
       vec3 steel=mix(vec3(.42,.49,.55),vec3(.99,1.,1.),smoothstep(-.04,.028,.05*sin(21.*p.y)+p.x*.09-.035*p.y));
       ink=mix(vec3(.067,.081,.105)+.04*(.5-p.y),vec3(.029,.036,.046),1.-smoothstep(.475,.54,radius));
       ink=mix(ink,steel,1.-smoothstep(-aa,aa,d));
       ink=mix(ink,vec3(.57,.62,.66),smoothstep(.955-aa,.969+aa,radius));
      }
     #endif
     if(xy.x>6.&&xy.x<414.&&xy.y>616.&&xy.y<784.)ink=mix(vec3(.052,.092,.132),vec3(.23,.32,.405),(1.-smoothstep(619.,783.,xy.y)));
     gloss=smoothstep(.08,.97,norm.y)*.085;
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
    float ao=smoothstep(.07,.37,rel.y);
    diffuseColor.rgb=ink*shade*mix(.76,1.,ao)+gloss*vec3(.73,.86,1.)*(1.-nightDrive);
    if(abs(rel.z)>.36&&rel.y>.17&&rel.y<.74){
     float signal=fract(roadState.z)*8.-2.;
     float blink=max(step(1.5,signal),step(.5,signal*sign(bodyCoord.x)));
     float red=smoothstep(.19,.49,ink.r-max(ink.g,ink.b));
     float amber=smoothstep(.12,.36,ink.g-ink.b)*smoothstep(.09,.31,ink.r-ink.g);
     float edge=max(step(.21,abs(rel.x)),float(dimensions.w==2.));
     if(rel.z<0.){
      float lampMask=dimensions.w==1.?float(xy.x>520.&&xy.y>374.&&xy.y<575.)*edge:edge;
      diffuseColor.rgb+=vec3(1.,.049,.021)*lampMask*red*(.14+.43*nightDrive+roadState.y*.91)*(1.-amber);
     }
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
let commuters;
async function loadDhakaFleet(pack){
 const bytes=unpack64(pack);
 const textures=registrationTexture();
 async function texture([offset,length]){
  const url=URL.createObjectURL(new Blob([bytes.subarray(offset,offset+length)],{type:'image/webp'}));
  const image=new Image();
  try{image.src=url;await image.decode()}finally{URL.revokeObjectURL(url)}
  const map=new THREE.Texture(image);map.flipY=false;
  map.anisotropy=Math.min(constrained?2:4,R.capabilities.getMaxAnisotropy());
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
 const queue=entries.slice(),materials=new Map();
 const share=R.capabilities.isWebGL2&&R.capabilities.maxAttributes>=13;
 async function prepare(){
  while(queue.length){
   const [id,spec]=queue.shift();
   const slots=rows.filter(v=>v.asset===id);
   if(!slots.length)throw Error('No route for '+id);
   const constants=fleetDimensions(id,spec),key=share&&id!=='g63'?'common':id;
   if(!materials.has(key))materials.set(key,dhakaMaterial(id,map,textures,share?null:constants));
   const material=materials.get(key);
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
   if(share){
    const {dimensions,bodySize,pane,tileA,tileB}=constants;
    const data=new THREE.InstancedInterleavedBuffer(new Float32Array([...dimensions,...bodySize,...pane,...tileA,...tileB]),18,slots.length);
    for(const [i,k] of ['modelDimensions','modelBody','modelPane','modelTile','modelAlt'].entries())
     g.setAttribute(k,new THREE.InterleavedBufferAttribute(data,i===4?2:4,4*i))
   }
   const state=new THREE.InstancedBufferAttribute(new Float32Array(slots.length*3),3).setUsage(THREE.DynamicDrawUsage);
   g.setAttribute('rideData',state);
   // Model dimensions, UVs and normals are immutable. Only the rideData
   // version can invalidate this vertex stream. Matrices upload separately.
   g.fixedLayout=g.fixedVertices=true;g.rideData=state;
   const traffic=motorPool(g,material,slots.length,'Dhaka '+id);
   traffic.receiveShadow=false;traffic.visible=false;traffic.worldSpaceBatch=true;
   const group={id,slots,material,traffic};
   for(const v of slots)v.pool=group;
   movingBatches.set(id,group)
  }
 }
 await Promise.all(Array.from({length:6},prepare));
 commuters=createCommuters();
}
const riderTint=new THREE.Color(),commuteCoats=[0x71acdd,0xefbb9c,0xfff1e6,0x60b799,0x9d939f];
function drawDhakaFleet(){
 if(!commuters)return;
 commuters.count=0;
 for(const {traffic} of movingBatches.values())traffic.count=0;
 function show(v,base,rider){
  const id=v.asset,spec=dhakaCatalog[id],group=v.pool;
  const mesh=group.traffic;
  const m=motorMatrix.copy(v.pose),e=m.elements;
  e[13]+=base;
  if(v.fit!==1)for(let i=0;i<12;i++)e[i]*=v.fit;
  const state=mesh.geometry.attributes.rideData;
  const brake=+!!v.braking,code=v.serial+((v.indicator||0)+2)/8,index=mesh.count*3,data=state.array;
  if(data[index]!==v.coat||data[index+1]!==brake||data[index+2]!==code){
   state.setXYZ(mesh.count,v.coat,brake,code);
   state.dirty=true
  }
  submitMotor(mesh,m);
  if(rider&&v.d2<230**2){
   const pedal=id==='pedal';
   motorLocal.makeTranslation(0,(pedal?.90:spec.seat)-.84,pedal?.39:0);
   m.multiply(motorLocal);
   const riders=commuters;
   riders.setColorAt(riders.count,riderTint.setHex(commuteCoats[v.id%5]));
   submitMotor(riders,m)
  }
 }
 for(const v of drivers)if(v.visible)show(v,.102,v.type===7||v.type===6);
 for(const v of parking){
  v.visible=false;
  if(quietHours&&!v.night||v.elevation< -3&&cam.position.y>garageLevel||
     v.elevation<0&&cam.position.y>hospitalDeck+.3&&Math.abs(cam.position.x-283)>87)continue;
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
  const field=mesh.geometry.attributes.rideData;
  if(mesh.count&&field.dirty){
   field.dirty=false;
   field.updateRange.offset=0;field.updateRange.count=mesh.count*3;field.needsUpdate=true
  }
  uploadMotor(mesh)
 }
 for(const {traffic} of movingBatches.values())upload(traffic);
 uploadMotor(commuters)
}

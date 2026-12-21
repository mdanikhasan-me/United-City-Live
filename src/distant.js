// At small screen sizes all makes fit in one draw. Reuse each vehicle's
// atlas tile and simplify the original mesh. Only the visible index ranges
// and one transform per moving vehicle change while driving.
async function distantFleet(rows,map){
 if(!R.capabilities.isWebGL2)return null;
 const {ranges,data}=DISTANT_DATA;
 const file=new Blob([unpack64(data)]).stream().pipeThrough(new DecompressionStream('gzip'));
 const indices=new Uint16Array(await new Response(file).arrayBuffer());
 function indicesFor(id){
  const [start,n]=ranges[id];
  return indices.subarray(start,start+n)
 }
 const riderMesh=commuters.geometry.clone();
 riderMesh.setIndex(new THREE.BufferAttribute(indicesFor('rider'),1));
 const riders=motorPool(riderMesh,commuters.material,driverAt.size,'Distant commuters',true);

 const poses=new Float32Array(512*16);
 const texture=new THREE.DataTexture(poses,4,512,THREE.RGBAFormat,THREE.FloatType);
 texture.minFilter=texture.magFilter=THREE.NearestFilter;
 texture.needsUpdate=true;
 const material=new THREE.MeshBasicMaterial({map});
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{transforms:{value:texture},vehicleSun:{value:sunVector},nightDrive:skyU.night});
  shader.vertexShader=`
   uniform highp sampler2D transforms;
   uniform vec3 vehicleSun;
   uniform float nightDrive;
   attribute float serial;
   varying vec4 roadLight;
  `+shader.vertexShader.replace('#include <begin_vertex>',`
   int row=int(serial);
   vec4 right=texelFetch(transforms,ivec2(0,row),0);
   vec4 up=texelFetch(transforms,ivec2(1,row),0);
   vec4 front=texelFetch(transforms,ivec2(2,row),0);
   vec3 origin=texelFetch(transforms,ivec2(3,row),0).xyz;
   mat3 pose=mat3(right.xyz,up.xyz,front.xyz);
   vec3 transformed=pose*position+origin;
   vec3 N=normalize(pose*normal);
   float daylight=.66+.17*N.y+.43*max(0.,dot(N,normalize(vehicleSun)));
   roadLight=vec4(mix(daylight,.22+.09*N.y,nightDrive),
     smoothstep(.35,.45,abs(position.z)*front.w)*step(.23,position.y),
     sign(position.z),right.w);
  `);
  shader.fragmentShader='varying vec4 roadLight; uniform float nightDrive;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
    vec3 ink=texture2D(map,vUv).rgb;
    vec3 lamps=roadLight.z<0.?vec3(.42,.015,.006)*smoothstep(.2,.54,ink.r-max(ink.g,ink.b)):
      vec3(.69,.69,.62)*smoothstep(.49,.92,ink.b);
    diffuseColor.rgb=ink*roadLight.x+lamps*(nightDrive+roadLight.w*step(roadLight.z,-.5))*roadLight.y;
   `)
 };
 const geometry=new THREE.BufferGeometry();
 // Each slot refers to the compact subset of vertices used by its reduced
 // mesh. The slot id selects the transform without material changes.
 let vertexCount=0,indexCount=0;
 const shapes=[];
 for(const {id,traffic,slots} of movingBatches.values()){
  const g=traffic.geometry,source=indicesFor(id),remap=new Int32Array(g.attributes.position.count).fill(-1);
  const vertices=[];
  const local=source.map(i=>{
   if(i>=remap.length)throw Error('Invalid distant vehicle '+id);
   if(remap[i]<0)remap[i]=vertices.push(i)-1;
   return remap[i]
  });
  vertexCount+=slots.length*vertices.length;
  indexCount+=slots.length*local.length;
  shapes.push({id,slots,vertices,local,attributes:g.attributes})
 }
 const position=new Float32Array(vertexCount*3),normal=new Int8Array(vertexCount*3);
 const uv=new Uint16Array(vertexCount*2),serial=new Uint16Array(vertexCount);
 let next=0;
 for(const {id,slots,vertices,local,attributes:g} of shapes){
  const spec=dhakaCatalog[id];
  for(const v of slots){
   const [x,y,w]=v.coat&&spec.alt?spec.alt:spec.map;
   v.farIndices=Uint32Array.from(local,i=>next+i);
   v.farHeight=Math.max(1.23,spec.size[1]*v.fit);
   v.farOffset=-1;
   for(const i of vertices){
    for(let k=0;k<3;k++){
     position[next*3+k]=g.position.array[i*3+k];normal[next*3+k]=g.normal.array[i*3+k]
    }
    uv[next*2]=Math.round((65535*x+g.uv.array[i*2]*w)/4096);
    uv[next*2+1]=Math.round((65535*y+g.uv.array[i*2+1]*w)/2048);
    serial[next++]=v.serial
   }
  }
 }
 geometry.setAttribute('position',new THREE.BufferAttribute(position,3));
 geometry.setAttribute('normal',new THREE.BufferAttribute(normal,3,true));
 geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2,true));
 geometry.setAttribute('serial',new THREE.BufferAttribute(serial,1));
 const field=new THREE.BufferAttribute(new Uint32Array(indexCount),1).setUsage(THREE.DynamicDrawUsage);
 geometry.setIndex(field);
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name='Dhaka distant';mesh.frustumCulled=mesh.matrixAutoUpdate=mesh.visible=false;
 root.add(mesh);
 const order=new Int32Array(rows.length).fill(-1);
 let used=0,changed=0,pixels=0,count=0;
 function begin(){
  used=count=riders.count=0;changed=indexCount;
  pixels=canvas.height*cam.projectionMatrix.elements[5]*.5/(constrained?43:35)
 }
 function submit(v,m){
  const limit=Math.max(30,v.farHeight*pixels)*(v.distant?.92:1.06);
  v.distant=v.d2>limit*limit;
  if(!v.distant)return false;
  const j=v.serial*16;
  m.toArray(poses,j);poses[j+3]=v.braking?1.6:0;poses[j+11]=1/dhakaCatalog[v.asset].size[2];
  if(order[count]!==v.serial||v.farOffset!==used){
   order[count]=v.serial;v.farOffset=used;changed=Math.min(changed,used)
  }
  // After a removal the next slot can have the same offset as an
  // older frame. Rewrite the entire changed suffix in that case.
  if(changed<=used)field.array.set(v.farIndices,used);
  used+=v.farIndices.length;count++;
  return true
 }
 function finish(){
  if(count<order.length)order[count]=-1;
  mesh.visible=used>0;geometry.setDrawRange(0,used);
  if(used)texture.needsUpdate=true;
  if(changed<used){
   field.updateRange.offset=changed;field.updateRange.count=used-changed;field.needsUpdate=true
  }
  uploadMotor(riders)
 }
 return {begin,submit,finish,mesh,riders}
}

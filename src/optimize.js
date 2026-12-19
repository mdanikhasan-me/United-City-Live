// Collapse compatible draw calls once, in world coordinates. Keep emissive,
// transparent, textured and polished finishes separate for the light transition.
const allDraws=[],frustum=new THREE.Frustum(),clipMatrix=new THREE.Matrix4();
function batchDistrict(){
 root.updateMatrixWorld(true);
 const batches=new Map(),fixed=new Map(),transform=new THREE.Matrix4(),mid=new THREE.Vector3();
 const matte=SM({roughness:.86}),satin=SM({roughness:.51,metalness:.12});
 const viewRanges={
  'Dining wings':470,'Family garden':320,
  'Motor traffic':115,'Traffic distance':1050,'Air conditioned shuttle':144,
  'Shuttle fleet':144,'Coach distance':1100,'Shuttle distance':1100,'Rickshaw':88,'Cycle distance':520,
  'Motorcycles':36,'Parked bikes':185,'Bike park':280,'Kart barriers':66,'Track edging':1520,
  'Wild grass':260,'Mosque palms':420,'Bank group':245,'Smoke':46,'District planting':253,'Riparian understorey':253,'Access detail':230,
  'Residential detail':240,'Skyline':1580,'Vehicles':335,'Vegetation':1880
 };
 if(constrained)Object.assign(viewRanges,{'Motor traffic':75,'Air conditioned shuttle':94,'Shuttle fleet':94,'Rickshaw':58,'Kart barriers':47});
 const starts={'Traffic distance':viewRanges['Motor traffic'],'Coach distance':viewRanges['Shuttle fleet'],'Cycle distance':viewRanges.Rickshaw,'Track edging':viewRanges['Kart barriers'],'Parked bikes':viewRanges.Motorcycles};
 starts['Shuttle distance']=viewRanges['Shuttle fleet'];
 const daytimeParking=new Set(['Private cars','Vehicles','Shuttle fleet','Shuttle distance','Motorcycles','Parked bikes','Rickshaw','Cycle distance']);
 for(const parent of [world,S])for(const o of [...parent.children]){
  if(!o.isMesh)continue;
  const g=o.geometry,m=o.material;
  if(!g.boundingSphere)g.computeBoundingSphere();
  if(!o.isInstancedMesh){
   if(parent===S&&!m.transparent){
    const id=m.id+':'+o.castShadow+':'+o.receiveShadow;
    if(!fixed.has(id))fixed.set(id,[]);
    fixed.get(id).push(o)
   }else allDraws.push({o});
   continue
  }
  const tint=g===bush||!!o.userData.tints||!m.transparent&&!m.vertexColors&&!m.map&&!m.envMap&&!m.emissiveMap&&!litSurfaces.has(m)&&m.side===THREE.FrontSide&&m.metalness<.36;
  const finish=g===bush?hedgeFinish:o.userData.tints?m:(tint?(m.roughness>.69?matte:satin):m);
  const name=o.name;
  let far=viewRanges[name]||1250;
  if(m===foliage)far=constrained?1090:1470;
  const near=starts[name]||0;
  const key=g.id+':'+finish.id+':'+o.castShadow;
  if(!batches.has(key))batches.set(key,{g,finish,tint,cast:o.castShadow,cells:new Map(),count:0,name});
  const group=batches.get(key);
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,transform);transform.premultiply(o.matrixWorld);
   mid.copy(g.boundingSphere.center).applyMatrix4(transform);
   const r=g.boundingSphere.radius*transform.getMaxScaleOnAxis(),a=transform.elements;
   const pivot=o.userData.pivots?.[i];
   if(pivot&&(name==='Motor traffic'||name==='Traffic distance'||name==='Rickshaw'||name==='Cycle distance'||name==='Motorcycles'||name==='Parked bikes')){
    const driver=driverAt.get(pivot.join(','));
    if(driver){
     if(!movingBatches.has(key))movingBatches.set(key,{g,finish,tint,rows:[]});
     if(name==='Motorcycles')far=constrained?54:86;
     const start=name==='Parked bikes'?(constrained?54:86):near;
     if(name==='Parked bikes')far=580;
     movingBatches.get(key).rows.push({driver,local:transform.clone().premultiply(driver.inverse),color:o.userData.tints?.[i]||m.color,near2:start*start,far2:far*far});
     continue
    }
   }
   const x=pivot?-pivot[0]:mid.x,y=pivot?0:mid.y,z=pivot?pivot[1]:mid.z;
   const id=Math.floor(x/72)*1000+Math.floor(z/72);
   let cell=group.cells.get(id);
   if(!cell){cell={rows:[],bounds:new THREE.Box3(),far:0};group.cells.set(id,cell)}
   cell.bounds.expandByPoint(mid);
   let size=r;
   if(g===unit){
    const w=a[0]*a[0]+a[1]*a[1]+a[2]*a[2],h=a[4]*a[4]+a[5]*a[5]+a[6]*a[6],d=a[8]*a[8]+a[9]*a[9]+a[10]*a[10];
    const second=Math.sqrt(Math.max(Math.min(w,h),Math.min(d,Math.max(w,h))));
    size=Math.min(r,second*1.65+Math.min(r*.067,.19));
    // Cull narrow campus rails and trims below their readable size. Preserve
    // the load-bearing frame and the silhouette from distant map views.
    if(parent===S&&second<.22)size=Math.min(size,second*1.75);
    // Keep the concrete, rails and uprights when the individual pickets
    // are subpixel. Also fade the tiny parts of plants at street scale.
    if((name==='Field boundary'||name==='Bike park'||name==='West gate')&&second<.053)size=second*1.45;
    if(name==='District walls'&&second<.063)size*=.53;
    if(name==='Courtside pavilions'&&r<1.4)size*=.55;
    if(name==='Sport'||name==='Courtside fields'||name==='Markings'||name==='Track edging')size=r
   }
   if((name==='Bike park'||name==='West gate'||parent===S)&&g===blob&&r<.47)size*=.51;
   const radius=pivot?Math.hypot(x-mid.x,y-mid.y,z-mid.z)+r:r;
   cell.far=Math.max(cell.far,far);cell.radius=Math.max(cell.radius||0,radius);
   cell.rows.push({matrix:transform.clone(),color:o.userData.tints?.[i]||m.color,x,y,z,r:radius,far,near,size:pivot?Math.max(size,.6):size,parked:daytimeParking.has(name)});
   group.count++
  }
  parent.remove(o)
 }
 // The campus walls and window planes are static. Concatenate their original
 // UVs and normals so brick scale and window offsets survive the merge.
 for(const group of fixed.values()){
  const pos=[],norm=[],uv=[],idx=[];
  for(const o of group){
   const g=o.geometry.clone().applyMatrix4(o.matrixWorld),start=pos.length/3;
   for(const x of g.attributes.position.array)pos.push(x);
   for(const x of g.attributes.normal.array)norm.push(x);
   for(const x of g.attributes.uv.array)uv.push(x);
   for(let i=0;i<(g.index||g.attributes.position).count;i++)idx.push(start+(g.index?g.index.getX(i):i));
   S.remove(o)
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();
  const o=new THREE.Mesh(g,group[0].material);o.castShadow=group[0].castShadow;o.receiveShadow=group[0].receiveShadow;o.name='Campus walls';
  root.add(o);allDraws.push({o})
 }
 for(const {g,finish,tint,cast,cells,count,name} of batches.values()){
  if(!count)continue;
  const o=new THREE.InstancedMesh(g,finish,count);
  o.name=name;o.castShadow=cast;o.receiveShadow=true;o.frustumCulled=false;
  const raw=new Float32Array(count*16),centers=new Float32Array(count*7),colors=tint?new Float32Array(count*3):null;
  const tiles=[];let i=0,parked;
  for(const cell of cells.values()){
   const s=cell.bounds.getBoundingSphere(new THREE.Sphere());s.radius+=cell.radius;
   tiles.push({s,first:i,last:i+cell.rows.length,limit:cell.far+s.radius});
   for(const q of cell.rows){
    if(q.parked){parked??=new Uint8Array(count);parked[i]=1}
    q.matrix.toArray(raw,i*16);if(tint)q.color.toArray(colors,i*3);
    centers.set([q.x,q.y,q.z,q.r,q.far*q.far,q.near*q.near,q.size*q.size],i*7);i++
   }
  }
  o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if(tint)o.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage);
  root.add(o);
  const item={o,raw,colors,centers,tiles,parked,ids:new Int32Array(count).fill(-1)};
  if(g.userData.lods){
   item.variants=[o,...g.userData.lods.map(geometry=>{
    const alt=new THREE.InstancedMesh(geometry,finish,count);
    alt.name=name;alt.frustumCulled=false;alt.receiveShadow=true;alt.castShadow=cast;
    alt.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(alt);return alt
   })].map(obj=>({obj,ids:obj===o?item.ids:new Int32Array(count).fill(-1)}))
  }
  allDraws.push(item)
 }
 root.updateMatrixWorld(true);
 for(const {o} of allDraws)o.matrixAutoUpdate=false;
}
batchDistrict();
const activePlanes=[];
const selectedEye=new THREE.Vector3(1e5,0,0),selectedRotation=new THREE.Quaternion();
let selectedLens=0,selectedAspect=0;
function selectGeometry(shadow){
 const lens=cam.projectionMatrix.elements[5],aspect=cam.projectionMatrix.elements[0];
 // The padded frustum stays valid between nearby poses. Movement and FOV
 // changes are measured against the last actual selection, so errors cannot accumulate.
 const margin=Math.min(7,1+cam.position.y*.034);
 if(!shadow&&cam.position.distanceToSquared(selectedEye)<margin*margin&&Math.abs(cam.quaternion.dot(selectedRotation))>.99995&&Math.abs(lens-selectedLens)<lens*.012&&Math.abs(aspect-selectedAspect)<aspect*.012)return;
 selectedEye.copy(cam.position);selectedRotation.copy(cam.quaternion);selectedLens=lens;selectedAspect=aspect;
 frustum.setFromProjectionMatrix(clipMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const planes=frustum.planes,{x:px,y:py,z:pz}=cam.position;
 const nearScale=lens*Math.max(500,innerHeight)*.5;
 const pixel=(constrained?2.3:1.76)/(lens*Math.max(innerHeight,500)),pixel2=pixel*pixel;
 for(const item of allDraws){
  const {o,raw,colors,centers:c,tiles,ids}=item;
  if(!raw){
   // Three performs exact frustum culling for non-instanced geometry.
   o.visible=true;continue
  }
  if(item.variants)for(const tier of item.variants){tier.obj.count=0;tier.dirty=false}
  let used=0,first=ids.length,last=-1;
  const dst=o.instanceMatrix.array,tints=o.instanceColor?.array;
  for(const tile of tiles){
   const center=tile.s.center;
   const dist2=center.distanceToSquared(cam.position);
   if(dist2>tile.limit*tile.limit)continue;
   const pad=margin+1+(Math.sqrt(dist2)+tile.s.radius)*.04+(shadow&&o.castShadow?22:0);
   let n=0;
   for(let p=0;p<6;p++){
    const dist=planes[p].distanceToPoint(center)+pad;
    if(dist< -tile.s.radius){n=-1;break}
    if(dist<tile.s.radius)activePlanes[n++]=planes[p]
   }
   if(n<0)continue;
   next:for(let i=tile.first;i<tile.last;i++){
    if(quietHours&&item.parked?.[i])continue;
    const j=i*7,x=c[j],y=c[j+1],z=c[j+2],dx=x-px,dy=y-py,dz=z-pz,d2=dx*dx+dy*dy+dz*dz;
    if(d2>c[j+4]||d2<=c[j+5]||d2*pixel2>c[j+6])continue;
    const neg=-c[j+3]-pad;
    for(let p=0;p<n;p++){
     const plane=activePlanes[p],v=plane.normal;
     if(x*v.x+y*v.y+z*v.z+plane.constant<neg)continue next
    }
    if(item.variants){
     const size2=c[j+6]*nearScale*nearScale;
     const grass=o.name==='Wild grass';
     const tier=item.variants[size2>d2*(grass?84:145)**2?0:size2>d2*(grass?36:65)**2?1:2];
     const out=tier.obj,slot=out.count++;
     if(tier.ids[slot]!==i){
      tier.ids[slot]=i;tier.dirty=true;
      for(let k=0;k<16;k++)out.instanceMatrix.array[slot*16+k]=raw[i*16+k]
     }
     continue
    }
    if(ids[used]!==i){
     ids[used]=i;first=Math.min(first,used);last=used;
     for(let k=0;k<16;k++)dst[used*16+k]=raw[i*16+k];
     if(colors)for(let k=0;k<3;k++)tints[used*3+k]=colors[i*3+k]
    }
    used++
   }
  }
  if(item.variants){
   for(const {obj,dirty} of item.variants){
    obj.visible=obj.count>0;
    if(dirty){obj.instanceMatrix.updateRange.count=obj.count*16;obj.instanceMatrix.needsUpdate=true}
   }
   continue
  }
  o.count=used;o.visible=used>0;
  if(last>=first){
   for(const a of [o.instanceMatrix,o.instanceColor])if(a){
    a.updateRange.offset=first*a.itemSize;a.updateRange.count=(last-first+1)*a.itemSize;a.needsUpdate=true
   }
  }
 }
}

// Collapse compatible draw calls once, in world coordinates. Keep emissive,
// transparent, textured and polished finishes separate for the light transition.
const allDraws=[],frustum=new THREE.Frustum(),clipMatrix=new THREE.Matrix4();
// Large ground meshes used to submit the whole district from every street.
// Sort triangle indices into spatial cells once. Stream just the visible
// cells into one index buffer per surface, retaining its UVs and draw call.
function indexPavement(g){
 const {position,normal,uv}=g.attributes;
 const p=position.array,n=normal.array,t=uv.array,seen=new Map(),ids=[];
 let count=0;
 for(let i=0;i<position.count;i++){
  const j=i*3;
  // UV is derived from helpers XZ for these surfaces. Use a numeric
  // spatial hash and verify exact equality before reusing a vertex.
  const key=(Math.imul(p[j]*1024,73856093)^Math.imul(p[j+2]*1024,19349663));
  const k=seen.get(key),a=k*3;
  if(k!==undefined&&p[j]===p[a]&&p[j+1]===p[a+1]&&p[j+2]===p[a+2]&&
    n[j]===n[a]&&n[j+1]===n[a+1]&&n[j+2]===n[a+2]&&t[i*2]===t[k*2]&&t[i*2+1]===t[k*2+1]){
   ids.push(k);continue
  }
  seen.set(key,count);ids.push(count);
  p.copyWithin(3*count,j,j+3);n.copyWithin(3*count,j,j+3);t.copyWithin(2*count,2*i,2*i+2);
  count++
 }
 for(const attr of [position,normal,uv]){
  attr.array=attr.array.slice(0,count*attr.itemSize);attr.count=count
 }
 g.setIndex(ids)
}
function surfaceCells(o){
 const g=o.geometry,positions=g.attributes.position;
 if(!['Meadows','water','road','walk','Campus shore','Raised sidewalk','UIU Road','Work tracks','Worn shoulders'].includes(o.name)
  ||(g.index||positions).count<4800)return;
 if(!g.index&&g.attributes.uv&&!g.attributes.uv2&&Object.keys(g.attributes).length===3)indexPavement(g);
 const groups=new Map(),v=new THREE.Vector3(),indices=g.index?.array;
 const n=indices?.length||positions.count;
 for(let i=0;i<n;i+=3){
  v.fromBufferAttribute(positions,indices?indices[i]:i);
  const key=Math.floor(v.x/54)*1000+Math.floor(v.z/54);
  let cell=groups.get(key);
  if(!cell){cell={bounds:new THREE.Box3(),ids:[]};groups.set(key,cell)}
  for(let k=i;k<i+3;k++){
   const j=indices?indices[k]:k;
   cell.ids.push(j);cell.bounds.expandByPoint(v.fromBufferAttribute(positions,j))
  }
 }
 const Type=positions.count>=65535?Uint32Array:Uint16Array;
 const cells=Array.from(groups.values(),c=>({
  sphere:c.bounds.getBoundingSphere(new THREE.Sphere()),ids:new Type(c.ids),slot:-1
 }));
 g.setIndex(new THREE.BufferAttribute(new Type(n),1).setUsage(THREE.DynamicDrawUsage));
 return cells
}
function selectSurface(o,cells,pad,limit){
 const g=o.geometry,b=g.index;
 let used=0,first=b.count;
 for(const cell of cells){
  const {sphere,ids}=cell;
  if(sphere.center.distanceToSquared(cam.position)>(limit+sphere.radius)**2){cell.slot=-1;continue}
  let inside=true;
  for(const plane of frustum.planes)if(plane.distanceToPoint(sphere.center)<-sphere.radius-pad){inside=false;break}
  if(!inside){cell.slot=-1;continue}
  if(cell.slot!==used){
   b.array.set(ids,used);cell.slot=used;first=Math.min(first,used)
  }
  used+=ids.length
 }
 if(first<used){
  b.updateRange.offset=first;b.updateRange.count=used-first;b.needsUpdate=true
 }
 g.setDrawRange(0,used);o.visible=used>0
}
const trafficHaloRange=constrained?75:115,bikeHaloRange=constrained?54:86;
const identityWorld=new THREE.Matrix4();
function batchDistrict(){
 root.updateMatrixWorld(true);
 const batches=new Map(),fixed=new Map(),transform=new THREE.Matrix4(),mid=new THREE.Vector3();
 const matte=SM({roughness:.86}),satin=SM({roughness:.51,metalness:.12});
 // The six colours of palm fronds share geometry, normals and roughness.
 const leavesFinish=SM({roughness:.87,side:THREE.DoubleSide});
 const viewRanges={
  'Roadside trees':1240,'Verge':410,'Work detail':355,'Construction':1340,'Frontage':699,'Plot boundaries':360,'Road furniture':380,'Avenue lights':480,'Corner stalls':240,'Security booths':330,
  'Dining wings':470,'Family garden':320,
  'Bike park':280,'Kart barriers':66,'Track edging':1520,
  'Wild grass':260,'Mosque palms':420,'District planting':253,'Riparian understorey':253,'Canal sedges':159,'Access detail':230,
  'Residential detail':240,'Skyline':3700,'Northern lots':3700,'Northern detail':680,'Bridge detail':390,'Canteen':380,'Vehicles':335,'Vegetation':1880
 };
 if(constrained)viewRanges['Kart barriers']=47;
 const starts={'Track edging':viewRanges['Kart barriers']};
 for(const parent of [world,S])for(const o of [...parent.children]){
  if(!o.isMesh)continue;
  const g=o.geometry,m=o.material;
  if(!g.boundingSphere)g.computeBoundingSphere();
  if(!o.isInstancedMesh){
   if(parent===S&&!m.transparent){
    const id=m.id+':'+o.castShadow+':'+o.receiveShadow;
    if(!fixed.has(id))fixed.set(id,[]);
    fixed.get(id).push(o)
   }else allDraws.push({o,surface:parent===world?surfaceCells(o):undefined});
   continue
  }
  const fronds=leaves.includes(m);
  const tint=fronds||g===bush||!!o.userData.tints||!m.transparent&&!m.vertexColors&&!m.map&&!m.envMap&&!m.emissiveMap&&!litSurfaces.has(m)&&m.side===THREE.FrontSide&&m.metalness<.36;
  const finish=g===bush?hedgeFinish:fronds?leavesFinish:o.userData.tints?m:
   tint?(m.roughness>.69?matte:satin):m;
  const name=o.name;
  let far=viewRanges[name]||1250;
  if(m===foliage)far=2340;
  if(parent===S||name==='Parking structure'||name==='Masjid Al Mustafa')far=2400;
  const near=starts[name]||0;
  const key=g.id+':'+finish.id+':'+o.castShadow;
  if(!batches.has(key))batches.set(key,{g,finish,tint,cast:o.castShadow,cells:new Map(),count:0,name});
  const group=batches.get(key);
  const groupRange=far;
  for(let i=0;i<o.count;i++){
   far=groupRange;
   o.getMatrixAt(i,transform);transform.premultiply(o.matrixWorld);
   mid.copy(g.boundingSphere.center).applyMatrix4(transform);
   const r=g.boundingSphere.radius*transform.getMaxScaleOnAxis(),a=transform.elements;
   const pivot=o.userData.pivots?.[i];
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
    if(parent===S&&second<.22)size=Math.min(size,second*1.25);
    // Ornament fully inside the atmospheric falloff stops contributing
    // detail before the walls behind it. Keep pole and lane silhouettes.
    if(!pivot&&second<.82&&r<3.2&&name!=='Markings'&&name!=='Parking structure')size=Math.min(size,second*1.18+.04);
    if(!pivot&&second<.37&&r<5.5&&name!=='Markings'&&name!=='Field boundary'&&name!=='Parking structure')
     size=Math.min(size,second*1.12+.014);
    // Suppress subpixel mouldings before large faces. Never remove the
    // long thin lines that describe lane paint or the parking structure.
    if(!pivot&&second<.24&&r<3.6&&name!=='Markings'&&name!=='Field boundary')
     size=Math.min(size,second*1.43+Math.min(.045,r*.025));
    // Keep the concrete, rails and uprights when the individual pickets
    // are subpixel. Also fade the tiny parts of plants at street scale.
    if((name==='Field boundary'||name==='Bike park'||name==='West gate')&&second<.053)size=second*1.45;
    if(name==='District walls'&&second<.063)size*=.53;
    if(name==='Courtside pavilions'&&r<1.4)size*=.55;
    if(name==='Parking structure'||name==='Sport'||name==='Courtside fields'||name==='Markings'||name==='Track edging')size=r
   }
   if((name==='Bike park'||name==='West gate'||parent===S)&&g===blob&&r<.47)size*=.51;
   // Planting clusters share their root pivot.
   // Cull subpixel ornament as a set and retain all silhouette details.
   if(!pivot&&r<1.38&&g!==unit&&g!==blob&&g!==bush&&name!=='Parking structure')size*=.63;
   if(parent===S&&[C.lamp,C.wood,C.pot,C.lawn,C.grass,stairLight].includes(m))far=Math.min(far,180);
   if(fronds)far=Math.min(far,306);
   // Keep load-bearing walls, roofs and glazing independently of fine trim.
   if(!pivot&&m!==foliage&&name!=='Skyline'&&name!=='Northern lots'&&name!=='Parking structure'&&r<4.2&&parent!==S)
    far=Math.min(far,Math.max(420,230+r*121));
   // Fine cage bars support the visible finial. Submit this crown as a
   // single silhouette instead of leaving its pole suspended in mid-air.
   if(name==='Masjid Al Mustafa'&&mid.y>49){size=Math.max(2,r);far=2400}
   if(name.startsWith('District site ')&&m===saffron&&mid.y>15){size=Math.max(size,2);far=1250}
   const radius=pivot?Math.hypot(x-mid.x,y-mid.y,z-mid.z)+r:r;
   cell.far=Math.max(cell.far,far);cell.radius=Math.max(cell.radius||0,radius);
   cell.rows.push({matrix:transform.clone(),color:o.userData.tints?.[i]||m.color,x,y,z,r:radius,far,near,size:pivot?Math.max(size,.6):size,parked:false});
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
  // Detail on the inner stairs and ceiling is enclosed by the exterior
  // at long range. Keep the glass, slab, roof, structural edges and signs.
  const inside=[C.inside,C.wood,C.lamp,stairLight].includes(o.material);
  g.computeBoundingBox();
  root.add(o);allDraws.push({o,inside,bounds:g.boundingBox})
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
  if(finish===foliage)item.leaves=attachLeaves(o);
  if(g===cyl&&tint){
   // Same circle and end planes, down to a fraction of a pixel of chord
   // error. Only the radial scale matters, never the height of a post.
   const alt=new THREE.InstancedMesh(cyl6,finish,count);
   alt.name=name;alt.frustumCulled=false;alt.receiveShadow=true;alt.castShadow=cast;
   alt.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   alt.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage);
   item.radius2=new Float32Array(count);
   for(let i=0;i<count;i++){
    const j=16*i;
    item.radius2[i]=.25*Math.max(raw[j]**2+raw[j+1]**2+raw[j+2]**2,raw[j+8]**2+raw[j+9]**2+raw[j+10]**2)
   }
   root.add(alt);
   item.variants=[{obj:o,ids:item.ids},{obj:alt,ids:new Int32Array(count).fill(-1)}]
  }else if(g.userData.lods){
   item.variants=[o,...g.userData.lods.map(geometry=>{
    const alt=new THREE.InstancedMesh(geometry,finish,count);
    alt.name=name;alt.frustumCulled=false;alt.receiveShadow=true;alt.castShadow=cast;
    alt.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(alt);return alt
   })].map(obj=>({obj,ids:obj===o?item.ids:new Int32Array(count).fill(-1)}))
  }
  allDraws.push(item)
 }
 root.updateMatrixWorld(true);
 // A dirty parent would force a world-matrix multiply for every child,
 // including thousands of stationary or invisible nodes, on every frame.
 root.matrixAutoUpdate=world.matrixAutoUpdate=S.matrixAutoUpdate=false;
 for(const {o,variants} of allDraws){
  o.matrixAutoUpdate=false;
  // Static vertex streams never change after batching. Surface index
  // ranges and instance matrices still upload independently when dirty.
  o.geometry.fixedLayout=true;o.geometry.fixedVertices=true;
  if(o.isInstancedMesh&&o.matrixWorld.equals(identityWorld))o.worldSpaceBatch=true;
  if(variants)for(const {obj} of variants){obj.matrixAutoUpdate=false;obj.worldSpaceBatch=true;obj.geometry.fixedLayout=obj.geometry.fixedVertices=true}
  // Fill the depth buffer with buildings before expensive ground shaders.
  if(o.name==='Meadows'||o.name==='field'||o.name==='water')o.renderOrder=8
 }
}
batchDistrict();
const activePlanes=[];
const selectedEye=new THREE.Vector3(1e5,0,0),selectedRotation=new THREE.Quaternion();
let selectedLens=0,selectedAspect=0,selectedFar=0;
function selectGeometry(shadow){
 const lens=cam.projectionMatrix.elements[5],aspect=cam.projectionMatrix.elements[0];
 // The padded frustum stays valid between nearby poses. Movement and FOV
 // changes are measured against the last actual selection, so errors cannot accumulate.
 const margin=Math.min(11,(driving?4.16:3.38)+cam.position.y*.052);
 if(!shadow&&Math.abs(cam.far-selectedFar)<margin&&cam.position.distanceToSquared(selectedEye)<margin*margin&&Math.abs(cam.quaternion.dot(selectedRotation))>.999959&&Math.abs(lens-selectedLens)<lens*.012&&Math.abs(aspect-selectedAspect)<aspect*.012)return;
 selectedEye.copy(cam.position);selectedRotation.copy(cam.quaternion);selectedLens=lens;selectedAspect=aspect;selectedFar=cam.far;
 frustum.setFromProjectionMatrix(clipMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const planes=frustum.planes,{x:px,y:py,z:pz}=cam.position;
 const nearScale=lens*Math.max(500,Math.min(innerHeight,innerHeight*pixelRatio||innerHeight))*.5;
 // Base fine detail on the drawing buffer. Cap the increase on dense
 // displays to avoid submitting invisible trim behind distant windows.
 const pixels=Math.min(innerHeight*1.22,innerHeight*pixelRatio||innerHeight);
 const pixel=(constrained?3.61:2.81)/(lens*Math.max(pixels,460)),pixel2=pixel*pixel;
 // Drive and flight share the same world, but only larger forms need
 // to reach the skyline. Use the height above ground to retain map detail.
 const height=Math.max(0,py-8);
 const range=Math.min(cam.far,(driving?440:520)+height*3.7);

 // The fog is radial. Skip all surfaces *behind* its opaque radius,
 // including groups culled poorly by a single large bounding sphere.
 const fogLimit=root.fog.far+margin+1;
 const farRange=Math.min(cam.far,1780+height*3.8,fogLimit);
 const insideRange=nearScale*.195;
 const campusDist2=(px+19.45)**2+(pz+104.16)**2+(py-22)**2;
 for(const item of allDraws){
  const {o,raw,colors,centers:c,tiles,ids}=item;
  const limit=farRange;
  if(!raw){
   if(item.bounds&&item.bounds.distanceToPoint(cam.position)>fogLimit){o.visible=false;continue}
   if(item.inside&&campusDist2>(84+insideRange)**2){o.visible=false;continue}
   if(item.surface)selectSurface(o,item.surface,margin+2+range*.021,fogLimit);
   else o.visible=true;
   continue
  }
  if(item.variants)for(const tier of item.variants){tier.obj.count=0;tier.dirty=false}
  let used=0,first=ids.length,last=-1;
  const dst=o.instanceMatrix.array,tints=o.instanceColor?.array;
  for(const tile of tiles){
   const center=tile.s.center;
   const dist2=center.distanceToSquared(cam.position);
   if(dist2>tile.limit*tile.limit||dist2>(limit+tile.s.radius)**2)continue;
   // Off-camera casters are needed only near the shadow projection.
   const pad=margin+1+(Math.sqrt(dist2)+tile.s.radius)*.021+
    (shadow&&o.castShadow&&dist2<(sun.shadow.camera.right*2+tile.s.radius+42)**2?22:0);
   let n=0;
   for(let p=0;p<6;p++){
    const plane=planes[p],v=plane.normal;
    const dist=v.x*center.x+v.y*center.y+v.z*center.z+plane.constant+pad;
    if(dist< -tile.s.radius){n=-1;break}
    if(dist<tile.s.radius)activePlanes[n++]=planes[p]
   }
   if(n<0)continue;
   next:for(let i=tile.first;i<tile.last;i++){
    if(quietHours&&item.parked?.[i])continue;
    const j=i*7,x=c[j],y=c[j+1],z=c[j+2],dx=x-px,dy=y-py,dz=z-pz,d2=dx*dx+dy*dy+dz*dz;
    if(d2>c[j+4]||d2<=c[j+5]||d2>(limit+c[j+3])**2||d2*pixel2>c[j+6])continue;
    const neg=-c[j+3]-pad;
    for(let p=0;p<n;p++){
     const plane=activePlanes[p],v=plane.normal;
     if(x*v.x+y*v.y+z*v.z+plane.constant<neg)continue next
    }
    if(item.variants){
     const size2=c[j+6]*nearScale*nearScale;
     const grass=o.name==='Wild grass';
     const tier=item.variants[item.radius2?(item.radius2[i]*nearScale*nearScale>d2*14?0:1):size2>d2*(grass?98:145)**2?0:size2>d2*(grass?41:65)**2?1:2];
     const out=tier.obj,slot=out.count++;
     if(tier.ids[slot]!==i){
      tier.ids[slot]=i;tier.dirty=true;
      for(let k=0;k<16;k++)out.instanceMatrix.array[slot*16+k]=raw[i*16+k];
      if(item.radius2)for(let k=0;k<3;k++)out.instanceColor.array[slot*3+k]=colors[i*3+k]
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
    if(dirty){
     obj.instanceMatrix.updateRange.count=obj.count*16;obj.instanceMatrix.needsUpdate=true;
     if(obj.instanceColor){obj.instanceColor.updateRange.count=obj.count*3;obj.instanceColor.needsUpdate=true}
    }
   }
   continue
  }
  o.count=used;o.visible=used>0;
  if(item.leaves){item.leaves.count=used;item.leaves.visible=o.visible}
  if(last>=first){
   for(const a of [o.instanceMatrix,o.instanceColor])if(a){
    a.updateRange.offset=first*a.itemSize;a.updateRange.count=(last-first+1)*a.itemSize;a.needsUpdate=true
   }
  }
 }
}

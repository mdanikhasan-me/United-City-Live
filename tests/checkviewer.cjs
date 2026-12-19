const fs=require('node:fs'),{createCanvas}=require('@napi-rs/canvas'),assert=require('node:assert/strict'),vm=require('node:vm');
const body=fs.readFileSync(process.env.UIU_STAGE||'dist/UIU.html','utf8'), js=[...body.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
while(js.length>2)js.shift();assert.equal(js.length,2);assert(!body.includes('src="http'));
for(const text of js)new vm.Script(text);
const THREE=require('../.build/three.cjs'),store=new Map(),width=800,height=510;
class Element{
 constructor(id=''){this.id=id;this.children=[];this.style={};this.attributes={};this.value='24';this.open=false}
 appendChild(el){this.children.push(el)}
 insertBefore(el){this.children.push(el)}
 addEventListener(){}
 removeEventListener(){}
 get innerText(){return this.textContent}
 setAttribute(k,v){this.attributes[k]=String(v)}
 getAttribute(k){return this.attributes[k]}
 showModal(){this.open=true}
 close(){this.open=false}
 getRootNode(){return doc}
}
const doc={getElementById(id){if(!store.has(id))store.set(id,new Element(id));return store.get(id)},body:new Element(),documentElement:new Element(),createElement(t){return t==='canvas'?createCanvas(12,12):new Element()},createElementNS(ns,t){return this.createElement(t)},addEventListener(){}};
global.window=global;global.document=doc;global.addEventListener=()=>{};global.matchMedia=()=>({matches:true});global.requestAnimationFrame=()=>{};global.devicePixelRatio=1;global.innerWidth=width;global.innerHeight=height;
const surface=doc.getElementById('c');
surface.clientWidth=width;surface.clientHeight=height;surface.ownerDocument=doc;
const useGL=process.argv.includes('--render');
if(useGL){
 const gl=require('./renderer/node_modules/gl')(width,height,{preserveDrawingBuffer:true,antialias:false});
 assert(gl,'No GL support');surface.getContext=type=>type==='webgl2'?null:gl;
  const upload=gl.texImage2D.bind(gl);
 gl.texImage2D=(...args)=>{
  if(args.length===6&&args[5]?.getContext){
   const [target,level,internal,format,type,cv]=args;
   const bytes=new Uint8Array(cv.getContext("2d").getImageData(0,0,cv.width,cv.height).data.buffer);
   return upload(target,level,internal,cv.width,cv.height,0,format,type,bytes);
  }
  return upload(...args)
 };
 gl.canvas=surface;global.WebGLRenderingContext=gl.constructor;
 console.log('GPU',gl.getParameter(gl.RENDERER),gl.getParameter(gl.VERSION))
}else{
 THREE.WebGLRenderer=class{
 constructor(){this.shadowMap={};this.capabilities={getMaxAnisotropy:()=>8}}
 setRenderTarget(){}setPixelRatio(){}setSize(){}render(){}
 };
 THREE.PMREMGenerator=class{fromScene(){return {texture:null}}dispose(){}}
}

const tests=`
// Check the actual world-space batches, including both stair approaches.
function campusSurface(material) {
 const draw=allDraws.find(({o})=>o.material===material&&!o.isInstancedMesh);
 assert(draw,'Missing campus surface');
 return (x,z,y=65)=>new THREE.Raycaster(S.localToWorld(new THREE.Vector3(x,y,z)),new THREE.Vector3(0,-1,0))
   .intersectObject(draw.o).map(hit=>hit.point.y-S.position.y);
}
// Probe the finished wall batches at eye height, above the rail. The three
// street galleries stay open while the neighbouring classrooms have glazing.
const glazedWalls=allDraws.filter(({o})=>o.material===C.win||o.material===C.galWin).map(({o})=>o);
const intoCampus=new THREE.Vector3(0,0,1).transformDirection(S.matrixWorld);
for(const [x,start,open] of [[-27,1,true],[-3.5,3,true],[20,1,true],[-20,1,false],[5,3,false],[14,1,false]]){
 for(let f=start;f<NF;f++){
  const eye=S.localToWorld(new THREE.Vector3(x,campusLevel(f)+1.75,-45));
  const hits=new THREE.Raycaster(eye,intoCampus,0,12).intersectObjects(glazedWalls);
  assert.equal(hits.length===0,open,'Street opening at '+[x,f]);
 }
}
const floorsAt=campusSurface(C.floors);
const plinth=allDraws.find(({o,raw})=>o.material===C.foundation&&!raw).o;
const baseBounds=new THREE.Box3().setFromObject(plinth);
assert(baseBounds.min.y<=-.09 && baseBounds.max.y>=POD+S.position.y-.291,'Building is above grade');
for(const [x,z] of [[-49,27],[-52,9],[-39,-11],[-46,-23],[-12,-22],[33,32]]){
 const origin=S.localToWorld(new THREE.Vector3(x,2,z));
 const hits=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0)).intersectObject(plinth);
 assert(hits.length&&Math.abs(hits[0].point.y-(POD+S.position.y-.29))<.002,'Foundation at '+[x,z]);
}
for(const x of [-21,21]){
 const ys=floorsAt(x,0);
 assert(ys.length&&ys.every(y=>Math.abs(y-POD)<.002),'Interior air well at '+x);
}

// Four corners, one plane. Viewed from the street, +X is the left end.
const glassRoof=root.getObjectByName('Entrance glazing').geometry.attributes.position;
assert.equal(glassRoof.count,4);
const corners=Array.from({length:4},(_,i)=>new THREE.Vector3().fromBufferAttribute(glassRoof,i));
const plane=new THREE.Plane().setFromCoplanarPoints(...corners.slice(0,3));
assert(Math.abs(plane.distanceToPoint(corners[3]))<.00001);
assert(corners[3].y>corners[2].y+.45&&corners[1].y>corners[0].y+.45);
const signMesh=allDraws.find(({o,raw})=>!raw&&o.material===C.entranceMetal).o;
const letterBox=new THREE.Box3().setFromPoints(Array.from({length:signMesh.geometry.attributes.position.count},(_,i)=>
 S.worldToLocal(new THREE.Vector3().fromBufferAttribute(signMesh.geometry.attributes.position,i))));
assert(letterBox.min.x> -15.28&&letterBox.max.x< -13.81&&letterBox.max.z-letterBox.min.z>5,'Sign should face stairs');
assert(letterBox.min.y>.48&&letterBox.min.y<.54,'Letters must meet their base');
// Sample the actual finished meshes. A clear collision route is insufficient
// if the ramp or its floor tiles have a hole, step, or hidden obstruction.
const lobbyAt=campusSurface(C.lobbyFloor);
for(const x of [-11.7,-10.1,-8.2]){
 for(let i=0;i<=138;i++){
  const z=44-i*.25;
  const hits=lobbyAt(x,z,2);
  const height=approachHeight(S.localToWorld(new THREE.Vector3(x,1.6,z)));
  assert(hits.length&&Math.abs(hits[0]+S.position.y-height)<.014,'Entry floor at '+[x,z]);
 }
}
for(let i=0;i<=80;i++){
 const z=-19-i*.3;
 const levels=lobbyAt(6.37,z,2);
 if(z>=-39.69)assert(levels.length&&Math.abs(levels[0]+S.position.y-approachHeight(S.localToWorld(new THREE.Vector3(6.37,1.6,z))))<.012,'Street ramp at '+z);
}
const roofAt=campusSurface(allDraws.find(({o})=>o.material.name==='UIU continuous roof').o.material);
for(const [x,z] of [[-32,23],[0,21],[32,23],[1,-34],[-44,0],[49,0]]){
 assert(Math.abs(roofAt(x,z)[0]-(campusLevel(NF)+.4))<.002,'Roof seam at '+[x,z]);
}
// The canal edge has three projections separated by open setbacks.
// Check the actual roof and each floor, including both sides of the deep recess.
for(const [x,z,inside] of [[-49,27,true],[-49,19,false],[-52,9,true],[-48,0,false],
                          [-44,-11,false],[-39,-11,true],[-46,-23,true],[-45,-32,false]]){
 assert.equal(roofAt(x,z).length>0,inside,'Canal roof at '+[x,z]);
 const levels=floorsAt(x,z);
 for(let f=0;f<NF;f++)assert.equal(levels.some(y=>Math.abs(y-campusLevel(f))<.002),inside,'Canal floor at '+[x,z,f]);
}
for(const x of [-15,17]){
 assert.equal(roofAt(x,21).length,0,'Covered sky garden');
 for(let f=1;f<=10;f++){
  const y=campusLevel(f);
  assert(Math.abs(floorsAt(x,19.31,y+1)[0]-y)<.002,'Gap at stair landing '+[x,f]);
 }
}
for(const [x,z,start] of [[0,0,0],[47,0,2],[-2,-39,3],[-47,0,0]]){
 const levels=floorsAt(x,z);
 for(let f=0;f<NF;f++)assert.equal(levels.some(y=>Math.abs(y-campusLevel(f))<.002),f>=start,'Floor at '+[x,z,f]);
}

let t=performance.now()+10000;
for(const [,entries]of listRows)for(const [el,key]of entries){
 if(useGL&&!['UIU','Rickshaws','Hospital','Mosque','Karting','Courtside','From the track','Waterfront','Shuttles','AC shuttle','Café Neptune','Divider','Earth lane','Bike parking','Basement','Bus stand','North road','Canal','Traffic','Campus','Map','Main gate'].includes(key))continue;
 el.onclick();frame(t+=1500);assert.equal(el.getAttribute('aria-pressed'),'true');if(cam.position.distanceTo(vec(views[key][0]))>.1)console.log('adjusted',key,cam.position.toArray());assert(impact(cam.position,cam.position)===1);
 if(useGL){
  const gl=R.getContext();const pixels=new Uint8Array(width*height*4);
  gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  const cv=createCanvas(width,height),ctx=cv.getContext('2d'),im=ctx.createImageData(width,height);
  for(let j=0;j<height;j++)im.data.set(pixels.subarray((height-1-j)*width*4,(height-j)*width*4),j*width*4);
  ctx.putImageData(im,0,0);fs.writeFileSync('.build/web-'+key+'.png',cv.toBuffer('image/png'));console.log('draw',key,R.info.render)
 }
}
const eastWest=mapData.lamp.filter(([x,y,a])=>onMadani(a));
assert.equal(eastWest.length,72);
const signFaces=allDraws.filter(({o})=>o.material===badge).reduce((n,item)=>n+item.raw.length/16,0);
assert(signFaces>0&&signFaces<eastWest.length*.5&&signFaces%2===0);
assert.equal(plateCount(),fleet.serial[0]+fleet.serial[1]);
function plateCount(){
 const ids=new Set(),remember=(r,g)=>ids.add(Math.floor(r*32)+32*Math.floor(g*32));
 for(const {finish,rows} of movingBatches.values())if(finish===fleet.plates)for(const {color} of rows)remember(color.r,color.g);
 for(const {o,colors} of allDraws)if(o.material===fleet.plates)for(let j=0;j<colors.length;j+=3)remember(colors[j],colors[j+1]);
 return ids.size
}
assert(plateCount()>440);
const cars=drivers.filter(v=>v.style!==undefined),finishes=new Set(cars.map(v=>v.paint));
assert.equal(new Set(cars.map(v=>v.style)).size,7);
assert.equal(finishes.size,16);
const hedges=allDraws.filter(({o})=>o.geometry===bush);
assert(hedges.length&&hedges.every(({o})=>o.instanceColor));
assert(cars.some(v=>v.paint==='Maroon'&&fleet.bodies[v.style][0]==='CR-V'));
for(const name of ['Maroon','Black mica','Pacific blue'])assert(finishes.has(name));
assert(cars.filter(v=>v.paint==='Pearl').length<cars.length*.2);
for(const {mesh,tint,rows,g,finish} of movingBatches.values())if(finish===fleet.finish){
 assert(tint&&mesh.instanceColor&&g.attributes.finishType);
 for(const {driver,color} of rows)if(driver.paint&&g.attributes.finishType.array.includes(1)){
  assert(color.equals(carPaint.find(m=>m.name===driver.paint).color));
 }
}
assert(allDraws.some(({o})=>o.name==='UIU Road'&&o.material===pavers));
const bank=allDraws.find(({o})=>o.name==='Campus shore').o.geometry;
assert.equal(bank.index.count,mapData.banks.length*30);
const bankPos=bank.attributes.position;
for(let j=0;j<bankPos.count;j+=6){
 assert(bankPos.getY(j+1)>-.09&&bankPos.getY(j+5)<-1.73);
 assert(Math.hypot(bankPos.getX(j+4)-bankPos.getX(j+1),bankPos.getZ(j+4)-bankPos.getZ(j+1))>1.65)
}
assert(!allDraws.some(({o})=>o.name==='Embankment'||o.name==='Loop edge'));
console.log('Distinct plates',plateCount(),'signs',signFaces/2,'sloped bank segments',mapData.banks.length);
assert.equal(avenueHeads.length,eastWest.length*2);
assert.equal(avenuePole.userData.lods.length,2);
assert(avenuePole.userData.lods[1].index.count<avenuePole.index.count/2);
assert(!mapData.walls.some(([x,y,a,d,k])=>k===5&&x> -156&&x< -99&&y>88&&y<150),'Isolated mosque fence');
$('time').onclick();frame(t+=300);assert(night&&illumination.every(p=>p.intensity>0));
assert(lampBloom.visible&&groundLights.visible&&stairLight.emissiveIntensity>0);
assert(skyU.lunarAxis.value.y>0&&skyU.solarAxis.value.y<0);
$('time').onclick();assert(!night&&illumination.every(p=>!p.intensity));
assert(!lampBloom.visible&&!groundLights.visible&&skyU.solarAxis.value.y>0);
resize();
assert.equal(skyU.steps.value,constrained?16:24,'Sky quality for this device');
setOpen(false);$('choose').onclick();assert(!$('drawer').hidden);$('choose').onclick();assert($('drawer').hidden);
search.value='cafE';filterPlaces();assert(listRows.flatMap(e=>e[1]).filter(([b])=>!b.hidden).some(([,k])=>k==='Café Neptune'));search.value='';filterPlaces();
assert(impact(new THREE.Vector3(-19,5,20),new THREE.Vector3(-19,5,-205))<1);
assert(impact(new THREE.Vector3(-19,86,20),new THREE.Vector3(-19,86,-205))===1);
jump('UIU',true);frame(t+=1200);
const prev=cam.position.clone(),radius=cam.position.distanceTo(ctl.target);
 keys.add('KeyW');frame(t+=46);keys.clear();
 assert(Math.abs(cam.position.distanceTo(ctl.target)-radius)<.001,'Walking must preserve orbit radius');assert(prev.distanceTo(cam.position)>.01);
const oldDirection=cam.getWorldDirection(new THREE.Vector3());keys.add('ArrowRight');frame(t+=47);keys.clear();assert(oldDirection.distanceTo(cam.getWorldDirection(new THREE.Vector3()))>.001);
if(!useGL)for(let i=0;i<80;i++){keys.add('KeyW');frame(t+=47);if(impact(cam.position,cam.position)<1)throw Error('Clipping')}keys.clear();
if(!useGL){
 const start=performance.now();motionOff.matches=false;
 orbitDelta.set(130,-15);panDelta.set(-14,2);logZoom=-.25;frame(t+=6);jump('Campus',true);frame(t+=12);frame(t+=12);
 assert(cam.position.distanceTo(vec(views.Campus[0]))<.001,'No input drift after navigation');
 assert.equal(logZoom,0);
 for(const q of ['go kart','go-cart','karting']){
  search.value=q;filterPlaces();assert(listRows.flatMap(e=>e[1]).some(([b,k])=>k==='Karting'&&!b.hidden))
 }
 search.value='';filterPlaces();
 assert(allDraws.length<300,'Too many batches');
 // Include the rider and every material group when checking each distance.
 const budgets=[[810,36],[810,36],[850,36],[650,48],[540,48],[280,36],[1420,132],[1212,132]];
 const counts=new Map(drivers.map(driver=>[driver,[0,0]]));
 for(const {g,rows} of movingBatches.values()){
  const triangles=(g.index||g.attributes.position).count/3;
  for(const {driver,near2} of rows)counts.get(driver)[near2?1:0]+=triangles
 }
 for(const [driver,totals] of counts){
  const max=driver.body===6?[540,36]:budgets[driver.type];
  totals.forEach((n,i)=>assert(n>0&&n<=max[i],'Driver '+driver.id+' LOD '+i+' triangles '+n))
 }
 assert(allDraws.some(({o})=>o.name==='Campus shore'&&o.geometry.index.count>0));
 console.log('Checked both detail levels for',counts.size,'drivers');
 for(const item of allDraws)if(item.raw){
  const o=item.o;
  for(let i=0;i<o.count;i++){
   const src=item.ids[i];assert.equal(o.instanceMatrix.array[i*16+12],item.raw[src*16+12]);
   if(item.colors)assert.equal(o.instanceColor.array[i*3+1],item.colors[src*3+1])
  }
 }
 $('time').onclick();changeLight(start+1000);assert(skyU.night.value>.3 && skyU.night.value<.7);
 changeLight(start+2200);assert(skyU.night.value===1);$('time').onclick();changeLight(start+2250);assert(skyU.night.value===0);
 motionOff.matches=true;
 const n=Object.keys(views);
 for(const k of n){
  const q=vec(views[k][0]),dest=safePose(q);assert(impact(dest,dest)===1,k);
 }
 for(let j=0;j<1000;j++){
  let b=solids[j%solids.length],p=new THREE.Vector3(-b.x+2*b.w+120,2,b.y),q=new THREE.Vector3(-b.x,2,b.y);
  if(!b.base)assert(impact(p,q)<1,'entry detected');
 }
 console.log('verified movement, 1000 collision probes, time blend and location search')
}
if(typeof renders!=='undefined'){
 $('photos').onclick();assert($('gallery').open);
 for(let i=0;i<renders.length;i++){assert($('render').src.startsWith('data:image/jpeg;base64,'));$('next').onclick()}
 assert.equal(pictureIndex,0);$('back').onclick();assert.equal(pictureIndex,renders.length-1);$('close').onclick();console.log('gallery',renders.length)
}
let count=0,instances=0;
root.traverse(o=>{
 if(!o.isMesh)return;count++;const a=o.geometry.attributes.position.array;
 assert(a.every(Number.isFinite),o.name);
 if(o.isInstancedMesh){assert(o.instanceMatrix.array.every(Number.isFinite));instances+=o.count}
});
console.log({useGL,count,instances,locations:Object.keys(views).length,rides:mapData.rickshaws.length,bridges:mapData.decks.length});
`;
global.Image=require('@napi-rs/canvas').Image;
eval(js[1]+'\n'+tests)

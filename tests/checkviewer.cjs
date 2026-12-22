const fs=require('node:fs'),{gunzipSync}=require('node:zlib'),{createCanvas}=require('@napi-rs/canvas'),assert=require('node:assert/strict'),vm=require('node:vm');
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
function checkDrive(){
 const previousDrivers=drivers.splice(0);
 const feeder=[[433,234],[414,231.5],[405,230],[401.7,228],[399.7,224],[400.1,211],[402.27,189],[406.4,147],[408.44,126],[407.9,123],[404.23,121.9],[396,120.91],[311,107.1],[286,102.15],[282.5,102.61],[279.7,105],[276,118],[271,139],[266.36,162.98],[265,170],[264.18,174.9]];
 const approach=junctions[1].main,turnIn=laneAt(approach,356);
 const viaUturn=[[turnIn.x,turnIn.y],...approach.branch.points.map(p=>[p.x,p.y]),...feeder];
 const track=mapData.track.map(r=>r.slice(0,2));
 const north=[[232,210.4],[219,208.7],[211,207.7],[207.8,206.6],[205.85,204.3],[205.62,198.3],[206.62,190]];
 const court=[[-32.3,-76],[-32.3,-46],[-31.85,-42.9],[-30.4,-40.3],[-28,-39],[-24,-38.8],[31,-38.8],[35.6,-39.6],[37.46,-41.87],[38,-45.5],[38,-65],[33.53,-78]].map(([x,y])=>hospitalPoint(x,y));
 const lower=[[-42.5,-75],[-42.5,-38.6],[-41.7,-34.7],[-39.65,-32.2],[-37.5,-30.9],[-34,-30.5],[36,-30.5],[39,-30.77],[41.92,-32.2],[43.8,-35.41],[44.1,-38.6],[44.1,-59],[42.7,-63],[33.7,-78]].map(([x,y])=>hospitalPoint(x,y));
 const results=[];
 const station=(n,sign)=>[-10,10].map(u=>[-126+u*sign*Math.cos(7.5*rad)-n*Math.sin(7.5*rad),193+u*sign*Math.sin(7.5*rad)+n*Math.cos(7.5*rad)]);
 for(const bike of [true,false]){
  const car=makeCar(edges,bike),c=car.c;
  for(const [name,waypoints] of Object.entries({north,feeder,viaUturn,lap:[...track.slice(40),...track.slice(0,41)],court,lower,lpgFront:station(-1.99,1),lpgRear:station(3.22,-1)})){
   const pts=[];
   for(let i=1;i<waypoints.length;i++){
    const [a,b]=waypoints[i-1],[x,y]=waypoints[i],n=Math.ceil(Math.hypot(x-a,y-b)*6);
    for(let j=0;j<n;j++)pts.push([a+(x-a)*j/n,b+(y-b)*j/n])
   }
   const [x,y]=pts[0];
   car.spawn();Object.assign(c,{x,y,v:3,angle:Math.atan2(x-pts[1][0],pts[1][1]-y)});car.refresh();
   let at=0,maxDirt=0,peak=0,top=-1,low=5;
   const delta=i=>Math.hypot(pts[i][0]-c.x,pts[i][1]-c.y);
   for(let j=0;j<27000&&at<pts.length-5;j++){
    while(at<pts.length-1&&delta(at+1)<delta(at))at++;
    const k=Math.min(pts.length-1,at+(bike?16:20));
    const err=Math.atan2(c.x-pts[k][0],pts[k][1]-c.y)-c.angle;
    const yaw=Math.sin(err),turn=THREE.MathUtils.clamp(yaw*3.4,-1,1);
    const desired=name==='lap'?2.82:4.18;
    car.step(1/120,Math.min(1,Math.max(0,.094+(desired-c.v)*.46)),Math.min(1,Math.max(0,(c.v-desired-.21)*.42)),turn,0);
    if(c.strike||delta(at)>3)break;
    maxDirt=Math.max(maxDirt,c.dirt);peak=Math.max(peak,delta(at));
    const h=wheelHeight(c.x,c.y,c.lower);top=Math.max(top,h);low=Math.min(low,h)
   }
   const result={bike,name,at,n:pts.length,hits:c.strike,x:c.x,y:c.y,dirt:maxDirt,travel:c.distance,peak,top,low};
   results.push(result)
  }
 }
 drivers.push(...previousDrivers);
 return results
}

for(const run of checkDrive()){
 assert(run.at>=run.n-5&&!run.hits&&run.dirt<.01,JSON.stringify(run));
 if(run.name==='court')assert(run.top>1.5&&run.low<.05);
 if(run.name==='lower')assert(run.low< -1.9&&run.top<.12)
}
console.log('Both vehicles drove the complete track, both gate approaches, both directions from Madani, upper court, B1 and both LPG lanes');
// The tyres can pass over a collision patch even when the asphalt has
// disappeared under the grass. Probe the finished circuit all the way round.
{
 const mesh=world.children.find(o=>o.name==='Kart circuit');
 const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
 let worst=0,probes=0;
 for(let i=0;i<mapData.track.length;i++){
  const [x,y]=mapData.track[i],[u,v]=mapData.track[(i+1)%mapData.track.length];
  const steps=Math.ceil(Math.hypot(u-x,v-y)/.32);
  for(let j=0;j<steps;j++){
   const e=x+(u-x)*j/steps,n=y+(v-y)*j/steps;
   ray.ray.origin.set(-e,6,n);
   const hit=ray.intersectObject(mesh)[0];
   assert(hit,'Missing asphalt at '+[e,n]);
   worst=Math.max(worst,Math.abs(hit.point.y-.1-roadHeight(e,n)));probes++
  }
 }
 assert(worst<.01,'Track profile mismatch '+worst);
 console.log('Kart track',probes,'height samples, max error',worst.toFixed(5),'m')
}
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
// Check the final batches. Procedural avenue planting is absent from data.json.
const trackTriangles=[...mapData.loop,...mapData.circuit,...mapData.water];
function insideTrack(x,y){
 return trackTriangles.some(([a,b,c,d,e,f])=>{
  if(x<Math.min(a,c,e)||x>Math.max(a,c,e)||y<Math.min(b,d,f)||y>Math.max(b,d,f))return false;
  const p=(x-a)*(d-b)-(y-b)*(c-a),q=(x-c)*(f-d)-(y-d)*(e-c),r=(x-e)*(b-f)-(y-f)*(a-e);
  return p>0&&q>0&&r>0||p<0&&q<0&&r<0
 })
}
for(const {o,raw} of allDraws)if(raw&&(o.material===foliage||o.geometry===crown||o.geometry===bush)){
 for(let i=0;i<raw.length;i+=16){
  const x=-raw[i+12],y=raw[i+14];
  if(o.material===foliage&&raw[i+13]<.03)assert(dryLot(x,y,.01),'Tree on path at '+[x,y]);
  assert(!insideTrack(x,y),'Plant in water or on a track at '+[x,y])
 }
}
for(const [id,g] of Object.entries(models)){
 assert(!g.userData.lods,'Tree shape changes with distance '+id);
 assert(g.index.count<=120*3,'Tree triangle budget '+id);
 const h=[],pos=g.attributes.position;
 for(const k of g.index.array)if(!treeset[id][0][4*k+3])h.push(pos.getY(k));
 assert(Math.min(...h)<=0&&Math.max(...h)>.5,'Missing trunk on tree '+id)
}
assert(root.fog.isFog&&root.fog.near>=650&&root.fog.far>root.fog.near,'Haze must start beyond campus');
// A reload can vary the cast. All valid layouts must keep the same
// activity rules, footpath clearance and rendering budget.
const gatherings=groveLife.groups;
assert.equal(gatherings.length,7);
const music=gatherings.find(g=>g.key==='music').people;
assert(music.length>=10&&music.length<=12);
assert([4,5].includes(music.filter(p=>p.seated).length));
assert.equal(music.filter(p=>p.seated&&p.guitar).length,2);
assert(music.every(p=>p.singer&&(p.seated||p.smoke)));
assert.equal(gatherings.filter(g=>g.people.some(p=>p.smoke)).length,6);
for(const {key,people,mesh} of gatherings){
 assert(mesh.isSkinnedMesh&&mesh.geometry.index.count<=people.length*3500*3,key+' geometry budget');
 if(key.startsWith('pair')){
  assert.equal(people.length,2);
  assert.equal(people.some(p=>p.smoke),key==='pairSmoke');
 }else if(key!=='music')assert(people.length>=3&&people.length<=8);
 for(const {x,n} of people){
  assert(dryLot(x,n,.225),'Grove trail encroachment '+[key,x,n]);
  assert(plantedTrunks.every(([e,y])=>(x-e)**2+(n-y)**2>.69**2),'Trunk at gathering '+key)
 }
}
const stepsAt=campusSurface(C.stairStone);
for(let floor=1;floor<10;floor++)for(let j=0;j<20;j++){
 const y=campusLevel(floor)+.18*(j+1);
 const east=[j<10?-22.51:-20.67,21.83+.355*(j<10?j+.5:19.5-j)];
 const west=floor%2?[11.46+.304*(j+.5),13.28]:[17.54-.304*(j+.5),15.09];
 for(const [x,z] of [east,west]){
  const hits=stepsAt(x,z,y+.42);
  assert(hits.length&&Math.abs(hits[0]-y)<.002,'Stair tread '+[x,z,floor,j]);
 }
}
const plinth=allDraws.find(({o,raw})=>o.material===C.foundation&&!raw).o;
const baseBounds=new THREE.Box3().setFromObject(plinth);
assert(baseBounds.min.y<=-.09 && baseBounds.max.y>=POD+S.position.y-.291,'Building is above grade');
for(const [x,z] of [[-49,27],[-52,9],[-39,-11],[-46,-23],[-12,-22],[33,32]]){
 const origin=S.localToWorld(new THREE.Vector3(x,2,z));
 const hits=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0)).intersectObject(plinth);
 assert(hits.length&&Math.abs(hits[0].point.y-(POD+S.position.y-.29))<.002,'Foundation at '+[x,z]);
}
// The side halls are solid, including the floor behind each stair court.
for(const x of [-23,-21,-18.4,19,21,23])for(const z of [-4.8,0,4.8]){
 const ys=floorsAt(x,z);
 for(let f=0;f<NF;f++)assert(ys.some(y=>Math.abs(y-campusLevel(f))<.002),'Open side hall '+[x,z,f]);
}
for(let f=1;f<=10;f++){
 const y=campusLevel(f);
 for(const x of [-23.85,-22.51,-20.67,-19.6])for(const z of [19.33,19.36,20.7,21.82])
  assert(Math.abs(floorsAt(x,z,y+.5)[0]-y)<.002,'Missing stair threshold '+[x,z,f]);
 assert(!floorsAt(-15,21,y+.5).some(h=>Math.abs(h-y)<.002),'East court bridged '+f);
}
const decksAt=campusSurface(C.courtDeck);
// Only the open side of the west court has a continuous return.
for(let f=1;f<=10;f++){
 const y=campusLevel(f);
 for(const z of [16.3,17.2,21.9,25.3])
  assert(Math.abs(floorsAt(18.24,z,y+.5)[0]-y)<.002,'Missing open side '+[f,z]);
 if(f>1)for(const z of [19.36,22.69,31.5,42.61])
  assert(Math.abs(decksAt(-7.5,z,y+.5)[0]-y)<.002,'Short gallery '+[f,z]);
 for(const x of [10.76,11.48,14.5,17.52])for(const z of [16.3,17.2,18.3,21.9,25.3,26.5]){
  const span=[...floorsAt(x,z,y+.5),...decksAt(x,z,y+.5)].some(h=>Math.abs(h-y)<.002);
  assert.equal(span,z>25.39&&(f%2===1||f===10),'West court span '+[x,z,f]);
 }
 if(f<10)for(const x of [-22.51,-20.67])for(const z of [25.39,26.8,28.3])
  assert(Math.abs(decksAt(x,z,y+2)[0]-y-FH/2)<.002,'East half landing '+[x,z,f]);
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
  if(x>0)assert(!floorsAt(x,15,y+1).some(h=>Math.abs(h-y)<.002),'West atrium filled in');
  assert(Math.abs(floorsAt(x,x>0?7.99:19.31,y+1)[0]-y)<.002,'Gap at stair landing '+[x,f]);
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
jump('Canal singalong',true);frame(t+=1500);
const musician=music.find(p=>p.guitar);
const strum=musician.rig.arms.find(a=>a.action==='strum').fore;
groveLife.update(0);
assert(groveLife.wisps.visible&&groveLife.groups.find(g=>g.key==='music').mesh.visible);
const pose0=strum.rotation.z;
groveLife.update(.15);assert(Math.abs(pose0-strum.rotation.z)>.025);
const held=strum.rotation.z;
groveLife.update(.15);assert.equal(strum.rotation.z,held);
jump('North road',true);frame(t+=1500);
assert(!groveLife.wisps.visible&&gatherings.every(g=>!g.mesh.visible&&!g.far.visible),'Distant group still submitted');
const eastWest=mapData.lamp.filter(([x,y,a])=>onMadani(a,y));
assert.equal(eastWest.length,72);
const signFaces=boardMesh.attributes.position.count/6;
assert.equal(allDraws.filter(({o})=>o.material===badge).length,1);
assert.equal(signFaces,24);
assert.equal(new Set(projectBoards.values()).size,12);
assert.equal(new Set(Array.from({length:12},(_,i)=>[boardMesh.attributes.uv.getX(i*12),boardMesh.attributes.uv.getY(i*12)].join())).size,12);
assert(signFaces>0&&signFaces<eastWest.length*.5&&signFaces%2===0);
const slots=[...driverAt.values(),...parking];
function plateCount(){return new Set(slots.map(v=>v.serial)).size}
assert.equal(plateCount(),slots.length);
assert(plateCount()>440*.8&&slots.length+6<=512);
assert.equal(Object.keys(dhakaCatalog).length,78);
assert.equal(fleetCounts.size,78);
const premiumZone=slots.filter(v=>v.premiumZone);
assert.equal(premiumZone.filter(v=>dhakaCatalog[v.asset].premium).length,Math.round(premiumZone.length*.2));
assert.equal(slots.filter(v=>dhakaCatalog[v.asset].premium&&!v.premiumZone).length,0);
assert.equal(new Set(drivers.filter(v=>v.type===7).map(v=>v.asset)).size,36);
assert.equal(Object.values(dhakaCatalog).filter(v=>v.alt).length,72);
assert(slots.some(v=>v.asset==='m36'));
for(const v of slots){
 assert(dhakaCatalog[v.asset]);
 assert(v.coat===0||v.coat===1);
 if(v.half)assert(v.fit>0&&v.fit<=1&&v.fit*dhakaCatalog[v.asset].size[2]<=v.half*2+.031);
}
const hedges=allDraws.filter(({o})=>o.geometry===bush);
assert(hedges.length&&hedges.every(({o})=>o.instanceColor));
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
assert(cumulus.mesh.geometry.isInstancedBufferGeometry&&cumulus.mesh.material.uniforms.clock===skyU.clock&&skyU.field===ripples.uniforms.field,'3D cloud field, weather clock and ice lighting');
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
 motionOff.matches=false;
 orbitDelta.set(130,-15);panDelta.set(-14,2);logZoom=-.25;frame(t+=6);jump('Campus',true);frame(t+=12);frame(t+=12);
 assert(cam.position.distanceTo(vec(views.Campus[0]))<.001,'No input drift after navigation');
 assert.equal(logZoom,0);
 for(const q of ['go kart','go-cart','karting']){
  search.value=q;filterPlaces();assert(listRows.flatMap(e=>e[1]).some(([b,k])=>k==='Karting'&&!b.hidden))
 }
 search.value='';filterPlaces();
 assert(allDraws.length<300,'Too many batches: '+allDraws.length);
 const pack=fs.readFileSync('assets/dhaka.bin');
 const tiles=new Set();
 const startOfSheet=Math.max(...Object.values(dhakaCatalog).map(v=>v.traffic.shape[0]+v.traffic.shape[1]));
 assert.equal(pack.toString('ascii',startOfSheet+8,startOfSheet+12),'WEBP');
 assert(pack.length<3500000);
 for(const [id,spec] of Object.entries(dhakaCatalog)){
  for(const [x,y,n,h=n] of [spec.map,spec.alt].filter(Boolean)){
   assert(n<=(spec.service?1016:392)&&x>=4&&y>=4&&x+n<=4096&&y+h<=4096,id);
   assert(!tiles.has(x+','+y));tiles.add(x+','+y)
  }
  {
   const level='traffic',meta=spec.traffic,[p,n]=meta.shape;
   const bytes=gunzipSync(pack.subarray(p,p+n));
   const g=dhakaGeometry(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),meta);
   assert.equal(g.index.count,meta.t*3);
   assert(g.index.array.every(i=>i<meta.v),id);
   assert(meta.t>0&&meta.t<=3200,id+' '+level+' triangles '+meta.t);
   assert(meta.w.length>=2&&meta.w.length<=8,id+' wheel count');
   const {position,normal}=g.attributes;
   for(let j=0;j<meta.v;j++){
    assert(position.getY(j)>-.001&&Number.isFinite(position.getX(j)),id);
    assert(Math.abs(Math.hypot(...normal.array.subarray(j*3,j*3+3))-127)<2,id+' normal');
    assert(!g.attributes.pivot);
   }
   g.computeBoundingBox();
   const size=g.boundingBox.getSize(new THREE.Vector3());
   assert(Math.abs(size.z-spec.size[2])<.15,id+' inconsistent length');
   if(id==='cng')assert(size.x<vehicleWidths[5]*2+.03&&size.z<=2.8);
  }
 }
 assert.equal(tiles.size,150);
 const campusBuses=parking.filter(v=>dhakaCatalog[v.asset].service);
 assert.equal(campusBuses.length,mapData.opposite.length+3);
 assert(campusBuses.every(v=>dhakaCatalog[v.asset].service==='UIU'&&!v.coat));
 assert(busDepot.every(v=>dhakaCatalog[v.asset].service===(v.coach===2?'BRTC':'UIU')));
 assert(slots.filter(v=>v.asset==='bus').every(v=>!v.coat));
 console.log('Checked 78 traffic models, 150 atlas tiles and',slots.length,'vehicle slots');
 for(const item of allDraws)if(item.raw){
  const o=item.o;
  for(let i=0;i<o.count;i++){
   const src=item.ids[i];assert.equal(o.instanceMatrix.array[i*16+12],item.raw[src*16+12]);
   if(item.colors)assert.equal(o.instanceColor.array[i*3+1],item.colors[src*3+1])
  }
 }
 const start=performance.now();$('time').onclick();changeLight(start+1000);assert(skyU.night.value>.3 && skyU.night.value<.7);
 changeLight(start+2200);assert(skyU.night.value===1);$('time').onclick();changeLight(start+2250);assert(skyU.night.value===0);
 motionOff.matches=true;
 const n=Object.keys(views);
 for(const k of n){
  const q=vec(views[k][0]),dest=safePose(q);assert(impact(dest,dest)===1,k);
 }
 for(let j=0;j<1000;j++){
  const b=solids[j%solids.length],height=Math.min(2,b.h-.05);
  const p=new THREE.Vector3(-b.x+2*b.w+120,height,b.y),q=new THREE.Vector3(-b.x,height,b.y);
  if(!b.base)assert(impact(p,q)<1,'Missed collision at '+[b.x,b.y,height]);
 }
 console.log('verified movement, 1000 collision probes, time blend and location search')
}
if(typeof renders!=='undefined'){
 $('photos').onclick();assert($('gallery').open);
 for(let i=0;i<renders.length;i++){assert($('render').src.startsWith('data:image/jpeg;base64,'));$('next').onclick()}
 assert.equal(pictureIndex,0);$('back').onclick();assert.equal(pictureIndex,renders.length-1);$('close').onclick();console.log('gallery',renders.length)
}
// A photo taken from the far end of the field still needs the arcade
// supports. Check the matrices actually submitted, including the back row.
{
 const eye=vec(campusPoint(-57,313,33)),target=vec(campusPoint(-43,0,14));
 cam.position.copy(eye);cam.lookAt(target);cam.fov=44;cam.aspect=2;
 cam.near=.2;cam.far=480;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 selectGeometry(true);
 const post=new THREE.Vector3();
 for(const [x,z] of parkingPiers){
  const foot=vec(campusPoint(x,z,4));
  assert(allDraws.some(({o})=>{
   if(o.material!==patina||!o.visible||!o.instanceMatrix)return false;
   const a=o.instanceMatrix.array;
   for(let i=0;i<16*o.count;i+=16){
    if(Math.abs(a[i+5]-7.9)<.01&&post.fromArray(a,i+12).distanceTo(foot)<.01)return true
   }
   return false
  }),'Missing west parking pillar at '+[x,z])
 }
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

const assert=require('node:assert/strict'),fs=require('node:fs'),THREE=require('../.build/three.cjs');
const mapData=require('../assets/data.json');
const test=()=>{
 const count=drivers.length,states=Object.fromEntries(drivers.map(v=>[v.id,v.lane]));
 const avenue=196; // 218 less 22 on Madani
 assert.equal(count-48-9,Math.round((303-48-9)*.9));
 assert.equal(new Set([...drivers,...busDepot].map(v=>v.id)).size,count+12);
 for(const lane of [junctions[2].turn,junctions[2].feed])assert.equal(lane.queue.length,24);
 assert.equal(count,avenue+48+22+3+9);
 assert.equal(drivers.filter(v=>v.pedal).length,9);assert.equal(busDepot.length,12);assert.equal(driverAt.size,count+12);
 assert.equal(junctions[2].turn.queue.length+junctions[2].feed.queue.length,48);
 assert.equal(lanes.filter(l=>['main','approach','exit'].includes(l.kind)).reduce((n,l)=>n+l.queue.length,0),avenue);
 assert.equal(lanes.filter(l=>[6,7].includes(l.id)&&['turn','feed'].includes(l.kind)).reduce((n,l)=>n+l.queue.length,0),22);
 assert.equal(junctions[8].court.queue.length,3);
 let min=Infinity,turn=0,straight=0,changes=0,braking=0,swerves=0;
 const ridden=new Set(),lanePositions=new Map();
 const mergesBySide={2:0,6:0};let passes=0;const via=new Set();let direct=0;const touched=new Set(),moved=new Set();
 // The last bus is due at 300 s. Like the first three, it must wait for
 // a clear 28 m gap. Check each departure, including that clearance time.
 assert.equal(busInterval,75);
 for(let t=0;t<30*305;t++){
  const before=departures,due=(before+1)*75;
  const gap=junctions[[0,4,1,5][before%4]].main.queue[0]?.s??Infinity;
  drive(1/30);
  if(before!==departures){
   assert(gap>=28&&trafficClock>=due-1e-7&&trafficClock<due+5,'Bus timing or clearance');
  }else if(trafficClock>=due-1e-7)assert(gap<28,'Clear entry should dispatch the scheduled bus');
  let total=0;
  for(const l of lanes){
   const q=l.queue;total+=q.length;
   for(let i=0;i<q.length;i++){
    const v=q[i],a=q[i+1];
    if((l.id===2||l.id===3)&&(l.kind==='turn'||l.kind==='feed'))assert(v.type!==5&&v.type!==6,'Rickshaw in L Block');
    if(v.type===6&&v.y>380)assert(v.pedal&&l.kind==='pedal','Electric rickshaw inside Bashundhara');
    if(v.pedal)assert(l.kind==='pedal'&&v.speed<6);
    assert(v.lane===l&&v.s>=0&&v.s<=l.length);
    if(a){
     assert(a.s>=v.s,'unsorted lane');
     // Position along the lane can overlap during a pass. contact.cjs checks
     // all four separating axes for these pairs and every other vehicle.
     if(v.filtering||a.filtering)continue;
     const gap=a.s-v.s-v.half-a.half;
     min=Math.min(min,gap);
     if(gap<.448)throw Error('overlap '+[t,l.id,l.kind,v.id,a.id,gap])
    }
   }
  }
  assert.equal(total,drivers.length);assert.equal(total+busDepot.length,count+12);
  for(const v of drivers){
   assert(Number.isFinite(v.x+v.y+v.angle));
   if(v.lane.cycle&&!v.pedal)for(const d of madaniDecks){
    const x=v.x-d.x,y=v.y-d.y,n=y*d.c-x*d.s;
    if(Math.abs(x*d.c+y*d.s)>d.half||Math.abs(n)>9)continue;
    assert(n>5.7&&n<7.05,'Rickshaw outside its divider '+[d.id,n]);
    ridden.add(d.id)
   }
   if(v.move>.01)moved.add(v);
   if(v.filtering&&!v.target)v.target=v.lane.queue.find(u=>u.s>v.s&&!u.filtering);
   if(!v.filtering&&v.target){
    if(v.lane===v.target.lane&&v.s>v.target.s+v.half+v.target.half)passes++;
    v.target=null
   }
   if(v.braking)braking++;
   if(v.type===6&&Math.abs(v.side)>.15)swerves++;
   const l=v.lane,old=states[v.id];
   if(t%30===0&&l.kind==='main'&&!v.coach&&!v.change&&!v.filtering&&!v.recoil&&v.speed>3){
    lanePositions.set(v.id,Math.max(lanePositions.get(v.id)||0,Math.abs(v.side)));
   }
   if(old&&l!==old){
    if(l.kind==='uturn'){assert(!via.has(v.id));via.add(v.id)}
    if(old.kind==='approach'&&!old.cycle&&l.kind==='main'){
     assert(!v.turn&&v.change?.from===old&&l.id===old.id-1);
     mergesBySide[old.id]++;
    }
    if(old.kind==='approach'&&!old.cycle)assert.notEqual(l.kind,'through');
    if(old.id===6&&old.kind==='approach'){
     if(v.origin){assert(via.delete(v.id)&&l.kind==='turn');direct++}
     else if(l.kind==='turn')turn++;else if(l.kind==='main')straight++
    }
    if(l.id!==old.id)changes++;
    states[v.id]=l;touched.add(l)
   }
  }
 }
 const {count:decisions,chosen,entered,returned}=opening;
 assert.equal(ridden.size,4,'Expected rickshaw traffic across all four decks');
 console.log({decisions,chosen,entered,returned,direct,owner:opening.owner?.id,pending:via.size});
 assert(Math.abs(decisions*.7-chosen)<1.01&&returned===direct&&direct>=5);
 console.log({drivers:count,bikes:drivers.filter(v=>v.type===7).length,moved:moved.size,touched:touched.size,turn,straight,changes,braking,swerves,min});
 const offsets=[...lanePositions.values()];
 const offset=offsets.filter(x=>x>.17).length,centred=offsets.filter(x=>x<.12).length;
 assert(offset>offsets.length*.5&&centred>=10&&Math.max(...offsets)<.95,'Main road needs a safe mix of lane positions');
 console.log({passes,offset,centred});assert(passes>10);
 assert.equal(departures,4);assert.equal([...moved].filter(v=>!v.coach).length,count);assert(turn>10&&straight>10);console.log({mergesBySide});assert(mergesBySide[2]>10);assert(braking&&swerves&&changes>5)
};
new Function('mapData','THREE','assert',fs.readFileSync('src/traffic.js','utf8')+'\n('+test.toString()+')()')(mapData,THREE,assert);

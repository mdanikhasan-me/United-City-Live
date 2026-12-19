const assert=require('node:assert/strict'),fs=require('node:fs'),THREE=require('../.build/three.cjs');
const mapData=require('../assets/data.json');
const test=()=>{
 const count=drivers.length,states=drivers.map(v=>v.lane);
 assert.equal(driverAt.size,count);
 let min=Infinity,turn=0,straight=0,changes=0,braking=0,swerves=0;
 const via=new Set();let direct=0;const touched=new Set(),moved=new Set();
 for(let t=0;t<30*300;t++){
  drive(1/30);
  let total=0;
  for(const l of lanes){
   const q=l.queue;total+=q.length;
   for(let i=0;i<q.length;i++){
    const v=q[i],a=q[i+1];
    assert(v.lane===l&&v.s>=0&&v.s<=l.length);
    if(a){
     const gap=a.s-v.s-v.half-a.half;
     min=Math.min(min,gap);
     if(gap<.448)throw Error('overlap '+[t,l.id,l.kind,v.id,a.id,gap])
    }
   }
  }
  assert.equal(total,count);
  for(const v of drivers){
   assert(Number.isFinite(v.x+v.y+v.angle));
   if(v.move>.01)moved.add(v);
   if(v.braking)braking++;
   if(v.type===6&&Math.abs(v.side)>.15)swerves++;
   const l=v.lane,old=states[v.id];
   if(l!==old){
    if(l.kind==='uturn'){assert(!via.has(v.id));via.add(v.id)}
    if(old.id===6&&old.kind==='approach'){
     if(v.origin){assert(via.delete(v.id)&&l.kind==='turn');direct++}
     else if(l.kind==='turn')turn++;else if(l.kind==='through')straight++
    }
    if(l.id!==old.id)changes++;
    states[v.id]=l;touched.add(l)
   }
  }
 }
 const {count:decisions,chosen,entered,returned}=opening;
 console.log({decisions,chosen,entered,returned,direct,owner:opening.owner?.id,pending:via.size});
 assert(Math.abs(decisions*.7-chosen)<1.01&&returned===direct&&direct>=5);
 console.log({drivers:count,bikes:drivers.filter(v=>v.type===7).length,moved:moved.size,touched:touched.size,turn,straight,changes,braking,swerves,min});
 assert.equal(moved.size,count);assert(turn>10&&Math.abs(turn-straight)<=1);assert(braking&&swerves&&changes>5)
};
new Function('mapData','THREE','assert',fs.readFileSync('src/traffic.js','utf8')+'\n('+test.toString()+')()')(mapData,THREE,assert);

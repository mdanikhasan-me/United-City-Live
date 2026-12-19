const fs=require('fs'),assert=require('node:assert/strict');
const data=require('../assets/data.json');
const verify=()=>{
 let longest=0,maxQueue=0;
 const route=new Set(),done=new Set(),selected=new Set();
 let decisions=0,completed=0,passed=0,firstSet=null;
 for(let i=0;i<30*600;i++){
  drive(1/30);
  if(i%30===0)for(const lane of [...east,...west]){
   let stopped=0;
   for(const v of lane.queue)if(v.s<=lane.stop&&v.s>lane.stop-500){
    if(v.speed<1.5)stopped++;
    longest=Math.max(longest,v.waiting||0)
   }
   maxQueue=Math.max(maxQueue,stopped)
  }
  for(const v of drivers){
   if(v.deliberated!==v.routeChoice){
    v.deliberated=v.routeChoice;
    if(v.routeChoice!==undefined){
     decisions++;if(v.routeChoice)selected.add(v.id);else if(!firstSet)passed++;
     if(decisions===10)firstSet=new Set(selected)
    }
   }
   if(v.lane.kind==='uturn'){route.add(v.id);assert(v.type<=2&&v.origin)}
   if(v.lane.id===6&&v.lane.kind==='turn'&&v.origin&&route.has(v.id)){
    route.delete(v.id);done.add(v.id);completed++
   }
  }
 }
 const {count,chosen,entered,returned}=opening;
 console.log({count,chosen,entered,returned,completed,firstTen:[...firstSet],straight:passed,arrived:[...firstSet].filter(id=>done.has(id)),waiting:route.size,maxQueue,longest});
 assert(count>=30&&Math.abs(chosen-.7*count)<1.01);assert.equal(firstSet.size,7);assert.equal(passed,3);
 assert(maxQueue<20&&longest<70,'A queue at Courtside did not clear');
 assert.equal(returned,completed);assert([...firstSet].every(id=>done.has(id)))
};
new Function('THREE','mapData','assert',fs.readFileSync('src/traffic.js','utf8')+'\n('+verify.toString()+')()')(require('../.build/three.cjs'),data,assert);

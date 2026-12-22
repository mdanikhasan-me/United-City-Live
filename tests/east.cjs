// Run against the assembled scene including all walls, the gatehouse and
// planted trunks. Hold traffic out of the way for repeatable tyre probes.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),url=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
  const p=await browser.newPage({reducedMotion:'reduce',viewport:{width:1366,height:768}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
  p.on('download',d=>errors.push('unexpected '+d.suggestedFilename()));
  await p.goto(process.env.UIU_URL||url.pathToFileURL(path.resolve('dist/UIU.html')).href);
  await p.waitForFunction('statusEl.hidden&&!tween');
  const test=await p.evaluate(()=>{
   const saved=drivers.splice(0);
   try{
    const gates=[];
    for(const bike of [true,false]){
     const vehicle=makeCar(edges,bike),c=vehicle.c;
     for(const dir of [1,-1]){
      vehicle.spawn();
      const start=dir===1?206.9:190;
      Object.assign(c,{x:205.62+(198.3-start)*.1288,y:start,v:4,angle:.1281+(dir>0?Math.PI:0),gear:1});
      vehicle.refresh();
      let miss=[],blocked=[],maxDirt=0;
      for(let i=0;i<900&&(dir===1?c.y>189.75:c.y<207);i++){
       if(vehicle.blocked())blocked.push([c.x,c.y]);
       if(!vehicle.paved(c.x,c.y))miss.push([c.x,c.y]);
       vehicle.step(1/120,.16,0,0,0);
       maxDirt=Math.max(maxDirt,c.dirt)
      }
      gates.push({bike,dir,y:c.y,hit:c.strike,miss:miss.length,blocked:blocked.length,maxDirt})
     }
    }
    const car=makeCar(edges);
    const routes=[[[536,267],[530,305],[563,311],[561,329]],[[753,295],[742,364],[818,374]],[[1158,330],[1134,419],[1076,477]],[[205,204],[206,196]],[[ -107,192],[-118,192]]];
    const issues=[];
    for(const pts of routes)for(let j=1;j<pts.length;j++){
     const [x,y]=pts[j-1],[u,v]=pts[j];
     for(let k=0;k<=40;k++){
      const a=x+(u-x)*k/40,b=y+(v-y)*k/40;
      Object.assign(car.c,{x:a,y:b,angle:Math.atan2(x-u,v-y)});
      if(car.blocked()||!car.paved(a,b)){issues.push({a,b,blocked:car.blocked(),paved:car.paved(a,b)});break}
     }
    }
    const selected=[...movingBatches.values()].map(g=>g.slots[0]);
    const stable=selected.map(v=>[v.asset,v.coat,v.serial,v.pool.traffic.geometry,v.pool.traffic.material]);
    const backup=selected.map(v=>[v.d2,v.visible]);
    drivers.push(...selected.filter(v=>saved.includes(v)||v.coach));
    for(const distance of [220,127,116,115,90,75,55,27,5,60,117,210]){
     for(const v of drivers){v.d2=distance*distance;v.visible=true}
     drawDhakaFleet();
     selected.forEach((v,i)=>{
      const [id,paint,plate,geometry,material]=stable[i],mesh=v.pool.traffic;
      if(v.asset!==id||v.coat!==paint||v.serial!==plate||mesh.geometry!==geometry||mesh.material!==material)
       throw Error('Fleet appearance changed with distance for '+id);
      if(drivers.includes(v)&&mesh.count<1)throw Error('Dropped '+id)
     })
    }
    drivers.length=0;
    selected.forEach((v,i)=>{[v.d2,v.visible]=backup[i]});
    return {gates,issues,models:stable.length,gl:R.getContext().getError()}
   }finally{drivers.push(...saved)}
  });
  console.log(test);
  for(const t of test.gates){
   assert(t.dir===1?t.y<190:t.y>=207,'Failed gate passage');
   assert(!t.hit&&!t.blocked&&!t.miss&&t.maxDirt<.01,'Kart approach obstruction')
  }
  assert.deepEqual(test.issues,[]);
  assert.equal(test.gl,0);assert.equal(test.models,78);
  for(const [name,key] of [['ak palace','A.K. Palace'],['United House','United Group'],['Unimart Metro','Unimart HQ'],['Therap','Therap BD Ltd Playground'],['LPG','Bashundhara LPG'],['karting entrance','GoKart entrance']]){
   if(await p.locator('#drawer').isHidden())await p.click('#choose');
   await p.fill('#search',name);await p.press('#search','Enter');
   await p.waitForFunction(k=>currentView===k&&!tween,key,{timeout:3000})
  }
  for(const [width,height] of [[1440,900],[390,844],[320,568],[844,390]]){
   await p.setViewportSize({width,height});
   const pins=await p.evaluate(async()=>{
    jump('Map',true);
    for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
    return [...document.querySelectorAll('.pin:not([hidden])')].map(b=>{
     const {left,top,right,bottom}=b.getBoundingClientRect();
     return {text:b.textContent,left,top,right,bottom}
    })
   });
   for(const q of pins){
    assert(q.left>=0&&q.right<=width&&q.top>0&&q.bottom<=height,JSON.stringify(q));
    for(const r of pins)if(r!==q)assert(r.right<=q.left||r.left>=q.right||r.top>=q.bottom||r.bottom<=q.top,'Pin overlap '+[q.text,r.text])
   }
   if(height>390)for(const label of ['A.K. Palace','United Group','Go Kart','Courtside','UIU'])assert(pins.some(q=>q.text===label),label+' missing at '+width);
  }
  // Repeated returns must keep the dialog open and restore the last ride.
  await p.click('#driveToggle');
  await p.hover('#pickBike');
  assert.equal(await p.locator('.shot.active').getAttribute('id'),'shot-bike');
  await p.hover('#pickCar');
  assert.equal(await p.locator('.shot.active').getAttribute('id'),'shot-car');
  for(let n=0;n<5;n++){
   await p.keyboard.press(n%2?'ArrowUp':'ArrowDown');
   const ride=n%2?'car':'bike';
   assert.equal(await p.locator('.shot.active').getAttribute('id'),'shot-'+ride);
   await p.keyboard.press('Enter');
   await p.keyboard.press(n%2?'ArrowRight':'ArrowLeft');
   assert.equal(await p.locator('.shot.active').getAttribute('id'),n%2?'shot-north':'shot-gate');
   await p.keyboard.press('Escape');
   assert(await p.isVisible('#machines'));
   assert.equal(await p.locator('.shot.active').getAttribute('id'),'shot-'+ride)
  }
  await p.keyboard.press('Escape');
  assert(await p.isHidden('#driveStarts'));
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

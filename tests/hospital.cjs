// Run through the rendered ramp positions with the real 120 Hz controller.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),url=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
  const p=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))});
  await p.goto(process.env.UIU_URL||url.pathToFileURL(path.resolve('dist/UIU.html')).href);
  await p.waitForFunction('statusEl.hidden&&!tween');
  for(const bike of [true,false]){
   await p.click('#driveToggle');await p.click(bike?'#pickBike':'#pickCar');await p.click('#advanceRide');await p.click('#fromGate');await p.click('#advanceRide');
   await p.waitForFunction('driving&&model.car.visible&&roadMap');
   const result=await p.evaluate(()=>{
    live=false;drivers.length=0;
    const c=player.c,log=[];
    function place(x,n,a=0,lower=false){
     const [e,y]=hospitalPoint(x,n);resetDrive();
     Object.assign(c,{x:e,y,angle:(10+a)*rad,lower,v:lower&&a===-90?13:9});
     player.refresh();savePose(c);followYaw=c.angle;resetChase();
     for(let i=0;i<120;i++)stepChase(c);
     drivingFrame(0)
    }
    function check(x,n,a,length,lower=false){
     place(x,n,a,lower);
     let maxJump=0,previousY=model.car.position.y,peak=0;
     for(let i=0;i<1400&&c.distance<length&&!c.hit&&c.v>0;i++){
      drivingFrame(1/120);
      const y=model.car.position.y;
      maxJump=Math.max(maxJump,Math.abs(y-previousY));previousY=y;
      peak=Math.max(peak,Math.abs(c.grade))
     }
     log.push({x,n,a,distance:c.distance,goal:length,impact:c.strike,lower:c.lower,y:model.car.position.y,peak,maxJump,dirt:c.dirt})
    }
    for(const [x,toe,top] of [[-32.3,-74,-45],[38,-68,-45],[-42.5,-67,-32],[44.1,-56,-32]]){
     check(x,toe,0,top-toe);
     check(x,top,180,top-toe,top===-32)
    }
    const bearing=-Math.atan2(5.7,18.8)/rad;
    check(-7.8,-76.8,bearing,20);
    check(-2.1,-58,180+bearing,19.5);
    // Drive directly over parked cars in B1 and across both stacked roads.
    check(-32.3,-38.86,-90,69);
    check(-42.5,-30.5,-90,86.6,true);
    const blocked=(x,n,b=false)=>{place(x,n,0,b);return player.blocked()};
    const barriers=[blocked(-35.77,-63),blocked(-28,-42),blocked(-18,-46),blocked(35.12,-52),blocked(40.6,-45,true)];
    window.hospitalView=(x,n,a=0,b=false,cockpit=false)=>{
     drivePaused=false;place(x,n,a,b);setCockpit(cockpit);
     c.v=0;c.grade=driveGrade(c.x,c.y,Math.sin(c.angle),Math.cos(c.angle),b);
     for(let i=0;i<240;i++)stepChase(c);
     drivePaused=true;drivingFrame(0);dirty=true;R.shadowMap.needsUpdate=true
    };
    drivePaused=true;
    return {log,barriers,gl:R.getContext().getError()}
   });
   console.log(bike?'KTM':'Porsche',result.log.map(r=>[r.x,r.n,r.a,r.distance,r.impact,r.y,r.maxJump,r.dirt].map(x=>+x.toFixed(3)).join(' ')),result.barriers);
   if(process.env.UIU_SHOTS)for(const [id,...v] of [['rise',-32.3,-62],['top',-32.3,-46],['court',-19,-38.86,-90],['middle',-4.9,-67,-17],['exit',38,-62,180],['slope',-42.5,-45,0,true],['b1',-27,-30.5,-90,true],['garage',44.1,-45,180,true],...(bike?[['cockpit',-32.3,-61,0,false,true]]:[])]){
    await p.evaluate(v=>window.hospitalView(...v),v);
    await p.waitForTimeout(90);
    await p.screenshot({path:path.join(process.env.UIU_SHOTS,'hospital-'+(bike?'ktm':'911')+'-'+id+'.jpg'),quality:93})
   }
   {
    assert.equal(result.gl,0);assert(result.barriers.every(Boolean));
    for(const r of result.log){
     assert(!r.impact&&r.distance>=r.goal&&r.maxJump<.027&&r.dirt<.02,JSON.stringify(r));
     const b1=r.goal>80||r.n<-50&&r.a===0&&Math.abs(r.x)>40;
     assert.equal(r.lower,b1);
     if(b1)assert(Math.abs(r.y+1.824)<.01);
     else if(r.a===0||r.a<0)assert(Math.abs(r.y-1.634)<.03);
     else assert(r.y<.26)
    }
   }
   await p.evaluate(()=>{setCockpit(false);leaveCar()})
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

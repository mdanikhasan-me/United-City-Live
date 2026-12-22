// Isolate fleet selection from perspective. Keep the exact same projection
// while crossing the former switch distances, and compare every RGBA byte.
// The disposable page owns the actor pools and display lists.
const {chromium}=require('playwright-core'),url=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const legacy=process.argv.includes('--webgl1');
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist',...(legacy?['--disable-webgl2']:[])]});
 try{
 const p=await b.newPage({viewport:{width:1560,height:1170},reducedMotion:'reduce'}),err=[];
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,220));err.push(m.text().slice(0,150))}});p.on('pageerror',e=>err.push(e.message));
 await p.goto(process.env.UIU_URL||url.pathToFileURL(path.resolve('dist/UIU.html')).href);await p.waitForFunction('statusEl.hidden&&!tween',null,{timeout:16000});
 const data=await p.evaluate(()=>{
  const scene=new THREE.Scene(),width=1560,height=1170,col=10;
  const lens=new THREE.OrthographicCamera(-10,10,7.5,-7.5,.1,48);lens.position.z=21;
  scene.background=new THREE.Color(0xbcc8ce);
  const actors=[...movingBatches.values()].sort((a,b)=>a.id.localeCompare(b.id)).map(g=>g.slots[0]);
  drivers.splice(0,drivers.length,...actors);parking.length=0;districtLife.bikes.length=0;
  const counts=[];
  R.setPixelRatio(1);R.setSize(width,height,false);R.shadowMap.enabled=false;
  for(let back of [false,true]){
   for(let i=0;i<actors.length;i++){
    const v=actors[i],spec=dhakaCatalog[v.asset],s=1.65/Math.max(spec.size[2]*.84,spec.size[0]*1.25,spec.size[1]*1.56);
    v.pose.makeRotationFromEuler(new THREE.Euler(.19,back?Math.PI-.49:-.49,0,'XYZ'));
    v.pose.setPosition(i%col*2-9,6.46-Math.floor(i/col)*1.875-s*spec.size[1]*.41,0);
    v.visible=true;v.fit=s;v.indicator=0;v.braking=false;v.coat=0;
    scene.add(v.pool.traffic)
   }
   let reference;
   for(const distance of [7,53,55,74,76,85,87,114,116,135,180,220,12]){
    actors.forEach(v=>v.d2=distance*distance);
    drawDhakaFleet();
    if(!actors.every(v=>v.pool.traffic.count===1&&v.pool.traffic.visible))throw Error('model dropped');
    R.render(scene,lens);
    const gl=R.getContext(),pixels=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    if(!reference){
     reference=pixels;
     const middle=[];
     for(let i=0;i<actors.length;i++){
      let painted=0;
      for(let y=0;y<143;y++)for(let x=0;x<156;x++){
       const index=((height-1-Math.floor(i/col)*146-y)*width+156*(i%col)+x)*4;
       if(Math.abs(reference[index]-reference[0])>15)painted++
      }
      if(painted<100)throw Error('empty region '+actors[i].asset);
      middle.push(painted)
     }
     counts.push(Math.min(...middle));
    }else{
     for(let i=0;i<reference.length;i++)if(reference[i]!==pixels[i])throw Error('Changed at '+distance+'m, byte '+i)
    }
   }
  }
  return {models:actors.length,webgl2:R.capabilities.isWebGL2,materials:new Set(actors.map(v=>v.pool.material)).size,samples:26,gl:R.getContext().getError(),counts}
 });
 console.log(data);
 assert.equal(data.models,78);assert.equal(data.gl,0);assert.deepEqual(err,[]);
 if(legacy)assert.equal(data.webgl2,false);
 if(data.webgl2)assert.equal(data.materials,2);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const url=process.env.UIU_URL||require('url').pathToFileURL(require('path').resolve(process.argv[2]||'dist/UIU.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
 await p.goto(url);await p.waitForFunction('document.getElementById("status").hidden');
 const routes=await p.evaluate(()=>{
   const u=(x,z)=>S.localToWorld(new THREE.Vector3(x,0,z)),h=(x,z)=>vec(hospitalPoint(x,z,0));
   const result={};setOpen(false);stopInput();tween=null;
   function traverse(name,point,nodes){
    const [first,...rest]=nodes;
    const a=point(...first);a.y=1.63;
    cam.position.copy(a);previous.copy(a);keys.add('KeyW');
    let last=cam.position.y,min=last,max=last,peak=0,steps=0;
    for(const [x,z]of rest){
     const dest=point(x,z),from=cam.position.clone();dest.y=from.y;
     const count=Math.ceil(dest.distanceTo(from)/.17);
     for(let i=1;i<=count;i++){
      const target=from.clone().lerp(dest,i/count);target.y=cam.position.y;
      const dir=target.clone().sub(cam.position);dir.y=0;
      ctl.target.copy(cam.position).addScaledVector(dir.clone().normalize(),12);
      walkCamera(dir.length()/Math.min(5.4+Math.max(0,cam.position.y-5)*.46,88));protectCamera(false);
      const miss=Math.hypot(target.x-cam.position.x,target.z-cam.position.z);
      if(miss>.005)throw Error(name+' blocked at '+[x,z,i,count,miss,cam.position.toArray()]);
      min=Math.min(min,cam.position.y);max=Math.max(max,cam.position.y);
      peak=Math.max(peak,Math.abs(last-cam.position.y));last=cam.position.y;steps++
     }
    }
    keys.clear();result[name]=[min,max,last,peak,steps]
   }
   // The photographed west and middle openings are closed. Both end gates stay usable.
   const angle=12.95*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
   const court=(x,y)=>vec([19.45+x*cos-y*sin,-104.16+x*sin+y*cos,1.63]);
   const west=impact(court(-55,-57),court(-49,-57));
   const middle=impact(court(1,-65),court(1,-58));
   if(west===1||middle===1)throw Error('Walked through closed gate '+[west,middle]);
   if(impact(court(-44,-66),court(-44,-56))===1)throw Error('Former car gate should be closed');
   // The route and the vehicle are both expressed in the local gate frame.
   const loop=lanes.find(l=>l.kind==='court').points;
   for(const v of loop){
    const x=(v.x-19.45)*cos+(v.y+104.16)*sin;
    if(x< -37)throw Error('Traffic entered the former gate at '+x);
    const q=vec([v.x,v.y,1.63]);
    if(impact(q,q)<1)throw Error('Gate on centreline at '+[v.x,v.y]);
   }
   traverse('motorcycle',court,[[-33,-66],[-33,-56],[-41,-52]]);
   traverse('farGate',court,[[33,-57],[33,-66]]);
   traverse('left',u,[[-10,57],[-10,37]]);
   const hall=[[-10,57],[-10,35],[-10,11],[-4,9],[-4,-7],[6.37,-12],[6.37,-29],[6.37,-49]];
   traverse('hall',u,hall);
   traverse('returnHall',u,[...hall].reverse());
   traverse('right',u,[[6,57],[6,51.31],[9.3,45.61],[9.3,37.2],[7.9,34.3]]);
   traverse('rear',u,[[-4.28,-58],[-4.28,-34.5]]);
   traverse('canopy',h,[[-32.3,-76],[-32.3,-38.9],[38,-38.9],[38,-66],[33.53,-78.8],[33.53,-80]]);
   traverse('underground',h,[[-42.5,-76],[-42.5,-30.4],[44.1,-30.4],[44.1,-61],[33.6,-79]]);
   traverse('surface',h,[[-7.8,-76],[-2.3,-58],[-2.3,-53],[-7.5,-42],[-7.5,-39],[38,-39],[38,-66],[33.53,-78.8]]);
   dirty=true;return result
 });
 console.log(routes);
 assert(Math.abs(routes.left[2]-1.93)<.02);
 assert(Math.abs(routes.hall[1]-2.406)<.02&&Math.abs(routes.hall[2]-1.63)<.02);
 assert(Math.abs(routes.returnHall[2]-1.63)<.02);
 for(const k of ['right','rear'])assert(Math.abs(routes[k][2]-5.99)<.12,k);
 assert(routes.canopy[1]>3.1&&routes.canopy[1]<3.5&&routes.canopy[2]<1.9);
 assert(routes.underground[0]<0&&routes.underground[2]>1.45);
 for(const [k,v] of Object.entries(routes))assert(v[3]<.46,k+' discontinuity');
 assert(routes.surface[2]<1.84);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

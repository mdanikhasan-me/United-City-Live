const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const url=process.env.UIU_URL||require('url').pathToFileURL(require('path').resolve(process.argv[2]||'dist/UIU.html')).href;
// Regression: vertical travel must preserve aim, including in free look.
// The old camera only moved on a horizontal plane.
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
 await p.goto(url);await p.waitForFunction('document.getElementById("status").hidden');
 const pose=()=>p.evaluate(()=>({y:cam.position.y,heading:cam.getWorldDirection(new THREE.Vector3()).toArray(),distance:cam.position.distanceTo(ctl.target),look:mouseLook,pace,fly}));
 const press=async(k,t)=>{await p.keyboard.down(k);await p.waitForTimeout(t);await p.keyboard.up(k);await p.waitForTimeout(70);return pose()};
 const preset=async()=>{await p.evaluate(()=>jump('Field approach',true));await p.waitForTimeout(150)};
 const sameAim=(a,b)=>{assert(Math.abs(a.distance-b.distance)<.001,'radius');a.heading.forEach((v,i)=>assert(Math.abs(v-b.heading[i])<.001,'direction'))};
 await preset();
 await p.mouse.move(807,485);
 const a=await pose(),b=await press('e',180),c=await press('q',185);
 console.log('Altitude',a.y,b.y,c.y);assert(b.y>a.y+.3 && c.y<b.y-.3,'E should lift and Q should descend');
 sameAim(a,b);sameAim(b,c);
 const d=await press('w',100);assert(d.look);
 assert(d.fly,'Mouse look starts in flight');
 await p.waitForFunction('glide.lengthSq()===0');await p.waitForTimeout(80);const rest=await pose();
 await p.mouse.wheel(0,-120);await p.waitForTimeout(200);const e=await pose();
 await p.mouse.wheel(0,120);await p.waitForTimeout(200);const f=await pose();
 console.log('Wheel in mouse look',rest.pace,e.pace,f.pace);
 assert(e.pace>rest.pace*1.1&&Math.abs(f.pace-rest.pace)<.001,'Wheel sets the pace');
 assert.equal(e.y,rest.y,'Wheel leaves the camera where it is');sameAim(rest,e);sameAim(e,f);
 await p.mouse.move(820,182,{steps:8});await p.waitForTimeout(150);
 const up=await pose();assert(up.heading[1]>f.heading[1]+.1);
 await p.mouse.move(820,590,{steps:10});await p.waitForTimeout(150);
 const down=await pose();assert(down.heading[1]<up.heading[1]-.15);
 await p.keyboard.press('Escape');await p.waitForTimeout(90);assert(!(await pose()).look);
 await preset();await p.keyboard.down('Shift');await p.mouse.wheel(0,120);await p.keyboard.up('Shift');await p.waitForTimeout(480);
 const lower=await pose();assert(lower.y<a.y-.1);sameAim(a,lower);
 await p.mouse.wheel(0,-120);await p.waitForTimeout(550);assert((await pose()).distance<lower.distance-.5);
 await preset();const high=await press('ArrowUp',1600);assert(high.heading[1]>.995);
 const low=await press('ArrowDown',2700);assert(low.heading[1]<-.995);
 await p.evaluate(()=>jump('Waterfront',true));await p.waitForTimeout(180);
 const floor=await press('q',375);assert(Math.abs(floor.y-1.12)<.001);assert((await press('e',140)).y>1.35);
 // A click hands over the mouse. A drag must not.
 await preset();await p.mouse.move(700,420);await p.mouse.down();await p.mouse.move(760,440,{steps:4});await p.mouse.up();await p.waitForTimeout(80);
 assert(!(await pose()).look,'Drag kept the cursor');
 await p.mouse.click(700,420);await p.waitForTimeout(120);
 assert(await p.evaluate(()=>mouseLook&&document.pointerLockElement===canvas&&!$('lookHint').hidden),'Click starts mouse look');
 await p.mouse.click(700,420);await p.waitForTimeout(80);assert((await pose()).look,'Only Esc releases the mouse');
 await p.evaluate(()=>stopInput());await p.waitForTimeout(100);assert(!(await pose()).look);
 // Movement eases in and glides out instead of starting and stopping dead.
 await preset();const glided=await p.evaluate(async()=>{setMouseLook(true);const step=()=>new Promise(r=>requestAnimationFrame(r));keys.add('KeyD');await step();await step();const first=glide.length();for(let i=0;i<40;i++)await step();const full=glide.length();keys.clear();await step();await step();const after=glide.length();for(let i=0;i<90;i++)await step();return {first,full,after,end:glide.length()}});
 console.log('Glide',glided);assert(glided.first<glided.full&&glided.after>0&&glided.after<glided.full&&glided.end===0);
 await p.keyboard.press('Escape');await p.waitForTimeout(100);await p.evaluate(()=>stopInput());
 // Mouse look always flies: forward follows the view.
 await preset();const start=await pose(),end=await press('w',180);
 assert(end.look&&end.fly&&end.y<start.y-.14,'Forward should follow the view');
 await p.waitForFunction('glide.lengthSq()===0');const normal=await pose();
 await p.keyboard.press('Escape');await p.waitForTimeout(100);
 await p.locator('#c').focus();
 const space=await press('Space',180),lowC=await press('c',155);assert(space.y>normal.y+.2&&lowC.y<space.y-.2);
 await p.keyboard.down('w');await p.waitForTimeout(55);await p.keyboard.press('Escape');await p.waitForTimeout(60);
 const stop=await pose();await p.waitForTimeout(180);assert.deepEqual(stop,await pose());await p.keyboard.up('w');
 await p.keyboard.press('/');await p.keyboard.type('queen');assert.equal(await p.locator('#search').inputValue(),'queen');
 assert.deepEqual(errors,[]);console.log('Wheel, mouse look, orbit zoom, pitch, ground stop, search OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

import {readFileSync,mkdirSync,renameSync,existsSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
mkdirSync('.build',{recursive:true});
mkdirSync('dist',{recursive:true});
const ui='dist/UIU.html',stage='.build/updated.html';
execFileSync(process.execPath,['scripts/distant.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/trees.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/clouds.mjs'],{stdio:'inherit'});
execFileSync('python',['scripts/assemble.py'],{env:{...process.env,PYTHONUTF8:'1'},stdio:'inherit'});
const raw=readFileSync(stage,'utf8');for(const entry of raw.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(entry[1]);
execFileSync(process.execPath,['tests/checkviewer.cjs'],{env:{...process.env,UIU_STAGE:stage},stdio:'inherit'});
const pack=readFileSync('assets/930.json');
const path='drive-'+createHash('sha256').update(pack).digest('hex').slice(0,16)+'.json';
// The bike needs the road, collision and horn recordings, plus three
// traffic voices. Keep the Porsche mesh, maps and turbo out of this request.
const roadSlots=new Set([1,3,6,7,8,9,10,17,18,19,20]);
const road=Buffer.from(JSON.stringify({
 sounds:JSON.parse(pack).sounds.map((s,i)=>roadSlots.has(i)?s:null),
 twin:JSON.parse(readFileSync('assets/duke.json'))
}));
const roadPath='road-'+createHash('sha256').update(road).digest('hex').slice(0,16)+'.json';
writeFileSync('dist/'+roadPath,road);
await import('./bike-lite.mjs');
const lite=readFileSync('.build/ktm-lite.glb');
const litePath='ktm-'+createHash('sha256').update(lite).digest('hex').slice(0,16)+'.glb';
writeFileSync('dist/'+litePath,lite);
const bike=readFileSync('assets/ktm.glb');
const bikePath='ktm-'+createHash('sha256').update(bike).digest('hex').slice(0,16)+'.glb';
writeFileSync('dist/'+bikePath,bike);
const hosted=readFileSync('.build/hosted.html','utf8').replace('ROAD_PACK',JSON.stringify({path:roadPath,size:road.length})).replace('BIKE_PACK',JSON.stringify({path:bikePath,size:bike.length,lite:{path:litePath,size:lite.length}})).replace('DRIVE_PACK',JSON.stringify({path,size:pack.length}));
for(const entry of hosted.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(entry[1]);
writeFileSync('dist/'+path,pack);
writeFileSync('dist/index.html',hosted);
if(!existsSync(ui)||!readFileSync(ui).equals(Buffer.from(raw)))renameSync(stage,ui);
console.log('Validated',new Date().toISOString(),raw.length)

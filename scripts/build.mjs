import {readFileSync,mkdirSync,renameSync,existsSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
mkdirSync('.build',{recursive:true});
mkdirSync('dist',{recursive:true});
const ui='dist/UIU.html',stage='.build/updated.html';
execFileSync(process.execPath,['scripts/trees.mjs'],{stdio:'inherit'});
execFileSync('python',['scripts/assemble.py'],{env:{...process.env,PYTHONUTF8:'1'},stdio:'inherit'});
const raw=readFileSync(stage,'utf8');for(const entry of raw.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(entry[1]);
execFileSync(process.execPath,['tests/checkviewer.cjs'],{env:{...process.env,UIU_STAGE:stage},stdio:'inherit'});
const pack=readFileSync('assets/930.json');
const path='drive-'+createHash('sha256').update(pack).digest('hex').slice(0,16)+'.json';
const hosted=readFileSync('.build/hosted.html','utf8').replace('DRIVE_PACK',JSON.stringify({path,size:pack.length}));
for(const entry of hosted.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(entry[1]);
writeFileSync('dist/'+path,pack);
writeFileSync('dist/index.html',hosted);
if(!existsSync(ui)||!readFileSync(ui).equals(Buffer.from(raw)))renameSync(stage,ui);
console.log('Validated',new Date().toISOString(),raw.length)

import {readFileSync,mkdirSync,renameSync,existsSync,writeFileSync,copyFileSync,readdirSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';

mkdirSync('.build',{recursive:true});
mkdirSync('dist',{recursive:true});
mkdirSync('dist/media',{recursive:true});
mkdirSync('dist/previews',{recursive:true});

const ui='dist/UIU.html',stage='.build/updated.html';
const hash=buf=>createHash('sha256').update(buf).digest('hex').slice(0,16);

execFileSync(process.execPath,['scripts/trees.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/clouds.mjs'],{stdio:'inherit'});
execFileSync('python',['scripts/assemble.py'],{env:{...process.env,PYTHONUTF8:'1'},stdio:'inherit'});

const raw=readFileSync(stage,'utf8');
for(const entry of raw.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(entry[1]);
execFileSync(process.execPath,['tests/checkviewer.cjs'],{env:{...process.env,UIU_STAGE:stage},stdio:'inherit'});

// Clean stale hashed bundles so dist/ stays predictable for Pages and tests.
for(const name of readdirSync('dist')){
 if(/^(?:app|three|world|drive|road|ktm)-[0-9a-f]{16}\.(?:css|js|json|glb)$/.test(name))rmSync('dist/'+name);
}

const pack=readFileSync('assets/930.json');
const path='drive-'+hash(pack)+'.json';
// The bike needs the road, collision and horn recordings, plus three
// traffic voices. Keep the Porsche mesh, maps and turbo out of this request.
const roadSlots=new Set([1,3,6,7,8,9,10,17,18,19,20]);
const road=Buffer.from(JSON.stringify({
 sounds:JSON.parse(pack).sounds.map((s,i)=>roadSlots.has(i)?s:null),
 twin:JSON.parse(readFileSync('assets/duke.json'))
}));
const roadPath='road-'+hash(road)+'.json';
writeFileSync('dist/'+roadPath,road);
const bike=readFileSync('assets/ktm.glb');
const bikePath='ktm-'+hash(bike)+'.glb';
writeFileSync('dist/'+bikePath,bike);
writeFileSync('dist/'+path,pack);

const threeJs=readFileSync('.build/three-hosted.js','utf8');
new vm.Script(threeJs);
const threePath='three-'+hash(Buffer.from(threeJs,'utf8'))+'.js';
writeFileSync('dist/'+threePath,threeJs);

const worldJs=readFileSync('.build/world-hosted.js','utf8')
 .replace('ROAD_PACK',JSON.stringify({path:roadPath,size:road.length}))
 .replace('BIKE_PACK',JSON.stringify({path:bikePath,size:bike.length}))
 .replace('DRIVE_PACK',JSON.stringify({path,size:pack.length}));
new vm.Script(worldJs);
const worldPath='world-'+hash(Buffer.from(worldJs,'utf8'))+'.js';
writeFileSync('dist/'+worldPath,worldJs);

const appCss=readFileSync('.build/app-hosted.css','utf8');
const cssPath='app-'+hash(Buffer.from(appCss,'utf8'))+'.css';
writeFileSync('dist/'+cssPath,appCss);

const hosted=readFileSync('.build/hosted.html','utf8')
 .replace('APP_STYLE',cssPath)
 .replace('THREE_SCRIPT',threePath)
 .replace('WORLD_SCRIPT',worldPath);
for(const entry of hosted.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(entry[1]);
writeFileSync('dist/index.html',hosted);

// Copy hosted UI media assets.
copyFileSync('seo/crest.png','dist/media/crest.png');
for(const asset of [
 'BarlowCondensed-SemiBoldItalic.ttf','montserrat.woff2','marker.woff2',
 'madani-evening.webp','turbo-thumb.webp','duke-thumb.webp',
 'select-porsche.webp','select-ktm.webp','select-bitumin.webp','select-lblock.webp'
]){
 copyFileSync('assets/'+asset,'dist/media/'+asset);
}

// Copy SEO discovery, icons, social preview, and gameplay screenshots.
for(const file of [
 'og-image.jpg','favicon.ico','favicon-32.png','favicon-48.png',
 'apple-touch-icon.png','icon-192.png','icon-512.png',
 'site.webmanifest','robots.txt','sitemap.xml','llms.txt',
 '7f4c9a2e8b1d4063a5e7c9f1284b6d03.txt'
]){
 copyFileSync('seo/'+file,'dist/'+file);
}
for(const shot of readdirSync('previews')){
 if(/\.(?:jpg|jpeg|png|webp)$/i.test(shot))copyFileSync('previews/'+shot,'dist/previews/'+shot);
}

if(!existsSync(ui)||!readFileSync(ui).equals(Buffer.from(raw)))renameSync(stage,ui);
console.log('Validated',new Date().toISOString(),'offline:',raw.length,'hosted HTML:',hosted.length,'world:',worldJs.length);

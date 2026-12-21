// Reuse the original vertices and paint coordinates for distant traffic.
// Only simplified triangle lists are shipped. Build once, off the game thread.
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {MeshoptSimplifier} from 'meshoptimizer';
await MeshoptSimplifier.ready;
const pack=readFileSync('assets/dhaka.bin');
const parts=[],ranges={};
let count=0;
function add(id,idx){
 if(!idx.length||idx.some(v=>v>=65535))throw Error('Invalid distant mesh '+id);
 ranges[id]=[count,idx.length];
 parts.push(Buffer.from(Uint16Array.from(idx).buffer));
 count+=idx.length
}
for(const [id,spec] of Object.entries(JSON.parse(readFileSync('assets/dhaka.json')))){
 const {shape:[at,n],v,t,s}=spec.traffic;
 const raw=gunzipSync(pack.subarray(at,at+n));
 const pos=Float32Array.from(new Int16Array(raw.buffer,raw.byteOffset,v*3),x=>x/s);
 const uv=Float32Array.from(new Uint16Array(raw.buffer,raw.byteOffset+v*6,v*2),x=>x/65535);
 const index=Uint32Array.from(new Uint16Array(raw.buffer,raw.byteOffset+v*14,t*3));
 const target=id.startsWith('m')?200:spec.glass?320:300;
 const [far]=MeshoptSimplifier.simplifyWithAttributes(index,pos,3,uv,2,[.068,.068],null,target*3,.053,['Permissive','Prune']);
 add(id,far)
}
const biker=JSON.parse(readFileSync('assets/commuter.json'));
const [seated]=MeshoptSimplifier.simplify(Uint32Array.from(biker.indices),
 Float32Array.from(biker.vertices,x=>x*.001),3,240*3,.06,['Permissive','Prune']);
add('rider',seated);
const compressed=gzipSync(Buffer.concat(parts),{level:9});
writeFileSync('.build/distant.json',JSON.stringify({ranges,data:compressed.toString('base64')}));
console.log('Distant traffic',count/3,'triangles,',compressed.length,'bytes');

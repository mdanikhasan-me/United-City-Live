// Keep the original models for export. Only the in-browser versions are decimated.
import {MeshoptSimplifier as mesh} from 'meshoptimizer';
import fs from 'node:fs';
import assert from 'node:assert/strict';
await mesh.ready;
function compact(v,remap,n,stride){
 const result=new Float32Array(n*stride);
 for(let i=0;i<remap.length;i++)if(remap[i]<n)result.set(v.subarray(i*stride,i*stride+stride),remap[i]*stride);
 return result
}
function reduce(parts,ratio){
 let before=0,after=0;
 for(const [key,part] of Object.entries(parts)){
  const v=new Float32Array(part.v),index=new Uint32Array(part.i);
  before+=index.length;
  const target=Math.max(36,Math.round(index.length*ratio/3))*3;
  if(target<index.length){
   const [indices]=mesh.simplify(index,v,3,target,.013,['Permissive','Prune']);
   if(indices.length){
    const [map,count]=mesh.compactMesh(indices);
    part.i=Array.from(indices);part.v=Array.from(compact(v,map,count,3),x=>+x.toFixed(5));
   }
  }
  assert(part.i.length>0&&part.i.every(i=>i*3<part.v.length),key);
  after+=part.i.length
 }
 console.log(before/3,'->',after/3)
}
const rickshaw=JSON.parse(fs.readFileSync('assets/rickshaw.json'));
// The fleet renderer supplies the canopy, tires and spokes.
for(const k of ['Material.006','tire','wheel spork'])delete rickshaw[k];
reduce(rickshaw,.086);
fs.writeFileSync('.build/rickshaw-web.json',JSON.stringify(rickshaw));
const src=Buffer.from(fs.readFileSync('assets/AC.b64','utf8'),'base64'),len=src.readUInt32LE(12);
const gltf=JSON.parse(src.subarray(20,20+len)),bin=src.subarray(28+len);
function bytes(i){const b=gltf.bufferViews[i];return bin.subarray(b.byteOffset,b.byteOffset+b.byteLength)}
const array=(i,Type=Float32Array)=>new Type(bytes(i).buffer,bytes(i).byteOffset,bytes(i).length/4);
const v=array(1),uv=array(2),normal=array(3),idx=array(0,Uint32Array);
const [indices]=mesh.simplifyWithAttributes(idx,v,3,uv,2,[.45,.45],null,27300,.008,['Permissive','Prune']);
const [map,count]=mesh.compactMesh(indices);
assert(indices.length&&indices.length/3<=9100&&indices.every(i=>i<count));
const pieces=[indices,compact(v,map,count,3),compact(uv,map,count,2),compact(normal,map,count,3),bytes(4)];
let total=0;
for(const [i,p]of pieces.entries()){
 Object.assign(gltf.bufferViews[i],{byteOffset:total,byteLength:p.byteLength});total+=p.byteLength;
}
for(const a of gltf.accessors)a.count=a.bufferView===0?indices.length:count;
gltf.buffers[0].byteLength=total;
const json=Buffer.from(JSON.stringify(gltf)),padded=n=>Math.ceil(n/4)*4,offset=28+padded(json.length);
const file=Buffer.alloc(offset+padded(total));src.copy(file,0,0,20);file.writeUInt32LE(file.length,8);file.writeUInt32LE(offset-28,12);
file.fill(32,20,offset-8);json.copy(file,20);file.writeUInt32LE(padded(total),offset-8);file.write('BIN',offset-4);
for(const [i,p]of pieces.entries())Buffer.from(p.buffer,p.byteOffset,p.byteLength).copy(file,offset+gltf.bufferViews[i].byteOffset);
console.log('AC',idx.length/3,'->',indices.length/3);fs.writeFileSync('.build/AC-web.b64',file.toString('base64'));

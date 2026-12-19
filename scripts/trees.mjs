// Preserve every tree's materials and vertex positions. Only distant views use shorter index lists.
import fs from 'node:fs';
import {MeshoptSimplifier as mesh} from 'meshoptimizer';
await mesh.ready;
const trees=JSON.parse(fs.readFileSync('assets/lowtree.json'));
for(const model of Object.values(trees)){
 const [v,faces]=model,pos=new Float32Array(v),src=new Uint32Array(faces);
 for(const [ratio,limit] of [[.32,.021],[.095,.064]]){
  const [idx]=mesh.simplify(src,pos,4,Math.max(72,3*Math.round(faces.length*ratio/3)),limit,['Permissive','Prune','RegularizeLight']);
  if(!idx.length||idx.some(i=>i*4>=v.length))throw Error('Invalid tree geometry');
  model.push(Array.from(idx));
 }
}
fs.writeFileSync('.build/trees-web.json',JSON.stringify(trees));

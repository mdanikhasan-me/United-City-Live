import {readFileSync,writeFileSync} from 'node:fs';
import {createCanvas,loadImage} from '@napi-rs/canvas';

// Keep the rider rig, tangents, UVs and all draw ranges identical. The
// smaller pack is served only on the constrained rendering path.
const input=readFileSync('assets/ktm.glb');
const length=input.readUInt32LE(12),base=28+length;
const gltf=JSON.parse(input.subarray(20,20+length));
const images=new Map(gltf.images.map(im=>[im.bufferView,im]));
const blocks=[];
let bytes=0;
for(const [index,view] of gltf.bufferViews.entries()){
 const start=base+(view.byteOffset||0);
 let block=input.subarray(start,start+view.byteLength);
 const spec=images.get(index);
 if(spec){
  const image=await loadImage(block);
  if(image.width>1024||image.height>1024){
   const canvas=createCanvas(image.width/2,image.height/2),g=canvas.getContext('2d');
   g.imageSmoothingQuality='high';g.drawImage(image,0,0,canvas.width,canvas.height);
   block=spec.mimeType==='image/png'?canvas.toBuffer('image/png'):canvas.toBuffer('image/jpeg',90)
  }
 }
 const pad=(4-block.length%4)%4;
 view.byteOffset=bytes;view.byteLength=block.length;
 blocks.push(block,Buffer.alloc(pad));bytes+=block.length+pad
}
gltf.buffers[0].byteLength=bytes;
const json=Buffer.from(JSON.stringify(gltf)),pad=(4-json.length%4)%4;
const header=Buffer.from(input.subarray(0,20)),chunk=Buffer.from(input.subarray(base-8,base));
header.writeUInt32LE(28+json.length+pad+bytes,8);header.writeUInt32LE(json.length+pad,12);
chunk.writeUInt32LE(bytes,0);
writeFileSync('.build/ktm-lite.glb',Buffer.concat([header,json,Buffer.alloc(pad,32),chunk,...blocks]));

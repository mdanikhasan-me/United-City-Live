// Optional asset compiler. Pass the source directory from the Dhaka vehicle
// library (runtime/traffic, runtime/studio and the two verified manifests).
// Normal builds use the committed pack and do not need the studio files.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),assert=require('node:assert/strict');
const {MeshoptSimplifier:simplify,MeshoptEncoder:encoder}=require('meshoptimizer');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const coachPaint=require('./coach-paint.cjs');
const dir=process.argv[2],out=process.argv[3]||'assets';
if(!dir)throw Error('Pass the fleet library source directory');
const read=name=>fs.readFileSync(path.join(dir,name));
const readMeta=level=>Object.fromEntries(JSON.parse(read(level+'-verified.json')).map(s=>[s.id,s]));
const studio=readMeta('studio'),traffic=readMeta('traffic');
const original=JSON.parse(fs.readFileSync('assets/dhaka.json')),catalog={};
const coachNames={lp909:['uiuAC','UIU AC coach'],lp709:['uiuShuttle','UIU shuttle'],coaster:['coaster','UIU Coaster'],bus:['bus','BRTC double-decker']};
const shapes=[],sheet=createCanvas(4096,4096),ctx=sheet.getContext('2d');
ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
let offset=0,paints=0,cycles=0,vans=0,large=0,buses=0;
function get(level,k){
 const b=read('runtime/'+level+'/'+k+'.ucf');
 assert.equal(b.toString('ascii',0,4),'UCF1');
 const [v,t,s,size]=new Uint32Array(b.buffer,b.byteOffset+4,4),raw=z.gunzipSync(b.subarray(20,20+size));
 const at=raw.byteOffset;
 assert.equal(raw.length,v*14+t*6);
 return {v,t,s,image:b.subarray(20+size),pos:new Int16Array(raw.buffer,at,3*v),
  uv:new Uint16Array(raw.buffer,at+6*v,2*v),normal:new Int8Array(raw.buffer,at+10*v,4*v),
  idx:new Uint16Array(raw.buffer,at+14*v,3*t)}
}
function buildBody(k,spec,src,road,coach){
 const raw={p:[],u:[],n:[],idx:[],w:[]};
 const wheels=traffic[k].runtimeRanges.slice(1);
 const body=studio[k].runtimeRanges[0],length=body.vertexCount;
 const pos=Float32Array.from(src.pos.subarray(0,length*3),x=>x/src.s);
 const attr=new Float32Array(length*5);
 for(let i=0;i<length;i++){
  for(let j=0;j<2;j++)attr[i*5+j]=src.uv[2*i+j]/65535;
  for(let j=0;j<3;j++)attr[i*5+2+j]=src.normal[i*4+j]/127
 }
 let faces=Uint32Array.from(src.idx.subarray(0,body.indexCount));
 assert(faces.every(i=>i<length),k);
 if(spec.glass){
  // Start with the high resolution roof, haunches and arches. Spend
  // detail on silhouette and surface normals, not unseen wheel barrels.
  const budget=({g63:2660,hilux:2620,dmax:2620,prius:2370,aqua:2310,noah:2260,voxy:2260,hiace:2210,crv:2270,chr:2300,swift:2170,x5:2280})[k]||2180;
  [faces]=simplify.simplifyWithAttributes(faces,pos,3,attr,5,[.32,.32,.042,.042,.042],null,budget*3,.024,['Permissive']);
 }
 function append(mesh,indices,part){
  const next=new Int32Array(mesh.v).fill(-1);
  for(const i of indices){
   if(next[i]===-1){
    next[i]=raw.p.length/3;
    const a=i*3;
    for(let j=0;j<3;j++)raw.p.push(Math.round(mesh.pos[a+j]*road.s/mesh.s));
    let x=mesh.uv[2*i]*1024/65535,y=mesh.uv[2*i+1]*1024/65535;
    if(coach){
     if(y>660&&y<850&&x<618){x=6+(615-x)/609*1012;y=6+(y-663)/184*350}
     else if(y>660&&y<881&&x>=628&&x<849){x=736+(x-630)*236/216;y=372+(y-663)*236/216}
     else if(x>854&&y>=880){x=768+57*Math.round((x-876)/40);y=652+38*Math.round((y-900)/32)}
     else if(y>=890){x=536;y=628}
     y*=1024/800
    }
    raw.u.push(Math.round(x*65535/1024),Math.round(y*65535/1024));
    for(let j=0;j<4;j++)raw.n.push(mesh.normal[4*i+j]);
   }
   raw.idx.push(next[i])
  }
 }
 append(src,faces);
 for(const [j,r] of wheels.entries()){
  const start=raw.p.length/3;
  append(road,road.idx.subarray(r.indexOffset,r.indexOffset+r.indexCount));
  const {center,radius}=traffic[k].wheels[j];
  raw.w.push([start,raw.p.length/3-start,center[1],center[2],radius])
 }
 // Put neighbouring triangles next to one another in the GPU vertex cache.
 const v=raw.p.length/3,order=new Uint32Array(v);
 const permute=(a,stride,T)=>{
  const b=new T(a.length);
  for(let i=0;i<v;i++)for(let j=0;j<stride;j++)b[order[i]*stride+j]=a[i*stride+j];
  return b
 };
 // A static traffic wheel shares body paint, but its vertex range is
 // retained for geometry validation. Keep reordering local to each part.
 const parts=[0,...raw.w.map(r=>r[0]),v];
 const localIdx=Uint16Array.from(raw.idx);
 let cur=0;
 for(let i=1;i<parts.length;i++){
  const start=parts[i-1],end=parts[i],from=cur;
  while(cur<localIdx.length&&localIdx[cur]<end)cur++;
  const sub=Uint32Array.from(localIdx.subarray(from,cur),j=>j-start);
  const [remap]=encoder.reorderMesh(sub,true,false);
  for(let j=start;j<end;j++)order[j]=start+remap[j-start];
  localIdx.set(sub.map(j=>j+start),from)
 }
 assert.equal(cur,raw.idx.length);
 const p=permute(raw.p,3,Int16Array),uv=permute(raw.u,2,Uint16Array),normal=permute(raw.n,4,Int8Array);
 assert(raw.u.every(k=>k>=0&&k<=65535));assert(v<65535);
 const buf=Buffer.concat([p,uv,normal,localIdx].map(a=>Buffer.from(a.buffer)));
 const t=localIdx.length/3;
 assert(t<3200,k+' '+t);
 const ys=[],zs=[];for(let i=0;i<v;i++){ys.push(p[i*3+1]);zs.push(p[i*3+2])}
 spec.traffic={v,t,s:road.s,w:raw.w,bottom:Math.min(...ys)/road.s,center:(Math.min(...zs)+Math.max(...zs))/(road.s*2)};
 return z.gzipSync(buf,{level:9})
}
async function place(k,spec,img,coat){
 let x,y,n;
 if(spec.glass){x=paints%10*400;y=Math.floor(paints++/10)*400;n=400}
 else if(k.startsWith('m')){x=cycles%24*168;y=2400+Math.floor(cycles++/24)*168;n=168}
 else if(k==='cng'||k==='pedal'){x=3072+large++*384;y=2904;n=384}
 else{x=vans++*256;y=2904;n=256}
 const source=await loadImage(img);
 const w=n-8;
 ctx.drawImage(source,x+4,y+4,w,w);
 // Extend edge texels into the gutter, including each corner.
 for(const i of [-1,0,1])for(const j of [-1,0,1])if(i||j)
  ctx.drawImage(source,i>0?source.width-1:0,j>0?source.height-1:0,i?1:source.width,j?1:source.height,
   x+(i<0?0:i>0?n-4:4),y+(j<0?0:j>0?n-4:4),i?4:w,j?4:w);
 return [x+4,y+4,w]
}
(async()=>{
 await Promise.all([encoder.ready,simplify.ready]);
 for(const key of Object.keys(original)){
  const k=key==='uiuAC'?'lp909':key==='uiuShuttle'?'lp709':key;
  const spec=original[key],coach=coachNames[k],id=coach?coach[0]:k;
  const road=get('traffic',k),src=k.startsWith('m')||k==='pedal'||k==='cng'?null:get('studio',k);
  let data;
  if(src)data=buildBody(k,spec,src,road,coach);
  else {
   const b=read('runtime/traffic/'+k+'.ucf');
   data=b.subarray(20,20+b.readUInt32LE(16))
  }
  if(coach){
   spec.name=coach[1];spec.service=id==='bus'?'BRTC':'UIU';
   const livery=coachPaint(id,await loadImage(src.image));
   ctx.drawImage(livery,buses*1024+4,3292,1016,792);
   spec.map=[buses++*1024+4,3292,1016,792];delete spec.alt
  }else{
   spec.map=await place(k,spec,(src||road).image,0);
   if(spec.alt)spec.alt=await place(k,spec,read('runtime/'+(src?'studio':'traffic')+'/'+k+'-alt.webp'),1)
  }
  spec.traffic.shape=[offset,data.length];offset+=data.length;
  shapes.push(data);catalog[id]=spec
 }
 assert.deepEqual([paints,cycles,vans,large,buses],[60,72,12,2,4]);
 const image=await sheet.encode('webp',89);
 console.log('Geometry',offset,'atlas',image.length,'triangles',Object.values(catalog).reduce((s,v)=>s+v.traffic.t,0));
 fs.writeFileSync(path.join(out,'dhaka.bin'),Buffer.concat([...shapes,image]));
 fs.writeFileSync(path.join(out,'dhaka.json'),JSON.stringify(catalog))
})().catch(e=>{console.error(e);process.exitCode=1})

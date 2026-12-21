// Generate three complete, tile-free density fields, including sunlight
// extinction inside each one. Baking this once keeps the sun trace off the
// phone GPU. Only occupied voxels and their soft fringe go into the build.
import fs from 'node:fs';
const X=160,Y=80,Z=64,plane=X*Y;
let seed=8249;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const field=Float32Array.from({length:64**3},()=>rand()*2-1);
const mix=(a,b,t)=>a+(b-a)*t, ease=x=>x*x*(3-2*x);
function noise(x,y,z){
 const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z);
 const u=ease(x-a),v=ease(y-b),w=ease(z-c);
 const i=a&63,j=(a+1)&63;
 const lo=(b&63)<<6,hi=((b+1)&63)<<6;
 const d=(c&63)<<12,e=((c+1)&63)<<12;
 return mix(mix(mix(field[d+lo+i],field[d+lo+j],u),mix(field[d+hi+i],field[d+hi+j],u),v),
            mix(mix(field[e+lo+i],field[e+lo+j],u),mix(field[e+hi+i],field[e+hi+j],u),v),w)
}
const clamp=x=>Math.min(1,Math.max(0,x));
const output=[];
for(let bank=0;bank<3;bank++){
 const envelope=new Float32Array(plane*Z).fill(-30);
 const density=new Float32Array(plane*Z);
 // Blend the intersections before eroding the edges. This keeps the
 // underside continuous even where a sunlit turret rises through it.
 function body(cx,cy,cz,rx,ry,rz){
  const r=Math.min(rx,ry,rz),k=r*.49;
  const xa=Math.max(0,Math.floor(cx-rx-9)),xb=Math.min(X,cx+rx+9);
  for(let z=Math.max(0,Math.floor(cz-rz-9));z<Math.min(Z,cz+rz+9);z++)
   for(let y=Math.max(0,Math.floor(cy-ry-9));y<Math.min(Y,cy+ry+9);y++){
    const d=((z-cz)/rz)**2+((y-cy)/ry)**2;
    for(let x=xa,i=z*plane+y*X+xa;x<xb;x++,i++){
     const a=envelope[i],b=(1-Math.sqrt(d+((x-cx)/rx)**2))*r;
     const t=Math.max(0,k-Math.abs(a-b));
     envelope[i]=Math.max(a,b)+.25*t*t/k
    }
   }
 }
 // Cumulus congestus, a paired fair-weather cloud, and a small broken
 // group. Start with updrafts instead of extruding one continuous base.
 const plumes=[
  [[49,20,31,19,14],[65,27,32,25,21],[76,38,32,22,26],[94,26,34,21,18],
   [111,23,29,15,11],[127,16,27,9,6],[27,16,37,8,6],[96,18,49,14,9]],
  [[37,22,35,17,11],[53,28,28,19,18],[70,21,27,17,12],[63,21,43,14,10],
   [99,22,36,15,9],[110,26,32,14,13],[122,22,29,11,8],[136,16,29,6,4]],
  [[37,24,32,16,9],[51,26,32,13,13],[66,22,34,10,6],[29,15,31,6,4],
   [87,15,27,8,4],[105,21,43,12,7],[113,29,35,14,12],[126,28,28,13,8],[140,22,31,5,4]]
 ][bank];
 for(const [x,y,z,r,h] of plumes){
  body(x,y,z,r,h,r*.84);
  for(let j=0;j<19;j++){
   const a=rand()*Math.PI*2,b=rand()*2.2-.69;
   const f=rand()*.24+.79;
   const s=r*(.14+.38*rand()**2);
   const px=x+Math.cos(a)*Math.cos(b)*r*f,py=y+Math.sin(b)*h*f,pz=z+Math.sin(a)*Math.cos(b)*r*f*.85;
   body(px,py,pz,s,s*(.8+.41*rand()),s);
   for(let k=0;k<3;k++){
    const q=.17+rand()*.37;
    body(px+s*(rand()-.5)*2.4,py+s*(rand()-.48)*2.24,pz+s*(rand()-.5)*2.3,s*q,s*q,s*q)
   }
  }
 }
 // A few loose pieces detach below the condensation level.
 for(let j=0;j<24;j++){
  const x=10+rand()*140,y=7+rand()*10,z=18+rand()*28,r=1.6+rand()*3.2;
  body(x,y,z,r*1.47,r*.74,r)
 }
 for(let z=1;z<Z-1;z++)for(let y=1;y<Y-1;y++)for(let x=1;x<X-1;x++){
  const i=x+y*X+z*plane;
  if(envelope[i]<-10)continue;
  const a=bank*13+x*.076,b=y*.077,c=z*.077;
  const dx=noise(a,b,c),dy=noise(c,b+7,a),dz=noise(b+4,a,c);
  const u=x+dx*2.6,v=y+dy*2.5,w=z+dz*2.6;
  const billow=noise(u*.128,v*.134,w*.125);
  const fold=noise(u*.284,v*.28,w*.295);
  const curl=noise(x*.572,z*.624,y*.563);
  const detail=1.87*billow+1.16*fold+.82*curl;
  const edge=envelope[i]+1.64*dx+1.53*dy+detail-.81;
  const floor=y-9+dy*3.34+.67*detail;
  const border=Math.min(x,X-1-x,z,Z-1-z,Y-1-y);
  density[i]=clamp(.49+.25*Math.min(edge,floor,border-2))
 }
 const packed=new Uint8Array(plane*Z);
 for(let z=1;z<Z-1;z++)for(let y=1;y<Y-1;y++)for(let x=1;x<X-1;x++){
  const i=x+y*X+z*plane,f=Math.round(density[i]*15);
  if(!f)continue;
  let shadow=0,ambient=0,scatter=0;
  for(let s=1;s<=33;s++){
   const a=x-Math.round(.94*s),b=y+s,c=z+Math.round(.46*s);
   if(b>=Y)break;
   if(a>=0&&c<Z)shadow+=density[a+b*X+c*plane];
   ambient+=density[i+s*X];
   const e=z-Math.round(s*.63);
   if(e>=0&&a>=0)scatter+=density[a+b*X+e*plane]
  }
  // Skylight wraps around the sides of the volume. Include a low-angle
  // path to distinguish overlapping pockets when looking straight up.
  let wrap=0;
  for(let s=1;s<21;s++){
   const u=x-s,v=y+Math.round(.18*s),w=z+Math.round(.54*s);
   if(u<0||v>=Y||w>=Z)break;
   wrap+=density[u+v*X+w*plane]
  }
  const light=.44*Math.exp(-shadow*.128)+.13*Math.exp(-scatter*.079)+
              .22*Math.exp(-ambient*.05)+.21*Math.exp(-wrap*.126);
  packed[i]=(f<<4)|Math.round(15*clamp(light))
 }
 for(let i=0;i<packed.length;){
  if(packed[i]){output.push(packed[i++]);continue}
  let j=i+1;
  while(j<packed.length&&!packed[j]&&j-i<65535)j++;
  output.push(0,(j-i)&255,(j-i)>>8);i=j
 }
}
fs.writeFileSync('.build/clouds.bin',Buffer.from(output));

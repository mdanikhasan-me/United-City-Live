// Bake a single indexed silhouette per species. Each crown and its supporting
// wood travel together in one instance, even at the far end of the avenue.
import fs from 'node:fs';

function tree(seed,spread,base,reach,limbs){
 const v=[],faces=[];
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const point=(x,y,z,tone)=>v.push(Math.round(x*1e4),Math.round(y*1e4),Math.round(z*1e4),tone)/4-1;
 function join(a,b,n){
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   faces.push(a+i,a+j,b+i,b+i,a+j,b+j)
  }
 }
 function ring(x,y,z,r,n,twist,tone,depth=1,rough=0){
  const start=v.length/4;
  for(let i=0;i<n;i++){
   const a=twist+2*Math.PI*i/n,w=r*(1+(rand()-.5)*rough);
   point(x+w*Math.sin(a),y+(rand()-.5)*r*rough*.62,z+depth*w*Math.cos(a),tone)
  }
  return start
 }
 // Each lobe has a closed, shaded interior and a crown of outward
 // growing sprays. The sprays have their own positions, tilts and wind.
 const fans=[];
 function leaves(x,y,z,r,h,phase,top=false){
  const low=point(x,y-.61*h,z,1),high=point(x+.12*r,y+.62*h,z-.09*r,4);
  const n=3;
  const a=ring(x,y,z,r*.77,n,phase,2,.98,.23);
  // Keep the original branch locations and seed for the outer leaves.
  rand();rand();
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   faces.push(low,a+j,a+i,high,a+i,a+j)
  }
  // Two offset courses plus tilted sprays covering the top and underside.
  const count=top?15:12,layer=[];
  for(let i=0;i<count;i++){
   const u=(i+.55)/count*2-1,angle=phase+i*2.4;
   const circle=Math.sqrt(1-u*u),dx=Math.cos(angle)*circle,dz=Math.sin(angle)*circle;
   const extent=.66+rand()*.14;
   const center=[x+dx*r*extent,y+u*h*extent,z+dz*r*extent];
   const size=(r*.56+h*.44)*(1.15+rand()*.295);
   // Rank sprays by their outward direction. Only prune ones buried
   // inside the crown. This is done once and never depends on the camera.
   const exposure=top?u:dx*x+dz*z+.06*u;
   layer.push({exposure,tip:[...center,dx,u,dz,size*1.035,angle+rand()*.86,rand()-.5].map(q=>+q.toFixed(4))})
  }
  layer.sort((a,b)=>b.exposure-a.exposure);
  for(const sprig of layer.slice(0,count-3)){
   fans.push(sprig.tip)
  }
 }
 const bend=(rand()-.5)*.055,fork=base*.746,shaft=.018+spread*.0135;
 const root=ring(0,-.055,0,shaft*1.26,3,0,0);
 const mid=ring(bend,fork,0,shaft*.88,3,.13,0);
 join(root,mid,3);
 // The hidden ends of the branches taper to points inside the canopy.
 function spur(x,y,z,u,v,w,r,a){
  const s=ring(x,y,z,r,3,a,0),tip=point(u,v,w,0);
  for(let j=0;j<3;j++)faces.push(s+j,s+(j+1)%3,tip)
 }
 spur(bend,fork,0,-bend,.88,0,shaft*.92,.13);
 for(let i=0;i<limbs;i++){
  const a=2*Math.PI*(i+.26*rand())/limbs,r=spread*(.41+.18*rand());
  const x=r*Math.sin(a),z=r*Math.cos(a);
  const h=reach*(.84+.26*rand()),y=base+h+(i/limbs)*.128;
  const start=fork+.034*i;
  spur(bend*(1-2*(start-fork)/(.88-fork)),start,0,1.2*x,y+.05,1.2*z,.021,a);
  leaves(x,y,z,spread*(.60+.13*rand()),h,a);
 }
 const crownHeight=(1-base)*.46;
 leaves(-bend,1-crownHeight,0,spread*.76,crownHeight,rand()*Math.PI,true);
 return [v,faces,fans]
}
// Spread, lowest foliage, lobe height and number of outward forks.
const species=[
 [71,.35,.37,.186,3],[142,.28,.33,.216,3],[14,.41,.49,.166,3],
 [85,.35,.51,.143,3],[36,.29,.43,.176,3],[207,.22,.29,.213,3],
 [259,.38,.35,.196,3],[57,.44,.54,.129,3],
 [83,.355,.46,.167,4],[727,.276,.42,.189,3],[177,.407,.49,.151,4]
];
const trees=Object.fromEntries(species.map((spec,id)=>[id,tree(...spec)]));
fs.writeFileSync('.build/trees-web.json',JSON.stringify(trees));

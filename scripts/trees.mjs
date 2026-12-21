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
 // The staggered rings give rounded, irregular clumps with very few points.
 function leaves(x,y,z,r,h,n,phase){
  const low=point(x-.089*r,y-.836*h,z+.087*r,1),high=point(x+.19*r,y+h,z-.123*r,4);
  const a=ring(x,y-.423*h,z,r*.966,n,phase,2,.917,.392);
  const b=ring(x+.09*r,y+.571*h,z,r*.867,n,phase+Math.PI/n,3,.915,.428);
  join(a,b,n);
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   faces.push(low,a+j,a+i,high,b+i,b+j)
  }
 }
 const bend=(rand()-.5)*.041,fork=base*.775,shaft=.017+spread*.0135;
 const root=ring(0,-.065,0,shaft*1.25,4,0,0);
 const mid=ring(bend,fork,0,shaft*.74,4,.19,0);
 join(root,mid,4);
 join(mid,ring(-bend,.79,0,.01,4,.27,0),4);
 for(let i=0;i<limbs;i++){
  const angle=2*Math.PI*(i+.34*rand())/limbs,r=spread*(.43+.18*rand());
  const x=r*Math.sin(angle),z=r*Math.cos(angle);
  const h=reach*(.82+.24*rand()),y=base+h+(i/limbs)*.135;
  const start=fork+.045*i;
  const a=ring(bend*(1-2*(start-fork)/(.79-fork)),start,0,.016,3,angle,0);
  join(a,ring(x,y,z,.007,3,angle,0),3);
  leaves(x,y,z,spread*(.54+.13*rand()),h,4,angle)
 }
 const crownHeight=(1-base)*.43;
 leaves(-bend,1-crownHeight,0,spread*.74,crownHeight,limbs===4?4:5,rand()*Math.PI);
 return [v,faces]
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

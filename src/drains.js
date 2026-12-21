// Use only exposed edges of the sidewalk triangles for the fascia and collision strip.
// Adjacent triangles cancel, so there is no barrier across a junction or a dirt entrance.
function curbEdges(tris){
 const boundary=new Map();
 for(const t of tris)for(let j=0;j<6;j+=2){
  const k=(j+2)%6,x=t[j],y=t[j+1],u=t[k],v=t[k+1];
  const key=(x<u||x===u&&y<v?[x,y,u,v]:[u,v,x,y]).join(',');
  if(!boundary.delete(key))boundary.set(key,[x,y,u,v])
 }
 return [...boundary.values()]
}
// Terminate the approach kerbs at the abutments. Clip crossing triangles
// instead of deleting a whole sidewalk segment that reaches beyond the deck.
function endSidewalks(tris,deck){
 const {x,y,c,s,half}=deck,cut=half+bridgeSection.taper;
 const result=[];
 for(const tri of tris){
  const p=[];
  for(let i=0;i<6;i+=2){
   const u=tri[i],v=tri[i+1];
   p.push([u,v,(u-x)*c+(v-y)*s,(v-y)*c-(u-x)*s])
  }
  if(p.every(v=>v[2]<=-cut)||p.every(v=>v[2]>=cut)||p.every(v=>v[3]>9)||p.every(v=>v[3]<4)){
   result.push(tri);continue
  }
  for(const side of [-1,1]){
   const out=[];
   for(let i=0;i<3;i++){
    const a=p[i],b=p[(i+1)%3];
    if(a[2]*side>=cut)out.push(a.slice(0,2));
    if((a[2]*side-cut)*(b[2]*side-cut)<0){
     const t=(side*cut-a[2])/(b[2]-a[2]);
     out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])].map(v=>+v.toFixed(6)))
    }
   }
   for(let i=2;i<out.length;i++)result.push([...out[0],...out[i-1],...out[i]])
  }
 }
 return result
}
const approachWalks=madaniDecks.reduce(endSidewalks,mapData.raisedWalk);
for(const d of madaniDecks)for(const side of [-1,1]){
 const u=side*(d.half+bridgeSection.taper);
 let edge=Infinity;
 for(const t of approachWalks)for(let j=0;j<6;j+=2){
  const x=t[j]-d.x,y=t[j+1]-d.y,n=y*d.c-x*d.s;
  if(Math.abs(x*d.c+y*d.s-u)<.001&&n>4&&n<9)edge=Math.min(n,edge)
 }
 if(!Number.isFinite(edge))edge=6.68;
 let a=deckPoint(d,side*d.half,bridgeSection.outer-.18),b=deckPoint(d,side*d.half,bridgeSection.outer+.82);
 // Give the rear wheels space to clear the end posts before tapering.
 for(const [t,n] of [[side*(d.half+6.5),bridgeSection.outer-.18],[u,edge]]){
  const p=deckPoint(d,t,n),q=deckPoint(d,t,n+1);
  approachWalks.push([...a,...b,...p],[...b,...q,...p]);
  a=p;b=q
 }
}
const walkway=curbEdges(approachWalks);
function drains(){
 const stone=tex(512,128,(g,w,h)=>{
  const grey=['#c2bdb2','#bbb8af','#c3c0b9','#b9b7af'];
  for(let j=0;j<4;j++){
   g.fillStyle=grey[j];g.fillRect(j*128,0,128,h);
   g.fillStyle='#756f67';g.fillRect(j*128,0,2.4,h);
   g.fillStyle='#e9e5dc';g.fillRect(j*128+2.4,0,1.8,h)
  }
  // Fine aggregate without consuming the scene's seeded random stream.
  for(let i=0;i<4800;i++){
   g.fillStyle=i%2?'#14151912':'#fffffa27';
   g.fillRect((Math.sin(i*19.17)*3e4&511),(Math.cos(i*4.17)*2e5&127),1.6,1.6)
  }
 },true);
 stone.wrapS=stone.wrapT=THREE.RepeatWrapping;stone.anisotropy=4;
 const mat=SM({color:0xaaa9a4,map:stone,roughness:.91,side:THREE.DoubleSide});mat.name='Concrete drain covers';
 const pos=[],uv=[],index=[];
 gradedFaces(approachWalks,t=>{
  const start=pos.length/3;
  let dx=0,dy=0;
  for(let j=0;j<6;j+=2){
   const k=(j+2)%6,x=t[j]-t[k],y=t[j+1]-t[k+1];
   if(x*x+y*y>dx*dx+dy*dy){dx=x;dy=y}
  }
  const east=Math.abs(dx)>Math.abs(dy);
  for(let j=0;j<6;j+=2){
   pos.push(-t[j],.445+roadHeight(t[j],t[j+1]),t[j+1]);uv.push((east?t[j]:t[j+1])/5.2,(east?t[j+1]:t[j])/1.3)
  }
  const ccw=(t[2]-t[0])*(t[5]-t[1])>(t[3]-t[1])*(t[4]-t[0]);
  index.push(start,start+(ccw?1:2),start+(ccw?2:1))
 });
 for(const [x0,y0,x1,y1]of walkway){
  const steps=Math.ceil(Math.hypot(x1-x0,y1-y0)/2);
  for(let i=0;i<steps;i++){
  const x=x0+(x1-x0)*i/steps,y=y0+(y1-y0)*i/steps,u=x0+(x1-x0)*(i+1)/steps,v=y0+(y1-y0)*(i+1)/steps;
  const start=pos.length/3,east=Math.abs(u-x)>Math.abs(v-y);
  for(const [a,b]of [[x,y],[u,v]])for(const z of [-.1,.445]){
   pos.push(-a,z+roadHeight(a,b),b);uv.push((east?a:b)/5.2,z)
  }
  index.push(start,start+1,start+2,start+2,start+1,start+3)
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(index);g.computeVertexNormals();
 const mesh=new THREE.Mesh(g,mat);mesh.name='Raised sidewalk';mesh.receiveShadow=true;world.add(mesh)
}
drains();

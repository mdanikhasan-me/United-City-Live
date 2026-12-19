// The user-supplied Blender rickshaw is shared across all placements.
// Full detail for nearby vehicles, simplified silhouettes beyond 70 metres.
{
 const parts=[],canopies=[0xd32e28,0x13736c,0x264887,0xbf263e,0x236134,0xe7561d].map((c,i)=>paint('Hood '+i,c,.6));
 for(let [key,part] of Object.entries(coachParts)){
  const m=paint('Cycle '+key,parseInt(part.hex,16),key==='steel base'?.29:.59,key==='steel base'||key==='wheel spork'?.55:.06);
  const g=new THREE.BufferGeometry(),coords=new Float32Array(part.v);
  for(let i=0;i<coords.length;i+=3)coords[i]*=-1;
  g.setAttribute('position',new THREE.BufferAttribute(coords,3));g.setIndex(part.i);g.computeVertexNormals();parts.push({key,m,g})
 }
 let simplified=[];
 for(let [i,p] of mapData.rickshaws.entries()){
  const [x,y,a]=p,b=site('Rickshaw',x,y,a),hood=canopies[i%6];
  for(let v of parts)b(v.key==='Material.006'?hood:v.m,0,0,.11,1,1,1,0,v.g);
  for(let s of [-1,1]){
   b(saffron,s*.385,-.62,1.22,.041,.58,.053);
   b(roofRed,s*.4,-.63,1.11,.04,.48,.068)
  }
  b(teal,0,-.959,.612,.712,.028,.221);
  for(let j=0;j<6;j++){
   const p=j*Math.PI/3;b(j%2===0?saffron:chalk,Math.cos(p)*.114,-.985,.614+Math.sin(p)*.075,.092,.018,.071,0,round)
  }
  b(salmon,0,-1,.618,.094,.028,.083,0,round);
  if(i>=mapData.parkedRickshaws.length){
   const shirt=[teal,chalk,truckBlue,saffron,cityRed][i%5];
   b(shirt,0,.27,1.386,.405,.295,.61,0,blob,0,15);
   b(wood,0,.393,1.773,.194,.226,.27,0,round);
   b(oil,0,.369,1.863,.212,.24,.126,0,blob);
   for(let k of [-1,1]){
    b(shirt,.204*k,.395,1.416,.13,.145,.326,0,blob,0,-27);
    b(wood,.208*k,.582,1.297,.086,.359,.089,0,blob,0,14);
    b(edge,.128*k,.373,1.008,.148,.48,.156,0,blob,0,18+k*19);
    b(edge,.128*k,.522,.717-k*.069,.107,.146,.511,0,blob,0,12);
    b(oil,.128*k,.569,.467-k*.069,.11,.23,.079,0,blob)
   }
  }
 }
 finish()
}

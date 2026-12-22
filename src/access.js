// A compacted-earth access, no asphalt shoulder or painted road edges.
{
 const earth=paint('Earth track',0xc4a278),rut=paint('Tyre tracks',0xa5825f),shoulder=paint('Worn edge',0x93825a);
 surface('Access earth',mapData.earth,earth,.064);
 surface('Access wheelways',mapData.ruts,rut,.083);
 surface('Access edge',mapData.rim,shoulder,.046);
 const b=site('Access detail');
 for(let [x,y,h] of mapData.blades)for(let j=0;j<4;j++)b(leaves[(j+3)%6],x+(j%2)*.09,y+j*.046,.036+h*.47,.052,.051,h*rr(.72,1.47),j*62,cone,rr(-31,31));
 for(let [x,y,l] of mapData.grit)b(rand()>.38?joint:cement,x,y,.092,l,l*.77,l*.37,x*59,blob);
 finish()
}

// Metres east and north. The grass clearings fit between the bank walk and
// the winding interior trail. Keep the original meeting spot as the anchor.
const groveSpots=[
 ['friends',...mapData.canalGroup,2.08,2.08],
 ['music',133.74,-296.2,2.05,3.81],
 ['pair',133.11,-254.88,2.93,1.68],
 ['pairSmoke',125.38,-246.84,1.45,1.54],
 ['tea',133.29,-271.87,1.94,1.97],
 ['photos',133.29,-282.06,1.73,1.72],
 ['chat',134.69,-304.15,1.93,2.08]
];
function groveClearing(x,n){
 return x>121&&x<138&&n> -310&&n< -243&&groveSpots.some(([,u,v,w,d])=>((x-u)/w)**2+((n-v)/d)**2<1)
}

let bankReeds;
// Jhao Bon. Clumps share three meshes, with darker roots and seed heads
// only on some stands. Heights and positions are packed in decimetres.
{
 surface('Jhao Bon trails',mapData.parkPath,paint('Worn park path',0x998560),.041);
 const brush=site('Wild grass');
 const saved=seed;seed=417;
 const grass=SM({side:THREE.DoubleSide,vertexColors:true,roughness:1});
 grass.name='Canal reeds';
 grass.onBeforeCompile=shader=>{
  receiveHeadlights(shader);
  shader.uniforms.breeze=skyU.clock;
  shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   vec3 rootPos=instanceMatrix[3].xyz;
   float gust=sin(dot(rootPos.xz,vec2(.47,.26))+breeze*1.32);
   float bend=max(position.y,0.);
   transformed.xz+=vec2(.047,.024)*gust*bend*bend;
   #include <project_vertex>`)
 };
 function tuft(kind){
  const pos=[],rgb=[],indices=[],g=new THREE.BufferGeometry();
  const stem=[0x647b30,0x889341,0x536d34][kind];
  function blade(x,z,r,reach,h,w,bottom,top){
   const c=Math.cos(r),s=Math.sin(r),k=pos.length/3;
   const tint=new THREE.Color(bottom),tip=new THREE.Color(top);
   for(const [y,t,f] of [[0,0,.65],[.62,.36,1],[.84,.7,.54]]){
    const col=tint.clone().lerp(tip,y);
    for(const sign of [-1,1]){
     pos.push(x+c*t*reach-s*sign*f*w,h*y,z+s*t*reach+c*sign*w*f);
     rgb.push(col.r,col.g,col.b)
    }
   }
   pos.push(x+c*reach,h,z+s*reach);rgb.push(tip.r,tip.g,tip.b);
   for(const i of [0,1,2,2,1,3,2,3,4,4,3,5,4,5,6])indices.push(k+i)
  }
  for(let j=0;j<26;j++){
   const r=j*2.4,m=.58*Math.sqrt(rand()),x=m*Math.cos(r),z=m*Math.sin(r);
   blade(x,z,r+rr(-1,1),rr(.1,.51),rr(.43,1.08),rr(.029,.071),0x23371c,j%4?stem:0x98a24d)
  }
  if(kind)for(let j=0;j<4;j++){
   const r=j*1.91,x=.27*Math.sin(r),z=.31*Math.cos(r),h=rr(.93,1.37);
   blade(x,z,r,.16,h,.015,stem,stem);
   const warm=kind===1?0xd5c8a1:0x80512c;
   const u=x+.13*Math.cos(r),v=z+.13*Math.sin(r);
   for(let k=0;k<2;k++){
    const start=pos.length/3;
    blade(u,v,r+k*1.57,.04,kind===1?.31:.19,kind===1?.045:.028,warm,kind===1?0xf0e6c6:warm);
    for(let i=start;i<pos.length/3;i++)pos[i*3+1]+=h*.88
   }
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  g.setIndex(indices);g.computeVertexNormals();
  // Keep the same roots, tips, seed heads and colours, with fewer bends in distant blades.
  g.userData.lods=[1,2].map(stride=>{
   const m=new THREE.BufferGeometry(),idx=[];m.attributes=g.attributes;
   for(let i=0;i<pos.length/3;i+=7)if(stride===1||i%14===0||i>=182)idx.push(i,i+1,i+6);
   m.setIndex(idx);return m
  });
  return g
 }
 const clumps=[0,1,2].map(tuft);
 for(const [u,v,t,k] of mapData.brush){
  const x=u/10,y=v/10,h=t/10,a=rand()*360;
  if(groveClearing(x,y)){
   // Consume the normal random draws so the nearby clumps stay in place.
   rand();if(k!==3)rand();continue
  }
  if(k===3)brush(leaves[1+Math.floor(rand()*4)],x,y,.33*h-.1,1.97,1.53,h*.96,a,bush);
  else brush(grass,x,y,-.108,rr(.85,1.36),rr(.85,1.36),h,a,clumps[k])
 }
 bankReeds={grass,clumps};
 seed=saved;finish()
}

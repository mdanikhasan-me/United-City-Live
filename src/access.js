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

// Jhao Bon. Clumps share three meshes, with darker roots and seed heads
// only on some stands. Heights and positions are packed in decimetres.
{
 surface('Jhao Bon trails',mapData.parkPath,paint('Worn park path',0x998560),.041);
 const brush=site('Wild grass');
 const saved=seed;seed=417;
 const grass=SM({side:THREE.DoubleSide,vertexColors:true,roughness:1});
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
  if(k===3)brush(leaves[1+Math.floor(rand()*4)],x,y,.33*h-.1,1.97,1.53,h*.96,a,bush);
  else brush(grass,x,y,-.108,rr(.85,1.36),rr(.85,1.36),h,a,clumps[k])
 }
 seed=saved;finish()
}

// Seven adults in a loose circle off the footpath.
{
 const [cx,cy]=mapData.canalGroup;
 const clothes=[teal,chalk,indigo,cityRed,ochre,edge,truckBlue];
 const tones=[0x8c5337,0xaa6f4d,0x75452e,0xb57853].map(c=>paint('Skin',c));
 const jeans=paint('Denim',0x253956),hair=paint('Hair',0x231d1b);
 const haze=SM({color:0xeeeeee,emissive:0xbfc7cd,emissiveIntensity:.45,transparent:true,opacity:.32,depthWrite:false,roughness:1});
 const tee=new THREE.CylinderGeometry(.51,.445,1,10),leg=new THREE.CylinderGeometry(.5,.43,1,8);
 const wisps=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  new THREE.Vector3(),new THREE.Vector3(.02,.13,.03),new THREE.Vector3(-.032,.29,.07),
  new THREE.Vector3(.031,.4,.16),new THREE.Vector3(.024,.6,.24)
 ]),12,.011,4,false);
 for(const [i,shirt] of clothes.entries()){
  const theta=[-8,45,86,144,190,239,297][i]*rad,r=[1.19,1.37,1.11,1.18,1.31,1.04,1.25][i];
  const x=cx+Math.cos(theta)*r,y=cy+Math.sin(theta)*r;
  const angle=90+theta/rad+(i%3-1)*13;
  const b=site('Bank group',x,y,angle,-.09),skin=tones[i%4],pants=i%2?edge:jeans;
  const h=[1.01,.96,1.035,.985,1.04,.95,1][i],smoking=i===0||i===3||i===5;
  const body=(m,e,n,z,w,d,l,g=cyl6,tilt=0,pitch=0)=>b(m,e,n,z*h,w,d,l*h,0,g,tilt,pitch);
  body(pants,0,0,.866,.342,.242,.212);
  body(shirt,0,0,1.184,.426,.263,.54,tee);
  body(shirt,0,0,1.431,.442,.24,.133,round);
  body(skin,0,0,1.495,.126,.114,.149);
  body(skin,0,.009,1.642,.204,.233,.273,round);
  body(skin,0,.12,1.632,.044,.038,.056,blob);
  body(hair,0,-.014,1.739,.231,.248,.146,round);
  body(hair,0,-.056,1.685,.218,.164,.152,round);
  for(const side of [-1,1]){
   body(skin,.101*side,.005,1.637,.038,.036,.064,round);
   body(hair,.041*side,.112,1.664,.019,.014,.012,round)
  }
  for(const k of [-1,1]){
   const step=(i%3-1)*.071*k;
   body(pants,k*.105,step*.46,.656,.165,.18,.487,leg,-k*4,-step*52);
   body(pants,k*.122,step,.269,.134,.15,.407,leg);
   body(i%3===1?chalk:hair,k*.122,step+.053,.055,.149,.267,.114,round);
   const up=smoking&&k===1;
   body(shirt,k*.196,.014,1.401,.163,.168,.167,round);
   body(shirt,k*.217,.036,1.323,.154,.161,.209,cyl6,k*13,-15);
   body(skin,k*.239,.073,1.173,.112,.112,.178,cyl6,0,-18);
   body(skin,k*.241,.093,1.102,.107,.102,.107,round);
   if(up){
    body(skin,.155,.142,1.322,.091,.098,.484,cyl6,-21,12);
    body(skin,.066,.178,1.546,.091,.118,.126,round);
    body(chalk,.044,.178,1.598,.016,.016,.15,cyl6,0,88);
    body(salmon,.044,.253,1.598,.018,.018,.016);
    site('Smoke',x,y,angle,-.09)(haze,.044,.26,1.6*h,1,1,1,0,wisps)
   }else{
    const gesture=(i+k)%3===0;
    body(skin,k*.242,gesture?.238:.124,gesture?1.107:.97,.096,.099,.301,cyl6,0,gesture?-86:-16);
    body(skin,k*.235,gesture?.393:.172,gesture?1.119:.79,.091,.104,.143,round);
   }
  }
 }
 finish()
}

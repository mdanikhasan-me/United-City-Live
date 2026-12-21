// Use one moving pair of dipped beams for the player. Project onto the existing
// surfaces, so lane paint, curbs and cars pick up light without extra scene passes.
const lampGrade={value:new THREE.Vector2()};
const lampPose={value:new THREE.Vector4()},lampPower={value:new THREE.Vector2()};
function receiveHeadlights(shader){
 shader.uniforms.streetPower=streetPower;
 shader.uniforms.pavementLight=pavementLight;
 shader.uniforms.lampGrade=lampGrade;shader.uniforms.lampPose=lampPose;shader.uniforms.lampPower=lampPower;
 shader.fragmentShader='uniform float streetPower; uniform sampler2D pavementLight; uniform vec2 lampGrade; uniform vec4 lampPose; uniform vec2 lampPower;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
 if(streetPower>.001){
  vec3 world=cameraPosition-vViewPosition*mat3(viewMatrix);
  if(world.y<10.){
   vec2 st=(world.xz*.5+vec2(512.,385.))/vec2(1024.,2048.);
   float spill=texture2D(pavementLight,st).r;
   float upward=(normal*mat3(viewMatrix)).y;
   float response=(.19+.81*max(0.,upward))*(1.-smoothstep(2.8,9.7,world.y));
   gl_FragColor.rgb+=vec3(.99,.857,.655)*streetPower*response*spill*(diffuseColor.rgb*.61+.048);
  }
 }
 if(lampPower.x>0.0){
  vec3 pos=cameraPosition-vViewPosition*mat3(viewMatrix);
  vec2 delta=pos.xz-lampPose.xy;
  float reach=dot(delta,lampPose.zw)-1.87;
  pos.y-=lampGrade.x+lampGrade.y*(reach+1.87);
  float side=abs(dot(delta,vec2(lampPose.w,-lampPose.z)));
  if(reach>0.0 && reach<58. && pos.y<2.8){
   float width=.49+.189*reach;
   vec2 spread=(side+vec2(-.67,.67))/width;
   vec2 beam=exp2(-1.7*spread*spread);
   float cutoff=1.-smoothstep(.73+reach*.011,1.22+reach*.038,pos.y);
   float range=smoothstep(0.,1.8,reach)*(1.-smoothstep(10.,58.,reach));
   float fan=1.-smoothstep(.45*width,2.05*width+.8,side);
   float power=(.29*fan+.37*(beam.x+beam.y))*range*cutoff;
   gl_FragColor.rgb+=lampPower.x*power*vec3(1.,.936,.831)*(.047+.83*diffuseColor.rgb);
  }else if(reach< -3.7 && reach> -8. && pos.y<.5){
   vec2 d=vec2((side-.6)*1.7,(reach+4.32)*.65);
   gl_FragColor.rgb+=vec3(1.,.028,.008)*exp2(-dot(d,d))*(.074+.25*lampPower.y)*lampPower.x*smoothstep(3.7,4.35,-reach);
  }
 }
 #include <tonemapping_fragment>`)
}
for(const {o} of allDraws){
 const m=o.material;
 if(m!==foliage&&m!==hedgeFinish&&m.name!=='Canal reeds'&&m.isMeshStandardMaterial&&(!m.transparent&&(!m.map||m===pavers||m===practiceRoad||m===dust||m.map===asphalt.map||m.map===gritTex||
  m===green||m===lawn||m.name==='Concrete drain covers')))m.onBeforeCompile=receiveHeadlights
}
// Match the bridge decks to the road's metric UVs even on very long spans.
for(const roadFinish of [asphalt,pavers])roadFinish.onBeforeCompile=shader=>{
 receiveHeadlights(shader);
 shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
  #include <uv_vertex>
  #ifdef USE_INSTANCING
   vec4 pRoad=modelMatrix*instanceMatrix*vec4(position,1.);
   vUv=(uvTransform*vec3(-pRoad.x/12.,pRoad.z/12.,1.)).xy;
  #endif`)
};


// Bake contact shade and gaps in the canopy once. World-space sampling
// keeps the footprint continuous across the kerb, verge and road meshes.
const groundShade=tex(constrained?512:1024,constrained?512:1024,(g,n)=>{
 g.fillStyle='#fff';g.fillRect(0,0,n,n);
 g.setTransform(n/768,0,0,-n/768,n/2,n/2);
 g.lineCap='round';g.lineJoin='round';
 for(const [width,opacity] of [[1.38,.081],[.69,.19]]){
  g.strokeStyle='rgba(0,0,0,'+opacity+')';g.lineWidth=width;
  g.beginPath();
  for(const [x,y,u,v] of walkway){g.moveTo(-x,y);g.lineTo(-u,v)}
  g.stroke();
  g.beginPath();
  for(const [x,y,a,l,w] of mapData.median){
   if(w>2)continue;
   const dx=Math.cos(rad*a)*l*.5,dy=Math.sin(rad*a)*l*.5;
   g.moveTo(-x+dx,y-dy);g.lineTo(-x-dx,y+dy)
  }
  g.lineWidth=width+1.14;g.stroke()
 }
 const tile=document.createElement('canvas');tile.width=tile.height=64;
 const pen=tile.getContext('2d'),spot=pen.createRadialGradient(32,32,0,32,32,32);
 spot.addColorStop(0,'#0009');spot.addColorStop(.33,'#0004');spot.addColorStop(1,'#0000');
 pen.fillStyle=spot;pen.fillRect(0,0,64,64);
 for(const {o,raw} of allDraws)if(o.material===foliage||o.geometry===bush){
  for(let i=0;i<raw.length;i+=16){
   const x=raw[i+12],z=raw[i+14],h=raw[i+5];
   if(Math.abs(x)>366||Math.abs(z)>366||raw[i+13]>1.5)continue;
   const r=.81+.31*h;
   g.drawImage(tile,x-r,z-r,r*2,r*2);
   // Project the crown, leaving the contact at the foot of the trunk.
   if(o.material===foliage&&h>1.2){
    const u=x-h*.69*sunVector.x/sunVector.y,v=z-h*.69*sunVector.z/sunVector.y;
    g.globalAlpha=.72;g.drawImage(tile,u-r*1.38,v-r*1.21,r*2.76,r*2.42);g.globalAlpha=1
   }
  }
 }
 // Leave a neutral border so clamped samples beyond the district stay unshaded.
 g.resetTransform();g.strokeStyle='#fff';g.lineWidth=10;g.strokeRect(0,0,n,n)
});
groundShade.wrapS=groundShade.wrapT=THREE.ClampToEdgeWrapping;
groundShade.anisotropy=1;
for(const finish of [pavers,asphalt,green,lawn,dust]){
 const prepare=finish.onBeforeCompile;
 finish.onBeforeCompile=shader=>{
  prepare(shader);
  shader.uniforms.contactShade={value:groundShade};
  shader.uniforms.weather=skyU.clock;
  shader.uniforms.pattern={value:noiseTex};
  shader.uniforms.leafCover={value:canopyWash};
  shader.fragmentShader='uniform sampler2D contactShade, pattern, leafCover; uniform float weather;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 worldPoint=cameraPosition-vViewPosition*mat3(viewMatrix);
   float ao=texture2D(contactShade,.5+worldPoint.xz/768.).r;
   vec2 wind=worldPoint.xz+vec2(.31,.12)*weather;
   vec2 patchLight=texture2D(pattern,wind/vec2(4160.,2688.)).rg;
   float cool=(1.-smoothstep(.175,.695,patchLight.x*.69+patchLight.y*.31));
   // Patches of direct light pass through actual shaded areas only.
   vec2 detail=texture2D(leafCover,worldPoint.xz*vec2(.153,.191)+.004*sin(weather*.64+worldPoint.zx*.8)).rg;
   float gap=smoothstep(.34,.62,.83*detail.x+.31*detail.y);
   float shade=(1.-ao)*mix(1.78,.64,gap);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.162,.221,.356),min(.86,shade));
   diffuseColor.rgb*=vec3(1.074,1.061,1.033)-cool*vec3(.234,.182,.092);
  `)
 }
}

// The rest of the fleet shares one beam texture. A narrow bright pair at
// the bumper widens and loses intensity toward the end of the pool.
const dipped=tex(128,256,(ctx,w,h)=>{
 const img=ctx.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const t=y/h,d=Math.abs(2*x/w-1),s=.095+.49*t;
  const main=Math.exp(-(((d-.156)/s)**2))+.63*Math.exp(-(((d+.156)/s)**2));
  const power=.68*Math.min(1,t*12)*Math.pow(1-t,1.65)*(.8*main+.22*Math.exp(-d*d/(s*s*3)));
  const i=4*(y*w+x);
  img.data[i]=255*power;img.data[i+1]=226*power;img.data[i+2]=186*power;img.data[i+3]=255
 }
 ctx.putImageData(img,0,0)
},false);
beams.material.map=dipped;
const flareMap=tex(128,128,g=>{
 const a=g.createRadialGradient(64,64,0,64,64,64);
 for(const [s,c] of [[0,'#fff'],[.07,'#eee'],[.17,'#666'],[.34,'#292929'],[.62,'#0a0a0a'],[1,'#000']])a.addColorStop(s,c);
 g.fillStyle=a;g.fillRect(0,0,128,128)
},false);
const halos=motorPool(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
 map:flareMap,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide
}),driverAt.size*2+2,'Lamp glow',true);
halos.renderOrder=4;
const lampTint=new THREE.Color();
function lens(pose,x,y,z,w,h,bright,front){
 motorLocal.makeScale(w,h,1).setPosition(x,y,z);
 lampTint.setHex(front?0xffe8bd:0xff2310).multiplyScalar(bright);
 halos.setColorAt(halos.count,lampTint);
 submitMotor(halos,motorMatrix.multiplyMatrices(pose,motorLocal))
}
function driverLamps(glow){
 lampPower.value.set(0,0);
 if(!driving||!model.car.visible||!glow)return;
 const {car}=model,c=player.c;
 const sx=Math.sin(c.angle),sz=Math.cos(c.angle);
 lampPose.value.set(-c.x,c.y,sx,sz);
 lampGrade.value.set(roadHeight(c.x,c.y),roadSlope(c.x,c.y,sx,sz,5));
 const stop=c.brake>.08||touchDrive.hand||keys.has('Space');
 lampPower.value.set(glow,Number(stop));
 const front=(cam.position.x+c.x)*sx+(cam.position.z-c.y)*sz>0;
 car.updateMatrix();
 if(model.bike){
  if(front)lens(car.matrix,0,.83,.66,.61,.55,.68*glow,true);
  else if(!riderView)lens(car.matrix,0,.88,-.89,.41,.26,(stop?.73:.33)*glow,false);
  return
 }
 for(const k of [-1,1]){
  if(front)lens(car.matrix,k*.632,.677,1.93,1.38,1.31,.81*glow,true);
  else lens(car.matrix,k*.513,.533,-1.976,stop?.88:.63,stop?.52:.39,(stop?.87:.46)*glow,false)
 }
}

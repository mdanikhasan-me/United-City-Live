// Use one moving pair of dipped beams for the player. Project onto the existing
// surfaces, so lane paint, curbs and cars pick up light without extra scene passes.
const lampPose={value:new THREE.Vector4()},lampPower={value:new THREE.Vector2()};
function receiveHeadlights(shader){
 shader.uniforms.lampPose=lampPose;shader.uniforms.lampPower=lampPower;
 shader.fragmentShader='uniform vec4 lampPose; uniform vec2 lampPower;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
 if(lampPower.x>0.0){
  vec3 pos=cameraPosition-vViewPosition*mat3(viewMatrix);
  vec2 delta=pos.xz-lampPose.xy;
  float reach=dot(delta,lampPose.zw)-1.87;
  float side=abs(dot(delta,vec2(lampPose.w,-lampPose.z)));
  if(reach>0.0 && reach<58. && pos.y<2.8){
   float width=.49+.189*reach;
   vec2 spread=(side+vec2(-.67,.67))/width;
   vec2 beam=exp2(-1.7*spread*spread);
   float cutoff=1.-smoothstep(.73+reach*.011,1.22+reach*.038,pos.y);
   float range=smoothstep(0.,1.8,reach)*(1.-smoothstep(10.,58.,reach));
   float fan=1.-smoothstep(.45*width,2.05*width+.8,side);
   float power=(.39*fan+.55*(beam.x+beam.y))*range*cutoff;
   gl_FragColor.rgb+=lampPower.x*power*vec3(1.,.91,.73)*(.058+.96*diffuseColor.rgb);
  }else if(reach< -3.7 && reach> -8. && pos.y<.5){
   vec2 d=vec2((side-.6)*1.7,(reach+4.32)*.65);
   gl_FragColor.rgb+=vec3(1.,.028,.008)*exp2(-dot(d,d))*(.074+.25*lampPower.y)*lampPower.x*smoothstep(3.7,4.35,-reach);
  }
 }
 #include <tonemapping_fragment>`)
}
for(const {o} of allDraws){
 const m=o.material;
 if(m.isMeshStandardMaterial&&(!m.transparent&&(!m.map||m===pavers||m===practiceRoad||m===dust||m.map===asphalt.map||m.map===gritTex||
  m===green||m===lawn||m.name==='Concrete drain covers')))m.onBeforeCompile=receiveHeadlights
}
// Match the bridge decks to the road's metric UVs even on very long spans.
asphalt.onBeforeCompile=shader=>{
 receiveHeadlights(shader);
 shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
  #include <uv_vertex>
  #ifdef USE_INSTANCING
   vec4 pRoad=modelMatrix*instanceMatrix*vec4(position,1.);
   vUv=(uvTransform*vec3(-pRoad.x/12.,pRoad.z/12.,1.)).xy;
  #endif`)
};
for(const {finish} of movingBatches.values())finish.onBeforeCompile=receiveHeadlights;

// The rest of the fleet shares one beam texture. A narrow bright pair at
// the bumper widens and loses intensity toward the end of the pool.
const dipped=tex(128,256,(ctx,w,h)=>{
 const img=ctx.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const t=y/h,d=Math.abs(2*x/w-1),s=.095+.49*t;
  const main=Math.exp(-(((d-.156)/s)**2))+.63*Math.exp(-(((d+.156)/s)**2));
  const power=Math.min(1,t*14)*Math.pow(1-t,1.65)*(.8*main+.22*Math.exp(-d*d/(s*s*3)));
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
}),drivers.length*4+4,'Lamp glow',true);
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
 const stop=c.brake>.08||touchDrive.hand||keys.has('Space');
 lampPower.value.set(glow,Number(stop));
 const front=(cam.position.x+c.x)*sx+(cam.position.z-c.y)*sz>0;
 car.updateMatrix();
 for(const k of [-1,1]){
  if(front)lens(car.matrix,k*.632,.677,1.93,1.67,1.47,1.3*glow,true);
  else lens(car.matrix,k*.595,.559,-1.969,stop?1.28:.97,stop?.81:.51,(stop?1.22:.7)*glow,false)
 }
}

// The paint and glass use a view-dependent sky strip. No environment
// capture, transparent sorting or second draw for the trim.
// A single low-resolution panoramic strip for sky and streetscape
// reflections. Only near vehicles need it, with no per-frame cube capture.
const horizonStrip=tex(512,128,(g,w,h)=>{
 const saved=seed;seed=535;
 const sky=g.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,'#477aa9');sky.addColorStop(.42,'#c0d3e8');
 sky.addColorStop(.61,'#d8dee3');sky.addColorStop(.62,'#323e49');sky.addColorStop(1,'#54565a');
 g.fillStyle=sky;g.fillRect(0,0,w,h);
 for(let x=-5;x<w;){
  const width=rr(9,28),height=rr(8,49);
  g.fillStyle=rand()<.5?'#334354':'#46596e';g.fillRect(x,82-height,width,height);
  g.fillStyle='#75828c';for(let j=0;j<height-6;j+=6)g.fillRect(x+1,83-height+j,width*.66,2);
  x+=width+rr(2,15)
 }
 for(let i=0;i<92;i++){
  g.beginPath();g.arc(rand()*w,rr(68,85),rr(3,13),0,2*Math.PI);
  g.fillStyle=i%2?'#263638':'#30413c';g.fill()
 }
 seed=saved
});
horizonStrip.anisotropy=1;
fleet.finish.onBeforeCompile=shader=>{
 receiveHeadlights(shader);
 shader.uniforms.fleetNight=skyU.night;shader.uniforms.horizonStrip={value:horizonStrip};
 shader.vertexShader='attribute float finishType; varying float surfaceKind;\n'+shader.vertexShader.replace('#include <color_vertex>',`
  vColor=color;
  surfaceKind=finishType;
  #ifdef USE_INSTANCING_COLOR
   if(finishType==1.)vColor*=instanceColor;
  #endif`);
 shader.fragmentShader='varying float surfaceKind; uniform float fleetNight; uniform sampler2D horizonStrip;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
  if(surfaceKind>.5){
   vec3 eye=normalize(vViewPosition);
   vec3 ray=reflect(-eye,normal)*mat3(viewMatrix);
   float edge=1.-clamp(dot(normal,eye),0.,1.);
   float spec=surfaceKind>1.5?.235:.061;
   vec2 lookup=vec2(.5+.159155*atan(ray.x,ray.z),clamp(.398+.74*ray.y,.04,.97));
   vec3 environment=texture2D(horizonStrip,lookup).rgb;
   float power=(.85-.765*fleetNight)*(spec+.34*edge*edge*edge);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,environment,power);
  }
  #include <tonemapping_fragment>`)
};

// The existing instance colour buffer carries a stable per-vehicle atlas offset.
fleet.plates.onBeforeCompile=shader=>{
 receiveHeadlights(shader);
 shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`
  #include <color_vertex>
  #ifdef USE_INSTANCING_COLOR
   vUv=instanceColor.rg+uv*vec2(.9,.86)/32.;
   vColor=vec3(1.);
  #endif`)
};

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
 if(m.isMeshStandardMaterial&&(!m.transparent&&(!m.map||m.map===asphalt.map||m.map===gritTex||
  m===green||m===lawn||m.name==='Concrete drain covers')))m.onBeforeCompile=receiveHeadlights
}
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

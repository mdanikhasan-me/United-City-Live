// Depth, current direction and approximate reflected heights, in local metres.
const pool=world.children.find(o=>o.name==='water');
const canalLevel=pool.geometry.attributes.position.getY(0);

const [hydro,waves]=CANAL_DATA.map(data=>{
 const tex=new THREE.Texture(),image=new Image();
 tex.flipY=false;tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;
 image.onload=()=>{tex.image=image;tex.needsUpdate=true;dirty=true};
 image.src='data:image/png;base64,'+data;
 return tex
});
// The wave tile wraps in texture space. Repeating before sampling
// leaves a bright seam in the derivatives and shimmer down the channel.
waves.wrapS=waves.wrapT=THREE.RepeatWrapping;
if(R.capabilities.isWebGL2){
 waves.generateMipmaps=true;waves.minFilter=THREE.LinearMipMapLinearFilter
}
// Only the clouds need a reflected view. Reproject through the cached lens
// for every ripple, including while the player is turning. World geometry
// and traffic are never submitted to the reflection pass.
const cloudMirror=new THREE.WebGLRenderTarget(384,224,{
 depthBuffer:false,stencilBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter
});
const reflectionLens=new THREE.Matrix4();
const ripples=new THREE.ShaderMaterial({
 uniforms:{mirror:{value:cloudMirror.texture},mirrorLens:{value:reflectionLens},solarAxis:skyU.solarAxis,lunarAxis:skyU.lunarAxis,dusk:skyU.dusk,clock:skyU.clock,night:skyU.night,hydro:{value:hydro},waves:{value:waves},field:skyU.field,haze,fogTint:{value:root.fog.color},skylineHaze:skyU.skylineHaze},
 vertexShader:`varying vec3 surface;void main(){surface=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);}`,
 fragmentShader:`
 varying vec3 surface;
 uniform float clock,night;
 uniform sampler2D hydro,waves,field,mirror;uniform mat4 mirrorLens;uniform vec2 haze;uniform vec3 fogTint;

 ${atmosphere}
 vec2 atlasUV(vec2 p){return (p+vec2(624.5,1056.5))/vec2(1856.,1856.);}
 vec2 ripple(vec2 p){return texture2D(waves,p).rg*2.-1.;}
 void main(){
  vec3 eye=cameraPosition-surface,V=normalize(eye);
  float metre=length(eye);
  if(metre>=haze.y){gl_FragColor=vec4(fogTint,1.);return;}
  vec2 p=vec2(-surface.x,surface.z);
  vec2 bank=texture2D(hydro,atlasUV(p)).rg;
  float width=bank.r*18.21,angle=bank.g*3.3-2.6;
  vec2 flow=vec2(cos(angle),sin(angle))*(.16+.81*smoothstep(.1,5.,width));
  float t=clock*.143,phase=fract(t),phase2=fract(t+.5);
  vec2 q=p*vec2(.043,.078);
  vec2 slope=mix(ripple(q-flow*phase*.32),ripple(q-flow*phase2*.32+vec2(.42,.72)),smoothstep(0.,1.,abs(phase*2.-1.)));
  float close=1.-smoothstep(18.,103.,metre);
  vec2 swell=ripple(p.yx*vec2(.024,.016)+vec2(t*.094,t*.047)).yx;
  float farWater=smoothstep(34.,207.,metre);
  slope=slope*(.82-.46*farWater)+swell*(.81-.34*farWater);
  if(close>.01)slope+=close*.31*ripple(p*.27+vec2(-t*.21,t*.28));
  slope*=.65+.35*smoothstep(.5,5.,width);
  vec3 N=normalize(vec3(-slope.x*.045,1.,slope.y*.054));
  vec3 R=reflect(-V,N);
  float cosine=clamp(dot(N,V),0.,1.);
  float depth=.13+3.32*(1.-exp(-max(0.,width-1.79)*.26));
  vec3 transmission=exp(-vec3(1.57,.85,.98)*depth/max(.73,cosine));
  vec3 bed=vec3(.289,.389,.296)*(.916+.084*slope.x);
  // Deep blue-green in the channel and jade near the sloping shallows.
  vec3 channel=mix(vec3(.242,.528,.407),vec3(.042,.337,.344),smoothstep(.14,2.15,depth));
  channel*=.981+.112*swell.x+.045*slope.y;
  vec3 body=mix(channel,bed,transmission)*mix(vec3(1.),vec3(.12,.19,.339),night);
  float up=clamp(R.y,0.,1.);
  // Sample the same atmospheric gradient, sun and high wisps that frame
  // the skyline. Broken patches follow the wave normals and the sky clock.
  vec3 sky=aerialLight(R,surface);
  vec4 clip=mirrorLens*vec4(R,0.);
  vec2 uv=clip.xy/max(.001,clip.w);
  vec4 clouds=texture2D(mirror,.5+.5*uv);
  float coverage=1.-smoothstep(.91,1.,max(abs(uv.x),abs(uv.y)));
  // Alpha blending into transparent black has premultiplied the cloud.
  sky+=coverage*.795*(clouds.rgb-sky*clouds.a);
  sky*=.76+.24*smoothstep(1.,5.6,width);
  // A short height-field trace avoids a second district render for reflections.
  vec3 reflected=sky;
  if(up<.87&&metre<252.){
   float dist=1.;
   for(int i=0;i<${constrained?8:12};i++){
    vec2 at=p+vec2(-R.x,R.z)*dist;
    vec3 sampleAt=texture2D(hydro,atlasUV(at)).rgb;
    float h=sampleAt.b*72.86;
    if(h>max(.28,dist*up)||dist*up<1.14&&sampleAt.r<.025){
     h=max(h,1.14);
     vec3 land=mix(vec3(.116,.276,.185),vec3(.558,.587,.634),smoothstep(9.,27.,h));
     float pane=step(.53,fract(dist*up/3.6))*step(17.,h);
     land=mix(land,vec3(.17,.24,.28),pane*.72);
     reflected=mix(land*mix(vec3(1.),vec3(.14,.17,.26),night),sky,min(.99,.24+.29*dist/135.+.74*smoothstep(88.,219.,metre)));
     break;
    }
    dist=dist*${constrained?1.7:1.395}+1.04;
   }
  }
  float fresnel=.285+.602*pow(1.-cosine,2.3);
  // The reflected canopy and the open channel meet in bands of colour.
  // Break their border along the current while keeping the banks shaded.
  float glancing=smoothstep(.11,.39,up)*(1.-smoothstep(.69,.94,up));
  fresnel+=.095*glancing*smoothstep(2.5,7.,width);
  // Break glints along the direction of the current. Lose individual
  // flecks naturally as their screen footprint becomes smaller.
  float edge=smoothstep(.58,.84,slope.y+.3*swell.x)*(1.-farWater);
  float lace=width-2.54+.32*swell.x+.11*sin(2.7*width-clock*1.4);
  float lap=(1.-smoothstep(.025,.21,abs(lace)))*smoothstep(.21,.73,.5+slope.x);
  // Advect broken bands of skylight with the current. Attenuate tiny
  // strokes before they can sparkle between distant pixels.
  float streak=smoothstep(.36,.51,slope.y+.26*swell.x)*smoothstep(-.14,.4,swell.y);
  body+=vec3(.081,.159,.163)*streak*(1.-night)*(1.-.84*farWater);
  vec3 foam=vec3(.535,.783,.805)*(edge*(.032+.135*close)+lap*.41);
  body*=.82+.18*smoothstep(2.,5.,width);
  body+=foam*(1.-night);
  vec3 color=mix(body,reflected,fresnel);
  float spec=max(dot(R,mix(solarAxis,lunarAxis,smoothstep(.48,.69,night))),0.);
  float glitter=smoothstep(.686,.894,slope.x*.7+slope.y*.58+.29*swell.y)*(1.-farWater);
  color+=vec3(1.,.897,.748)*((.54*pow(spec,392.)+.085*pow(spec,28.)+glitter*(.086+spec*spec*.54))*(1.-.63*farWater))*(1.-.86*night);
  // Long, tapered glints break up the dark reflected banks. Ripples
  // merge gently into the body colour instead of sparkling at a distance.
  float shine=smoothstep(.42,.65,slope.y+.37*swell.y);
  float grain=smoothstep(-.11,.23,slope.x);
  float stroke=smoothstep(.51,.555,shine*grain+.22*swell.y);
  color+=vec3(.266,.317,.296)*(.44*shine*grain+.56*stroke)*(1.-farWater)*(1.-night);
  color+=vec3(.021,.044,.053)*slope.y*(1.-.8*night);
  // Floating vegetation collects in the sheltered reaches. Keep a broken
  // edge and patches of moving open water between rafts, even at distance.
  float cove=smoothstep(199.,294.,p.y)*smoothstep(-175.,-25.,p.x);
  cove=max(cove,smoothstep(77.,175.,p.y)*smoothstep(-313.,-155.,p.x)*(1.-smoothstep(-110.,-72.,p.x)));
  cove=max(cove,smoothstep(726.,830.,p.x));
  float eddy=ripple(p*.012).x*.31+ripple(p*.029).y*.17+swell.y*.09;
  float fringe=1.-smoothstep(3.1,5.25,width+.47*swell.x);
  float growth=smoothstep(.35,.56,cove*.57+eddy+fringe*.32-.62*smoothstep(4.,10.,width));
  color*=1.-.154*fringe;
  vec3 leaves=mix(vec3(.062,.226,.158),vec3(.32,.501,.206),clamp(.35+eddy+slope.x*.12,0.,1.));
  color=mix(color,leaves*mix(vec3(1.),vec3(.13,.21,.34),night),growth*.9);
  gl_FragColor=vec4(mix(color,fogTint,smoothstep(haze.x,haze.y,metre)),1.);
 }`});
pool.material=ripples;
function makeCloudMirror(cloud){
 if(!R.getClearAlpha)return ()=>{};
 const pass=new THREE.Scene(),mirrorCam=new THREE.PerspectiveCamera();
 pass.add(cloud.clone());
 const eye=new THREE.Vector3(),orientation=new THREE.Quaternion();
 let lastTime=-1e8,lastNight=-1,lens=0,aspect=0,inset=0;
 function refresh(){
  if(!pool.visible||cam.position.y<=canalLevel)return;
  const now=skyU.clock.value,blend=skyU.night.value;
  const p=cam.projectionMatrix.elements;
  if(Math.abs(now-lastTime)<.36&&Math.abs(blend-lastNight)<.018&&
     Math.abs(orientation.dot(cam.quaternion))>.99955&&eye.distanceToSquared(cam.position)<324&&
     Math.abs(p[5]-lens)<.05&&Math.abs(p[0]-aspect)<.05&&p[8]===inset)return;
  eye.copy(cam.position);orientation.copy(cam.quaternion);
  lastTime=now;lastNight=blend;lens=p[5];aspect=p[0];inset=p[8];
  // Reflect the eye and invert the camera's vertical basis to preserve
  // winding. Leave overscan for wave normals at the edge of the frame.
  mirrorCam.position.set(eye.x,2*canalLevel-eye.y,eye.z);
  mirrorCam.quaternion.set(-orientation.x,orientation.y,-orientation.z,orientation.w);
  mirrorCam.updateMatrixWorld();
  const m=mirrorCam.projectionMatrix.copy(cam.projectionMatrix).elements;
  m[0]*=.81;m[5]*=.81;m[9]*=-1;
  reflectionLens.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);
  const alpha=R.getClearAlpha(),target=R.getRenderTarget(),pending=R.shadowMap.needsUpdate;
  R.shadowMap.needsUpdate=false;
  R.setRenderTarget(cloudMirror);R.setClearAlpha(0);
  R.render(pass,mirrorCam);
  R.setRenderTarget(target);R.setClearAlpha(alpha);R.shadowMap.needsUpdate=pending
 }
 return refresh
}
// Directed shoreline segments have water on the right. Share one cross-section
// at each endpoint to keep the sloping earth closed around bends and islands.
{
 const knots=new Map(),pos=[],colour=[],uv=[],tri=[];
 function knot(x,y){
  const key=x+','+y;
  if(!knots.has(key))knots.set(key,{x,y,nx:0,ny:0});
  return knots.get(key)
 }
 const edges=mapData.banks.map(([x,y,X,Y])=>{
  const a=knot(x,y),b=knot(X,Y),len=Math.hypot(X-x,Y-y);
  for(const p of [a,b]){p.nx+=(Y-y)/len;p.ny-=(X-x)/len}
  return [a,b]
 });
 const grass=green.color,earth=new THREE.Color(0x594d37);
 const section=[[-.68,-.104,.06],[0,-.051,.05],[.86,-.31,.21],[2.41,-1.16,.62],[3.24,-1.74,.95],[3.58,-2.15,1]];
 for(const p of knots.values()){
  const {x,y,nx,ny}=p;
  const variation=Math.sin(x*.23+y*.32)*.106+Math.sin(y*.17)*.058;
  const width=(1+variation)/Math.max(1.76,Math.hypot(nx,ny));
  p.index=pos.length/3;
  for(const [d,h,mix] of section){
   const e=x+nx*d*width,n=y+ny*d*width;
   pos.push(-e,h+roadHeight(e,n)*(1-THREE.MathUtils.smoothstep(d,0,3.24)),n);uv.push(e/12,n/12);
   const c=grass.clone().lerp(earth,mix).multiplyScalar(1+variation*(.24+mix)-.48*mix);
   colour.push(c.r,c.g,c.b)
  }
 }
 for(const [a,b] of edges)for(let k=1;k<section.length;k++){
  const i=a.index+k,j=b.index+k;
  tri.push(i-1,i,j-1,j-1,i,j)
 }
 // Place the roots on the sloped mesh between two contours, below
 // the grass verge and above the water. Keep the bridge mouths clear.
 const sedges=site('Canal sedges'),saved=seed;
 seed=91373;
 for(const [a,b] of edges){
  const len=Math.hypot(a.x-b.x,a.y-b.y);
  for(let t=.19;t<len;t+=rr(.46,.86)){
   const r=t/len,d=rr(.08,.81);
   const sample=k=>{
    const i=(a.index+2)*3+k,j=(b.index+2)*3+k;
    return (1-r)*((1-d)*pos[i]+d*pos[i+3])+r*((1-d)*pos[j]+d*pos[j+3])
   };
   const e=-sample(0),n=sample(2),z=sample(1);
   const density=Math.sin(e*.28+n*.15)+Math.sin(e*.86-n*.49)*.61;
   if(density<.12||z< -1.33||z>-.15)continue;
   if(mapData.decks.some(([x,y,angle,l,w])=>Math.abs((e-x)*Math.cos(angle*rad)+(n-y)*Math.sin(angle*rad))<l*.5+3&&Math.abs((n-y)*Math.cos(angle*rad)-(e-x)*Math.sin(angle*rad))<w*.5+3))continue;
   const h=rr(.65,1.06)*(.74+.4*density),k=rand()<.72?0:rand()<.5?1:2;
   sedges(bankReeds.grass,e,n,z-.22,.77,.77,h,rand()*360,bankReeds.clumps[k])
  }
 }
 seed=saved;finish();
 const slope=new THREE.BufferGeometry();
 slope.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 slope.setAttribute('color',new THREE.Float32BufferAttribute(colour,3));
 slope.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 slope.setIndex(tri);slope.computeVertexNormals();
 const bank=new THREE.Mesh(slope,SM({map:green.map,vertexColors:true,roughness:1,side:THREE.DoubleSide}));
 bank.receiveShadow=true;bank.name='Campus shore';world.add(bank)
}

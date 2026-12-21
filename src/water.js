// Depth, current direction and approximate reflected heights, in local metres.
const pool=world.children.find(o=>o.name==='water');

const [hydro,waves]=CANAL_DATA.map(data=>{
 const tex=new THREE.Texture(),image=new Image();
 tex.flipY=false;tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;
 image.onload=()=>{tex.image=image;tex.needsUpdate=true;dirty=true};
 image.src='data:image/png;base64,'+data;
 return tex
});
const ripples=new THREE.ShaderMaterial({
 uniforms:{solarAxis:skyU.solarAxis,lunarAxis:skyU.lunarAxis,dusk:skyU.dusk,clock:skyU.clock,night:skyU.night,hydro:{value:hydro},waves:{value:waves},field:skyU.field,haze,fogTint:{value:root.fog.color},skylineHaze:skyU.skylineHaze},
 vertexShader:`varying vec3 surface;void main(){surface=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);}`,
 fragmentShader:`
 varying vec3 surface;
 uniform float clock,night;
 uniform sampler2D hydro,waves,field;uniform vec2 haze;uniform vec3 fogTint;

 ${atmosphere}
 vec2 atlasUV(vec2 p){return (p+vec2(624.5,1056.5))/vec2(1152.,1408.);}
 vec2 ripple(vec2 p){return texture2D(waves,fract(p)).rg*2.-1.;}
 void main(){
  vec3 eye=cameraPosition-surface,V=normalize(eye);
  vec2 p=vec2(-surface.x,surface.z);
  vec2 bank=texture2D(hydro,atlasUV(p)).rg;
  float width=bank.r*18.21,angle=bank.g*3.3-2.6;
  vec2 flow=vec2(cos(angle),sin(angle))*(.16+.81*smoothstep(.1,5.,width));
  float t=clock*.098,phase=fract(t),phase2=fract(t+.5);
  vec2 q=p*vec2(.068,.103);
  vec2 slope=mix(ripple(q-flow*phase*.32),ripple(q-flow*phase2*.32+vec2(.42,.72)),abs(phase*2.-1.));
  float close=1.-smoothstep(18.,103.,length(eye));
  vec2 swell=ripple(p.yx*vec2(.024,.016)+vec2(t*.033,t*.017)).yx;
  float farWater=smoothstep(32.,179.,length(eye));
  slope=slope*(.82-.46*farWater)+swell*(.81-.34*farWater);
  if(close>.01)slope+=close*.38*ripple(p*.37+vec2(-t*.21,t*.28));
  vec3 N=normalize(vec3(-slope.x*.046,1.,slope.y*.062));
  vec3 R=reflect(-V,N);
  float cosine=clamp(dot(N,V),0.,1.);
  float depth=.055+2.7*(1.-exp(-width*.221));
  vec3 transmission=exp(-vec3(1.57,.85,.98)*depth/max(.73,cosine));
  vec3 bed=vec3(.285,.431,.366)*(.916+.084*slope.x);
  // Deep blue-green in the channel and jade near the sloping shallows.
  vec3 channel=mix(vec3(.132,.558,.544),vec3(.034,.313,.396),smoothstep(.14,2.15,depth));
  channel*=.981+.112*swell.x+.045*slope.y;
  vec3 body=mix(channel,bed,transmission)*mix(vec3(1.),vec3(.12,.19,.339),night);
  float up=clamp(R.y,0.,1.);
  vec3 sky=aerialLight(R,surface);
  // A short height-field trace avoids a second district render for reflections.
  vec3 reflected=sky;
  if(up<.87&&length(eye)<235.){
   float dist=1.;
   for(int i=0;i<12;i++){
    vec2 at=p+vec2(-R.x,R.z)*dist;
    float h=texture2D(hydro,atlasUV(at)).b*72.86;
    if(h>max(.28,dist*up)){
     vec3 land=mix(vec3(.115,.194,.103),vec3(.38,.345,.316),smoothstep(10.,25.,h));
     float pane=step(.53,fract(dist*up/3.6))*step(17.,h);
     land=mix(land,vec3(.17,.24,.28),pane*.72);
     reflected=mix(land*mix(vec3(1.),vec3(.14,.17,.26),night),sky,min(.99,.155+.23*dist/135.+.81*smoothstep(155.,235.,length(eye))));
     break;
    }
    dist=dist*1.395+1.04;
   }
  }
  float fresnel=.164+.729*pow(1.-cosine,3.64);
  // Break glints along the direction of the current. Lose individual
  // flecks naturally as their screen footprint becomes smaller.
  float edge=smoothstep(.58,.84,slope.y+.3*swell.x)*(1.-farWater);
  vec3 foam=vec3(.46,.821,.914)*edge*(.089+.237*close);
  body+=foam*(1.-night);
  vec3 color=mix(body,reflected,fresnel);
  float spec=max(dot(R,mix(solarAxis,lunarAxis,smoothstep(.48,.69,night))),0.);
  float glitter=smoothstep(.686,.894,slope.x*.7+slope.y*.58+.29*swell.y)*(1.-farWater);
  color+=vec3(1.,.897,.748)*(1.1*pow(spec,487.)+.113*pow(spec,26.)+glitter*(.28+spec*spec))*(1.-.86*night);
  color+=vec3(.014,.035,.037)*slope.y*(1.-.8*night);
  gl_FragColor=vec4(mix(color,fogTint,smoothstep(haze.x,haze.y,length(eye))),1.);
 }`});
pool.material=ripples;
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
 const grass=new THREE.Color(0x70864a),earth=new THREE.Color(0x746448);
 const section=[[-.68,-.104,.06],[0,-.051,.07],[.86,-.31,.19],[2.41,-1.16,.54],[3.24,-1.74,.96],[3.58,-2.15,1]];
 for(const p of knots.values()){
  const {x,y,nx,ny}=p;
  const variation=Math.sin(x*.23+y*.32)*.065+Math.sin(y*.17)*.045;
  const width=(1+variation)/Math.max(1.76,Math.hypot(nx,ny));
  p.index=pos.length/3;
  for(const [d,h,mix] of section){
   const e=x+nx*d*width,n=y+ny*d*width;
   pos.push(-e,h+roadHeight(e,n)*(1-THREE.MathUtils.smoothstep(d,0,3.24)),n);uv.push(e*.13,n*.13);
   const c=grass.clone().lerp(earth,mix).multiplyScalar(1.03+variation-.27*mix);
   colour.push(c.r,c.g,c.b)
  }
 }
 for(const [a,b] of edges)for(let k=1;k<section.length;k++){
  const i=a.index+k,j=b.index+k;
  tri.push(i-1,i,j-1,j-1,i,j)
 }
 const slope=new THREE.BufferGeometry();
 slope.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 slope.setAttribute('color',new THREE.Float32BufferAttribute(colour,3));
 slope.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 slope.setIndex(tri);slope.computeVertexNormals();
 const bank=new THREE.Mesh(slope,SM({map:foliageTex,vertexColors:true,roughness:1,side:THREE.DoubleSide}));
 bank.receiveShadow=true;bank.name='Campus shore';world.add(bank)
}

// Shared 3D crown templates. All leaf positions live in tree space,
// with a tilted footprint to keep thin sprays legible from every angle. No
// camera-radius cutover, per-frame anchor buffer or global leaf cap.
const leafFinish=(()=>{
 let state=7381;
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 const brush=tex(256,256,(ctx,n)=>{
  ctx.translate(128,128);ctx.scale(.88,.88);
  function leaf(x,y,l,w,a,shade){
   ctx.fillStyle='rgb('+shade+','+shade+','+shade+')';
   // Two tapered strokes meet at a pointed tip. Leave slivers of
   // lighter paint on the sunward half of individual leaves.
   const u=Math.cos(a)*l,v=Math.sin(a)*l,b=-Math.sin(a)*w,c=Math.cos(a)*w;
   ctx.beginPath();ctx.moveTo(x-u,y-v);
   ctx.quadraticCurveTo(x+b*1.88,y+c*1.88,x+u,y+v);
   ctx.quadraticCurveTo(x-b*1.72,y-c*1.72,x-u,y-v);ctx.fill();
   if(shade>185){
    ctx.fillStyle='rgba(255,255,255,.37)';
    ctx.beginPath();ctx.moveTo(x-u,y-v);
    ctx.quadraticCurveTo(x+b*1.88,y+c*1.88,x+u,y+v);ctx.fill()
   }
  }
  for(let j=0;j<46;j++){
   const a=rand()*Math.PI*2,r=86*Math.sqrt(rand()),x=Math.cos(a)*r,y=Math.sin(a)*r;
   for(let k=0;k<11;k++){
    const b=rand()*Math.PI*2,d=27*rand();
    leaf(x+d*Math.cos(b),y+d*Math.sin(b),7+rand()*14.2,4.2+rand()*5.3,b,98+rand()*157|0)
   }
  }
 },false);
 brush.anisotropy=1;brush.generateMipmaps=true;brush.minFilter=THREE.LinearMipMapLinearFilter;
 return new THREE.ShaderMaterial({
  side:THREE.DoubleSide,
  uniforms:{clock:skyU.clock,night:skyU.night,dusk:skyU.dusk,brush:{value:brush},
   light:{value:sunVector},haze,fogTint:{value:root.fog.color}},
  vertexShader:`
   attribute vec2 uvLeaf;
   attribute vec3 axis;
   attribute vec3 leafTip;
   varying vec2 st;
   varying vec3 colorLeaf;
   varying float metre;
   uniform float clock,night,dusk;
   uniform vec3 light;
   void main(){
    vec3 point=position;
    float phase=dot(instanceMatrix[3].xz,vec2(.12,.187))+clock*1.53;
    float flutter=sin(phase*2.33+point.x*9.+point.z*7.);
    float crown=smoothstep(.49,1.,point.y);
    point.xz+=vec2(.012,.005)*crown*(sin(phase)+.34*flutter);
    point.y+=.005*flutter;
    vec4 wp=instanceMatrix*vec4(point,1.);
    vec3 dir=normalize(mat3(instanceMatrix)*axis);
    // Project the volume around its own centre. Avoid the razor-thin
    // edge of a flat card by bounding eccentricity of each footprint.
    vec3 offset=mat3(viewMatrix)*dir;
    vec3 p=(viewMatrix*wp).xyz;
    float width=length(instanceMatrix[1].xyz)*leafTip.z;
    vec2 d=leafTip.xy;
    d-=offset.xy*(.22*dot(offset.xy,d));
    p+=width*vec3(d,.34*dot(d,offset.xy));
    gl_Position=projectionMatrix*vec4(p,1.);
    metre=length(p);
    st=uvLeaf;
    float hue=fract(dot(instanceMatrix[3].xz,vec2(.0634,.0942)))-.5;
    float facing=dot(dir,light)*.272+.68*position.y-.168+hue*.115;
    float f=smoothstep(.015,.764,facing);
    float sun=smoothstep(.626,.795,facing);
    vec3 shade=vec3(.086+.48*f*f,.225+.465*f,.182+.115*f);
    shade+=vec3(.151,.12,.072)*sun+hue*vec3(.12,.055,-.073);
    float rim=1.-abs(offset.z);
    shade+=vec3(.21,.155,.062)*rim*rim*max(0.,dot(normalize(wp.xyz-cameraPosition),light))*f;
    colorLeaf=shade*mix(vec3(1.083,1.01,.941),vec3(.159,.205,.329),night)*mix(vec3(1.),vec3(1.01,.762,.602),dusk);
   }`,
  fragmentShader:`
   varying vec2 st;
   varying vec3 colorLeaf;
   varying float metre;
   uniform sampler2D brush;
   uniform vec2 haze;
   uniform vec3 fogTint;
   void main(){
    vec4 dab=texture2D(brush,st);
    // Keep small clusters legible as the brush texture approaches its
    // last mip. The same wind and lighting apply at the skyline.
    if(dab.a<.42-.16*smoothstep(65.,290.,metre))discard;
    vec3 color=colorLeaf*(.616+.53*dab.r);
    color=mix(color,fogTint,.118*smoothstep(34.,495.,metre));
    gl_FragColor=vec4(mix(color,fogTint,smoothstep(haze.x,haze.y,metre)),1.);
   }`
 })
})();
function attachLeaves(o){
 const g=new THREE.BufferGeometry(),pos=[],axis=[],uv=[],tips=[];
 // A triangular patch wraps each tip. The stems point in different
 // directions and the offset grows out of the branch, not toward the eye.
 for(const [x,y,z,nx,ny,nz,r,a,tilt] of o.geometry.userData.fans){
  const u=Math.cos(a),v=Math.sin(a);
  for(const [s,t] of [[0,1],[-.866,-.5],[.866,-.5]]){
   pos.push(x,y,z);
   tips.push(s*u-t*v,s*v+t*u,r*(1+tilt*.18));
   uv.push(.5+s,.5+t);axis.push(nx,ny,nz)
  }
 }
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('uvLeaf',new THREE.Float32BufferAttribute(uv,2));
 g.setAttribute('leafTip',new THREE.Float32BufferAttribute(tips,3));
 g.setAttribute('axis',new THREE.Float32BufferAttribute(axis,3));
 const leaves=new THREE.InstancedMesh(g,leafFinish,0);
 leaves.name='Painted crowns';leaves.frustumCulled=leaves.matrixAutoUpdate=false;
 leaves.instanceMatrix=o.instanceMatrix;leaves.renderOrder=2;
 leaves.worldSpaceBatch=true;g.fixedLayout=g.fixedVertices=true;
 root.add(leaves);
 return leaves
}

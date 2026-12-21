// Irregular outer leaf sprays break up the broad low-poly crowns. Derive
// anchors from the actual branches once. Only nearby visible trees submit.
function makeLeafSprays(){
 let state=7381;
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 const brush=tex(256,256,(ctx,n)=>{
  ctx.translate(128,128);
  function leaf(x,y,l,w,a,shade){
   ctx.fillStyle='rgb('+shade+','+shade+','+shade+')';
   ctx.beginPath();ctx.ellipse(x,y,l,w,a,0,Math.PI*2);ctx.fill()
  }
  for(let j=0;j<46;j++){
   const a=rand()*Math.PI*2,r=86*Math.sqrt(rand()),x=Math.cos(a)*r,y=Math.sin(a)*r;
   for(let k=0;k<11;k++){
    const b=rand()*Math.PI*2,d=27*rand();
    leaf(x+d*Math.cos(b),y+d*Math.sin(b),6+rand()*12,3.1+rand()*4,b,120+rand()*135|0)
   }
  }
 },false);
 brush.anisotropy=1;brush.generateMipmaps=true;brush.minFilter=THREE.LinearMipMapLinearFilter;
 const clusters=[];
 for(const item of allDraws){
  const {o,raw}=item;
  if(o.material!==foliage)continue;
  const {position:p,color:c,normal:n}=o.geometry.attributes;
  const locals=[];
  for(let i=0;i<p.count;i++)if(c.getY(i)>c.getX(i)&&p.getY(i)>.32){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(Math.hypot(x,z)<.135&&y<.86)continue;
   locals.push([x,y,z,n.getX(i),n.getY(i),n.getZ(i)])
  }
  clusters.push({item,locals})
 }
 const capacity=constrained?4100:9800;
 const shape=new THREE.PlaneGeometry(),geo=new THREE.InstancedBufferGeometry();
 geo.setIndex(shape.index);geo.setAttribute('position',shape.attributes.position);
 const data=new THREE.InstancedInterleavedBuffer(new Float32Array(capacity*8),8,1).setUsage(THREE.DynamicDrawUsage);
 geo.setAttribute('branch',new THREE.InterleavedBufferAttribute(data,4,0));
 geo.setAttribute('tint',new THREE.InterleavedBufferAttribute(data,4,4));
 const reach=constrained?58:102;
 const shader=new THREE.ShaderMaterial({
  uniforms:{clock:skyU.clock,night:skyU.night,dusk:skyU.dusk,reach:{value:reach},brush:{value:brush}},
  vertexShader:`
   attribute vec4 branch,tint;
   varying vec2 coord;
   varying vec3 tone;
   uniform float clock,night,dusk,reach;
   void main(){
    vec3 point=branch.xyz;
    vec4 p=viewMatrix*vec4(point,1.);
    float gust=sin(dot(point.xz,vec2(.12,.187))+clock*1.53);
    float f=1.-smoothstep(reach*.64,reach,length(p.xyz));
    float a=tint.w+gust*.088;
    vec2 d=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
    p.xy+=branch.w*(vec2(gust*.033,0.)+d*f);
    gl_Position=projectionMatrix*p;
    coord=position.xy+.5;
    tone=tint.xyz*mix(vec3(1.083,1.01,.941),vec3(.159,.205,.329),night)*mix(vec3(1.),vec3(1.01,.762,.602),dusk);
   }`,
  fragmentShader:`
   varying vec2 coord;
   varying vec3 tone;
   uniform sampler2D brush;
   void main(){
    vec4 leaf=texture2D(brush,coord);
    if(leaf.a<.46)discard;
    gl_FragColor=vec4(tone*(.53+.581*leaf.r),1.);
   }`
 });
 const mesh=new THREE.Mesh(geo,shader);
 mesh.frustumCulled=false;mesh.renderOrder=2;mesh.name='Leaf sprays';mesh.visible=false;root.add(mesh);
 function update(){
  let count=0;
  const view=cam.position,b=data.array;
  for(const {item,locals} of clusters){
   const {o,raw,ids}=item;
   for(let j=0;j<o.count;j++){
    const i=ids[j]*16,x=raw[i+12],y=raw[i+13],z=raw[i+14],h=raw[i+5];
    if((x-view.x)**2+(z-view.z)**2+(y+h*.62-view.y)**2>(reach+8)**2)continue;
    const factor=1/Math.max(.01,Math.hypot(raw[i],raw[i+2]));
    const ax=raw[i]*factor,az=raw[i+2]*factor;
    for(let k=0;k<locals.length;k++){
     if(count===capacity)break;
     const row=locals[k],u=row[0],v=row[1],w=row[2];
     const j=count++*8;
     b[j]=x+raw[i]*u+raw[i+8]*w;b[j+1]=y+h*v;b[j+2]=z+raw[i+2]*u+raw[i+10]*w;
     b[j+3]=h*(.173+.067*(k%7)/7);
     const dot=(ax*row[3]-az*row[5])*sunVector.x+row[4]*sunVector.y+(az*row[3]+ax*row[5])*sunVector.z;
     const f=THREE.MathUtils.smoothstep(dot*.289+.657*v-.16,.04,.813);
     b[j+4]=.095+.495*f*f;b[j+5]=.237+.501*f;b[j+6]=.151+.152*f;
     b[j+7]=k*2.39+x
    }
   }
  }
  mesh.visible=count>0;geo.instanceCount=count;
  if(count){data.updateRange.count=count*8;data.needsUpdate=true}
 }
 return {update,mesh}
}
const leafSprays=makeLeafSprays();

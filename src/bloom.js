// Leave the resolved, antialiased colour buffer intact. Filter only the
// light spilling from bright areas, at 1/25 of the pixel count. The final
// screen blend preserves black type, lane markings and highlight detail.
function makeDayBloom(){
 if(constrained||!R.capabilities.isWebGL2)return ()=>{};
 const gl=R.getContext();
 const target=()=>new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false});
 const resolved=target(),source=target(),blur=target();
 resolved.texture.format=THREE.RGBFormat;
 const delta=new THREE.Vector2(),strength={value:0};
 function pass(texture,body,blend=false){
  const mat=new THREE.ShaderMaterial({
   uniforms:{image:{value:texture},delta:{value:delta},strength},
   vertexShader:screenVertex,fragmentShader:`
    uniform sampler2D image;
    uniform vec2 delta;
    uniform float strength;
    varying vec2 xy;
    ${body}
   `,
   transparent:blend,depthTest:false,depthWrite:false,
   blending:blend?THREE.CustomBlending:THREE.NoBlending,
   blendSrc:THREE.OneMinusDstColorFactor,blendDst:THREE.OneFactor
  });
  const mesh=new THREE.Mesh(skyPlane,mat);
  mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;
  return mesh
 }
 const kernel=`
   void main(){
    vec2 uv=xy*.5+.5;
    vec3 c=tap(uv)*.226;
    c+=.302*(tap(uv+1.39*delta)+tap(uv-1.39*delta));
    c+=.085*(tap(uv+3.22*delta)+tap(uv-3.22*delta));
    gl_FragColor=vec4(c,1.);
   }`;
 const extract=pass(resolved.texture,`
   vec3 tap(vec2 uv){
    vec3 c=texture2D(image,uv).rgb;
    float value=dot(c,vec3(.33,.58,.09));
    return c*smoothstep(.685,.98,value);
   }`+kernel);
 const scatter=pass(blur.texture,'vec3 tap(vec2 uv){return texture2D(image,uv).rgb;}'+kernel);
 const screen=pass(source.texture,`
   void main(){
    vec3 c=texture2D(image,xy*.5+.5).rgb;
    gl_FragColor=vec4(c*vec3(1.,.664,.319)*strength,0.);
   }`,true);
 return function bloom(){
  const day=1-THREE.MathUtils.smoothstep(skyU.night.value,.34,.62);
  if(!day||scaleStep>0)return;
  const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
  const w=Math.max(1,Math.round(W/5)),h=Math.max(1,Math.round(H/5));
  resolved.setSize(W,H);source.setSize(w,h);blur.setSize(w,h);
  const auto=R.autoClear,reset=R.info.autoReset;
  R.info.autoReset=false;R.autoClear=false;
  // Copy into persistent storage. An RGB backbuffer cannot be blitted
  // to a single-sample RGBA attachment on every ANGLE backend.
  if(!R.properties.get(resolved.texture).__webglTexture){
   R.setRenderTarget(resolved);R.setRenderTarget(null)
  }
  R.state.activeTexture(gl.TEXTURE0);
  R.state.bindTexture(gl.TEXTURE_2D,R.properties.get(resolved.texture).__webglTexture);
  gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,W,H);
  R.state.unbindTexture();
  delta.set(1/w,0);R.setRenderTarget(blur);R.render(extract,cam);
  delta.set(0,1/h);R.setRenderTarget(source);R.render(scatter,cam);
  strength.value=day*(.186+.071*skyU.dusk.value);
  R.setRenderTarget(null);R.render(screen,cam);
  R.autoClear=auto;R.info.autoReset=reset
 }
}
const dayBloom=makeDayBloom();

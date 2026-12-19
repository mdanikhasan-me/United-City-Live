// Supplied AC geometry after UV repair. Reuse one decoded mesh in both bays.
const ac64='AC_BYTES';
function loadAC(){
 const raw=Uint8Array.fromBase64?Uint8Array.fromBase64(ac64):Uint8Array.from(atob(ac64),ch=>ch.charCodeAt(0));
 const len=new DataView(raw.buffer).getUint32(12,true);
 const j=JSON.parse(new TextDecoder().decode(raw.subarray(20,20+len)));
 const bin=28+len;
 function attr(index){
  const a=j.accessors[index],v=j.bufferViews[a.bufferView],k=({VEC2:2,VEC3:3,SCALAR:1})[a.type];
  const cls=a.componentType===5126?Float32Array:Uint32Array;
  return new THREE.BufferAttribute(new cls(raw.buffer,bin+(v.byteOffset||0)+(a.byteOffset||0),a.count*k),k)
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',attr(0));g.setAttribute('normal',attr(2));g.setAttribute('uv',attr(1));g.setIndex(attr(3));
 const t=new THREE.Texture();t.flipY=false;t.anisotropy=Math.min(R.capabilities.getMaxAnisotropy(),8);
 const im=j.images[0],v=j.bufferViews[im.bufferView];
 const image=new Image();
 const bytes=raw.slice(bin+v.byteOffset,bin+v.byteOffset+v.byteLength);
 if(typeof window==='undefined'||typeof window.navigator==='undefined'||!('document' in window)||typeof process!=='undefined'&&process.versions?.node){
  t.image=global.acSurface;t.needsUpdate=true;
 }else{
  const address=URL.createObjectURL(new Blob([bytes],{type:im.mimeType}));
  image.onload=()=>{t.image=image;t.needsUpdate=true;R.initTexture?.(t);dirty=true;URL.revokeObjectURL(address)};
  image.onerror=()=>{URL.revokeObjectURL(address);statusEl.hidden=false;statusEl.textContent='The AC shuttle texture could not be decoded.'};
  image.src=address
 }
 const m=SM({map:t,roughness:.55,metalness:.07,side:THREE.DoubleSide});m.name='AC Shuttle';
 for(let [e,n,a] of [[22.4,-175,102.95],...mapData.opposite]){
  const b=site('Air conditioned shuttle',e,n,a);
  b(m,0,0,1.765,5.57,4.52,4.84,90,g)
 }
 finish()
}
loadAC();

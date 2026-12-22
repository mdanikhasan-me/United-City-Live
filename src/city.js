// Local coordinates are metres east, north, up. Three.js uses west, up, north.
const rad=Math.PI/180,world=new THREE.Group();world.name='United City';root.add(S,world);
const paint=(name,color,r=.8,metal=0)=>{const m=SM({color,roughness:r,metalness:metal});m.name=name;return m};
const limestone=paint('Travertine',0xe3d9c8),joint=paint('Joint',0x948572),bronze=paint('Bronze',0x25232a,.43,.29),brass=paint('Brass',0xb68b3d,.46,.44),gold=paint('Dome',0xe6aa43,.409,.43),edge=paint('Graphite',0x273038,.48,.18),glass=paint('Curtain glass',0x293d46,.18,.28),lit=paint('Interior',0x829794,.29,.2),ochre=paint('Terracotta',0xb46f45),cement=paint('Cast concrete',0xb6b2a6),chalk=paint('Porcelain',0xf7f1df),light=paint('Luminaire',0xfff6d5),lawn=paint('Turf',0x639336),waterM=paint('Canal',0x213f47,.21,.2),asphalt=paint('Asphalt',0x777672),dust=paint('Roadside',0xb2a38b),green=paint('Grass',0x607a3b),wood=paint('Bark',0x574535);
const leaves=[0x365a34,0x4b713c,0x416334,0x628342,0x537439,0x32533b].map((v,i)=>paint('Canopy '+i,v));
const tall=new THREE.CylinderGeometry(.5,.5,1,48),round=new THREE.SphereGeometry(.5,12,8),crown=new THREE.IcosahedronGeometry(.5,0);
for(let i=0;i<crown.attributes.position.count;i++){
 const p=crown.attributes.position,x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=1+.17*Math.sin(x*17+y*24+z*9);
 p.setXYZ(i,x*s,y*s,z*s)
}
// Keep the rounded lighting on small flower beds and verge clumps.
for(let i=0;i<crown.attributes.position.count;i++){
 const n=new THREE.Vector3().fromBufferAttribute(crown.attributes.position,i).normalize();
 crown.attributes.normal.setXYZ(i,n.x,n.y,n.z)
}
const parkedShadows=[];
const transform=new THREE.Object3D(),matrix=new THREE.Matrix4(),groups=new Map();
function site(name,x=0,y=0,angle=0,elevation=0){
 const m=new THREE.Matrix4().makeRotationY(angle*rad);m.setPosition(-x,elevation,y);
 if(name==='Covered hall'||name==='District sports hall')m.scale(new THREE.Vector3(1.148,1.22,1.73));
 const follow=['Kart barriers','Track edging','Karts','Starting gantry','Pit lane','GoKart entrance','Bashundhara LPG','Roadside trees','Verge','Markings','Civil works','Bridge median','District walls','Road furniture','Plot boundaries','Corner stalls','Northern lots','Northern detail','Vegetation','Streets','Avenue lights','Median nose','Field boundary','Neighbourhood','Security booths','Bank group','District planting','Wild grass','Riparian understorey'].includes(name)||name.startsWith('Bridge ');
 const flat=name==='Track edging'||name==='Bashundhara LPG'||name==='Markings'||name==='Civil works'||name==='District walls'||name==='Road furniture'||name==='Bridge median';
 const plant=name==='Vegetation';
 const anchor=plant?[x,y]:null;
 function boxAt(material,e,n,z,w,d,h,a=0,shape=unit,tilt=0,pitch=0,instanceColor){
  const key=name+material.uuid+shape.uuid;
  if(!groups.has(key))groups.set(key,{name,material,shape,values:[],pivots:anchor?[]:null});
  if(instanceColor)(groups.get(key).colors??=[]).push(instanceColor);
  if(anchor)groups.get(key).pivots.push(plant?[e,n]:anchor);
  transform.position.set(-e,z,n);transform.scale.set(w,h,d);transform.rotation.set(pitch*rad,a*rad,tilt*rad,'YXZ');transform.updateMatrix();
  matrix.multiplyMatrices(m,transform.matrix);
  if(name==='Field boundary'){
   // Surveyed panels have common endpoints. Shear only the length axis,
   // including the cutout pickets. Keep the paired posts plumb.
   const v=matrix.elements,dx=-v[0]*.5,dn=v[2]*.5;
   const low=roadHeight(-v[12]-dx,v[14]-dn),high=roadHeight(-v[12]+dx,v[14]+dn);
   v[13]+=(low+high)*.5;
   if(w>.2)v[1]+=high-low
  }else if(follow)liftRoadPart(matrix,flat&&shape===unit);
  groups.get(key).values.push(matrix.clone())
 }
 return boxAt
}
function finish(){
 for(const {name,material,shape,values,pivots,colors} of groups.values()){
  const obj=new THREE.InstancedMesh(shape,material,values.length);
  values.forEach((m,i)=>obj.setMatrixAt(i,m));obj.name=name;if(pivots)obj.userData.pivots=pivots;
  if(colors)obj.userData.tints=colors;
  obj.receiveShadow=true;obj.castShadow=!material.userData.openwork&&name!=='Wild grass'&&name!=='Canal sedges'&&name!=='Markings'&&name!=='Ground'&&name!=='Skyline';obj.frustumCulled=false;world.add(obj)
 }groups.clear()
}
function surface(name,data,mat,y){
 if(['Meadows','road','walk','UIU Road','Work tracks','Worn shoulders'].includes(name))data=excavateGarage(data);
 const v=[],uv=[];
 const graded=['Kart circuit','Circuit grounds','LPG apron','road','walk','Meadows','field','UIU Road','Work tracks','Worn shoulders'].includes(name);
 function face(tri){
  const [a,b,c,d,e,f]=tri;
  const order=(c-a)*(f-b)-(d-b)*(e-a)>0?[0,2,4]:[4,2,0];
  for(const j of order){v.push(-tri[j],graded?y+roadHeight(tri[j],tri[j+1]):y,tri[j+1]);uv.push(tri[j]/12,tri[j+1]/12)}
 }
 if(graded)gradedFaces(data,face,!['Kart circuit','Circuit grounds','road','UIU Road','LPG apron'].includes(name));
 else data.forEach(face);
 const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geom.computeVertexNormals();
 const o=new THREE.Mesh(geom,mat);o.name=name;o.receiveShadow=true;world.add(o);return o
}
surface('Meadows',mapData.ground,green,-.09);
for(const [key,m,y] of [['water',waterM,-1.14],['walk',dust,.01],['field',lawn,.062]])surface(key,mapData[key],m,y);
// Shared survey boundaries keep the road, map and tyre contact in sync.
const pavers=paint('UIU Road pavers',0xa19c93,.94);
const workRoad=paint('Construction earth',0x946842,1);
surface('road',mapData.road,asphalt,.085);
surface('road',bridgeAprons,asphalt,.093);
surface('UIU Road',mapData.brickRoad,pavers,.085);
for(const [name,tris,y] of [['Work tracks',mapData.mudRoad,.085],['Worn shoulders',mapData.mudEdge,.035]]){
 const g=surface(name,tris,workRoad,y).geometry;
 const uv=g.attributes.uv.clone();
 for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)*12+380)/320,(uv.getY(i)*12+136)/200);
 g.setAttribute('uv2',uv)
}
const frond=frondGeometry();
const mark=site('Markings'),lanePaint=paint('Lane paint',0xc2c4c1);
for(const [x,y,X,Y] of mapData.lines)mark(lanePaint,(x+X)/2,(y+Y)/2,.103,2.96,.14,.018,Math.atan2(Y-y,X-x)/rad);
// Painted guidance on the last two dashes before the left-turn pockets.
for(const id of [2,6]){
 const approach=junctions[id].approach;
 for(const d of [49,92]){
  const x=approach.points.at(-1).x+(id===2?-d:d);
  for(const l of [approach,junctions[id-1].main]){
   const a=laneAt(l,x),b=laneAt(l,x+(id===2?1:-1));
   const arrow=site('Markings',x,a.y,Math.atan2(b.y-a.y,b.x-a.x)/rad);
   const left=l===approach;
   arrow(lanePaint,0,0,.101,2.5,.161,.011);
   if(left)arrow(lanePaint,1.17,.34,.101,.16,.83,.011);
   for(const side of [-1,1])arrow(lanePaint,left?1.17+side*.18:1.13,left?.56:side*.18,.102,.73,.157,.011,left?90+side*32:-side*32)
  }
 }
}
function ring(b,m,x,y,z,r,width,parts=64){
 for(let i=0;i<parts;i++){let a=360*i/parts;b(m,x+r*Math.cos(a*rad),y+r*Math.sin(a*rad),z,width,2*r*Math.tan(Math.PI/parts)+.015,width,a)}
}
{
 const terrace=site('Terrace',19.45,-104.16,12.95);
 terrace(cement,0,49,.065,84,15,.11);
 const b=site('Sport',-16,56,11.2);
 b(dust,0,63,.081,4.3,22,.03);

 for(let s of [-1,1]){
  b(chalk,32*s,-25,.11,.14,100,.025);b(chalk,0,-25+s*50,.11,64,.14,.025);
  b(chalk,0,-25+s*34,.11,40,.14,.025);
  for(let t of [-1,1]){b(chalk,t*20,-25+s*42,.11,.14,16,.025);b(chalk,t*3.66,-25+s*50,1.3,.12,.12,2.44)}
  b(chalk,0,-25+s*50,2.5,7.46,.12,.12)
 }
 b(chalk,0,-25,.11,64,.14,.025);ring(b,chalk,0,-25,.13,9.15,.11);


}
function frondGeometry(){
 const pos=[],idx=[];
 for(let j=0;j<12;j++){
  let t=j/11,L=2.9*t,H=1.7*Math.sin(t*3.5)+.04*t,B=Math.sin(Math.PI*t)*.43;
  pos.push(-L,H,-B,-L,H+.1,0,-L,H,B);
  if(j){let a=j*3;idx.push(a-3,a-2,a,a,a-2,a+1,a-2,a-1,a+1,a+1,a-1,a+2)}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx.concat([...idx].reverse()));geo.computeVertexNormals();
 for(let i=0;i<geo.attributes.normal.count;i++)geo.attributes.normal.setXYZ(i,0,1,0);
 return geo
}


function palm(b,e,n,h){
 b(wood,e,n,h/2,.33,.33,h,0,cyl);
 for(let j=0;j<17;j++)b(leaves[j%6],e,n,h,.8+j%3*.14,1,.39+(j%4)*.15,j*137,frond,j%4*6-9);
 for(let i=0;i<h-.2;i+=.41)b(joint,e,n,i,.371,.371,.069,0,cyl)
}
// Masjid Al Mustafa. The prayer axis is rotated relative to UIU Road.
{
 const b=site('Masjid Al Mustafa',-156,95,-6.67);
 b(cement,0,0,.33,60,58,.66);b(ochre,0,0,1,55,55,1.4);
 // Hollow out the entrance. The two side piers continue past the inner glazing.
 b(limestone,-4.65,0,13,41.3,50.6,22.7);
 for(let side of [-1,1])b(limestone,20.65,side*19.18,13,9.3,12.24,22.7);
 b(limestone,20.65,0,21.65,9.3,26.22,5.4);
 for(let z of [6,11,16,21,24.4]){
  b(joint,-4.66,0,z,41.5,50.82,.114);
  for(let k of [-1,1])b(joint,20.65,k*19.16,z,9.5,12.46,.108)
 }
 for(let z of [1.8,24.2,24.62])b(limestone,0,0,z,51.2,51.2,.26);
 b(limestone,0,0,25.65,35,35,2.7);
 for(let s of [-1,1]){
  b(glass,0,s*25.48,11,34,.24,17.3);
  for(let i=-16;i<=16;i+=2)b(bronze,i,s*25.76,11,.12,.34,17.45);
  for(let z of [2.5,8.2,16.2,19.7])b(bronze,0,s*25.85,z,34.3,.25,.23);
  for(let x=-14;x<=14;x+=4){
   for(let k of [-1,1]){
    b(brass,x+k*1.86,s*25.95,7,.12,.12,9);
    for(let j=0;j<10;j++){
     const t=(j+.5)/10,off=1.86*(1-t*t);
     b(brass,x+k*off,s*25.95,11.5+6.8*t,.13,.12,.81,0,unit,k*Math.atan(3.72*t/6.8)/rad)
    }
   }
  }
  for(let x=-15;x<=15;x+=1.5)b(bronze,x,s*25.48,21.55,.36,.25,2.1);
  for(let x=-15;x<=15;x+=1.55){b(joint,x,s*17.57,25.66,1,.15,1.12);b(light,x,s*17.66,25.66,.83,.09,.98)}
 }
 // Limestone colonnade, layered transoms and glass mezzanine.
 const greenGlass=paint('Portal green glass',0x385757,.26,.21);
 const tile=paint('Porcelain soffit',0xcac3ae);
 b(glass,16.21,0,10.02,.15,26.37,16.72);
 b(tile,21.53,0,1.814,11.79,26.25,.24);
 b(tile,21.53,0,18.24,11.79,26.25,.39);
 for(let j=-8;j<=8;j++){
  b(bronze,16.4,j*1.49,10.03,.15,.084,16.32);
  b(lit,16.37,j*1.49,10.69,.072,1.38,3.94)
 }
 for(let side of [-1,1]){
  b(limestone,25.6,side*23,13,1.08,5.5,22.2);
  b(bronze,26.61,side*13,10,1,.36,17.6);
  b(greenGlass,21.71,side*12.74,10,10.91,.15,16.32);
  b(tile,21.55,side*8.34,7.5,11.32,8.55,.44);
  b(tile,21.55,side*8.34,12.69,11.32,8.55,.44);
  for(let x of [17.1,22.19,26.29]){
   b(limestone,x,side*4.04,7.39,.59,.52,11.28);
   b(limestone,x,side*11.91,7.39,.59,.52,11.28);
   for(let z of [2.2,7.14,7.82,12.51])b(chalk,x,side*4.04,z,.82,.77,.25)
  }
  for(let y of [5.28,8.16,11.08]){
   b(bronze,26.95,side*y,5.19,.17,.139,6.48);
   b(greenGlass,21.41,side*y,8.31,.08,2.73,1.26)
  }
  b(brass,27.11,side*8.44,8.39,.34,8.62,.17);
  for(let k=0;k<5;k++)b(bronze,27.03,side*(4.43+2.11*k),10.31,.23,.2,16.49)
 }
 b(tile,21.54,0,12.57,11.93,8.31,.39);
 for(let i=0;i<3;i++){
  b(bronze,18.25+i*3.46,0,12.35,1.88,4.36,.083);
  for(let j=-4;j<=4;j++)b(brass,18.25+i*3.46,j*.44,12.29,1.66,.053,.058)
 }
 for(let j=-3;j<=3;j++){
  b(greenGlass,18.05,j*1.12,4.64,.13,1.097,5.38);
  b(brass,18.19,j*1.12+.42,3.75,.082,.066,1.5);
  b(limestone,18.16,j*1.12,3.19,.055,1.12,.2)
 }
 b(chalk,18.19,0,7.35,.63,8.31,.39);
 b(bronze,26.81,0,13.49,.28,8.76,.27);
 b(light,27,0,18.22,.26,25.63,.13);
 b(bronze,-25.65,0,11.5,1,12,13);
 for(let i=0;i<10;i++)b(limestone,27.6+i*.45,0,1.71-i*.17,1.1,28,.22);
 b(cement,37,0,.125,13,27,.2);
 // A mipmapped seam profile follows the lathe UVs all the way to the finial.
 var profile=[[0,26.4],[10.8,26.4],[12.6,27.4],[13.05,29],[13.1,31],[12.65,33],[11.7,35.3],[10.2,37.6],[8.1,39.8],[5.7,41.7],[3.1,43.35],[1.1,44.8],[.12,46]];
 var curve=new THREE.SplineCurve(profile.map(p=>new THREE.Vector2(...p))).getPoints(60);
 b(gold,-3,0,3.6,1,1,1,0,new THREE.LatheGeometry(curve.filter((p,i)=>i%2===0),72));
 gold.map=tex(128,16,(g,w,h)=>{
  const seam=g.createLinearGradient(0,0,w,0);
  for(const [x,tone] of [[0,'#c5c2bd'],[.012,'#d8d7d1'],[.036,'#fffdf9'],[.14,'#f6f5f2'],[.89,'#edece8'],[.977,'#eeeae6'],[1,'#c5c2bd']])seam.addColorStop(x,tone);
  g.fillStyle=seam;g.fillRect(0,0,w,h)
 });
 gold.map.repeat.x=40;
 b(brass,-3,0,50.6,.14,.14,6,0,cyl);b(brass,-3,0,49.6,.85,.85,1,0,round);
 const x=22.2,n=31,band=new THREE.CylinderGeometry(.5,.5,1,32,1,true);
 b(limestone,x,n,26.5,4.9,4.9,53,0,tall);
 for(let z=2;z<53;z+=1.25)b(joint,x,n,z,4.97,4.97,.045,0,band);
 for(let z of [26,27,28,41.5,42.4,43.3,52])b(bronze,x,n,z,5.72,5.72,.28,0,tall);
 for(let j=0;j<8;j++)ring(b,bronze,x,n,52.6+j*.65,2.95*Math.sqrt(1-(j/8)**2),.16,32);
 for(let a=0;a<360;a+=45)b(bronze,x+1.55*Math.cos(a*rad),n+1.55*Math.sin(a*rad),54.75,.13,.13,5.8,a,unit,-28);
 b(brass,x,n,58,.14,.14,4,0,cyl);
 for(let z of [26.54,27.57,42.01,42.92,52.53])b(light,x,n,z,5.39,5.39,.136,0,tall);
 for(let j=0;j<8;j++){
  const a=j*.785398;
  b(brass,x+2.46*Math.cos(a),n+2.46*Math.sin(a),39.74,.136,.386,1.79,a/rad);
  b(light,x+2.53*Math.cos(a),n+2.53*Math.sin(a),39.78,.07,.21,1.57,a/rad)
 }
 for(let j of [-1,1])for(let i=0;i<2;i++)palm(b,31.2,j*(16.1+i*6.2),6+i)
}

// Both storeys of the hospital podium share the same datum with the arrival court.
const hospital=(name,height=hospitalDeck)=>site(name,-283,-75,10,height);
{
 const b=hospital('United Medical College Hospital');

 b(glass,0,-21,19.3,80,16,38.5);
 for(let x of [-34,0,34]){
  b(limestone,x,4,18.9,14,42,37.8);
  b(glass,x,25.3,19,13,.6,36);
  for(let j=1;j<10;j++)b(cement,x,4,j*3.8,14.8,43,.28);
  for(let s of [-1,1]){
   b(glass,x+s*7.1,5,19,.23,33,36);
   for(let k=-10;k<24;k+=3.3)b(ochre,x+s*7.26,k,19,.26,.45,36)
  }
 }
 b(limestone,0,20,10,70,12,19.9);
 for(let j=0;j<5;j++){
  b(lit,0,26.17,2.4+j*3.8,68,.4,2.65);
  for(let k=-33;k<=33;k+=3)b(ochre,k,26.5,2.4+j*3.8,.31,.42,3.8)
 }
 for(let s of [-1,1]){
  b(limestone,40.25*s,-20,21,4.9,20.5,42);
  b(glass,40.25*s,-30.4,21,3.65,.2,40);
  b(chalk,40.25*s,-30.8,41,5,1.1,1.4);
  for(let y of [-29,-14,10,24])b(limestone,41.7*s,y,20.1,2.9,4,40);
  for(let j=1;j<11;j++)b(cement,40.2*s,-21,j*3.8,5.5,20,.24);
  for(let y=-25;y<22;y+=2.1)b(bronze,43.18*s,y,12,.37,.27,16);
  for(let i=0;i<6;i++)b(cement,43*s,-2,4+i*3.35,.65,48,.25)
 }
 for(let j=1;j<=10;j++){
  const z=j*3.8;
  b(limestone,0,-29.17,z,78,.58,.39);
  for(let x=-36;x<=36;x+=3){
   b(edge,x,-29.55,z-1.93,.13,.34,3.72);
   b(rand()<.44?lit:glass,x+1.43,-29.22,z-1.93,2.73,.25,3.28);
   b(edge,x+1.43,-29.53,z-1.48,2.8,.07,.1);
  }
 }
 for(let s of [-1,1]){
  const height=s<0?19:15.2;
  b(ochre,s*20,-31.22,4+height,35.94,1.42,.49);
  for(let j=0;j<height/3.8;j++)b(edge,s*20,-30.86,4+j*3.8,35.8,1.24,.27)
 }
 b(glass,0,-30.5,20,6,1.7,39);
 for(let s of [-1,1])b(chalk,s*3.55,-31.4,20.6,.72,2,41);
 for(let x=-2.8;x<3;x+=1.4)b(bronze,x,-31.48,20,.14,.24,39);
 for(let i=0;i<11;i++)b(edge,0,-31.49,1+i*3.8,6,.23,.2);
 b(limestone,0,-31,40,8,4,1.4);
 for(let side of [-1,1]){
  b(limestone,side*2.8,-32.49,37.6,1.12,1.08,5.53);
  b(limestone,side*3.56,-32.18,30.22,.54,.87,17);
  b(glass,side*1.23,-32.01,36.75,2.16,.35,5.43)
 }
 b(cement,0,-21,38.6,79,16.5,.7);
 for(let s of [-1,1]){
  b(chalk,-19+s*10.13,-37,7.24,.74,13.18,.67);
  b(chalk,-19,-37+s*6.28,7.24,20.64,.63,.67)
 }
 for(let j=-2;j<=2;j++){
  b(cement,-19+j*4.36,-37,7.23,.31,12.64,.6);
  b(light,-19+j*4.36,-37,6.904,.11,12.53,.059)
 }
 for(let j=0;j<6;j++)b(light,-19,-42.77+j*2.31,6.902,20.02,.104,.072);
 b(lit,-19,-37,7.58,20.6,12.6,.128);
 for(let j=-6;j<=6;j++)b(edge,-19+j*1.53,-37,7.74,.091,12.65,.18);
 for(let x of [-28,-10])for(let y of [-34,-42])b(limestone,x,y,3.6,.75,.75,7.2);
 for(let j=0;j<6;j++)b(glass,-19,-41.9+j*1.98,7.71,19.74,1.83,.08);

 for(let x of [-29,-20,18,28]){b(cement,x,-22,39.6,5,4,1.65);for(let j=0;j<3;j++)b(edge,x-1.5+j*1.5,-22,40.52,1.25,1.25,.18,0,cyl)}
 for(let i=0;i<4;i++)palm(b,9+i*7.5,-43.35,3.8)
}
function dwelling(e,n,w,d,a,nf,kind,name){
 if(kind===3)return shed(e,n,w,d,a);
 const b=site(name,e,n,a),h=nf*3.08,wall=[cement,limestone,ochre,C.band,C.core][Math.abs(Math.floor(e))%5];
 if(kind===2 && e>111){
  for(let j=0;j<=nf;j++){
   b(cement,0,0,j*3.08+.16,w,d,.32);
   if(j<nf)for(let x=-w*.45;x<w*.5;x+=w*.3)for(let y of [-.4,0,.4]){
    b(j%2?joint:cement,x,y*d,j*3.08+1.6,.52,.52,3.1);
    if(j<nf-2&&rand()>.45)b(ochre,x,y*d,j*3.08+.88,w*.28,.24,1.65)
   }
  }return
 }
 b(edge,w*.24,0,h+1.1,1.8,1.8,2.2,0,cyl);
 if(kind)for(let f=0;f<nf;f++){
  const x=w*(e%2?.26:-.24);
  b(cement,x,d*.5+1.1,f*3.08+.26,w*.32,2.35,.24);
  b(edge,x,d*.5+2.12,f*3.08+1.24,w*.32,.1,.1);
  for(let i=-3;i<=3;i++)b(limestone,x+i*w*.05,d*.5+2.1,f*3.08+.7,.11,.1,1)
  if(f%2)b(leaves[3],x,d*.5+1.38,f*3.08+.73,2.5,.84,.9,0,blob)
 }
 b(wall,0,0,h/2,w,d,h);
 b(cement,0,0,h+.13,w+.35,d+.35,.28);
 b(wall,-w*.27,0,h+1.3,w*.2,d*.5,2.6);
 for(let s of [-1,1]){
  for(let i=0;i<nf;i++){
   let z=i*3.08+1.7;
   b(glass,0,s*d*.5,z,w*.91,.15,1.91);
   b(lit,s*w*.5,0,z,.18,d*.8,1.91);
   if(kind){b(cement,0,s*(d*.5+.32),z-1.29,w,.99,.22);b(edge,0,s*(d*.5+.77),z-.4,w,.08,.09)}
  }
  for(let x=-w*.42;x<w*.45;x+=3.42)b(wall,x,s*(d*.5+.16),h*.5,.75,.56,h);
  for(let y=-d*.34;y<d*.42;y+=3.2)b(wall,s*(w*.5+.12),y,h*.5,.48,1.6,h);
  if(kind)b(ochre,s*w*.27,s*(d*.5+.32),h*.5,1.8,.73,h+.8)
 }
}
const tin=paint('Zinc',0x9eafb1,.54,.34),teal=paint('Green sheet',0x386e62),roofRed=paint('Red roofing',0xbb3931),umber=paint('Brick wall',0xa15a40),blueRoof=paint('Blue roof',0x356fa2);
function shed(e,n,w,d,a){
 const b=site('South warehouses',e,n,a),m=[joint,tin,blueRoof,teal][rand()*4|0];b(cement,0,0,3.6,w,d,7.2);
 for(let k of [-1,1]){b(m,k*w/4,0,8,w*.53,d+1,.29,0,unit,k*10);b(edge,k*w/2,0,4,.15,d-2,1.6)}
 for(let i=-1;i<2;i++)b(tin,i*w*.29,d*.5,2.5,w*.25,.35,4.7)
}

for(const p of mapData.blocks) dwelling(...p,p[1]<-242&&p[0]<-155&&p[0]>-295?'Executive Complex':'Neighbourhood');
const skyline=site('Skyline'),tree=site('Vegetation'),street=site('Streets');
// The trunk and foliage share a single indexed draw per species.
const foliage=SM({roughness:1,vertexColors:true});
const hedgeFinish=SM({roughness:1}),hedgeBase=paint('Hedge bed',0x3b4935);
foliage.name='Tree collection';
// Distance-based culling is radial. Fade the canopy on that same sphere,
// including at the edges of a wide field of view when driving fast.
// One mipmapped tile for leaf clusters, flecks of sun and flowering tips.
// The pattern stays in world space, so it never swims as the camera moves.
const canopyWash=tex(512,512,(ctx,w,h)=>{
 let state=21629;
 const noise=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 ctx.fillStyle='#754900';ctx.fillRect(0,0,w,h);
 function dab(x,y,r,angle,red,green,blue=0){
  ctx.fillStyle='rgb('+red+','+green+','+blue+')';
  for(const u of [x,x<r?x+w:x>w-r?x-w:null])if(u!==null)
   for(const v of [y,y<r?y+h:y>h-r?y-h:null])if(v!==null){
    ctx.beginPath();ctx.ellipse(u,v,r,.52*r,angle,0,Math.PI*2);ctx.fill()
   }
 }
 for(let j=0;j<305;j++){
  const x=noise()*w,y=noise()*h,value=54+126*noise(),a=noise()*3.14;
  for(let k=0;k<15;k++)dab(x+56*(noise()-.5),y+45*(noise()-.5),8+noise()*15,a+noise(),value+noise()*46|0,62);
 }
 for(let j=0;j<940;j++){
  const x=noise()*w,y=noise()*h,a=noise()*6.28,value=38+151*noise();
  for(let i=0;i<5;i++)dab(x+21*(noise()-.5),y+19*(noise()-.5),2.4+noise()*6,a+noise()*1.7,value+noise()*54|0,65+189*noise()|0);
 }
 for(let j=0;j<32;j++){
  const x=noise()*w,y=noise()*h;
  for(let i=0;i<7;i++)dab(x+23*(noise()-.5),y+19*(noise()-.5),3+noise()*6,noise()*3,162,87,158+noise()*97|0)
 }
});
canopyWash.anisotropy=1;
foliage.onBeforeCompile=hedgeFinish.onBeforeCompile=shader=>{
 receiveHeadlights(shader);
 shader.uniforms.canopyWash={value:canopyWash};
 shader.uniforms.duskAmount=skyU.night;
 shader.uniforms.daylightAxis={value:sunVector};
 shader.uniforms.leafClock=skyU.clock;
 const vars='varying vec4 wash; varying vec3 lightBand;\n';
 shader.vertexShader='uniform vec3 daylightAxis; uniform float leafClock;\n'+vars+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  #ifndef USE_INSTANCING_COLOR
   // Flex only the upper crown, leaving the trunk and forks anchored.
   float crown=smoothstep(.49,1.,position.y)*step(color.r,color.g);
   float phase=dot(instanceMatrix[3].xz,vec2(.12,.187))+leafClock*1.53;
   float flutter=sin(phase*2.33+position.x*9.+position.z*7.);
   transformed.xz+=vec2(.012,.005)*crown*(sin(phase)+.34*flutter);
   transformed.y+=.003*flutter*crown;
  #endif
 `).replace('#include <fog_vertex>',`

  fogDepth=length(mvPosition.xyz);
  vec3 point=(instanceMatrix*vec4(position,1.)).xyz;
  vec3 axis=normalize(transformedNormal)*mat3(viewMatrix);
  float sunFacing=dot(axis,daylightAxis);
  float variation=fract(dot(instanceMatrix[3].xz,vec2(.0634,.0942)));
  #ifdef USE_INSTANCING_COLOR
   wash=vec4(point*.35,.45+.16*variation);
   lightBand=vec3(sunFacing*.26+axis.y*.125+position.y*.49+.217,0.,.88);
  #else
   wash=vec4(point*.219,variation);
   lightBand=vec3(sunFacing*.32+axis.y*.065+position.y*.42+.06,position.y,step(color.r,color.g));
  #endif
 `);
 shader.fragmentShader=vars+'uniform sampler2D canopyWash; uniform float duskAmount;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
  // Weight the three projections by the actual polygon slope. Smooth
  // vertex normals alone can smear a leaf down the side of a crown.
  vec3 blend=abs(cross(dFdx(wash.xyz),dFdy(wash.xyz)));
  blend*=blend;
  blend/=max(1.e-22,dot(blend,vec3(1.)));
  vec3 paint=texture2D(canopyWash,wash.zy).rgb*blend.x+
             texture2D(canopyWash,wash.xz).rgb*blend.y+
             texture2D(canopyWash,wash.xy).rgb*blend.z;
  // Keep painted leaf shadows attached to real branches at every scale.
  float facing=lightBand.x+.68*(paint.r-.48)+.245*(paint.g-.44);
  float day=1.-smoothstep(.035,.56,duskAmount);
  float mid=smoothstep(.338,.435,facing);
  vec3 leaf=mix(vec3(.056,.154,.163),vec3(.132,.315,.208),smoothstep(-.026,.231,facing));
  leaf=mix(leaf,vec3(.266,.469,.258),mid);
  leaf=mix(leaf,vec3(.604,.735,.357),smoothstep(.536,.755,facing));
  leaf+=vec3(.131,.077,-.034)*(wash.w-.49)+vec3(.085,.093,.064)*(paint.r-.48);
  leaf+=vec3(.146,.116,.065)*smoothstep(.53,.91,paint.g)*smoothstep(.105,.552,facing);
  // Edge transmission follows the light direction on the far side of the leaves.
  float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
  float back=max(0.,-dot(directionalLights[0].direction,normalize(vViewPosition)));
  leaf+=vec3(.204,.164,.073)*rim*back*back*smoothstep(.15,.44,facing);
  float bloom=step(.856,wash.w)*smoothstep(.26,.71,paint.b)*smoothstep(.52,.8,lightBand.y);
  leaf=mix(leaf,mix(vec3(.628,.293,.357),vec3(.94,.671,.569),mid),bloom);
  vec3 lit=gl_FragColor.rgb;
  float sunlight=smoothstep(.075,.62,reflectedLight.directDiffuse.g/max(.04,vColor.g));
  leaf*=mix(vec3(.84,.881,.982),vec3(1.083,1.024,.954),sunlight);
  // Modulate the existing night light with the same brushwork.
  lit*=1.+lightBand.z*(paint.r-.48)*.29;
  gl_FragColor.rgb=mix(lit,leaf*.844+lit*.166,day*lightBand.z);
  #include <tonemapping_fragment>
 `)
};
const models={},greens=[0x528041,0x54773b,0x638242,0x507b43,0x426e3b,0x69874a,0x50773a,0x658443,0x56833f,0x477844,0x678843];
for(const [id,[v,indices,fans]] of Object.entries(treeset)){
 const pos=[],colors=[],g=new THREE.BufferGeometry();
 const top=new THREE.Color(greens[id]),bark=new THREE.Color(0x694c37);
 for(let i=0;i<v.length;i+=4){
  const x=v[i]/1e4,y=v[i+1]/1e4,z=v[i+2]/1e4,leaf=v[i+3];
  pos.push(x,y,z);
  const tone=leaf?top:bark;
  const light=leaf?.226+.26*y+.151*leaf+.048*Math.sin(i*9):.58+.25*y;
  colors.push(tone.r*light,tone.g*light,tone.b*(light+.055))
 }
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();g.userData.fans=fans;models[id]=g
}
// Map the original survey codes to compact silhouettes by crown shape.
const speciesFor=new Map([
 [51,57,111,192],[67,68,69,121],[52,59,133,193],[48,50,83,84],
 [53,65,70,71],[81,82,122,139,143],[77,79,100,108,134,197,199]
].flatMap((codes,i)=>codes.map(code=>[code,i])));
const surveyTree=id=>models[speciesFor.get(id)??7];
// Rounded shoulders, full flat base. The ends disappear inside the
// neighbouring plants, so they need no caps at the bottom.
const bush=(()=>{
 const g=new THREE.BufferGeometry(),v=[],uv=[],idx=[];
 for(const [j,[y,r]] of [[-.5,.38],[.16,.502],[.44,.39]].entries()){
  for(let i=0;i<=8;i++){
   const a=(i+.5)*Math.PI/4,k=v.length/3;
   v.push(Math.sin(a)*r,y+.054*Math.cos(3*a+j),Math.cos(a)*r);
   uv.push(i/8,(y+.5)*.58);
   if(j&&i<8)idx.push(k-9,k-8,k,k,k-8,k+1)
  }
 }
 v.push(0,.53,0);uv.push(.5,.94);
 for(let i=18;i<26;i++)idx.push(i,i+1,27);
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();return g
})();
function gardenTree(b,x,y,h,spin=0){
 const id=Math.abs(Math.floor(x*31+y*7+spin*3.73))%8;
 b(foliage,x,y,.02,h*.97,h*.97,h,spin,models[id])
}
function border(b,x,y,z,length,width,height,angle=0){
 const n=Math.ceil(length/1.16);
 for(let j=0;j<n;j++){
  const d=length*((j+.5)/n-.5);
  b(leaves[2+j%3],x+Math.cos(angle*rad)*d,y+Math.sin(angle*rad)*d,z,1.6*length/n,width,height*(1+.12*Math.sin(j*8)),angle,bush)
 }
}
// Index ground triangles once. Check the whole root zone and keep both
// surveyed and procedural trees off paths, water, tarmac and practice dirt.
const dryLot=(()=>{
 const cells=new Map();
 for(const key of ['water','bank','walk','road','raisedWalk','mudRoad','brickRoad','loop','circuit','earth','parkPath']){
  for(const t of mapData[key]){
   const q={t,x0:Math.min(t[0],t[2],t[4]),x1:Math.max(t[0],t[2],t[4]),n0:Math.min(t[1],t[3],t[5]),n1:Math.max(t[1],t[3],t[5])};
   for(let i=Math.floor(q.x0/32);i<=Math.floor(q.x1/32);i++)
    for(let j=Math.floor(q.n0/32);j<=Math.floor(q.n1/32);j++){
     const id=i*4096+j;
     if(!cells.has(id))cells.set(id,[]);
     cells.get(id).push(q)
    }
  }
 }
 return function dryLot(x,n,r){
  for(let i=Math.floor((x-r)/32);i<=Math.floor((x+r)/32);i++)
   for(let j=Math.floor((n-r)/32);j<=Math.floor((n+r)/32);j++)
   for(const q of cells.get(i*4096+j)||[]){
   if(x+r<q.x0||x-r>q.x1||n+r<q.n0||n-r>q.n1)continue;
   const t=q.t;
   let pos=false,neg=false;
   for(let j=0;j<6;j+=2){
    const dx=t[(j+2)%6]-t[j],dn=t[(j+3)%6]-t[j+1],u=x-t[j],v=n-t[j+1];
    const k=THREE.MathUtils.clamp((dx*u+dn*v)/(dx*dx+dn*dn||1),0,1);
    if((u-dx*k)**2+(v-dn*k)**2<=r*r)return false;
    const cross=u*dn-v*dx;pos||=cross>0;neg||=cross<0
   }
   if(!pos||!neg)return false
  }
  return true
 }
})();
// Keep one spacing record for the surveyed trees and additional planting.
const avenueAxis=mapData.median.filter(m=>m[4]===3.45).sort((a,b)=>a[0]-b[0]);
function avenuePoint(x,d=0){
 let l=0,r=avenueAxis.length-1;
 while(r-l>1){const m=(l+r)>>1;if(avenueAxis[m][0]>x)r=m;else l=m}
 const [e,n,a]=avenueAxis[l],angle=a*rad;
 return [x-d*Math.sin(angle),n+(x-e)*Math.tan(angle)+d*Math.cos(angle),a]
}
const avenueTrees=[];
// Leave space for the surveyed compounds, entry aprons and courts.
function reservedLot(x,n){
 return x>530&&x<586&&n>290&&n<383||x>735&&x<930&&n>301&&n<574||
  x>686&&x<733&&n>440&&n<520||x>190&&x<220&&n>183&&n<210||
  x>478&&x<554&&n>80&&n<230||x> -159&&x< -106&&n>178&&n<209||
  x> -138&&x< -28&&n> -242&&n< -124||x> -282&&x< -70&&n> -340&&n< -246||
  x> -234&&x< -76&&n> -120&&n<43||x> -413&&x< -325&&n>22&&n<94||
  x>15&&x<93&&n> -220&&n< -169
}
function plantAvenue(b,x,n,h,spin){
 if(reservedLot(x,n))return false;
 const [_,y,a]=avenuePoint(x),d=Math.abs(n-y)*Math.cos(a*rad);
 // Keep the parapets and both ends of each water crossing clear.
 if(d<18.9||d<28&&madaniDecks.some(q=>Math.abs(x-q.x)<q.half+5))return false;
 const height=THREE.MathUtils.clamp(h,4.6,d<28?8.8:11.7),r=height*.366;
 if(avenueTrees.some(([e,y,k])=>(x-e)**2+(n-y)**2<(.87*(r+k))**2))return false;
 const code=8+Math.floor(Math.abs(x*37+n*89))%3;
 // A short setback gets a smaller tree, never a flattened crown.
 const width=Math.min(height*.91,(d-16.72)/.46);
 const trunkHeight=Math.min(height,width*1.36);
 avenueTrees.push([x,n,r]);
 b(foliage,x,n,-.025,width,width,trunkHeight,spin,models[code]);
 return true
}
const plantedTrunks=[];
for(let [index,[x,y,h,code]] of mapData.trees.entries()){
 const r=index>=mapData.groveStart?rr(.45,.68):y>130&&x>95&&x<327?1.05:rr(.79,1.17),spin=rand()*360;
 if(reservedLot(x,y)||x>222&&x<272&&y>170&&y<187||!dryLot(x,y,.38))continue;
 if(y>0&&y<450&&Math.abs(y-avenuePoint(x)[1])<63){
  plantAvenue(tree,x,y,h,spin);
  continue
 }
 if(x> -18&&x<113&&Math.abs(y-185.6-.145*x)<16)continue;
 plantedTrunks.push([x,y,h]);
 // The mosque verge has slender palms instead of round crowns.
 if(y>46&&y<112&&x+.2*y> -82&&x+.2*y< -76){
  const planter=site('Mosque palms',x,y);
  planter(wood,0,0,h*.5,.259,.259,h,0,cyl6);
  for(let i=0;i<12;i++)planter(leaves[i%6],0,0,h,.68,.92,.75+i%4*.17,spin+i*137.5,frond,i%3*12-16);
 }else tree(foliage,x,y,-.09,r*h,r*h,h,spin,surveyTree(code))
}
// Background footprints have the same road and water clearance checks as homes.
// Stable floor and window spacing on the existing skyline footprints.
// Filter the pattern down to its mean colour before the windows become subpixel.
const distantWalls=new THREE.ShaderMaterial({
 extensions:{derivatives:true},
 uniforms:{night:{value:0},dusk:{value:0},haze,fogTint:{value:root.fog.color}},
 vertexShader:`
 varying vec3 shade;
 varying vec4 bays;
 varying float seed;
 void main(){
  vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  vec3 axis=normalize(mat3(instanceMatrix)*normal);
  seed=fract(dot(instanceMatrix[3].xz,vec2(.06173,.1031)));
  vec3 plaster=mix(vec3(.621,.653,.661),vec3(.879,.782,.643),seed);
  if(seed<.216)plaster=vec3(.703,.54,.44);
  float facing=max(dot(axis,normalize(vec3(-.906,.867,.47))),0.);
  shade=plaster*(vec3(.639,.711,.799)+vec3(.429,.376,.298)*facing);
  shade*=.77+.23*smoothstep(-.55,.27,position.y);
  float width=abs(normal.z)>.5?span.x:span.z;
  vec2 count=max(vec2(2.,1.),floor(vec2(width,span.y)/vec2(2.88,3.19)+.5));
  bays=vec4(uv*count,1.-abs(normal.y),uv.y);
  vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*eye;
  bays.w=length(eye.xyz);
 }`,
 fragmentShader:`
 uniform vec2 haze;uniform vec3 fogTint;
 uniform float night,dusk;
 varying vec3 shade;
 varying vec4 bays;
 varying float seed;
 void main(){
  vec2 aa=max(fwidth(bays.xy),vec2(.002)),cell=fract(bays.xy);
  vec2 mask=1.-smoothstep(vec2(.29,.258)-aa*.52,vec2(.29,.258)+aa*.52,abs(cell-.5));
  float blend=smoothstep(.29,.99,max(aa.x,aa.y));
  float pane=mix(mask.x*mask.y,.3,blend)*bays.z;
  vec3 wall=shade*mix(vec3(1.),vec3(.228,.301,.427),night)*mix(vec3(1.),vec3(1.05,.822,.774),dusk);
  vec3 windowTint=mix(vec3(.194,.316,.381),vec3(.049,.067,.102),night);
  if(night>.03){
   // Independent rooms share a little light across two panes. No
   // diagonal repeating sequence or saturated window colours.
   vec2 room=floor(bays.xy*vec2(.5,1.));
   vec3 key=fract(vec3(room.xyx+seed*47.2)*vec3(.1647,.1931,.1267));
   key+=dot(key,key.zxy+31.41);
   float occupancy=fract((key.x+key.z)*key.y);
   float lamp=smoothstep(.793,.899,occupancy)*(.23+.24*fract(occupancy*73.9));
   windowTint+=vec3(1.,.868,.704)*smoothstep(.28,.89,night)*mix(lamp,.055,blend);
  }
  float band=smoothstep(.84,.96,cell.y)*bays.z*(1.-blend);
  gl_FragColor=vec4(mix(mix(wall*(1.-.126*band),windowTint,pane*.944),fogTint,smoothstep(haze.x,haze.y,bays.w)),1.);
 }`
});
for(const [x,n,w,d,angle,z] of mapData.skyline)skyline(distantWalls,x,n,z*.5,w,d,z,angle);

for(const [x,y,w,d,a,f] of mapData.linkLots)dwelling(x,y,w,d,a,f,1,'Neighbourhood');
for(const [x,y,h,id] of mapData.linkTrees)if(dryLot(x,y,.38)){
 plantedTrunks.push([x,y,h]);
 tree(foliage,x,y,-.09,h*.85,h*.85,h,x,surveyTree(id))
}
seed=mapData.skylineSeed;
function lamp(x,y,angle){
 street(edge,x,y,4.1,.14,.14,8.2,0,cyl6);
 street(edge,x,y,8.21,4,.13,.14,angle);
 street(edge,x,y,.82,.254,.254,1.36,0,cyl6);
 for(const s of [-1,1]){
  const u=s*Math.cos(angle*rad),v=s*Math.sin(angle*rad);
  street(edge,x+u*.38,y+v*.38,7.988,.913,.083,.073,angle,unit,-s*26);
  street(edge,x+u*1.79,y+v*1.79,8.196,.799,.371,.143,angle);
  street(light,x+u*1.8,y+v*1.8,8.088,.659,.31,.081,angle)
 }
}
const oil=paint('Rubber',0x202223),saffron=paint('Safety yellow',0xf4bd1f),indigo=paint('Sports surface',0x335082),jade=paint('Pitch',0x39784b),copper=paint('Clay tile',0xb96a55),lantern=paint('Sconce',0xffdfb5),lobby=paint('Lobby glass',0x617e82,.22,.23),pond=paint('Fountain blue',0x168fbb,.23,.42),salmon=paint('Awning',0xd54d30);
const entranceBrick=paint('Brick paving',0x8f5a4e);
const U=site('Civil works'),kerbYellow=paint('Yellow kerb',0xc89a47),medianStone=paint('Kerb stone',0xa5a29a);
function archRoof(b,x,y,z,w,d,rise,m,end,middle=m){
 for(let i=0;i<24;i++){
  let t=(i+.5)/12-1,theta=Math.atan(-4*rise*t/w);
  b(i<2||i>=22?end:Math.abs(t)<.49?middle:m,x+t*w/2,y,z+rise*(1-t*t),w/24/Math.cos(theta)+.055,d,.21,0,unit,-theta/rad);
  for(let sign of [-1,1])b(end,x+t*w/2,y+sign*(d/2-.21),z+rise*(1-t*t)*.5-.17,w/24+.02,.27,rise*(1-t*t)+.41);
  b(edge,x+t*w/2,y-d/2,z+rise*(1-t*t)-.2,w/24/Math.cos(theta)+.03,.18,.35,0,unit,-theta/rad)
 }
}
function sign(b,txt,x,y,h,w,depth,angle,ink,bg){
 const texture=tex(1024,128,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';g.font='bold 87px Arial';g.fillText(txt,W/2,H*.52,W-44)},false);
 const material=SM({map:texture,roughness:.58,emissive:0xffffff,emissiveMap:texture,emissiveIntensity:0});material.name='Sign '+txt;
 b(material,x,y,h,w,depth,.13*w,angle)
}
function hedge(b,x,y,z,l,a){
 b(leaves[0],x,y,z,l,.58,.58,a);
 for(let j=-l/2+.33;j<l/2;j+=.85)b(leaves[1+(j*j|0)%4],x+Math.cos(a*rad)*j,y+Math.sin(a*rad)*j,z+.24,1.29,.76,.73,a,bush)
}
for(const [x,y,a,l,w] of mapData.median){
 const entrance=y>182&&y<263&&w===4.12;
 if(entrance){
  const p=site('Bridge median',x,y,a);
  p(umber,0,0,.287,l+.012,w,.397);
  p(entranceBrick,0,0,.493,l,w-.11,.082);
  for(const side of [-1,1]){
   p(umber,0,side*(w/2-.065),.498,l,.14,.13);
   for(const h of [.235,.347,.459])p(joint,0,side*(w/2+.004),h,l,.012,.011)
  }
  continue
 }
 if(bridgeMedian(x,y,w)){
  // One solid spine between the two carriageways, directly below the lamps.
  const b=site('Bridge median',x,y,a),width=bridgeSection.median;
  b(asphalt,0,0,-.008,l+.025,w+.16,.197);
  b(joint,0,0,.24,l+.02,width,.30);
  b(cement,0,0,.603,l+.018,width-.22,.474);
  b(chalk,0,0,.863,l+.013,width-.19,.058);
  for(const side of [-1,1]){
   b(edge,0,side*(width/2-.101),.607,l-.012,.034,.097);
   b(saffron,0,side*(width/2-.079),.608,.19,.02,.078)
  }
  continue
 }
 if(w<1&&y>900){
  U(umber,x,y,.295,l+.025,w,.41,a);
  U(cement,x,y,.536,l+.025,w+.06,.085,a);
  continue
 }
 U(medianStone,x,y,.235,l+.025,w,.32,a);
 U(w>2?lawn:hedgeBase,x,y,.42,l,w-.32,.16,a);
 if(w>2){
  if(Math.abs(x)<680||y>230){
   U(leaves[(Math.abs(x)|0)%5],x,y,.79,l*1.32,1.31,.83,a,bush);
   for(let s of [-1,1])U((Math.round(x/2.7)%2)?oil:w===3.45?kerbYellow:chalk,x-s*Math.sin(a*rad)*(w/2-.08),y+s*Math.cos(a*rad)*(w/2-.08),.26,l,.21,.35,a)
  }
 }else U(leaves[0],x,y,.798,l*1.49,.96,.946,a,bush)
}
// The entrance portals share the road's bearing and clearance.
for(const [i,[x,y,a,w]] of mapData.bashundhara.gates.entries()){
 if(i===2){
  // L Block has three separate concrete light piers, a brick island
  // and a small gatehouse, with no arch across the carriageway.
  const p=site('Bridge checkpoint',x,y,a);
  for(const k of [-1,0,1]){
   const u=k*(w+.65);
   p(cement,u,0,3.59,1.12,1.46,6.99);
   p(joint,u,0,.46,1.26,1.62,.64);
   p(limestone,u-k*1.24,0,7.06,4.05,2.08,.32);
   p(cement,u-k*1.24,0,7.25,4.17,2.22,.11);
   p(edge,u-k*.55,0,7.55,.8,.35,.44);
   p(light,u-k*.55,-.185,7.56,.57,.026,.251);
   for(const s of [-1,1])p(light,u-k*1.73,s*.64,6.88,1.16,.28,.071)
  }
  p(limestone,0,-4.22,1.81,2.55,3.11,2.58);
  p(glass,0,-4.22,2.13,2.59,3.15,1.33);
  p(cement,0,-4.22,3.18,3.11,3.68,.19);
  for(const k of [-1,1])for(const j of [-1,1])p(limestone,k*1.23,-4.22+j*1.48,2.14,.166,.183,1.52);
  continue
 }
 const b=site('Bashundhara gates',x,y,a);
 for(const side of [-1,1]){
  const u=side*(w+.65);
  b(limestone,u,0,3.15,1.04,1.3,6.3);
  b(edge,u,0,.49,1.22,1.56,.84);
  b(brass,u,0,5.06,1.18,1.46,.12);
  b(jade,u,0,6.23,1.52,1.7,.25)
 }
 b(jade,0,0,5.85,w*2+2.5,1.15,1.14);
 b(brass,0,0,5.25,w*2+2.52,1.19,.09);
 b(limestone,0,0,6.5,w*2+2.82,1.4,.18);
 for(const dir of [-1,1]){
  sign(b,['BITUMIN GATE','L BLOCK GATE'][i],0,dir*.6,5.86,8.3,.045,dir<0?180:0,'white','#326f47');
  for(const k of [-1,1])b(light,k*w*.54,dir*.2,5.17,1.76,.2,.07)
 }
}
{
 const [x,y,w]=mapData.lBlock.at(-1);
 const b=site('L Block turnaround',x,y-.5);
 for(let i=-9;i<=9;i++){
  b(i%2?chalk:salmon,i*1.9,0,.58,1.88,.65,.96);
  b(cement,i*1.9,0,.21,1.89,.84,.26);
  b(saffron,i*1.9,-.335,.83,.38,.055,.13)
 }
}

// The Dubai Road entrance remains modelled behind the closed sliding gate.
{
 const [x,y,a,w]=mapData.bashundhara.gates[0],b=site('Bitumin checkpoint',x,y,a);
 for(const s of [-1,1]){
  const mid=s*w*.5;
  b(edge,mid,0,.52,w,.23,.85);
  for(let j=0;j<34;j++)b(edge,s*(j+.5)*w/34,0,1.54,.068,.094,1.51);
  for(const h of [1,1.97,2.24])b(edge,mid,0,h,w,.14,.1);
  for(let j=0;j<14;j++)b(j%2?chalk:salmon,s*(j+.5)*w/14,0,.68,w/14,.245,.21);
  b(chalk,mid,-.13,1.61,1.03,1.03,.1,0,cyl,0,90);
  b(salmon,mid,-.21,1.61,.935,.935,.085,0,cyl,0,90);
  b(chalk,mid,-.27,1.61,.69,.074,.162);
  b(ochre,s*(w+6),0,.8,10.9,.32,1.6);
  b(limestone,s*(w+6),0,1.65,11.1,.43,.16);
 }
}
for(const [i,[x,y,w,d,a]] of mapData.gateLots.entries()){
 const b=site('Madani frontage',x,y,a);
 b(i?joint:limestone,0,0,2.4,w,d,4.74);
 b(i?edge:tin,0,0,4.9,w+.9,d+.95,.25);
 for(let u=-w/2+2.4;u<w/2;u+=4.7){
  b(edge,u,-d/2,2.1,4.14,.16,3.9);
  b(i?glass:teal,u,-d/2-.09,2.08,3.82,.08,3.61);
  b(salmon,u,-d/2-.36,4.18,4.65,.94,.16);
  b(chalk,u,-d/2-.06,1.06,.14,.24,2)
 }
}


// Street furniture follows the road profile. Use the same collision list
// as the player, and leave every mapped side-street mouth open.
const roadFurniture=site('Road furniture');
const streetSolids=[];
function roadsideBlock(x,y,w,d,a){
 streetSolids.push([x,y,w,d,a])
}
{
 const b=roadFurniture;
 const arm=(n,k,margin)=>mapData.crossStreets.some(([y,s])=>s===k&&Math.abs(n-y)<margin);
 const stations=mapData.lBlock;
 const cross=(n,k=0)=>{
  let j=1;
  while(j<stations.length-1&&stations[j][1]<n)j++;
  const [x,y,w,m]=stations[j-1],[u,v,l,h]=stations[j];
  const t=(n-y)/(v-y);
  return [x+(u-x)*t+k,n+.09*k,w+(l-w)*t,m+(h-m)*t,Math.atan2(v-y,u-x)/rad]
 };
 // Successive boundary walls and inset gates vary with the short plots.
 for(const k of [-1,1]){
  const cuts=mapData.crossStreets.filter(p=>p[1]===k).map(p=>p[0]);
  for(let j=1;j<cuts.length;j++){
   const lo=cuts[j-1],hi=cuts[j],n=(lo+hi)/2,run=hi-lo;
   if(run<23||run>102||j%8===1)continue;
   const [,,w,,a]=cross(n),offset=(w+6.75)*k;
   const [x,y]=cross(n,offset);
   const wall=site('Plot boundaries',x,y,a),length=run-16;
   const cap=j%4===0?tin:limestone,face=j%5===0?teal:j%3===0?umber:joint;
   const height=j%4===0?2.18:1.35;
   const gate=Math.min(5.2,length*.43);
   for(const s of [-1,1]){
    const center=s*(length+gate)/4,span=(length-gate)*.5;
    wall(face,center,0,height/2,span,.21,height);
    wall(cap,center,0,height,span,.29,.12);
    for(let e=gate/2;e<length/2;e+=4.45)wall(cap,e*s,0,height*.54,.32,.36,height*1.08)
   }
   wall(j%2?edge:teal,0,0,.81,gate,.15,1.6);
   for(const s of [-1,1])wall(limestone,s*gate*.5,0,1,.48,.46,2);
   wall(brass,0,.09*k,1.32,gate,.05,.052);
   roadsideBlock(x,y,length,.33,a);
   if(j%3===1){
    const [e,north]=cross(n-5,(w+3.32)*k);
    const shed=site('Corner stalls',e,north,a);
    shed(j%2?teal:umber,0,0,.44,3.46,1.91,.85);
    for(const s of [-1,1])for(const z of [-1,1])shed(edge,s*1.64,z*.86,1.52,.071,.071,2.97);
    shed(j%2?salmon:teal,0,0,2.89,4.13,2.79,.14);
    for(let q=-3;q<=3;q++)shed(q%2?chalk:saffron,q*.55,1.33*k,2.7,.54,.054,.36);
    for(let q=-2;q<=2;q++)shed(q%2?leaves[3]:saffron,q*.56,0,1.04,.62,.87,.54,0,blob);
    roadsideBlock(e,north,3.5,1.94,a)
   }
  }
  // A solid white shoulder line and small marker posts give the driver
  // a consistent sense of distance as the avenue changes width.
  for(let n=906;n<3420;n+=6){
   if(arm(n,k,6.4))continue;
   const [,,w,,a]=cross(n),[x,y]=cross(n,k*(w-.37));
   mark(lanePaint,x,y,.105,6.055,.104,.012,a);
   if(n%18===6){
    const [u,v]=cross(n,k*(w+.77));
    b(edge,u,v,.49,.14,.14,.94,a);
    b(chalk,u,v,.71,.147,.147,.37,a);
    b(saffron,u,v,.72,.154,.154,.128,a);
   }
  }
 }
 // Painted crossings, curbside shelters and framed stop signs.
 for(const n of [1008,1421,1881,2304,2812,3212]){
  const [,,w,m,a]=cross(n);
  for(const side of [-1,1]){
   for(let i=m+.6;i<w-.45;i+=.82){
    const [x,y]=cross(n,i*side);mark(lanePaint,x,y,.107,3.05,.4,.012,a)
   }
   const [x,y]=cross(n-3.2*side,(w+m)*.5*side);
   mark(lanePaint,x,y,.107,.24,w-m-.86,.012,a)
  }
 }
 for(const [x,y,a,s] of [[-167.58,3402,3.42,16.8]]){
  for(const k of [-1,1]){
   const u=x+k*s*Math.cos(a*rad),v=y+k*s*Math.sin(a*rad);
   const hut=site('Security booths',u,v,a);
   hut(limestone,0,0,1.49,2.79,3.77,2.95);
   hut(glass,0,0,1.98,2.84,3.82,1.27);
   for(const side of [-1,1])for(const j of [-1,1])hut(edge,side*1.4,j*1.89,1.56,.136,.136,3.1);
   hut(jade,0,0,3.08,3.57,4.64,.28);
   hut(brass,0,0,2.9,3.58,4.65,.081);
   hut(light,0,0,3.53,.24,.24,.68,0,cyl6);
   roadsideBlock(u,v,2.85,3.83,a);
   for(let q=0;q<5;q++){
    const d=3.7+q*2.42;
    hut(q%2?chalk:salmon,-k*1.68,d,.46,.64,2.31,.75);
    hut(oil,-k*1.68,d,.2,.78,2.34,.25);
    roadsideBlock(u-k*1.68*Math.cos(a*rad)-d*Math.sin(a*rad),v-k*1.68*Math.sin(a*rad)+d*Math.cos(a*rad),.76,2.32,a)
   }
  }
 }
 // Horizontal street edges enclose the gate approaches at road level.
 for(const k of [-1,1])for(let n=3265;n<3450;n+=9){
  const [,,w,,a]=cross(n),[x,y]=cross(n,k*(w+4.3));
  const h=1.46+.23*Math.sin(n);
  b(joint,x,y,h/2,9.1,.34,h,a);
  b(limestone,x,y,h,9.1,.48,.15,a);
  b(ochre,x,y,1.05,.67,.7,2.1,a);
  roadsideBlock(x,y,9.1,.42,a);
  if(n%3===1)gardenTree(tree,x+k*4,y,7.6+1.25*Math.sin(n),n)
 }
 // Close off the view beyond the stop blocks without creating more streets.
 for(let j=-11;j<=11;j++){
  gardenTree(tree,-173+j*5.76,3462+Math.cos(j)*2,8.7+2*Math.sin(j*6.77),j*47);
  if(j%2)b(ochre,-173+j*5.76,3489+Math.cos(j)*6,6,10.9,17,12+5*Math.sin(j),5)
 }
}

// Madani Avenue follows the east-west median. The other two lamp runs follow
// the campus road and the northern connector, with entirely different bearings.
const avenueHeads=[];
const onMadani=(bearing,y=0)=>Math.abs(bearing)<15&&y<500;
function avenueStandard(segments,sides){
 const vertices=[],indices=[];
 function tube(points){
  for(let j=0;j<points.length;j++){
   const [x,y,r,depth=r]=points[j],a=points[Math.max(0,j-1)],b=points[Math.min(points.length-1,j+1)];
   const tangent=Math.atan2(b[1]-a[1],b[0]-a[0]),start=vertices.length/3;
   for(let k=0;k<sides;k++){
    const theta=k*2*Math.PI/sides,v=r*Math.cos(theta);
    vertices.push(x-Math.sin(tangent)*v,y+Math.cos(tangent)*v,depth*Math.sin(theta));
    if(j){
     const u=start+k,v=start+(k+1)%sides;
     indices.push(u-sides,v-sides,u,u,v-sides,v)
    }
   }
  }
 }
 const curve=(n,fn)=>tube(Array.from({length:n+1},(_,i)=>fn(i/n)));
 tube([[0,.14,.112],[0,7.31,.066],[0,7.57,.093]]);
 for(const s of [-1,1]){
  curve(segments,t=>[s*(.98*t+1.31*t*t),7.44+3.52*t-1.31*t*t,.046-.012*t]);
  tube([[s*2.22,9.63,.038,.052],[s*2.41,9.697,.076,.138],[s*2.91,9.855,.062,.14],[s*3.08,9.898,.012,.02]])
 }
 // The little bow joins the arms about two fifths of the way up.
 curve(Math.max(3,segments-2),t=>[(t-.5)*1.128,8.595+1.01*t*(1-t),.033]);
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 g.setIndex(indices);g.computeVertexNormals();return g
}
const avenuePole=avenueStandard(9,6);
avenuePole.userData.lods=[avenueStandard(5,4),avenueStandard(3,3)];
const poleFinish=paint('Madani steel',0x333d42,.51,.42);
// One local, mipmapped sheet. Shuffle without replacement once per launch.
const boardTexture=new THREE.Texture(),boardImage=new Image();
boardTexture.anisotropy=4;
const badge=new THREE.MeshBasicMaterial({map:boardTexture});
boardImage.onload=()=>{
 boardTexture.image=boardImage;boardTexture.needsUpdate=true;
 queueMicrotask(()=>{dirty=true})
};
boardImage.src='data:image/webp;base64,PROJECT_ART';
const boardPoles=mapData.lamp.filter(([x,y,a])=>onMadani(a,y)&&x> -930&&x<531&&!bridgeMedian(x,y,3.45)).sort((a,b)=>a[0]-b[0]);
const projectBoards=new Map(),order=Array.from({length:12},(_,i)=>i);
for(let j=order.length-1;j>0;j--){
 const i=Math.floor(Math.random()*(j+1));
 [order[j],order[i]]=[order[i],order[j]]
}
for(let i=0;i<order.length;i++){
 const pole=boardPoles[Math.floor((i+.24+.52*Math.random())*boardPoles.length/order.length)];
 projectBoards.set(pole[0],order[i])
}
const boardPoints=[],boardUV=[];
function avenueLamp(x,y,angle){
 const a=angle+90;
 street(poleFinish,x,y,0,1,1,1,a,avenuePole);
 street(poleFinish,x,y,.86,.28,.28,1.38,0,cyl6);
 const art=projectBoards.get(x);
 if(art!==undefined){
  street(edge,x,y,3.92,2.12,.19,2.12,a);
  for(const h of [2.78,5.06])street(poleFinish,x,y,h,.257,.257,.127,0,cyl6)
 }
 for(const s of [-1,1]){
  if(art!==undefined){
   const angleY=(s>0?a:a+180)*rad,cos=Math.cos(angleY),sin=Math.sin(angleY);
   for(const j of [0,1,2,0,2,3]){
    const u=+(j===1||j===2),v=+(j>=2),w=(u-.5)*2.052;
    boardPoints.push(-x+sin*.106+cos*w,3.92+roadHeight(x,y)+(v-.5)*2.052,y+cos*.106-sin*w);
    boardUV.push((art%4+.014+.972*u)/4,1-((art>>2)+.986-.972*v)/3)
   }
  }
  const u=x+s*2.69*Math.cos(a*rad),v=y+s*2.69*Math.sin(a*rad);
  street(light,u,v,9.695,.645,.209,.049,a,unit,-s*17.4);
  avenueHeads.push([-u,9.65,v])
 }
}
for(const [x,y,a] of mapData.lamp){
 if(onMadani(a,y))avenueLamp(x,y,a);
 else if(y>180){
  const b=site('Avenue lights',x,y,a-90);
  if(y<=278&&x< -80&&x> -115){
   b(edge,0,0,4.8,.153,.153,9.14,0,cyl6);
   b(brass,0,0,1.22,.31,.31,1.84,0,cyl6);
   for(let k of [-1,1]){
    for(const [u,v,h,r] of [[0,1.26,8.53,.44],[1.26,2.65,8.97,.22],[0,1.26,7.18,.94],[1.26,1.92,8.12,.65]]){
     b(edge,k*(u+v)/2,0,h+r/2,Math.hypot(v-u,r),.084,.095,0,unit,-k*Math.atan2(r,v-u)/rad)
    }
    b(edge,k*2.8,0,9.16,.78,.39,.15);
    b(light,k*2.8,0,9.07,.63,.31,.062)
   }
   continue
  }
  b(edge,0,0,4.46,.144,.144,8.86,0,cyl6);
  b(oil,0,0,1.17,.25,.25,1.46,0,cyl6);
  for(const h of [1.85,7.41,8.67])b(brass,0,0,h,.286,.286,.148,0,cyl6);
  b(brass,0,0,8.95,.265,.265,.48,0,blob);
  for(const s of [-1,1]){
   b(edge,s*1.26,0,8.47,2.62,.102,.112);
   b(brass,s*.95,0,7.97,2.13,.088,.091,0,unit,-s*28);
   b(edge,s*2.37,0,8.47,.94,.46,.19);
   b(light,s*2.37,0,8.34,.83,.372,.081)
  }
 }else lamp(x,y,a+90)
}
// Both faces belong to the same pole. Each location gets its own project.
const boardMesh=new THREE.BufferGeometry();
boardMesh.setAttribute('position',new THREE.Float32BufferAttribute(boardPoints,3));
boardMesh.setAttribute('uv',new THREE.Float32BufferAttribute(boardUV,2));
const portfolioSigns=new THREE.Mesh(boardMesh,badge);
portfolioSigns.name='Portfolio signs';world.add(portfolioSigns);
/*dispatch*/
// Keep the tree and building seed independent of vehicle appearance.
for(const [,,,k] of mapData.traffic)if(k!==7)rand();
// Low rounded kerbs at actual median cuts. Through lanes retain their width.
for(let [x,n,a] of [[462.27,247.7,8.03],[486.34,251.03,7.69],[-637.04,96.56,7.52],[-612.95,99.76,7.52]]){
 const tip=site('Median nose',x,n,a);
 tip(cement,0,0,.232,3.45,3.45,.31,0,cyl);
 tip(lawn,0,0,.414,3.09,3.09,.145,0,cyl)
}
for(const [x,y,a,l,w,id] of mapData.decks){
 const b=site('Bridge '+id,x,y,a),trim=site('Bridge detail',x,y,a);
 const divided=w>10&&w<16,gate=id==='north-canal';
 const bays=gate?3:Math.max(2,Math.round(l/16)),span=l/bays;
 const extra=divided?bridgeSection.outer+.23-w/2:0;
 b(asphalt,0,extra/2,.012,l,w+extra,.166);b(joint,0,extra/2,-.23,l,w+extra+.16,.32);
 for(let k=0;k<=Math.floor(w/2.6);k++){
  const n=(k/Math.floor(w/2.6)-.5)*(w-1.45);
  b(joint,0,n,-.69,l-.32,.32,.67);
  b(cement,0,n,-1.03,l-.32,.59,.105)
 }
 for(const side of [-1,1]){
  const end=side*(l/2-.12);
  trim(edge,end,extra/2,.099,.13,w+extra,.009);
  for(const p of [-1,1])trim(joint,end+p*.09,extra/2,.1,.044,w+extra,.011);
  b(cement,side*(l/2-.38),extra/2,-2.06,.82,w+extra+.25,4.04);
  for(const s of [-1,1]){
   if(divided&&s<0)continue;
   b(joint,side*(l/2+1.93),s*(w/2-.13),-1.71,4.67,.41,3.43);
   trim(cement,end,s*(w/2-.44),-.54,.94,.84,.84)
  }
 }
 if(w<8)for(let j=-l*.5+3;j<l*.5-1;j+=6)b(chalk,j,0,.108,2.65,.105,.016);
 for(let i=1;i<bays;i++){
  const u=i*span-l/2;
  b(edge,u,0,-1.134,.93,w-.89,.12);
  b(cement,u,0,-1.39,1.47,w-.4,.4);
  for(const k of [-1,1]){
   b(joint,u,w*.31*k,-3.42,1.36,1.36,4.01,0,cyl);
   for(let j=0;j<4;j++)trim(edge,u,w*.31*k,-1.97-j*.48,1.38,1.38,.031,0,cyl);
   for(let j=0;j<5;j++)trim(oil,u,w*(j-2)*.208,-1.13,.67,.52,.182);
   b(cement,u,w*.31*k,-1.68,1.83,1.96,.32)
  }
 }
 for(const s of [-1,1]){
  if(divided&&s<0)continue;
  const n=divided?bridgeSection.divider:(w/2-.18)*s;
  const walk=gate?1.24:divided?bridgeSection.outer-n:.46,outer=n+s*walk;
  // The outer lane carries rickshaws at road height. Only the other
  // bridges have a raised pedestrian surface.
  if(!divided){
   b(cement,0,(n+outer)/2,-.04,l,walk+.5,.49);
   b(joint,0,(n+outer)/2,.222,l,walk+.05,.049)
  }else{
   b(cement,0,outer,.155,l,.39,.135);
   trim(chalk,0,outer-.32,.103,l-.3,.084,.012);
   b(joint,0,outer-.32,-.544,l,.41,.48)
  }
  b(edge,0,outer+s*.26,-.146,l,.068,.107);
  b(cement,0,outer,.36,l,.39,.31);
  for(const z of [.71,1.025,1.36])b(z===1.36?edge:joint,0,outer,z,l,.112,.105);
  b(gate?kerbYellow:cement,0,n,.79,l,.148,.136);
  b(cement,0,outer,-.392,l,.36,.24);
  trim(edge,0,outer+s*.16,-.61,l,.136,.138);
  trim(joint,0,outer+s*.16,-.77,l,.089,.087);
  for(let j=1;j<bays;j++){
   trim(edge,j*span-l/2,divided?(n-w/2)/2:0,.102,.065,divided?n+w/2:w,.008);
   trim(edge,j*span-l/2,(outer+n)/2,divided?.104:.25,.083,walk,.01)
  }
  b(cement,0,n,.459,l,divided?.36:.44,.112);
  const count=Math.ceil(l/2.25),step=l/count;
  trim(chalk,0,n-s*.46,.103,l-.28,.105,.01);
  for(let i=0;i<count;i++){
   const u=(i+.5)*step-l/2;
   for(const k of [-1,1])b(gate?cement:k===s?chalk:edge,u+k*step*.25,n,.274,step*.5,divided?.36:.48,.348);
   b(cement,u,outer,.924,.188,.273,.95);
   b(gate?kerbYellow:cement,u,n,.612,.161,.18,.35);
   trim(joint,u,outer,-.57,.11,.59,.45);
   if(gate)for(const k of [-1,1])trim(kerbYellow,u+k*.53,n,.905,1.28,.068,.075,0,unit,k*38);
   else trim(cement,u,outer,1.424,.27,.34,.068);
   trim(saffron,u,n-s*.071,.63,.091,.04,.103);
   trim(edge,u,outer+s*.258,-.032,.052,.026,.45);
   if(i%2===0){
    trim(edge,u+.42,n-s*.324,.101,.38,.134,.012);
    trim(edge,u,outer+s*.31,-.395,.112,.112,.71,0,cyl6)
   }
  }
  for(const sign of [-1,1]){
   const end=sign*(l/2-.325);
   b(cement,end,outer,.919,.65,.57,1.33);
   b(edge,end,outer,1.56,.703,.625,.12);
   b(joint,end,n,.672,.63,.54,1.14);
   trim(edge,end+sign*.32,n,.735,.036,.49,.858);
   for(let i=-1;i<=1;i++)trim(saffron,end+sign*.346,n,.73+i*.241,.033,.48,.118,0,unit,0,s*sign*24);
   b(joint,end+sign*.78,outer,-.89,1.24,.48,2.21)
  }
 }
}
for(const [x,y,type] of [[37.02,-171.64,1],[51.64,-168.28,2]]){
 parkVehicle(type===1?'uiuShuttle':'uiuAC',x,y,102.95,.102)
}
{
 const b=site('UIU drop off',19.45,-104.16,12.95);
 b(dust,5,-46.7,.039,61,10,.12);
 for(const x of [-16.42,16.21,23.05]){
  b(umber,x,-44.46,.53,1.48,1.48,.82,0,tall);
  b(leaves[2],x,-44.46,1.08,1.38,1.38,.64,0,crown);
  b(wood,x,-44.46,1.93,.17,.17,2.16,0,cyl);
  for(let i=0;i<5;i++)b(leaves[i],x+.57*Math.cos(i*2.4),-44.46+.51*Math.sin(i*2.4),2.81+i*.28,1.66,1.82,1.53,i*37,crown)
 }
 b(teal,3,-76,3.25,64,3,.21);b(limestone,2,-77,1.35,84,.35,2.7);
 b(edge,3,-74.54,3.19,64,.112,.23);
 for(let j=0;j<16;j++)b(edge,-28.84+j*4,-76,3.11,.084,3.14,.14);
 for(let x of [-39,39]){
  for(let dx of [-4.24,4.24])for(let n of [-77.58,-74.52])b(edge,x+dx,n,1.65,.19,.18,3.24);
  b(edge,x,-74.38,3.12,9.07,.17,.22)
 }

 for(let x=-29;x<36;x+=4)b(edge,x,-75,1.7,.11,.11,3.4);
 for(let x of [-39,39])b(salmon,x,-75,3.26,9,3.5,.28);

}
// The arched hall runs between the road wall and the cricket pitch.
const hallSite=[7.62,-211.87,12.95];
// Second field, covered sports hall, two-tone cafe roof and the lane beyond
surface('Small field',mapData.small,lawn,.054);
{
 const b=site('Small field',54,-196,14);
 for(let s of [-1,1]){
  b(chalk,s*28,0,2.45,.115,5.6,.14);
  for(let k of [-1,1])b(chalk,s*28,2.75*k,1.25,.115,.115,2.42);
  for(let j=-30;j<33;j+=6)b(edge,j,19*s,2.38,.12,.12,4.75);
  b(edge,0,19*s,4.68,66,.064,.084)
 }
 const h=site('Covered hall',...hallSite);
 h(joint,0,0,4.55,26,24,9.1);archRoof(h,0,0,9.18,27.5,25.4,2.93,teal,teal,tin);
 for(let j=-12;j<=12;j+=2.4){h(wood,j,-12,5,.16,.23,10);h(tin,j,-12.11,6.5,1.96,.14,3.4)}
 for(let s of [-1,1])for(let k=-10;k<=10;k+=3.3)h(edge,13*s,k,4.3,.27,.3,8.5);
// Roadside tea shop: western entrance, central opening, low plinth, mesh shutters.
 const c=site('Cafe Neptune',9,-248,12);
 const clay=paint('Patina',0x7b321c),canvasRed=paint('Crimson metal',0xad2725),pine=paint('Shutter',0x27554a);
 c(cement,0,0,.083,15.7,23.5,.16);c(dust,-9,0,.023,4,24,.07);
 c(clay,7.11,0,1.49,.2,22.64,2.98);
 c(wood,2.42,0,1.41,.22,21.86,2.82);
 for(let j=0;j<38;j++)c(j%2?roofRed:clay,2.15,-10.96+j*.576,1.42,.17,.566,2.65);
 for(let s of [-1,1]){
  c(umber,0,s*11.12,1.48,14.4,.18,2.96);
  c(s===-1?tin:canvasRed,0,s*5.69,3.13,15.61,11.48,.136,0,unit,0,2.94*s);
  for(let i=-7;i<=7;i+=.32)c(s===-1?joint:roofRed,i,s*5.69,3.21,.041,11.56,.064,0,unit,0,2.94*s);
  c(canvasRed,-3.74,s*6.2,3.49,8,11.35,.12,0,unit,-4.8);
  c(joint,-7.32,6.66*s,.447,.3,9.05,.55);
  for(let j=0;j<6;j++)c(wood,-7.28,s*(1.8+1.82*j),1.46,.125,.114,2.93);
  for(let j=0;j<46;j++)for(let d of [-1,1]){
   let n=2.52+j*.165;
   c(edge,-7.37,s*n,1.445,.027,.025,2.038,0,unit,0,d*42)
  }
  c(wood,-7.35,s*6.61,2.32,.2,9.1,.17);
  c(tin,-7.79,s*6.65,2.76,1.72,9.45,.122,0,unit,-8);
  c(wood,-6.4,s*6.88,.85,.54,7.65,.11);
  for(let j=0;j<4;j++){
   let n=s*(2.84+j*2.16);
   c(j%2?canvasRed:joint,-7.97,n,2.43,.09,2.11,.512);
   for(let k=-2;k<=2;k++)c([chalk,roofRed,saffron,teal,lawn][k+2],-8.03,n+k*.34,2.432,.08,.234,.296,0,round);
   c(wood,-3.85,n,.75,2.49,.75,.11);
   for(let y of [-.72,.72]){
    c(roofRed,-3.85,n+y,.454,2.42,.34,.14);
    for(let dx of [-.98,.98])c(wood,-3.85+dx,n+y,.225,.12,.18,.45)
   }
   c(lantern,-5.01,n,2.62,.75,.098,.075)
  }
 }
 for(let j=-6;j<=6;j++)c(wood,-.35,j*1.76,2.71,14.36,.108,.136);
 c(pine,-7.4,0,2.94,1.53,22.7,.143,0,unit,-4);
 for(let k=0;k<3;k++)c(joint,-7.53,0,2.83+.106*k,1.4,22.83,.041,0,unit,-4);
 for(let i=-2;i<=2;i++){c(canvasRed,.82,i*4,.54,1.41,3.9,.93);c(tin,.82,i*4,1.06,1.51,3.95,.14)}
 c(oil,1.86,0,1.29,1.1,2.5,2.48);c(lobby,1.21,0,1.37,.09,2.33,2.08);
 for(let i=0;i<4;i++)for(let j=0;j<11;j++)c(j%2?teal:canvasRed,1.12,j*.204-1,1+i*.33,.15,.15,.28,0,cyl);
 const board=tex(1536,244,(g,w,h)=>{
  g.fillStyle='#ead9b2';g.fillRect(0,0,w,h);g.fillStyle='#9f2121';g.font='bold 130px "Nirmala UI", sans-serif';g.textAlign='center';g.fillText('ক্যাফে নেপচুন',768,148,801);g.font='bold 32px Arial';g.fillStyle='#383d30';g.fillText('C A F E   N E P T U N E',768,214);
  for(let s of [-1,1]){
   const cx=768+s*610;g.fillStyle='#942622';g.fillRect(cx-158,0,316,h);
   for(let j=0;j<3;j++){g.fillStyle=['#f8e5be','#e2883f','#f6cc68'][j];g.beginPath();g.arc(cx-79+j*79,113+j%2*43,47,0,7);g.fill()}
  }
 },false);
 const m=SM({map:board,emissiveMap:board,emissive:0xffffff,emissiveIntensity:0});m.name='Sign Neptune';
 c(m,-8,0,3.49,6.81,.102,1.11,90);
 for(let n of [-9,-7.71,-6.3,4.2,5.46,7.31,8.5]){
  for(let e of [-8.8,-10.04]){
   c(oil,e,n,.356,.62,.62,.124,0,cyl,0,90);c(tin,e,n,.356,.414,.414,.145,0,cyl,0,90)
  }
  c(n<0?roofRed:edge,-9.36,n,.642,1.11,.41,.45,0,blob);c(oil,-9.23,n,.87,.71,.36,.156);
  c(edge,-10.03,n,.73,.077,.08,.88,0,unit,16);c(tin,-9.88,n,1.14,.06,.74,.062);c(light,-10.06,n,.86,.16,.22,.183)
 }

 const v=site('Java shop',32,-285,12);
 v(tin,0,0,1.7,21,8,3.4);v(teal,0,1,3.7,22,11,.24,0,unit,0,5);v(lobby,0,4.12,1.9,18,.25,2.1);
 for(let x=-9;x<10;x+=3){v(wood,x,6,1.68,.16,.16,3.42);v(lantern,x,5.1,2.96,.21,.21,.27)}
 sign(v,'JAVA',0,6.48,3.19,5,.12,0,'#f5ecbd','#21473a');
 for(let j=-3;j<=3;j++){
  const x=j*3;
  v(j%2?teal:roofRed,x,5.25,3.13,2.95,2.35,.09,0,unit,0,13);
  v(wood,x,6.37,2.87,2.95,.09,.12);
  for(let k=-2;k<=2;k++){
   v(k%2?chalk:saffron,x+.43*k,4.86,1.29,.15,.15,.22,0,cyl6);
   v(lantern,x+.48*k,6.38,2.67+.054*Math.abs(k),.103,.103,.146,0,round)
  }
 }
}
// Prayer hall, drum, west annex, terraces and garden walks
{
 const b=site('Masjid precinct',-156,95,-6.67);
 b(limestone,-3,0,28.47,24.6,24.6,3.8,0,tall);
 for(let j=0;j<32;j++){
  let a=j*11.25*rad;b(glass,-3+12.32*Math.cos(a),12.32*Math.sin(a),28.25,.13,.79,1.7,a/rad);
  b(bronze,-3+12.43*Math.cos(a),12.43*Math.sin(a),29.47,.16,2.48,.22,a/rad)
 }
 b(bronze,-3,0,30.09,26.23,26.23,.36,0,tall);
 for(let s of [-1,1]){
  b(lobby,0,s*22.1,25,49,5.2,.19);
  for(let i=-23;i<24;i+=1.56)b(tin,i,s*22.1,25.11,.088,5.2,.11);
  b(cement,-21,s*8,25.4,4,11,2);
  for(let j=-4;j<5;j+=2)b(edge,-21,s*8+j,26.51,1.75,1.75,.19,0,cyl);
  for(let z=3;z<24;z+=1.18)b(joint,25.97,s*23.3,z,.37,4.35,.028);
  hedge(b,31,s*17,.67,12,91);

  for(let j=0;j<6;j++)b(limestone,23+j,s*29,.64-j*.095,1.16,6,.34);
  for(let j=0;j<6;j++)b(lantern,26.51,s*(2+j*3.3),19.49,.35,.47,.21)
 }
 for(let n=-10;n<=10;n+=5){b(limestone,32,n,.31,7,1.09,.61);hedge(b,32,n,1.02,6.9,0)}
 // curving amphitheatre, open on east and north
 for(let j=0;j<104;j++){
  const a=(69+j*2.13)*rad;
  for(let k=0;k<4;k++){
   const r=38.2+k*.88;b(k===0?cement:roofRed,Math.cos(a)*r,Math.sin(a)*r,.22+k*.19,1.01,1.58,.36,a/rad)
  }
  b(dust,Math.cos(a)*35.2,Math.sin(a)*35.2,.09,4.5,1.48,.14,a/rad)
 }
 b(bronze,-30,0,9.1,10.2,25,18.2);b(lobby,-30,0,18.3,10.8,25,.23);
 for(let j=-11;j<=11;j+=2.2){b(edge,-35.22,j,9,.25,1.28,15.8);b(brass,-35.41,j,9,.16,.13,15.8)}
 for(let s of [-1,1]){b(limestone,-30,s*12.4,9.6,11,.56,19.2);for(let j=0;j<13;j++)b(ochre,-30,s*12.83,3+j,8,.33,.31)}
 for(let i=0;i<12;i++){
  const a=i*30*rad;for(let j=0;j<7;j++){
   const r=2.88*Math.sqrt(1-(j/8)**2);
   b(bronze,22.2+r*Math.cos(a),31+r*Math.sin(a),52.85+j*.62,.14,.15,.84,a/rad,unit,-j*5)
  }
 }
 const walk=site('Mosque drive',-101,95,10);
 for(let j=0;j<6;j++)hedge(walk,1.3,-15+j*6,.48,5.9,90);

}
// South village, separate workshops and small residential plots
const homeWall=[umber,joint,limestone,ochre,cement,paint('Lime plaster',0xaabad0)];
for(const [x,y,w,d,a,n] of mapData.village){
 const b=site('Village',x,y,a),h=3.01*n,wall=homeWall[rand()*6|0],r=[tin,teal,roofRed,blueRoof,joint,bronze,tin][rand()*7|0];
 b(wall,0,0,h/2,w,d,h);
 for(let s of [-1,1]){
  b(r,0,d*.254*s,h+d*.068,w+.81,d*.573,.17,0,unit,0,s*15);
  b(glass,s*w*.29,d*.5,1.7,w*.21,.17,1.52);
  if(n===2)b(lobby,s*w*.23,d*.5,4.45,w*.35,.18,1.67);
  b(tin,s*w*.42,d*.5+1,1.26,.13,.13,2.52)
 }
 b(wood,0,d*.5,1.1,1.12,.19,2.2);b(tin,0,d*.5+.48,2.59,w*.99,1.47,.14,0,unit,0,6)
}
// The unpaved practice circle is separate from the kart circuit.
const practiceRoad=paint('Practice earth',0xe8dace,1);
surface('Practice loop',mapData.loop,practiceRoad,.087);

// Karting loop and eastern Courtside
surface('Circuit grounds',mapData.recreation,lawn,.025);surface('Kart circuit',mapData.circuit,asphalt,.1);
const tyre=new THREE.TorusGeometry(.385,.117,4,10);tyre.rotateX(Math.PI/2);
const trackside=site('Kart barriers'),edging=site('Track edging');
for(let i=0;i<mapData.tire.length;i++){
 const [x,y,a,l]=mapData.tire[i];
 edging(i%4<2?saffron:oil,x,y,.34,l,.8,.42,a);
 for(let k=0;k<2;k++)trackside(i%4<2?saffron:oil,x,y,.248+k*.213,l,1,.87,a,tyre)
}
for(let i=0;i<6;i++){
 const b=site('Karts',253+i*2.62,184.8+i*.092,2);
 const paintwork=i%2?salmon:teal;
 b(oil,0,0,.265,1.82,1.24,.15);b(paintwork,.54,0,.45,.84,.69,.24);b(oil,-.45,0,.62,.15,.61,.58,0,unit,-13);
 b(tin,-.61,.36,.43,.43,.41,.28);b(chalk,.59,0,.59,.34,.35,.05);
 b(edge,.11,0,.65,.09,.09,.45,0,cyl6,22);b(oil,.05,0,.86,.36,.36,.06,0,cyl,25);
 for(let j of [-1,1]){b(paintwork,0,j*.54,.422,.89,.22,.24);b(chalk,0,j*.659,.416,.51,.019,.072)}
 for(const k of [-1,1])for(const j of [-1,1])b(oil,k*.62,j*.58,.31,.43,.24,.43,0,cyl,0,90)
}
{
 const b=site('Starting gantry',228,190,6);
 for(let k of [-1,1]){b(oil,0,k*3.6,2.11,.22,.22,4.2);b(tin,0,k*4,2.04,.16,.16,4.08)}
 b(edge,0,0,4.18,2.8,8,.27);b(saffron,0,0,4.94,.23,7.7,1.38);
 for(let i=0;i<14;i++)for(let j=0;j<3;j++){b((i+j)%2?oil:chalk,j*.38,-2.45+i*.38,.142,.38,.38,.028);b((i+j)%2?oil:saffron,.13,-2.45+i*.38,4.58+j*.38,.09,.38,.38)}
 const pit=site('Pit lane',256,184,2);
 pit(tin,0,0,3.47,25,7,.2);pit(indigo,-8,0,3.2,6,6,6.4);
 for(let k of [-1,1]){
  pit(lobby,-8,3.03*k,4.86,5.69,.13,1.71);pit(lobby,-8+3.03*k,0,4.86,.13,5.69,1.71);
  pit(saffron,-8,3.09*k,3.89,6.32,.18,.25);pit(saffron,-8+3.09*k,0,3.89,.18,6.32,.25);
  for(let j=-2;j<=2;j++){pit(edge,-8+j,3.14*k,4.86,.055,.06,1.79);pit(edge,-8+3.14*k,j,4.86,.06,.055,1.79)}
  pit(oil,0,3.48*k,3.32,25,.18,.46)
 }
 pit(edge,-8,0,6.51,6.82,6.82,.23);
 sign(pit,'PIT LANE',-11.15,0,2.25,5.11,.13,90,'#ffd454','#202329');
 for(let j=-12;j<=12;j+=3)for(let s of [-1,1])pit(oil,j,s*3,1.77,.15,.15,3.4);
 pit(cement,4,0,.06,16.8,6.7,.14)
}
function courtAt(x,y,a,w,d,blue){
 const b=site('Courtside fields',x,y,a);
 b(blue?indigo:jade,0,0,.132,w,d,.14);
 if(!blue)for(let j=0;j<12;j+=2)b(lawn,0,-d/2+(j+.5)*d/12,.205,w-.26,d/12,.005);
 if(blue){
  for(let k of [-1,1]){
   b(chalk,k*(w/2-3.08),0,.237,.087,d-3,.03);
   b(chalk,0,k*d*.242,.237,w-6.11,.091,.03)
  }
  b(chalk,0,0,.245,.085,d*.485,.015);
  b(joint,0,0,.72,w-2.47,.056,1.02);
  b(chalk,0,0,1.24,w-2.47,.07,.109)
 }
 for(let i of [-1,1]){
  b(chalk,i*(w/2-1.3),0,.235,.11,d-2.6,.04);b(chalk,0,i*(d/2-1.3),.235,w-2.6,.11,.04);
  if(!blue){
  b(chalk,0,i*(d/2-6),.235,w*.56,.12,.04);
  for(let s of [-1,1]){
   b(chalk,s*w*.28,i*(d/2-3.65),.235,.11,4.7,.04);
   b(chalk,s*2.2,i*(d/2-1.3),1.32,.14,.14,2.27)
  }
  b(chalk,0,i*(d/2-1.3),2.42,4.5,.14,.14);
  }
  for(let j=-d/2;j<=d/2;j+=3.5)b(edge,i*w/2,j,2.43,.085,.085,4.86);
  for(let j=1;j<=5;j++)b(edge,i*w/2,0,j*.9,.05,d,.048)
 }
 b(chalk,0,0,.24,w-2.6,.14,.035);if(!blue)ring(b,chalk,0,0,.242,w*.121,.104,32);
 for(let side of [-1,1]){
  for(let k of [-1,1]){
   b(edge,side*(w/2+.25),k*(d/2-.3),4.4,.16,.16,8.8);
   b(edge,side*(w/2+.25),k*(d/2-.3),8.66,.18,1.61,.54);
   b(light,side*(w/2+.13),k*(d/2-.3),8.66,.08,1.5,.43)
  }
  if(!blue){
   b(chalk,0,side*(d/2-2.6),.247,4.53,.08,.051);
   for(let k of [-1,1])b(chalk,k*2.2,side*(d/2-.75),1.33,.069,2.5,.067,0,unit,0,side*60);
  }
  for(let i=-1;i<=1;i++){
   b(wood,side*(w/2+1.4),i*4,.57,.5,3.5,.11);
   for(let j of [-1,1])b(edge,side*(w/2+1.4),i*4+j*1.3,.32,.45,.11,.54)
  }
 }
}
courtAt(427,204,8,29,43,false);courtAt(431,171,8,27,18,true);courtAt(461,190,8,29,80,false);
courtAt(436,53,8,18,36,true);courtAt(440,19,8,18,25,true);
// Two open, octagonal food halls with raised brick platforms and shop wings.
{
 const brick=paint('Burnt clay',0x995336),roof=paint('Tile roofs',0xab784f,.85),iron=paint('Pavilion frame',0x2a302e,.51,.19);
 const white=paint('Container trim',0xd6d4c9),honey=paint('Shop lighting',0xe9aa60),cladding=paint('Roof sheet',0x6c8279);
 const deck=new THREE.CylinderGeometry(.5,.5,1,8).rotateY(Math.PI/8);
 const roofSeed=seed;
 roof.map=tex(1024,128,(g,w,h)=>{
  g.fillStyle='#f5e7cc';g.fillRect(0,0,w,h);
  for(let i=0;i<12;i++){
   for(let j=0;j<128;j++){
    g.fillStyle=rand()>.36?'#997c5430':'#59371840';g.fillRect(j*8,i*11,7,10)
   }
   g.fillStyle='#4b2e2166';g.fillRect(0,i*11,w,1.65)
  }
 });
 seed=roofSeed;
 const courses=Array.from({length:4},(_,i)=>{
  const r=17.96-3.82*i;
  return new THREE.CylinderGeometry((r-4.22)/(2*r),.5,1,8,1,true).rotateY(Math.PI/8)
 });
 roof.side=THREE.DoubleSide;
 const fascia=tex(1024,256,(ctx,w,h)=>{
  ctx.fillStyle='#282520';ctx.fillRect(0,0,w,h);ctx.fillStyle='#fff6db';ctx.textAlign='center';
  ctx.font='italic bold 148px "Segoe Script",Georgia,serif';ctx.fillText("Chef’s Table",512,151,930);
  ctx.font='bold 46px Georgia,serif';ctx.fillText('C O U R T S I D E',512,222)
 },false);
 const letters=SM({map:fascia,emissiveMap:fascia,emissive:0xffe5ae,emissiveIntensity:0});letters.name='Sign Courtside';
 const fieldSoil=paint('Court pavers',0x9e9482),oak=paint('Dining oak',0x805236);
 for(const [x,y,rotation] of [[516.5,172,8],[519,123,188]]){
  const b=site('Courtside pavilions',x,y,rotation);
  b(fieldSoil,0,0,.066,45.5,45.5,.145,0,deck);
  b(brick,0,0,1.45,30.5,30.5,2.9,0,deck);
  b(umber,0,0,2.936,30.9,30.9,.081,0,deck);
  // Overlapping octagonal roof courses with a shadow fascia under each lip.
  for(let i=0;i<4;i++){
   const r=17.96-3.82*i,sheet=courses[i];
   b(roof,0,0,7.71+i*1.29,2*r,2*r,1.52,0,sheet);
   for(let j=0;j<8;j++){
    let a=j*45*rad,t=a+Math.PI/8;
    b(iron,.924*r*Math.cos(a),.924*r*Math.sin(a),6.94+i*1.29,.14,.766*r,.16,j*45);
    b(oak,(r-2.1)*Math.cos(t),(r-2.1)*Math.sin(t),7.81+i*1.29,4.55,.18,.13,j*45+22.5,unit,19.8)
   }
  }
  b(fieldSoil,0,21.2,.078,20.1,11.3,.123);
  b(iron,0,0,12.37,5.12,5.12,.38,0,deck);
  b(cladding,0,0,12.68,5.29,5.29,.34,0,deck);
  for(let j=0;j<8;j++){
   const a=45*j,c=Math.cos(a*rad),s=Math.sin(a*rad);
   const along=(m,r,t,z,width,depth,h,geo=unit)=>b(m,r*c-t*s,r*s+t*c,z,depth,width,h,a,geo);
   along(iron,16.39,0,7.11,13.61,.24,.29);
   along(iron,13.46,-5.56,5.02,.29,.29,4.46);
   const r=(a+22.5)*rad;
   b(iron,10.1*Math.cos(r),10.1*Math.sin(r),10.02,16.62,.22,.19,a+22.5,unit,20.75);
   if(j!==2&&j!==6){
    along(iron,12.49,0,4.88,9.82,3.22,3.77);
    along(lit,10.84,0,4.64,9.39,.13,2.09);
    along(oak,10.66,0,3.46,9.68,.52,.91);
    along(honey,10.75,0,6.09,9.64,.26,.25);
    for(let k of [-1,0,1])along(iron,10.54,k*3.1,4.62,.1,.17,2.26)
   }
   for(let t of [-1.35,1.35]){
    along(oak,7.56,t,3.73,1.18,.88,.094);
    along(edge,7.56,t,3.32,.11,.11,.77);
    for(let k of [-1,1])along(j%2?white:jade,7.56+k*.82,t,3.24,.47,.51,.54)
   }
  }
  b(iron,0,0,5.29,1.33,1.33,4.66,0,cyl);
  b(oak,0,0,3.56,5.38,5.38,1.19,0,deck);
  for(let j=0;j<16;j++){
   const width=12.8-j*.22;
   b(brick,0,21.47-j*.48,.138+j*.088,width,.5,.31+j*.176);
   b(ochre,0,21.68-j*.48,.302+j*.176,width,.095,.035)
  }
  b(iron,0,17.92,2.56,.096,9.08,.087,0,unit,0,20.1);
  for(let i=0;i<5;i++)b(iron,0,21.66-i*1.9,.694+i*.69,.068,.07,.96);
  b(letters,0,16.66,6.89,8.18,.16,1.85);
  for(let s of [-1,1])for(let j=0;j<3;j++){
   const xx=s*(6.1+j*2.24);
   b(lobby,xx,13.02,4.88,2.08,.18,2.87);
   b(oak,xx,13.23,3.54,2.26,.75,1.14);
   b(lantern,xx,13.38,6.19,2.12,.25,.19);
   for(let k=-2;k<=2;k++)b(k%2?teal:salmon,xx+k*.34,13.28,4.26,.18,.18,.31,0,cyl6)
  }
  for(let j=-6;j<=6;j++){
   b(iron,j*1.33,16.49,6.54,.027,.03,1.03);
   b(lantern,j*1.33,16.49,5.99,.152,.16,.25,0,cyl6)
  }
  for(let side of [-1,1]){
   b(iron,side*5.18,15.46,4.82,.22,.22,4.53);
   b(light,side*4.6,14.02,6.83,3.11,.14,.074);
   for(let i=0;i<16;i++)b(ochre,0,21.71-i*.48,.28+i*.176,11.77-i*.19,.05,.07)
  }
  for(let side of [-1,1]){
   for(let k=0;k<8;k++)b(brick,side*(6.01-k*.19),21.22-k*.96,.64+k*.176,.57,1,.96+k*.352);
   for(let end of [-1,1]){
    const a=side*end*36;
    const wing=site('Dining wings',x+(side*13.41*Math.cos(rotation*rad)-end*14.26*Math.sin(rotation*rad)),y+(side*13.41*Math.sin(rotation*rad)+end*14.26*Math.cos(rotation*rad)),rotation+a);
    const skin=side===1?white:cladding;
    // Upper dining containers stand on exposed posts over the patio.
    wing(iron,0,0,4.65,6.09,12.14,3.1);
    for(let u of [-1,1])for(let v of [-1,0,1])wing(iron,u*2.87,v*5.62,1.55,.24,.24,3.11);
    wing(iron,0,0,3.14,6.44,12.76,.27);
    wing(cladding,0,0,6.34,7.42,13.65,.23);
    for(let i of [-1,1]){
     {
      const z=4.7;
      wing(skin,i*3.08,0,z,.17,12.37,2.96);
      wing(skin,0,i*6.08,z,6.31,.19,2.96);
      for(let k=-2;k<=2;k++){
       wing(iron,i*3.21,k*2.31,z,.11,2.12,2.15);
       wing(lit,i*3.28,k*2.31,z,.06,1.96,1.94)
      }
      for(let k of [-1,1]){
       wing(iron,k*1.36,i*6.24,z,2.43,.13,2.18);
       wing(lobby,k*1.36,i*6.33,z,2.24,.08,1.97)
      }
     }
     wing(iron,i*3.21,0,3.14,.36,12.51,.16);
     wing(lantern,0,6.36*i,3,5.72,.11,.082)
    }
   }
   border(b,side*7.16,18.1,.52,7,.93,.74,90);
   gardenTree(b,side*8.55,20.63,5.6,27*side)
  }
 }
 const g=site('Sports gardens');
 for(let j=0;j<30;j++){
  const a=j*2.39996,r=7+Math.sin(j*12.9)*4.4;
  const x=458+r*Math.cos(a),y=13+j*1.81;
  if(dryLot(x,y,.42))gardenTree(g,x,y,4.85+(j%6)*.71,j*18)
 }
 for(let [x,y]of [[490,151],[493,169],[491,135],[498,104],[542,169],[541,121],[534,201],[527,205],[483,88],[472,84],[430,82],[427,109],[418,138],[437,132],[446,136],[461,103],[465,136],[478,113]])
  if(dryLot(x,y,.42))gardenTree(g,x,y,6.54+Math.sin(x)*2.1,x*12);
 const play=site('Family garden',446,107,8);
 for(let i of [-1,1]){
  play(wood,4*i,0,1.18,3.24,3.16,.26);
  for(let s of [-1,1])for(let k of [-1,1])play(wood,4*i+s*1.36,k*1.36,1.84,.17,.17,3.69);
  play(roofRed,4*i,0,4.13,5.86,5.86,1.31,45,new THREE.ConeGeometry(.5,1,4));
  play(saffron,4*i,-3.23,.75,1.12,4.22,.13,0,unit,0,-17);
  play(edge,0,i*.76,2.24,5.46,.079,.093)
 }
 play(oak,0,0,1.19,5.19,1.65,.19);
 for(let x of [418,439,459,480])for(let y of [113,128]){g(wood,x,y,.48,2.8,.51,.21);for(let s of [-1,1])g(edge,x+s*.93,y,.27,.13,.47,.55)}
}

for(let p of [[510,207],[509,224]]){
 const b=site('Parking',...p,8);b(cement,0,0,.04,45,13,.09);
 for(let i=-8;i<=8;i++){b(chalk,i*2.5,0,.098,.12,10,.02);if(i%3)car(p[0]+i*2.5+1,p[1]+i*.35,8)}
}
// Finer-scale cladding. Each pattern is generated locally and packed with the scene.
function veneer(name,hex,w=512,h=512,glasswork=false){
 const m=paint(name,hex,glasswork?.27:.79,glasswork?.32:.04);
 m.map=tex(w,h,(g,x,y)=>{
  const base=g.createLinearGradient(0,0,0,y);
  base.addColorStop(0,glasswork?'#889aa3':'#aaa9a2');base.addColorStop(.33,'#f1f3ed');base.addColorStop(.95,glasswork?'#849398':'#d9d5ca');base.addColorStop(1,'#959792');
  g.fillStyle=base;g.fillRect(0,0,x,y);
  for(let j=0;j<150;j++){
   const start=rr(0,w),len=rr(0,glasswork?h:h*.39);
   g.fillStyle='rgba(39,29,19,'+rr(.01,.08)+')';g.fillRect(start,0,rr(1,6),len)
  }
  for(let j=0;j<7000;j++){g.fillStyle=rand()<.5?'#28323419':'#ffffff22';g.fillRect(rr(0,w),rr(0,h),rr(1,4),rr(1,3))}
  if(glasswork){
   for(let i=0;i<16;i++){g.fillStyle='rgba(220,215,190,'+rr(.04,.19)+')';g.fillRect(i*w/16,0,w/19,h)}
   g.fillStyle='#283132';g.fillRect(0,0,w,.022*h);g.fillRect(0,h*.29,w,.015*h);g.fillRect(w*.5,0,.013*w,h);g.fillRect(0,0,.015*w,h)
  }
  g.globalCompositeOperation='multiply';g.fillStyle='#'+hex.toString(16).padStart(6,'0');g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';
 });
 m.color.set(0xffffff);
 return m
}
const patina=veneer('Exposed concrete',0xd4cabb,256,128),precast=veneer('Reveals',0xb5ad9c,512,128),beige=veneer('Pale faience',0xc19067,256,256);
// Filter a full panel of narrow pickets analytically across a pixel.
// The main posts and rails stay solid, including from the ends.
const fencePanel=new THREE.PlaneGeometry(1,1);
const ironwork=SM({color:0x293f4b,roughness:.68,metalness:.14,
 side:THREE.DoubleSide,transparent:true,depthWrite:false});
ironwork.userData.openwork=true;
ironwork.onBeforeCompile=shader=>{
 const varying='varying vec2 grilleUV;\n';
 shader.vertexShader=varying+shader.vertexShader.replace('#include <uv_vertex>',`
  #include <uv_vertex>
  float repeats=floor(length(instanceMatrix[0].xyz)/.154+.5);
  grilleUV=vec2((position.x+.5)*repeats,position.y+.5);
 `);
 shader.fragmentShader=varying+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
  float facing=abs(dot(normal,normalize(vViewPosition)));
  float width=min(.54,.143+.105*sqrt(max(0.,1.-facing*facing))/max(facing,.18));
  float span=max(.001,fwidth(grilleUV.x));
  vec2 ends=grilleUV.x+.5+vec2(-.5,.5)*span;
  vec2 filled=floor(ends)*width+clamp(fract(ends)-.5+width*.5,0.,width);
  float mask=(filled.y-filled.x)/span;
  gl_FragColor.a=mask;
  gl_FragColor.rgb+=.045*smoothstep(.24,1.,grilleUV.y);
  #include <tonemapping_fragment>
 `)
};
// Thin black pickets project beyond both rails. Pair the heavier uprights
// at the joints of the concrete panels, as on the road beside the bike park.
function campusFence(b,x1,y1,x2,y2){
 const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy),yaw=Math.atan2(dy,dx)/rad;
 const count=Math.max(1,Math.round(len/3.04)),pitch=len/count;
 function place(m,t,z,w,d,h){
  b(m,x1+dx*t,y1+dy*t,z,w,d,h,yaw);
 }
 for(let i=0;i<count;i++){
  place(C.slab,(i+.5)/count,.192,pitch+.008,.235,.568);
  place(C.band,(i+.5)/count,.497,pitch+.008,.291,.067);
  place(C.reveal,(i+.5)/count,.021,pitch+.008,.246,.117);
  for(const offset of [-.064,.064])place(edge,(i+offset/pitch)/count,1.245,.054,.081,1.85);
 }
 for(const z of [.73,1.92])place(edge,.5,z,len,.052,.05);
 const bars=Math.round(pitch/.154);
 for(let i=0;i<count;i++){
  const t=(i+.5)/count;
  b(ironwork,x1+dx*t,y1+dy*t,1.352,pitch*(bars-1)/bars,1,1.525,yaw,fencePanel)
 }
}
const pane=veneer('Ward glazing',0x92b4bd,256,256,true),pane2=veneer('Reflected trees',0x567883,256,256,true);
const ivory=paint('Quartz',0xeee5d4,.55),grille=paint('Gunmetal',0x323636,.41,.35),flower=paint('Bougainvillea',0xbe405a),amber=paint('Cove',0xede1b4);
{
 const b=site('Campus landscape',19.45,-104.16,12.95);
 // North stepped gardens and the bowed promenade from the drone pass
 for(let i=-30;i<31;i++){
  let x=i*1.48,n=53.9-3.2*(i/30)**2;
  b(patina,x,n,.229,1.42,4.32,.09,-i*.255);
  b(cement,x,n+2.35,.19,1.51,.36,.12,-i*.255)
 }
 for(let x of [-30,30]){
  b(lawn,x,46.62,.21,11.54,7.45,.23);b(dust,x,46.37,.41,3.41,3.41,.19,0,tall);
  b(leaves[0],x,46.37,.53,3.21,3.21,.19,0,tall);
  for(let i=0;i<12;i++)b(i%4?leaves[i%5]:flower,x+Math.cos(i)*1.14,46.37+Math.sin(i)*1.14,.72,.77,.65,.58,0,crown);
  b(leaves[2],x,46.37,.88,2.45,2.17,1.36,32,bush)
 }
 for(let x of [-26,-21,-16,14,19,24]){for(const side of [-1,1])b(edge,x+side*1.31,-73.6,.31,.12,.42,.62);b(wood,x,-73.6,.65,3.3,.48,.17);b(edge,x,-73.9,1.15,3.23,.09,.95)}
// The road and garden return around the service side of the hall.
 for(const [x,y,h] of [[-12,-121,8],[-19,-111,6.4],[-15,-116,7],[-11,-126,6.9],[39,-119,8.2]]){
  gardenTree(b,x,y,h,x*11);
 }



}
{
 const b=site('Masjid Al Mustafa',-156,95,-6.67);
 // Deep dark stone portal with a secondary inner frame and a recessed bronze transom
 for(let s of [-1,1]){
  b(bronze,27.34,s*16.65,12.85,2.58,7.16,21.67);
  for(let j=0;j<16;j++){
   b(grille,28.656,s*16.65,2.82+1.31*j,.041,7.08,.035);
   for(let k=0;k<4;k++)b(grille,28.64,s*(13.31+1.78*k),2.85+1.31*j,.057,.023,1.28)
  }
  b(grille,28.65,s*13.04,10.25,.24,.24,17.02);
  b(brass,28.58,s*13.34,10.29,.145,.076,16.71);
  b(amber,27.42,s*12.93,10.48,1.32,.083,16.9);
  for(let z=2.15;z<23.9;z+=1.27){
   b(precast,26.17,s*23,z,.059,5.57,.021);
   b(precast,0,s*25.39,z,50.57,.07,.026)
  }
  for(let i=-11;i<=11;i++)b(joint,i*2.18,s*25.358,13,.025,.04,22);
 }
 b(bronze,27.51,0,21.16,2.21,27,4.98);
 for(let y=-11.5;y<=11.6;y+=1.43){
  b(oil,28.63,y,21.35,.15,.54,2.51);
  b(joint,28.74,y,21.38,.09,.29,2.26)
 }
 b(amber,28.52,0,18.61,.13,25.9,.124);
 b(grille,27.06,0,15.91,.21,8.27,4.28);
 for(let k=-12;k<=12;k++)b(edge,27.25,k*.304,15.91,.18,.085,4.11);
 const script=tex(1024,384,(g,w,h)=>{
  g.fillStyle='#1c2423';g.fillRect(0,0,w,h);g.fillStyle='#e6c675';g.textAlign='center';
  g.font='bold 292px "Traditional Arabic",Arial';g.fillText('الله',746,254);g.fillText('محمد',264,256);
  g.fillRect(510,0,5,h);
 },false);
 const m=SM({map:script,emissive:0xffe8b0,emissiveMap:script,emissiveIntensity:0});m.name='Sign portal';
 b(m,27.39,0,15.91,7.85,.1,3.34,-90);
 for(let j=0;j<12;j++){
  let z=31.5+j*1.13,r0=curve.reduce((p,q)=>Math.abs(p.y+3.6-z)<Math.abs(q.y+3.6-z)?p:q).x;
  b(brass,-3,0,z,r0*2-.055,r0*2-.055,.031,0,tall)
 }
 // Faceted cap and final crown, roof plant screens, curved outer seat walls
 b(paint("Spun copper",0x8b5028,.3,.45),-3,0,48.77,5.1,5.1,2.6,0,new THREE.ConeGeometry(.5,1,64));

 for(let z of [19,22,34,41])for(let i=0;i<8;i++){
  let a=i*Math.PI/4;
  b(bronze,22.2+2.5*Math.cos(a),31+2.5*Math.sin(a),z,.16,.24,1.9,45*i)
 }
 for(let j=0;j<25;j++){
  const a=(93+j*7.3)*rad;
  b(leaves[j%5],33.47*Math.cos(a),33.47*Math.sin(a),.72,1.2,4.31,1.34,a/rad,bush)
 }
}
// The hospital has broad stone piers, staggered copper sun screens and roof gardens.
{
 const b=hospital('Hospital facade');
 const metal=paint('Perforated copper',0xb48869,.61,.19);
 for(let s of [-1,1]){
  let top=s<0?23:19.2;
  for(let i=0;i<11;i++){
   const x=(5.58+3.01*i)*s;
   for(let j=0;j<9;j++){
    const z=5.7+j*3.8;
    if(z<=top){
     b(pane,x,-30.62,z,2.99,.17,3.5);
     b(metal,x,-30.89,z-1.29,2.96,.13,.97);
     for(let k of [-1,0,1])b(grille,x+k*1.016,-31.55,z,.075,.18,3.81);
     for(let k of [-1,1])for(let n=0;n<2;n++){
      const u=x+k*(.19+n*.212);
      b(n===0?metal:ochre,u,-31.64,z+.13,.09,.14,3.08,-14)
     }
     for(let h of [-1.79,-.74,.69,1.44])b(grille,x,-31.7,z+h,3.02,.23,h===-1.79?.195:.081);
    }else{
     const fill=(s<0?i===2:i===0);
     b(fill?beige:(i+j)%4?pane:pane2,x,-30.03,z,2.93,.35,3.43);
     b(metal,x+1.48,-30.18,z,.24,.54,3.8);
     b(ivory,x,-30.19,z-1.78,3.02,.79,.23);
     if(!fill){b(grille,x,-30.26,z-.4,2.89,.15,.08);b(grille,x,-30.26,z,.082,.13,3.42)}
    }
   }
   b(precast,x,-31.38,top,3.08,1.26,.41);
   b(grille,x,-31.81,top+.64,3.08,.06,.065);
   for(let k=0;k<4;k++)b(grille,x-1.12+.75*k,-31.81,top+.31,.047,.07,.73)
  }
  for(let j=0;j<10;j++){
   b(limestone,40.2*s,-30.91,2.18+j*3.8,4.16,.56,3.72);
   b(joint,40.2*s,-31.2,3.95+j*3.8,4.14,.038,.046);
   b(joint,42.95*s,-22,3.9+j*3.8,.1,14,.084);
   b(amber,40.12*s,-30.82,39.2,.15,.12,.12)
  }
  for(let j=0;j<11;j++){
   b(patina,42*s,-20,2.09+j*3.8,1.62,12,3.74);
   b(ochre,41.27*s,-2,1.96+j*3.79,.47,17,3.53);
   for(let n=-8;n<=4;n+=3.21)b(j%3?pane:pane2,s*41.56,n,2.05+j*3.71,.16,1.8,2.21)
  }
  // Recessed black and copper panels between the two pale side cores.
  b(pane,43.52*s,1.18,13.52,.32,22.12,18.83);
  for(let k=-9;k<=11;k++){
   b(metal,43.75*s,k,13.5,.16,.29,18.76);
   b(grille,43.91*s,k+.25,13.5,.12,.092,18.76)
  }
  for(let j=0;j<6;j++){
   b(grille,43.87*s,1.18,4.07+j*3.76,.32,22.02,.22);
   if(j<5)b(ochre,43.73*s,1.18,4.51+j*3.76,.1,22.02,.72)
  }
  for(let y of [-28,-14,9,24])for(let z=2.6;z<39;z+=3.8)b(pane2,s*43.21,y,z,.25,1.76,2.15)
 }
 for(let i=0;i<4;i++){
  for(let j=0;j<8;j++)b(edge,-33+i*3,-21+j*.81,39.12,1.69,.61,.16);
  b(tin,-20+i*3.27,-21,39.67,2.24,5,1.68);
  for(let k of [-1,1])b(grille,-20+i*3.27,-21+1.21*k,40.64,1.88,1.88,.21,0,cyl)
 }
 for(let x=-37;x<=36;x+=2.65){
  b(tin,x,-29,39.7,.12,.12,1.61);
  b(tin,x,-29,40.53,2.71,.112,.123)
 }
 for(let i=-8;i<=8;i++){
  b(amber,-19+i,-42.36,6.74,.51,.19,.1);
  b(edge,-19+i,-31.74,2.33,.11,.19,4.4)
 }
 for(let j=0;j<3;j++)b(patina,-19,-33.28-j*.45,.41-j*.09,13.1,.69,.28);
 for(let x of [4,32]){
  b(patina,x,-43,1.88,2.21,1.12,3.65);
  b(metal,x,-43.62,2.27,1.84,.088,1.85)
 }
 for(let k=0;k<6;k++){
  let x=9+4.8*k;
  b(patina,x,-35.38,.3,3.33,.67,.48);b(leaves[2],x,-35.38,.78,3.3,.75,.8,0,bush)
 }
 for(let i=0;i<9;i++){
  const x=-23.2+i*1.36;
  b(pond,x,-43.84,.84,.75,.97,.23);
  b(lantern,x,-44.84,.77,.51,.13,.1)
 }
}

// Different courtyard arrangements, window surrounds and parapets for the residential cluster.
for(let [x,y,w,d,a,f,k] of mapData.blocks){
 if(k===3||k===2&&x>111)continue;
 const b=site('Residential detail',x,y,a),h=f*3.08;
 for(let s of [-1,1]){
  b(precast,0,s*(d/2-.17),h+.69,w,.35,.84);
  b(precast,s*(w/2-.18),0,h+.69,.37,d,.84);
  if(f<4)continue;
  for(let j=0;j<f;j++){
   const z=j*3.08+1.78;
   for(let i=0;i<Math.floor(w/3.5);i++){
    const cx=-w*.4+i*3.42;
    b((i+j)%4===1?pane:pane2,cx+.57,s*(d*.5+.25),z,2.29,.151,1.83);
    b(grille,cx+.57,s*(d*.5+.38),z,.075,.12,1.86)
   }
  }
  b((Math.floor(x+y)%3)?precast:beige,s*(w/2-.42),0,h*.52,1.41,d*.47,h*1.04);
  for(let j=0;j<f;j++)b(pane2,s*(w*.5+.4),.52,1.76+j*3.08,.18,d*.21,1.62)
 }
 if(f>5){
  b(patina,w*.08,d*.04,h+.35,w*.3,d*.55,.39);
  for(let j=0;j<6;j++)b(teal,w*.06,d*.17-j*.84,h+1.05,w*.27,.81,.11,0,unit,0,-12)
 }
}
for(const [x,y,w,d,a,n] of mapData.village){
 const b=site('Village courtyards',x,y,a);
 b(dust,0,.15,.024,w+1.14,d+1.56,.08);
 b(grille,0,0,3.01*n+d*.135,.12,d*.018,.13);
 if(Math.abs(y*5|0)%3===0){
  b(tin,w*.17,-d*.35,n*3.01+1.27,.44,.44,2.15,0,cyl);
  b(grille,0,d*.55,1.13,.12,.14,2.2)
 }
 for(let s of [-1,1]){
  b(pane2,s*w*.507,0,1.58,.17,d*.48,1.17);
  b(wood,s*w*.516,0,1.58,.14,.114,1.25);
  b(s>0?leaves[0]:leaves[2],s*w*.54,d*.32,.56,1.86,1.56,1.32,0,bush)
 }
}
// Smaller planting under the tree crowns and beside the canal.
{
 const belt=site('Riparian understorey');
 for(let j=0;j<mapData.trees.length;j+=8){
  const [x,y,h]=mapData.trees[j];if(Math.abs(x)>590||Math.abs(y)>440||x<250&&x>0)continue;
  for(let k=0;k<3;k++){
   const size=rr(.6,2.8),material=leaves[rand()*6|0],e=x+rr(-1.27,1.24),n=y+rr(-1.3,1.43);
   if(Math.abs(n-avenuePoint(e)[1])>38&&dryLot(e,n,size*.45))belt(material,e,n,size*.29,size,size*.82,size*.73,k*38,bush)
  }
 }

}


// Hospital rear ward, service cores and a second, stepped curtain wall.
{
 const b=hospital('Hospital exterior');
 const skin=paint('Faience',0xca9063),rails=paint('Umber aluminium',0x6b4030,.43,.26);
 b(skin,28,9,21,19,34,41.75);archRoof(b,28,9,42,20,35,3.15,chalk,chalk);
 for(let i=0;i<11;i++){
  b(limestone,28,9,1+i*3.77,19.73,34.63,.41);
  for(let j=0;j<6;j++)b(i%4===1?lit:glass,21+j*2.84,26.27,2.5+i*3.65,1.37,.25,2.2)
 }
 for(let n of [-9,5,18]){
  b(limestone,-38,n,21,9,8,42);
  for(let j=-3;j<3;j+=.41)b(joint,-42.65,n+j,22,.23,.1,38)
 }
 for(let s of [-1,1]){
  for(let j=-2;j<3;j++){
   b(rails,20*s+j*6.42,-30.3,29,.26,.8,17);
   for(let z=21;z<38;z+=3.8)b(limestone,20*s+j*6.42,-30.33,z,6.42,.95,.21)
  }
 }
 b(lawn,21,-34,.175,31,2.6,.13);hedge(b,21,-33.5,.57,30,0);
 for(let x=6;x<36;x+=5)b(light,x,-43.45,.78,.22,.22,1.36);
 for(let i=0;i<=12;i++){
  b(edge,4+3*i,-32.9,1.96,.13,.13,3.68);
  b(edge,4+3*i,-35.8,1.96,.13,.13,3.68);b(edge,4+3*i,-34.35,3.8,.16,3,.21)
 }
 b(pane,22,-34.35,3.85,36,3,.12);
 for(let j=0;j<14;j++)b(grille,3.8+j*2.81,-35.93,3.79,.065,.12,.24);
 b(bronze,22,-35.96,3.77,36.5,.15,.14);
 b(light,22,-35.91,3.67,36.5,.06,.046);
 for(let j=0;j<7;j++)b(rails,-28+j*2.97,-37,7.01,.16,12.9,.22);

 for(let i=-3;i<=3;i++){
  b(lit,-19+i*2.05,-32.06,2.01,1.99,.17,3.61);
  b(edge,-19+i*2.05+1,-32.25,2,.115,.18,3.59)
 }
 // The fountain sits on a cut-stone island, with three stepped pools.
 // Build each horizontal section with chamfered corners. Join the stone
 // perimeter, coping and basin into one coloured mesh.
 const island=[],colours=[];
 const v=(x,n,z)=>[-x,z,n];
 function tri(a,c,d,tint){
  island.push(...a,...c,...d);
  for(let k=0;k<3;k++)colours.push(tint.r,tint.g,tint.b)
 }
 function shelf(w,front,back,z,base,cut,hex){
  const roof=new THREE.Color(hex),wall=roof.clone().multiplyScalar(.75);
  const ring=[[-w+cut,front],[w-cut,front],[w,front+cut],[w,back-cut],[w-cut,back],[-w+cut,back],[-w,back-cut],[-w,front+cut]];
  for(let i=0;i<ring.length;i++){
   const [x,y]=ring[i], [u,n]=ring[(i+1)%ring.length];
   const a=v(x,y,z),c=v(u,n,z),d=v(x,y,base),e=v(u,n,base);
   tri(v(0,(front+back)/2,z),a,c,roof);
   tri(a,d,e,wall);tri(a,e,c,wall)
  }
 }
 shelf(8.7,-54.7,-42.42,.216,0,1.84,0xc1b8a8);
 shelf(8.28,-54.18,-42.77,.405,.206,1.71,0xe1d9ca);
 for(let k=0;k<3;k++){
  const radius=7.92-.7*k,front=-53.76+2.43*k,top=.56+.38*k;
  shelf(radius,front,-42.94,top,.394,1.63,0xb3ada2);
  shelf(radius-.245,front+.246,-43.16,top+.026,top,1.45,0x123c56);
  b(glass,-18,front-.011,top-.135,(radius-1.7)*2,.046,.25);
  b(pane,-18,front-.046,top-.032,(radius-1.76)*2,.052,.071)
 }
 shelf(5.43,-46.82,-43.21,1.925,1.32,.18,0xded8cb);
 shelf(5.51,-46.91,-43.14,2.01,1.925,.2,0x8d9c9f);
 // Each diamond has a deep fold. Front, reverse and both returns are
 // finished because the drive passes all the way around the sculpture.
 const blues=[0x61dffd,0x1181ac,0x0b507b,0x259bc2,0x013952,0x68c8e6].map(h=>new THREE.Color(h));
 for(let row=0;row<2;row++){
  const count=row?7:8,step=1.27,base=1.998+row*1.55;
  for(let i=0;i<count;i++){
   const x=(i-count*.5)*step;
   for(const side of [-1,1]){
    const n=-45.04+side*(1.11-row*.19);
    const A=v(x,n,base),B=v(x+step,n,base),C=v(x+step,n,base+1.55),D=v(x,n,base+1.55);
    const point=v(x+.635,n+.64*side,base+.43);
    tri(A,B,point,blues[4]);tri(B,C,point,blues[2]);tri(C,D,point,blues[0]);tri(D,A,point,blues[1])
   }
   const n=-45.04,r=1.105-row*.19;
   if(i===0||i===count-1){
    const end=x+(i?step:0),dir=i?1:-1;
    const a=v(end,n-r,base),c=v(end,n+r,base),d=v(end,n+r,base+1.55),e=v(end,n-r,base+1.55);
    const point=v(end+dir*.31,n,base+.53);
    tri(a,c,point,blues[4]);tri(c,d,point,blues[2]);tri(d,e,point,blues[5]);tri(e,a,point,blues[1])
   }
   b(glass,-18+x+.635,n,base+.77,step,2*r,1.537)
  }
 }
 const sculpture=new THREE.BufferGeometry();
 sculpture.setAttribute('position',new THREE.Float32BufferAttribute(island,3));
 sculpture.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
 sculpture.computeVertexNormals();
 const fountain=SM({vertexColors:true,side:THREE.DoubleSide,roughness:.45,metalness:.11});
 fountain.name='Fountain stone and pools';
 b(fountain,-18,0,0,1,1,1,0,sculpture);
 const jet=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(),new THREE.Vector3(.34,.77,0),new THREE.Vector3(.71,0,0)),12,.016,4,false);
 for(let j=0;j<3;j++)for(const x of [-4,-1.4,1.4,4]){
  const n=-52.39+2.39*j,z=.58+.38*j;
  b(light,-18+x,n,z,.19,.18,.055,0,cyl);
  for(let a of [45,135,225,315])b(lit,-18+x,n,z,.88,.91,.88,a,jet)
 }
 // Recessed glazing, door rails, brass handles and the deep soffit at
 // the arrival lobby. A granite strip ties the columns to the threshold.
 b(grille,-19,-32.34,2.05,15.65,.42,3.87);
 for(let j=-4;j<=4;j++){
  const x=-19+1.68*j;
  b(Math.abs(j)<2?pane2:pane,x,-32.59,1.98,1.615,.108,3.51);
  b(tin,x+.829,-32.66,2.01,.052,.13,3.54);
  b(ivory,x,-32.679,1.27,1.6,.025,.081);
  b(bronze,x,-32.69,3.27,1.64,.03,.077);
  if(Math.abs(j)===1)b(brass,x-.71*j,-32.79,1.28,.046,.073,.79)
 }
 b(grille,-19,-32.6,4.34,16,.51,1.17);
 sign(b,'United Medical College Hospital',-19,-32.91,4.33,15.85,.15,180,'white','#ae251e');
 b(light,-19,-32.93,3.742,15.92,.09,.053);
 for(let x of [-28,-10])for(let n of [-34,-42]){
  b(patina,x,n,3.58,1.094,1.094,6.94);
  b(joint,x,n,.295,1.17,1.17,.25);
  for(let z of [1.93,3.69,5.45])b(joint,x,n,z,1.101,1.101,.035)
 }
 for(let side of [-1,1])for(let i=0;i<3;i++){
  const x=-19+side*(4.68+i*1.34);
  b(grille,x,-35.4,.58,.19,.19,.84,0,cyl);
  b(brass,x,-35.4,.88,.195,.195,.09,0,cyl);
  b(light,x,-35.4,1.017,.18,.18,.044,0,cyl)
 }
 for(const x of [-26.8,-11.2]){
  b(ochre,x,-33.47,.55,.87,.87,.71,0,cyl);
  b(leaves[1],x,-33.47,1.035,1.42,1.45,1.24,0,bush)
 }
 for(let j=0;j<10;j++){
  const x=-26.24+1.59*j;
  b(ivory,x,-35.14,.162,.81,4.95,.024)
 }
 for(let j=0;j<3;j++){
  b(amber,-19,-34.12-j*3.63,6.821,17.1,.102,.065);
  b(grille,-19,-34.12-j*3.63,6.868,17.3,.21,.056)
 }

 for(let j=0;j<14;j++)b(lantern,-33+j*5,-31.7,3.32,1.28,.16,.21);
}
// Hospital forecourt reconstructed from the 7 s and 25 s views.
{
 const b=hospital('Arrival court');
 // The drop-off lane is clear between the canopy columns and the gardens.
 for(let i of [0,1,3,4,5,7,8]){
  const [x,n]=hospitalPoint(5.35+i*3.15,-61.6);
  car(x,n,10,.13)
 }

 b(lawn,18.2,-50.31,.235,32.9,15.91,.19);
 b(limestone,18.2,-42.39,.285,33.19,.22,.35);
 b(limestone,1.72,-50.26,.265,.19,15.92,.35);
 b(limestone,34.72,-50.26,.265,.19,15.92,.35);
 for(let k=0;k<3;k++){
  b(patina,6.6+k*11.2,-45.83,.481,6,2.45,.23);
  b(lobby,6.6+k*11.2,-45.83,.625,5.8,2.26,.072);
  b(tin,6.6+k*11.2,-45.83,.672,.086,2.26,.081)
 }
 for(let j=0;j<5;j++)b(lantern,3+j*7.57,-42.77,.8,.16,.16,1.53);
 for(let j=0;j<4;j++)b(grille,4.1+9.2*j,-43,3.28,.126,.126,6.03,0,cyl6);
 for(let i=0;i<10;i++){
  let z=1.04+i*3.8;
  b(pane,0,-31.72,z+1.8,6.02,.14,3.76);
  b(pane,0,-31.79,z+.23,5.62,.12,.39);
  for(let t of [-1,1]){
   if(i>4)b(joint,0,-31.87,z+1.96+t*.91,4.67,.19,.21,0,unit,t*23);
   b(grille,t*2.45,-31.87,z+1.4,.13,.32,3.77)
  }
  for(let j=-2;j<=2;j++)b(bronze,j*1.09,-32.1,z+1.67,.075,.2,3.8);
  b(i<5?ivory:tin,0,-32.1,z+.04,6.02,.16,i<5?.32:.09)
 }
 for(let j=-2;j<=2;j++)b(pane,j*1.04,-32.2,3.94,.97,.13,6.1);
 for(let i=0;i<2;i++)for(let j=0;j<9;j++){
  b(precast,-35+j*8.5,-14.6+i*4.3,39.34,7.68,2.8,.66);
  for(let k=-1;k<=1;k++)b(grille,-35+j*8.5+2.27*k,-14.6+i*4.3,39.77,1.95,1.95,.2,0,cyl)
 }
 for(let x of [-33,-11,19,29]){
  b(limestone,x,-20,39.88,1.02,13.23,.85);b(grille,x,-20,40.36,.12,12.82,.12)
 }
 for(let i=-10;i<=10;i++)b(tin,i*3.4,-13,40.35,.16,.15,2.8);
}
// A 4.8 m repeat of staggered granite tiles, aligned across the entire court.
const courtPaving=paint('Arrival paving',0x9398a0,.84);
courtPaving.map=tex(512,512,(g,w,h)=>{
 const before=seed;seed=4831;g.fillStyle='#87888a';g.fillRect(0,0,w,h);
 for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
  const u=i*64+(j%2)*32,v=j*32,k=rr(168,195)|0;
  g.fillStyle='rgb('+k+','+(k+2)+','+(k+3)+')';g.fillRect(u+.63,v+.63,62.74,30.74);
  g.fillStyle='#ffffff4f';g.fillRect(u+.64,v+.64,62.6,.64)
 }
 const image=g.getImageData(0,0,w,h),data=image.data;
 for(let i=0;i<data.length;i+=4){
  const k=(rand()-.5)*24;data[i]+=k;data[i+1]+=k;data[i+2]+=k
 }
 g.putImageData(image,0,0);seed=before
});
courtPaving.map.repeat.setScalar(2.5);courtPaving.map.rotation=Math.PI/18;
courtPaving.map.anisotropy=constrained?2:8;
// Street photo and drone pass show a shallow retaining wall and a recessed garage.
// The two deck levels and ramp grades are estimates, measured from the road datum.
{
 const h=hospitalDeck,low=garageLevel,b=hospital('Medical parking',0);
 const concrete=paint('Limestone kerb',0xbdb5a3),drive=courtPaving,shadow=paint('Parking recess',0x333c3f);
 const deck=(x1,x2,n1,n2,z,thickness,m=concrete)=>b(m,(x1+x2)/2,(n1+n2)/2,z-thickness/2,x2-x1,n2-n1,thickness);
 const lane=arrivalLevel;
 for(let z of [low-3.3,low,h]){
  deck(-39.25,40.5,-58,28,z,.24);

  deck(-44,-39.25,-26,28,z,.25);
  deck(40.5,43.9,-26,28,z,.25);
  if(z===h)break;
  for(let x=-36;x<40;x+=8){
   for(let n of [-53,-40,-24,0,24])b(concrete,x,n,z+1.56,.52,.59,3.12);
   if(z<low)b(light,x,-30.35,z+2.98,2.45,.24,.09);
   for(const n of [-47,-20]){
    const [e,north]=hospitalPoint(x,n);
    car(e,north,10,z)
   }
  }
  b(shadow,0,27.92,z+1.55,80,.24,3.3);
  for(let x of [-39,40.2])b(shadow,x,1,z+1.53,.22,54,3.15)
 }
 // Visible low wheel stops define both edges of the B1 through lane.
 for(const n of [-39.1,-26]){
  b(concrete,.6,n,low+.19,79.7,.28,.38);
  for(let x=-38;x<40;x+=2)b(saffron,x,n,low+.365,.97,.29,.075)
 }
 for(let x=-36;x<40;x+=8){
  b(grille,x,-30.35,low+2.94,2.65,.38,.08);
  b(light,x,-30.35,low+2.888,2.45,.24,.051)
 }
 // The lower road is an open cut along the left, crossing beneath the hospital.
 deck(-45.75,-39.25,-39,-26,low,.25,asphalt);
 deck(40.5,47.7,-39,-26,low,.25,asphalt);
 deck(-45.75,-39.25,-39,-26,h,.22);
 deck(40.5,47.7,-39,-26,h,.22);
 for(const [x,width] of [[-42.5,6.52],[44.1,7.23]]){
  b(shadow,x,-26,low+1.54,width,.21,3.16);
  b(concrete,x+Math.sign(x)*(width/2-.09),-32.5,.73,.24,13,1.54);
  b(precast,x,-38.94,h-.26,width,.25,.55)
 }
 for(let x of [-39.16,40.4])b(concrete,x,-47.1,.77,.25,21.81,1.52);
 for(let x=-36;x<40;x+=8){
  for(let n of [-40,-24])b(saffron,x,n,low+.66,.57,.66,.64);
  for(let n of [-34,-27])b(chalk,x,n,low+.018,6.48,.125,.021)
 }
 for(const [x,from,to] of [[-45.8,-68,-26],[47.75,-61,-26],[-39.2,-68,-36],[40.45,-61,-36]]){
  b(concrete,x,(from+to)/2,low/2,.25,to-from,-low+.72);
  b(ivory,x,(from+to)/2,.39,.32,to-from,.102)
 }
 for(let x of [-39.09,40.32]){
  b(concrete,x,-47.12,(h+low)/2,.29,21.75,h-low);
  for(let k=0;k<6;k++)b(lantern,x+Math.sign(x)*.16,-56+3.54*k,.02,.084,.43,.14)
 }
 b(concrete,-39.16,-29,low-1.64,.23,58,3.28);
 b(concrete,40.41,-29,low-1.64,.23,58,3.28);
 b(concrete,.64,-57.91,low-1.6,79.3,.21,3.31);
 // Close the fascia under the three approach slopes without obstructing the road.
 for(const [x,w] of [[-32.3,6.65],[-2.1,7.06],[37.76,5.57]])
  b(concrete,x,-57.94,(h+low)/2,w,.22,h-low);
 for(let [a,c]of [[-39.22,-35.59],[-29,-5.59],[1.4,35]]){
  b(concrete,(a+c)/2,-57.96,(h+low)/2,c-a,.24,h-low);
  b(ivory,(a+c)/2,-58.05,h+.11,c-a,.38,.32)
 }
 // Short walls enclose the landscaped terrace and keep the level change visible.
 for(let x of [-43.8,43.65]){
  b(concrete,x,1,h/2,.42,54,h);
  b(ivory,x,1,h+.15,.44,54,.32)
 }
 b(concrete,0,27.89,h/2,87.8,.31,h);
 for(const [x,w] of [[-42.5,6.5],[44.1,7.2]]){
  for(let n=-38;n< -26;n+=4){
   b(light,x,n,h-.29,2.35,.27,.08);
   for(const side of [-1,1])b(saffron,x+side*(w*.5-.21),n,low+.52,.066,.69,.19)
  }
 }
 for(let x of [-45.61,-39.35])b(limestone,x,-39.01,low+1.59,.3,.47,3.24);
 sign(b,'P    ↓    B1',-42.5,-39.26,h-.22,5.26,.11,180,'white','#234653');
 sign(b,'EXIT    →',-42.04,-26.15,low+1.69,4.82,.12,180,'white','#276055');
 for(let x=-41;x<40;x+=8)for(let s of [-1,1])b(chalk,x,-30.5+s*.41,low+.023,1.22,.17,.023,-s*38);
 // A continuous strip follows each bend. Stations are east, north and surface height.
 // Bake the bend into local vertices once. The material still projects
 // paving in world metres, including across the seams of the ramp.
 const strips=new Map();
 function laneStrip(stations,w,m=drive,thick=.18){
  if(!strips.has(m))strips.set(m,{pos:[],idx:[],uv:[]});
  const {pos,idx,uv}=strips.get(m);
  for(let i=1;i<stations.length;i++){
   const [x,y,z]=stations[i-1],[X,Y,Z]=stations[i],length=Y-y;
   const p=unit.attributes.position,start=pos.length/3;
   for(let j=0;j<p.count;j++){
    const t=p.getZ(j)+.5;
    pos.push(p.getX(j)*w-x-(X-x)*t,z+(p.getY(j)-.5)*thick+(Z-z)*t,y+t*length)
   }
   uv.push(...unit.attributes.uv.array);
   for(const j of unit.index.array)idx.push(start+j)
  }
 }
 for(const {path,width,lower} of hospitalRoutes){
  if(lower){
   laneStrip(path.slice(0,-1),width);
   laneStrip(path.slice(-2),width,asphalt)
  }else{
   // A solid embankment runs down to the pavement on BOTH sides.
   const crest=path.findIndex(q=>q[2]===lane);
   laneStrip(path.slice(0,crest+1),width,drive,1.72);
   laneStrip(path.slice(crest),width,drive,.175)
  }
 }
 // Cap the tapered sides of the central approach at the same slope.
 const [toe,crest]=hospitalRoutes[1].path;
 for(const sign of [-1,1]){
  const rail=[toe,crest].map(([x,n,z])=>[x+sign*3.51,n,z+.21]);
  laneStrip(rail,.19,ivory,1.91)
 }
 deck(-35.6,41,-41.7,-36,lane,.152,drive);
 deck(-39.2,40.5,-36,-30,h+.097,.11,drive);
 deck(-39,-35.6,-57.74,-40.4,h+.16,.18,lawn);
 deck(-28.91,-5.57,-58,-50.91,h+.134,.145,drive);
 deck(1.4,35,-64.6,-58,.2,.18,drive);
 deck(1.4,35,-69.8,-64.6,.13,.18,drive);
 deck(-39.2,-29,-76.46,-68,.094,.1,drive);
 deck(-46,-35.53,-76.3,-68,.096,.13,drive);
 deck(-28.7,-6,-71.8,-58,.11,.17,drive);
 deck(-28.7,-6,-75.1,-71.8,.108,.18,drive);
 for(let x of [-26.7,-23.55,-20.4,-17.25,-14.1,-10.95]){
  b(chalk,x,-61.95,.119,.087,6,.014);
  b(joint,x+1.56,-59.05,.19,1.72,.177,.16)
 }
 // Low concrete returns frame the two basement mouths and follow the east ramp.
 for(let x of [-45.61,-39.39,40.7,47.5]){
  b(precast,x,-32.53,h+.17,.29,12.87,.42);
  b(lantern,x,-39.14,h-.23,.15,.085,.17)
 }
 for(let x of [35.12,40.91]){
  laneStrip([[x,x>40?-61:-66,x>40?1.52:.48],[x,-58,lane+.38],[x,-42,lane+.38]],.24,ivory,.51)
 }
 for(let x of [-42.5,-32.3,38,44.1]){
  const direction=x<0?1:-1;
  for(let k of [-1,1])b(chalk,x+k*.45,x<0?-71.9:-55.4,
    x<0?.145:x===38?lane+.04:.12+(garageLevel-.12)*1.6/18+.06,
    1.36,.16,.022,-direction*k*40)
 }
 for(let i=0;i<12;i++){
  const n=-56.61+i*.78;
  b(chalk,38,n,lane+.026,.094,.38,.018)
 }
 for(let i=0;i<=9;i++)b(chalk,3.77+i*3.15,-61.65,.213,.082,5.69,.018);
 for(let x of [-35.77,-28.86])laneStrip([[x,-68,.48],[x,-58,lane+.39]],.32,ivory,2.1);
 for(let x of [-35.91,-28.78])b(concrete,x,-49.95,h+.18,.21,15.9,.43);
 for(let x of [-35.94,-28.77])hedge(b,x,-50,h+.57,14.45,90);
 for(let x of [5,16,27,36]){
  b(chalk,x-1.13,-38.86,lane+.02,2.55,.13,.026);
  for(let s of [-1,1])b(chalk,x,-38.86+s*.43,lane+.02,1.32,.17,.028,-s*38)
 }
 for(const [m,{pos,idx,uv}] of strips){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
  g.computeVertexNormals();b(m,0,0,0,1,1,1,0,g)
 }
 // Stone tips, vertical glass and terracotta returns at the two front stair cores.
 for(let side of [-1,1]){
  for(let y of [-31.23,-14.6,11.8]){
   b(ivory,side*41.16,y,h+21.08,4.1,.97,42.16);
   for(let j=1;j<11;j++)b(joint,side*41.16,y-.51,h+j*3.8,4.12,.079,.069)
  }
  for(let i=0;i<5;i++)b(ochre,side*(37.02+i*.27),-31.12,h+(side<0?11.62:9.74),.18,.49,side<0?23.24:19.48);
  b(pane,side*40.95,-31.79,h+39.7,3.27,.13,3.76);
  b(limestone,side*41.16,-31.71,h+42,4.25,.85,.86);
  for(let k of [-1,1])b(limestone,side*41.16+k*1.84,-31.81,h+39.66,.49,.29,4.12);
  for(let j=0;j<9;j++){
   const z=h+5.65+j*3.8;
   b(pane,side*43.34,-17,z,.23,3.42,3.28);
   b(limestone,side*43.46,-17,z-1.74,.39,3.6,.21)
  }
 }
}

// Mosque entrance and plaza from the drone orbit.
{
 const b=site('Masjid precinct',-156,95,-6.67);
 for(let s of [-1,1]){
  b(umber,31,19.5*s,.61,6.1,11.52,1.21);
  b(lawn,31,19.5*s,1.23,5.89,11.27,.17);
  for(let k of [16.1,22.3]){
   b(limestone,31.2,k*s,1.4,1.91,1.91,.42,0,cyl);
   b(wood,31.2,k*s,1.7,1.54,1.54,.24,0,cyl)
  }
  for(let i=0;i<18;i++)b(i%4?leaves[0]:flower,33.68,(14.82+i*.57)*s,1.45,.68,.81,.76,0,crown)
 }
 for(let i=0;i<12;i++){
  b(tin,33.9,-16.2+i*2.82,.18,.07,2.79,.09);
  b(edge,37.45,-16.2+i*2.82,.2,.121,.128,.78)
 }
 for(let i=0;i<4;i++){
  b(edge,27.62,22+i*2.2,.82,.175,.175,1.51);
  b(lantern,27.62,22+i*2.2,1.66,.26,.26,.2)
 }
}
// Courtyards, field hut and food stalls
{
 const b=site('Java shop',32,-285,12);
 b(dust,0,7,.083,26,6,.13);
 for(let j=-3;j<=3;j++){
  b(wood,j*3,4.4,1.04,2.59,.67,.22);
  b(edge,j*3,4.3,.56,.23,.43,1.16);
  b(roofRed,j*3,4.71,2.75,2.5,.19,.43);
  for(let t of [-1,1]){
   b(wood,j*3+t*.71,6.86,.32,.19,.28,.61);
   b(wood,j*3+t*.71,7.75,.31,.99,.56,.23)
  }
 }

 for(let n=0;n<27;n++)b(n%2?tin:teal,-10.4+n*.8,1.34,3.91,.038,10.91,.062,0,unit,0,5)
}


finish();

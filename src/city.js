// Local coordinates are metres east, north, up. Three.js uses west, up, north.
const rad=Math.PI/180,world=new THREE.Group();world.name='United City';root.add(S,world);
const paint=(name,color,r=.8,metal=0)=>{const m=SM({color,roughness:r,metalness:metal});m.name=name;return m};
const limestone=paint('Travertine',0xe3d9c8),joint=paint('Joint',0x948572),bronze=paint('Bronze',0x25232a,.43,.29),brass=paint('Brass',0xd8ae5a,.31,.43),gold=paint('Dome',0xedb043,.29,.46),edge=paint('Graphite',0x273038,.48,.18),glass=paint('Curtain glass',0x293d46,.18,.28),lit=paint('Interior',0x829794,.29,.2),ochre=paint('Terracotta',0xb46f45),cement=paint('Cast concrete',0xb6b2a6),chalk=paint('Porcelain',0xf7f1df),light=paint('Luminaire',0xfff6d5),lawn=paint('Turf',0x639336),waterM=paint('Canal',0x213f47,.21,.2),asphalt=paint('Asphalt',0x777672),dust=paint('Roadside',0xb2a38b),green=paint('Grass',0x607a3b),shale=paint('Gravel',0x756b59),wood=paint('Bark',0x574535);
const leaves=[0x365a34,0x4b713c,0x416334,0x628342,0x537439,0x32533b].map((v,i)=>paint('Canopy '+i,v));
const tall=new THREE.CylinderGeometry(.5,.5,1,48),round=new THREE.SphereGeometry(.5,12,8),crown=new THREE.IcosahedronGeometry(.5,1);
for(let i=0;i<crown.attributes.position.count;i++){
 const p=crown.attributes.position,x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=1+.17*Math.sin(x*17+y*24+z*9);
 p.setXYZ(i,x*s,y*s,z*s)
}
crown.computeVertexNormals();
const transform=new THREE.Object3D(),matrix=new THREE.Matrix4(),groups=new Map();
function site(name,x=0,y=0,angle=0,elevation=0){
 const m=new THREE.Matrix4().makeRotationY(angle*rad);m.setPosition(-x,elevation,y);
 if(name==='Covered hall'||name==='District sports hall')m.scale(new THREE.Vector3(1.018,1,1.62));
 const plant=name==='Vegetation';
 const anchor=plant||['Motor traffic','Traffic distance','Shuttle fleet','Coach distance','Air conditioned shuttle','Rickshaw','Cycle distance','Motorcycles','Parked bikes'].includes(name)?[x,y]:null;
 function boxAt(material,e,n,z,w,d,h,a=0,shape=unit,tilt=0,pitch=0){
  const key=name+material.uuid+shape.uuid;
  if(!groups.has(key))groups.set(key,{name,material,shape,values:[],pivots:anchor?[]:null});
  if(anchor)groups.get(key).pivots.push(plant?[e,n]:anchor);
  transform.position.set(-e,z,n);transform.scale.set(w,h,d);transform.rotation.set(pitch*rad,a*rad,tilt*rad,'YXZ');transform.updateMatrix();
  groups.get(key).values.push(matrix.multiplyMatrices(m,transform.matrix).clone())
 }
 return boxAt
}
function finish(){
 for(const {name,material,shape,values,pivots} of groups.values()){
  const obj=new THREE.InstancedMesh(shape,material,values.length);
  values.forEach((m,i)=>obj.setMatrixAt(i,m));obj.name=name;if(pivots)obj.userData.pivots=pivots;
  obj.receiveShadow=true;obj.castShadow=name!=='Smoke'&&name!=='Wild grass'&&name!=='Markings'&&name!=='Ground'&&name!=='Skyline';obj.frustumCulled=false;world.add(obj)
 }groups.clear()
}
function surface(name,data,mat,y){
 const v=[],uv=[];
 for(const tri of data){
  const [a,b,c,d,e,f]=tri;
  const order=(c-a)*(f-b)-(d-b)*(e-a)>0?[0,2,4]:[4,2,0];
  for(const j of order){v.push(-tri[j],y,tri[j+1]);uv.push(tri[j]/12,tri[j+1]/12)}
 }
 const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geom.computeVertexNormals();
 const o=new THREE.Mesh(geom,mat);o.name=name;o.receiveShadow=true;world.add(o)
}
surface('Meadows',mapData.ground,green,-.09);
// The meadow and gravel meshes have openings cut around the channels.
{
 const v=[],mat=paint('Embankment',0x716c51);
 for(const [x,y,a,b]of mapData.banks){
  v.push(-x,-.042,y,-a,-.042,b,-x,-2.42,y,-a,-.042,b,-a,-2.42,b,-x,-2.42,y)
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();
 mat.side=THREE.DoubleSide;
 const mesh=new THREE.Mesh(g,mat);mesh.name='Embankment';mesh.receiveShadow=true;world.add(mesh)
}
for(const [key,m,y] of [['bank',shale,-.065],['water',waterM,-1.73],['walk',dust,.01],['road',asphalt,.085],['field',lawn,.062]])surface(key,mapData[key],m,y);
const frond=frondGeometry();
const mark=site('Markings');
for(const [x,y,X,Y] of mapData.lines)mark(chalk,(x+X)/2,(y+Y)/2,.103,2.96,.14,.018,Math.atan2(Y-y,X-x)/rad);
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
 // Revolved profile and individual standing seams
 var profile=[[0,26.4],[10.8,26.4],[12.6,27.4],[13.05,29],[13.1,31],[12.65,33],[11.7,35.3],[10.2,37.6],[8.1,39.8],[5.7,41.7],[3.1,43.35],[1.1,44.8],[.12,46]];
 var curve=new THREE.SplineCurve(profile.map(p=>new THREE.Vector2(...p))).getPoints(60);
 b(gold,-3,0,3.6,1,1,1,0,new THREE.LatheGeometry(curve.filter((p,i)=>i%2===0),72));
 {
  const a=0;
  const line=new THREE.CatmullRomCurve3(curve.slice(6).map(p=>new THREE.Vector3(p.x*Math.cos(a),p.y,p.x*Math.sin(a))));
  const seam=new THREE.TubeGeometry(line,24,.037,3,false);
  for(let j=0;j<40;j++)b(brass,-3,0,3.6,1,1,1,j*9,seam)
 }
 b(brass,-3,0,50.6,.14,.14,6,0,cyl);b(brass,-3,0,49.6,.85,.85,1,0,round);
 const x=22.2,n=31;
 b(limestone,x,n,26.5,4.9,4.9,53,0,tall);
 for(let z=2;z<53;z+=1.25)b(joint,x,n,z,4.97,4.97,.045,0,tall);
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
const hospitalDeck=1.46,garageLevel=hospitalDeck-3.3;
const hospital=(name,height=hospitalDeck)=>site(name,-283,-75,10,height);
function hospitalPoint(x,n,h){
 const a=10*rad;
 return [-283+x*Math.cos(a)-n*Math.sin(a),-75+x*Math.sin(a)+n*Math.cos(a),h]
}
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
const tin=paint('Zinc',0x9eafb1,.54,.34),teal=paint('Green sheet',0x278875),roofRed=paint('Red roofing',0xbb3931),umber=paint('Brick wall',0xa25b42),blueRoof=paint('Blue roof',0x356fa2);
function shed(e,n,w,d,a){
 const b=site('South warehouses',e,n,a),m=[joint,tin,blueRoof,teal][rand()*4|0];b(cement,0,0,3.6,w,d,7.2);
 for(let k of [-1,1]){b(m,k*w/4,0,8,w*.53,d+1,.29,0,unit,k*10);b(edge,k*w/2,0,4,.15,d-2,1.6)}
 for(let i=-1;i<2;i++)b(tin,i*w*.29,d*.5,2.5,w*.25,.35,4.7)
}

for(const p of mapData.blocks) dwelling(...p,p[1]<-242&&p[0]<-155&&p[0]>-295?'Executive Complex':'Neighbourhood');
const skyline=site('Skyline'),tree=site('Vegetation'),street=site('Streets');
// Indexed meshes from the supplied Blender pack. Use the same silhouette and
// root point for every camera distance. Keep the original bark and leaf UV split.
const foliage=SM({roughness:1,vertexColors:true});
foliage.name='Tree collection';
const models={},greens=[0x4b753d,0x54773b,0x4c7238,0x456f3d,0x406c3f,0x668142,0x537739,0x587b40];
for(const [id,[v,indices]] of Object.entries(treeset)){
 const pos=[],colors=[],g=new THREE.BufferGeometry();
 const top=new THREE.Color(greens[+id%greens.length]),bark=new THREE.Color(0x634832);
 for(let i=0;i<v.length;i+=4){
  const x=v[i]/1e4,y=v[i+1]/1e4,z=v[i+2]/1e4;
  pos.push(x,y,z);
  const leaf=v[i+3],tone=leaf?top:bark;
  const light=leaf?.59+.42*y+.065*Math.sin(x*37+z*19+y*27):.74+.15*y;
  colors.push(tone.r*light,tone.g*light,tone.b*(light+.06))
 }
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();
 g.userData.lods=treeset[id].slice(2).map(faces=>{
  const m=new THREE.BufferGeometry();m.attributes=g.attributes;m.setIndex(faces);return m
 });
 models[id]=g
}
// A low, multi-lobed hedge made from the same tree pack as the street trees.
const bush=(()=>{
 const g=models[51],src=g.attributes.position,v=[],indices=[],remap=new Map();
 for(let i=0;i<g.index.count;i++){
  const k=g.index.getX(i);if(!treeset[51][0][4*k+3])continue;
  if(!remap.has(k)){remap.set(k,v.length/3);v.push(src.getX(k),src.getY(k),src.getZ(k))}
  indices.push(remap.get(k))
 }
 const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.Float32BufferAttribute(v,3));m.setIndex(indices);
 m.center();m.computeBoundingBox();const size=m.boundingBox.getSize(new THREE.Vector3());
 m.scale(1/size.x,1/size.y,1/size.z);m.computeVertexNormals();return m
})();
function gardenTree(b,x,y,h,spin=0){
 const id=[51,70,69,133,71,50][Math.abs(Math.floor(x*31+y*7))%6];
 b(foliage,x,y,.02,h*.97,h*.97,h,spin,models[id])
}
function border(b,x,y,z,length,width,height,angle=0){
 const n=Math.ceil(length/1.16);
 for(let j=0;j<n;j++){
  const d=length*((j+.5)/n-.5);
  b(leaves[2+j%3],x+Math.cos(angle*rad)*d,y+Math.sin(angle*rad)*d,z,1.6*length/n,width,height*(1+.12*Math.sin(j*8)),angle,bush)
 }
}
const branches=[53,59,67,69,79,121,122,139,197,77,70,193];
for(let [index,[x,y,h,code]] of mapData.trees.entries()){
 const r=index>=mapData.groveStart?rr(.45,.68):y>130&&x>95&&x<327?1.05:rr(.79,1.17),spin=rand()*360;
 if(x>222&&x<272&&y>170&&y<187)continue;
 // Break up repetitions of the round and box-shaped models along the canal.
 const pick=Math.floor(spin*277);
 if([83,84,100,108,199].includes(code)&&pick%6)code=branches[pick%branches.length];
 tree(foliage,x,y,-.09,r*h,r*h,h,spin,models[code])
}
// Background footprints have the same road and water clearance checks as homes.
for(const [x,n,w,d,angle,z,shade]of mapData.skyline)skyline(shade?cement:joint,x,n,z*.5,w,d,z,angle);
seed=mapData.skylineSeed;
function lamp(x,y,angle){
 street(edge,x,y,4.1,.14,.14,8.2,0,cyl6);
 street(edge,x,y,8.21,4,.13,.14,angle);
 for(let s of [-1,1])street(light,x+s*1.8*Math.cos(angle*rad),y+s*1.8*Math.sin(angle*rad),8.13,.65,.35,.13,angle)
}
const oil=paint('Rubber',0x202223),saffron=paint('Safety yellow',0xf4bd1f),indigo=paint('Sports surface',0x335082),jade=paint('Pitch',0x39784b),copper=paint('Clay tile',0xb96a55),lantern=paint('Sconce',0xffdfb5),lobby=paint('Lobby glass',0x617e82,.22,.23),pond=paint('Fountain blue',0x168fbb,.23,.42),salmon=paint('Awning',0xd54d30);
const U=site('Civil works');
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
 U(cement,x,y,.235,l+.025,w,.32,a);
 U(w>2?lawn:leaves[0],x,y,.42,l,w-.32,.16,a);
 if(w>2){
  if(Math.abs(x)<680){
   U(leaves[(Math.abs(x)|0)%5],x,y,.79,l*1.32,1.31,.83,a,bush);
   for(let s of [-1,1])U((Math.round(x/2.7)%2)?oil:chalk,x-s*Math.sin(a*rad)*(w/2-.08),y+s*Math.cos(a*rad)*(w/2-.08),.26,l,.21,.35,a)
  }
 }else U(leaves[1],x,y,.76,l*1.27,.94,.83,a,bush)
}
for(let [x,y,a] of mapData.lamp)lamp(x,y,a+90);
const vehicles=[chalk,edge,ochre,cement,paint('Coach',0xbf4228)];
function car(x,y,a,bus=false,elevation=0){
 const b=site('Vehicles',x,y,a,elevation),c=vehicles[bus?4:rand()*4|0],l=bus?10:4.35,w=bus?2.48:1.86;
 b(c,0,0,.78,w,l,.86);b(glass,0,-.2,bus?1.98:1.35,w-.15,l-(bus?.5:1.69),bus?1.5:.57);b(c,0,-.2,bus?2.78:1.65,w-.15,l-(bus?.52:1.74),.17);
 for(let s of [-1,1])for(let k of [-1,1]){b(edge,s*(w/2-.11),k*l*.32,.48,.82,.82,.32,0,cyl6,90);b(light,s*w*.35,k*l*.501,.79,.37,.08,.18)}
 if(bus)for(let j=-4;j<5;j++)b(c,0,j,2,w,.08,1.6)
}

// Dhaka traffic. Each vehicle silhouette is assembled once and then instanced.
const taxiGreen=paint('CNG emerald',0x21734f,.42,.29), yellowCab=paint('Truck cab',0xd39e24),truckBlue=paint('Cargo blue',0x2264a0),cityRed=paint('City red',0xc93327),silk=paint('Silver',0xc1c7c6,.41,.32);
const carPaint=[chalk,silk,edge,truckBlue,cement,bronze,roofRed];
const roadRubber=paint('Sidewall',0x171b20),autoGlass=paint('Automotive blue',0x233540,.21,.26);
const autoModels={};
for(const [key,parts]of Object.entries(vehiclesData)){
 autoModels[key]=Object.entries(parts).map(([name,part])=>{
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(part.v,3));g.setIndex(part.i);g.computeVertexNormals();
  return [name,g]
 })
}
function realCar(b,k,col){
 const meshKey=['hatchback','kei-van','pickup-truck'][k],colors={dark:roadRubber,chrome:silk,windows:autoGlass,red:roofRed,beam:light,seat:edge,coach:col};
 const scale=[[.95,1.045,.96],[1.09,1.401,1.07],[.949,.994,.98]][k];
 for(const [key,g]of autoModels[meshKey])b(colors[key],0,0,.102,...scale,0,g)
}
function traffic(x,y,a,k,fixed=false){
 const b=site(fixed?'Bus stand':'Motor traffic',x,y,a),col=carPaint[rand()*7|0];
 const busColor=k===4?(fixed?(rand()>.5?salmon:cityRed):[taxiGreen,blueRoof,cityRed,teal,ochre][rand()*5|0]):null;
 if(!fixed&&typeof distantVehicle==='function')distantVehicle('Traffic distance',x,y,a,[1.83,1.91,1.99,2.22,2.46,1.37][k],[4.32,4.95,5.39,7.57,10.1,2.69][k],[1.52,1.96,2.17,2.53,3,1.68][k],k===5?taxiGreen:k===3?truckBlue:busColor||col);
 if(k===0||k===1||(k===2&&Math.sin(x*91)>.03)){realCar(b,k,col);return}
 const w=[1.83,1.91,1.99,2.22,2.46,1.37][k],L=[4.32,4.95,5.39,7.57,10.1,2.69][k],R0=k<=1?.315:k===5?.229:k===2?.366:.484;
 const tire=(e,n,z,d,wide)=>{
  b(roadRubber,e,n,z,d,d,wide,0,cyl6,90);
  b(silk,e+Math.sign(e)*wide*.525,n,z,d*.56,d*.56,.05,0,cyl6,90)
 };
 for(let sign of [-1,1]){
  tire(sign*(w*.5-.087),-L*.308,R0+.11,R0*2,.245);
  if(k!==5)tire(sign*(w*.5-.087),L*.311,R0+.11,R0*2,.245);
  if(k===3)tire(sign*(w*.5-.087),-L*.165,R0+.11,R0*2,.25)
 }
 if(k===5){
  tire(0,1.024,.34,.49,.169);b(taxiGreen,0,-.207,.642,1.35,2.19,.499);
  b(autoGlass,0,-.17,1.2,1.28,2.11,.716);
  b(taxiGreen,0,.926,.901,1.04,.47,.53,0,blob);
  b(roadRubber,0,-.21,1.66,1.439,2.33,.278);
  b(roadRubber,0,-1.29,1.264,1.329,.155,.825);
  b(tin,0,-1.385,1.26,.76,.046,.36);
  b(chalk,0,-1.387,.85,.39,.04,.18);
  for(let s of [-1,1]){b(roadRubber,.677*s,-.11,1.18,.07,.073,.81);b(taxiGreen,.69*s,.45,.78,.05,.85,.31);b(roofRed,s*.46,-1.389,.78,.14,.09,.15)}
  for(let sign of [-1,1]){
   b(taxiGreen,.664*sign,.61,1.29,.084,.069,.94);
   b(saffron,.678*sign,-.217,.82,.042,1.88,.074);
   b(chalk,.31*sign,1.14,.851,.17,.059,.127)
  }
  return
 }
 if(k<2){
  const tall=k===1;
  b(col,0,0,.752,w,L,.563);b(edge,0,-.02,.5,w+.053,L+.043,.126);
  b(autoGlass,0,-.255,tall?1.45:1.296,w*.912,L*(tall?.811:.572),tall?.82:.591);
  b(col,0,-.312,tall?1.952:1.626,w*.93,L*(tall?.793:.481),.167);
  b(autoGlass,0,tall?1.76:1.071,tall?1.453:1.288,w*.912,.231,tall?1:.931,0,unit,0,tall?21:42);
  if(!tall)b(autoGlass,0,-1.444,1.27,w*.9,.157,.781,0,unit,0,-37);
  for(let sign of [-1,1]){
   b(col,.451*w*sign,-.263,1.32,.105,.1,.788);
   b(col,.523*w*sign,.75,1.13,.258,.21,.123);
   b(roofRed,sign*w*.35,-L*.501,.817,.44,.08,.181)
  }
 }else if(k===4){
  const m=busColor;
  b(m,0,0,1.21,w,L,1.25);b(autoGlass,0,.02,2.211,w-.074,L-.14,.982);
  b(m,0,0,2.834,w,L,.331);b(silk,0,-.7,3.065,1.94,4.6,.208);
  for(let sign of [-1,1]){
   for(let j=-4;j<=4;j++)b(roadRubber,sign*w*.5,j,2.204,.062,.105,1.01);
   b(chalk,sign*w*.504,-.18,1.41,.061,L*.935,.18);
   b(saffron,sign*w*.505,-.18,1.242,.062,L*.935,.063);
   b(roadRubber,sign*w*.501,3.24,1.56,.104,1,2.14)
  }
 }else{
  b(roadRubber,0,0,.72,w-.16,L,.27);
  b(yellowCab,0,L*.5-.876,1.23,w,1.74,.922);
  b(autoGlass,0,L*.5-.884,1.965,w-.12,1.63,.721);
  b(yellowCab,0,L*.5-.876,2.411,w+.07,1.812,.17);
  b(truckBlue,0,-.93,.976,w,L-1.971,.29);
  if(k===3)b(rand()<.5?teal:tin,0,-.98,1.872,w-.24,L-2.23,1.636);
  for(let s of [-1,1]){
   b(truckBlue,s*(w/2-.06),-.934,1.426,.139,L-1.98,.826);
   for(let j=0;j<5;j++)b(silk,s*w/2,-L*.5+.3+j*(L-2.4)/4,1.44,.072,.082,.876)
  }
  b(truckBlue,0,-L*.5+.089,1.41,w,.15,.86);
  b(yellowCab,0,L*.5-.1,2.39,w+.18,.71,.21);
  for(let j=0;j<5;j++)b(grilleBody(),0,L*.5+.07,1.03+j*.071,.91,.09,.038);
  for(let s of [-1,1]){b(yellowCab,.46*s*w,L*.5-.37,1.77,.1,.17,1.06);b(oil,.55*s*w,L*.5-.24,1.99,.25,.14,.33);b(roofRed,.35*w*s,-L*.5,.89,.24,.07,.14)}
  function grilleBody(){return oil}
 }
 b(edge,0,L*.5+.018,.717,.81,.081,.263);
 for(let sign of [-1,1])b(light,sign*w*.351,L*.501,.85,w*.22,.088,.161)
}
for(const p of mapData.traffic)if(p[3]!==7)traffic(...p);




// Low rounded kerbs at actual median cuts. Through lanes retain their width.
for(let [x,n,a] of [[462.27,247.7,8.03],[486.34,251.03,7.69],[-637.04,96.56,7.52],[-612.95,99.76,7.52]]){
 const tip=site('Median nose',x,n,a);
 tip(cement,0,0,.232,3.45,3.45,.31,0,cyl);
 tip(lawn,0,0,.414,3.09,3.09,.145,0,cyl)
}
for(const [x,y,a,l,w,id] of mapData.decks){
 const b=site('Bridge '+id,x,y,a);
 b(asphalt,0,0,.012,l,w,.166);b(joint,0,0,-.29,l,w+.3,.49);
 for(const side of [-1,1]){
  b(edge,side*(l/2-.12),0,.098,.105,w,.01);
  b(cement,side*(l/2-.38),0,-1.27,.82,w,2.26)
 }
 if(w<8)for(let j=-l*.5+3;j<l*.5-1;j+=6)b(chalk,j,0,.108,2.65,.105,.016);
 for(let i=4;i<l;i+=13){
  b(cement,i-l*.5,0,-.69,1.2,w-.24,.42);
  for(let k of [-1,1])b(joint,i-l*.5,w*.32*k,-2.55,1.38,1.38,4.9,0,cyl)
 }
 for(let s of [-1,1]){
  if(w>10&&w<16&&s<0)continue;
  let offset=(w/2-.18)*s;
  if(w>10&&w<16)offset=w>12?6.28:6.11;
  b(cement,0,offset,.284,l,.55,.33);
  for(let z of [.63,1.26])b(edge,0,offset,z,l,.098,.088);
  for(let j=.2;j<l;j+=.58)b(j%4<2?cement:edge,j-l/2,offset,.88,.082,.089,.83)
 }
}
// Fleet study. No ownership markings. Chassis, lower cab and wheels use Tevy CC0 geometry.
{
 const orange=paint('Orange enamel',0xf9560d,.31,.16),ruby=paint('Coach red',0xb72631,.36,.21),silver=paint('Pearl grey',0xd4d3d0,.3,.35),pine=paint('Bus trim green',0x168052,.5,.11);
 const smoked=paint('Solar glass',0x0b161e,.11,.47),chassis=paint('Body trim',0x15191d,.32,.21);
 const shades={coach:orange,dark:chassis,windows:smoked,seat:indigo,chrome:tin,red:roofRed,beam:light};
 const geo={}; for(const [k,g] of Object.entries(shuttleData)){
  const mesh=new THREE.BufferGeometry();mesh.setAttribute('position',new THREE.Float32BufferAttribute(g.v,3));mesh.setIndex(g.i);mesh.computeVertexNormals();geo[k]=mesh
 }
 for(let [x,y,a,type] of [[37.02,-171.64,102.95,1],[51.64,-168.28,102.95,2]]){
  const b=site('Shuttle fleet',x,y,a),ac=type===0,dd=type===2,coat=dd?ruby:ac?silver:orange;
  for(const [k,g] of Object.entries(geo))b(k==='coach'?coat:shades[k],0,0,.12,1,1,1,0,g);
  if(dd){
   b(ruby,0,0,3.31,2.59,11.99,1.14);
   b(smoked,0,.025,3.82,2.61,11.98,1.13);
   b(ruby,0,.04,4.42,2.63,12.05,.2);
   b(ruby,0,.02,4.56,2.48,11.86,.15);
   b(chalk,0,6.04,2.96,1.69,.07,.32)
  }else{
   b(coat,0,-.35,3.08,2.36,10.94,.32);
   b(coat,0,-.29,3.28,1.83,4.32,.23);
   for(let j=0;j<16;j++)b(edge,0,-1.9+.2*j,3.416,1.42,.085,.041)
  }
  for(let s of [-1,1]){
   const side=1.29*s;
   b(coat,side,.02,1.22,.05,11.56,.38);
   if(ac){
    b(smoked,side,.01,2.172,.047,11.4,1.46);
    for(let j=-4;j<=4;j++)b(oil,s*1.32,j*1.239,2.19,.014,.022,1.41);
   }
   if(dd){
    for(let z of [.95,3.14]){
     b(pine,1.323*s,0,z,.036,11.91,.21);
     b(pine,1.323*s,0,z-.172,.036,11.91,.061);
    }
    for(let j=-5;j<=5;j++){
     b(chassis,1.321*s,j*1.065,3.8,.043,.102,1.07);
     b(tin,1.32*s,j*1.065,2,.025,.05,1.18)
    }
    b(edge,1.328*s,0,4.02,.02,11.8,.045)
   }else{
    // Arc widening from the skirt towards the driver's end.
    for(let j=0;j<48;j++){
     const u=j/47,v=Math.pow(u,2.1),n=-5.64+11.28*u;
     const z=1.372-.21*v+.1*Math.cos(u*3.14),h=.042+v*.495;
     b(ac?orange:silver,1.322*s,n,z,.033,.255,h);
     b(ac?orange:chalk,1.321*s,n,z-h*.5-.086,.032,.25,.04)
    }
    b(coat,1.321*s,-.13,2.91,.02,11.6,.086)
   }
   // passenger door at the front on the left, wheel rings, skirt latches and marker lights
   if(s===-1){
    b(chassis,1.342*s,2.02,1.56,.09,1.11,2.38);
    for(let t of [-1,1]){
     b(coat,1.39*s,2.02+.25*t,1.55,.046,.467,2.21);
     b(smoked,1.42*s,2.02+.25*t,2.02,.041,.355,1.15)
    }
   }
   for(let n of [3.3,-2.7]){
    b(oil,1.23*s,n,.603,.981,.981,.243,0,tall,90);
    b(dd?joint:edge,1.358*s,n,.603,.62,.62,.05,0,tall,90);
    b(tin,1.39*s,n,.603,.275,.275,.05,0,tall,90);
    for(let j=0;j<8;j++)b(oil,1.39*s,n+Math.cos(j*.785)*.217,.603+Math.sin(j*.785)*.217,.047,.047,.044,0,cyl,90)
   }
   for(let n of [-5.23,-1.78,.66,4.7])b(saffron,side*1.04,n,.795,.035,.166,.06);
   for(let n of [-4.37,-1.56,-.5,.56])b(chassis,side*1.04,n,.823,.021,.11,.057)
  }
 }
}
{
 const b=site('UIU drop off',19.45,-104.16,12.95);
 b(dust,5,-46.7,.039,61,10,.12);
 for(let x of [-21,17,23]){b(umber,x,-47,.48,1.48,1.48,.9);gardenTree(b,x,-47,4.01,x)}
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
// Second field, covered sports hall, two-tone cafe roof and the lane beyond
surface('Small field',mapData.small,lawn,.054);
{
 const b=site('Small field',54,-196,14);
 b(dust,0,0,.082,2.9,15,.04);
 for(let s of [-1,1]){
  b(chalk,s*28,0,2.45,.115,5.6,.14);
  for(let k of [-1,1])b(chalk,s*28,2.75*k,1.25,.115,.115,2.42);
  for(let j=-30;j<33;j+=6)b(edge,j,19*s,2.38,.12,.12,4.75);
  b(edge,0,19*s,4.68,66,.064,.084)
 }
 const h=site('Covered hall',7.467,-211.352,12.95);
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
{
 const b=site('Unimart HQ',-89,-181.5,11.5);
 b(umber,0,0,4.6,46,18,9.2);
 for(let x of [-22,-12,-2,8,18,22])b(cement,x,9.41,4.52,.43,.63,9.03);
 for(let x of [-17,-7,3,13]){
  b(lit,x,9.27,4.12,8.98,.15,5.19);
  b(oil,x,9.41,4.85,9.2,.16,.16);
  b(oil,x,9.41,2.23,9.2,.16,.16);
  for(let j of [-3,-1.5,0,1.5,3])b(edge,x+j,9.43,4.15,.083,.14,5.41)
 }
 b(edge,0,10.46,6.89,45.84,3.54,.23);
 b(cement,0,12.14,6.78,46,.26,.25);b(lobby,0,9.07,4.3,44,.2,6.7);
 for(let j=-21;j<23;j+=3)b(oil,j,9.3,4.5,.24,.31,8.8);
 for(let s of [-1,1])b(teal,0,s*4.75,9.86,48,9.8,.25,0,unit,0,s*8);
 b(umber,-15,20,3.6,15,15,7.2);archRoof(b,-15,20,7.3,16,17,2.3,teal,teal);
 sign(b,'UNIMART',8,9.52,7.7,11,.21,0,'#ffdf9d','#203937')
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
 b(lobby,22,-34.35,3.85,36,3,.12);
 for(let j=0;j<7;j++)b(rails,-28+j*2.97,-37,7.01,.16,12.9,.22);
 sign(b,'United Medical College Hospital',-19,-32.23,4.76,15.12,.15,180,'white','#ac3828');
 for(let i=-3;i<=3;i++){
  b(lit,-19+i*2.05,-32.06,2.01,1.99,.17,3.61);
  b(edge,-19+i*2.05+1,-32.25,2,.115,.18,3.59)
 }
 for(let j=0;j<3;j++){
  b(joint,-18,-45+j*1.5,.45+j*.4,13-j*1.8,1.6,.69);
  b(waterM,-18,-45+j*1.5,.81+j*.4,12.65-j*1.8,1.4,.043)
 }
 // Folded glass fountain. Four triangles meet at the raised centre of each panel.
 const facets=new THREE.BufferGeometry(),pos=[],index=[];
 for(let row=0;row<2;row++)for(let j=0;j<8;j++){
  const u=-4.8+1.2*j,z=row*1.44,base=pos.length/3;
  pos.push(u,z,0,u+1.2,z,0,u+1.2,z+1.44,0,u,z+1.44,0,u+.64,z+.68,-.56);
  for(let k=0;k<4;k++)index.push(base+(k+1)%4,base+k,base+4)
 }
 const face=paint('Blue folded glass',0x2288a8,.46,.11);face.flatShading=true;face.side=THREE.DoubleSide;
 facets.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));facets.setIndex(index);facets.computeVertexNormals();
 b(face,-18,-42.88,1.64,1,1,1,0,facets);
 b(edge,-18,-42.82,3.05,9.76,.086,2.99);
 for(let j=0;j<=8;j++)b(edge,-22.8+1.2*j,-42.93,3.06,.048,.092,2.91);
 for(let z of [1.66,3.09,4.52])b(edge,-18,-42.93,z,9.69,.091,.049);
 const jet=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(),new THREE.Vector3(.34,1.22,0),new THREE.Vector3(.77,0,0)),8,.018,3,false);
 for(let j=0;j<3;j++)for(let k of [-1,1]){
  const x=-18+k*(4.36-j*1.23),z=.86+j*.39;
  b(light,x,-45+j*1.5,z,.23,.23,.072,0,cyl);
  for(let a=0;a<360;a+=60)b(lit,x,-45+j*1.5,z,.61,.61,.76,a,jet)
 }
 for(let j=0;j<14;j++)b(lantern,-33+j*5,-31.7,3.32,1.28,.16,.21);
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
// The small paved circle opens onto the Courtside access road.
const practiceRoad=paint('Practice asphalt',0x37393c);
surface('Practice loop',mapData.loop,practiceRoad,.087);
surface('Loop edge',mapData.loopTrim,cement,.096);
// Karting loop and eastern Courtside
surface('Circuit grounds',mapData.recreation,lawn,.069);surface('Kart circuit',mapData.circuit,asphalt,.125);
const tyre=new THREE.TorusGeometry(.385,.117,4,10);tyre.rotateX(Math.PI/2);
const trackside=site('Kart barriers'),edging=site('Track edging');
for(let i=0;i<mapData.tire.length;i++){
 const [x,y,a,l]=mapData.tire[i];
 if(typeof distantVehicle==='function')edging(i%4<2?saffron:oil,x,y,.34,l,.8,.42,a);
 for(let k=0;k<2;k++)trackside(i%4<2?saffron:oil,x,y,.248+k*.213,l,1,.87,a,tyre)
}
for(const i of [4,13,22,37,56,80,84,101,112]){
 const [x,y,a]=mapData.track[i],b=site('Karts',x,y,a);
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
 for(let j=0;j<6;j++)pit(edge,0,0,.24+j*.45,12,6-j,.41)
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
 const brick=paint('Burnt clay',0x995336),roof=paint('Tile roofs',0x884334,.85),iron=paint('Pavilion frame',0x2a302e,.51,.19);
 const white=paint('Container trim',0xd6d4c9),honey=paint('Shop lighting',0xe9aa60),cladding=paint('Roof sheet',0x6c8279);
 const deck=new THREE.CylinderGeometry(.5,.5,1,8).rotateY(Math.PI/8);
 const cap=new THREE.CylinderGeometry(.07,.5,1,8,1,true).rotateY(Math.PI/8);roof.side=THREE.DoubleSide;
 const fascia=tex(1024,256,(ctx,w,h)=>{
  ctx.fillStyle='#282520';ctx.fillRect(0,0,w,h);ctx.fillStyle='#fff6db';ctx.textAlign='center';
  ctx.font='italic bold 148px "Segoe Script",Georgia,serif';ctx.fillText("Chefâ€™s Table",512,151,930);
  ctx.font='bold 46px Georgia,serif';ctx.fillText('C O U R T S I D E',512,222)
 },false);
 const letters=SM({map:fascia,emissiveMap:fascia,emissive:0xffe5ae,emissiveIntensity:0});letters.name='Sign Courtside';
 const fieldSoil=paint('Court pavers',0x9e9482),oak=paint('Dining oak',0x805236);
 for(const [x,y,rotation] of [[516.5,172,8],[519,123,188]]){
  const b=site('Courtside pavilions',x,y,rotation);
  b(fieldSoil,0,0,.066,45.5,45.5,.145,0,deck);
  b(brick,0,0,1.45,30.5,30.5,2.9,0,deck);
  b(umber,0,0,2.936,30.9,30.9,.081,0,deck);
  b(roof,0,0,10.01,35.5,35.5,5.8,0,cap);
  b(fieldSoil,0,21.2,.078,20.1,11.3,.123);
  b(iron,0,0,12.93,5.12,5.12,.38,0,deck);
  b(cladding,0,0,13.26,5.29,5.29,.34,0,deck);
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
   const width=11.8-j*.19;
   b(brick,0,21.47-j*.48,.138+j*.088,width,.5,.31+j*.176);
   b(ochre,0,21.68-j*.48,.302+j*.176,width,.095,.035)
  }
  b(iron,0,17.92,2.56,.096,9.08,.087,0,unit,0,20.1);
  for(let i=0;i<5;i++)b(iron,0,21.66-i*1.9,.694+i*.69,.068,.07,.96);
  b(letters,0,16.66,6.89,8.18,.16,1.85);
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
    wing(iron,0,0,3.13,6.09,12.14,6.15);
    wing(cladding,0,0,6.34,7.42,13.65,.23);
    for(let i of [-1,1]){
     for(let level=0;level<2;level++){
      const z=1.66+level*3.04;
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
  gardenTree(g,x,y,4.85+(j%6)*.71,j*18)
 }
 for(let [x,y]of [[490,151],[493,169],[491,135],[498,104],[542,169],[541,121],[534,201],[527,205],[483,88],[472,84],[430,82],[427,109],[418,138],[437,132],[446,136],[461,103],[465,136],[478,113]])gardenTree(g,x,y,6.54+Math.sin(x)*2.1,x*12);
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
 for(let k of [-1,1]){

  if(k===1)for(let n=-40;n<37;n+=3.6)b(grille,52*k,n,1.27,.08,.08,2.6);
  if(k===1)for(let j=0;j<4;j++)b(grille,52*k,-1.5,1.1+j*.36,.053,77,.055)
 }
 for(let x of [-26,-21,-16,14,19,24]){b(wood,x,-73.6,.65,3.3,.48,.17);b(edge,x,-73.9,1.15,3.23,.09,.95)}
// Bus aprons and white docking stripes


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
   const size=rr(.6,2.8);belt(leaves[rand()*6|0],x+rr(-1.27,1.24),y+rr(-1.3,1.43),size*.29,size,size*.82,size*.73,k*38,bush)
  }
 }

}


// Hospital forecourt reconstructed from the 7 s and 25 s views.
{
 const b=hospital('Arrival court');
 for(let i=0;i<14;i++){
  const angle=2*Math.PI*i/14;
  b(i%2?tin:ochre,1+2.35*Math.cos(angle),-40.3+2.35*Math.sin(angle),.205,.36,.79,.035,angle/rad)
 }
 // The drop-off lane is clear between the canopy columns and the gardens.
 for(let i of [0,1,3,4,5,7,8]){
  const [x,n]=hospitalPoint(5.35+i*3.15,-61.6);
  car(x,n,10,false,.13)
 }

 const wet=paint('Slate blue',0x284f60,.17,.3);

 b(lawn,18.2,-50.31,.235,32.9,15.91,.19);
 for(let i=0;i<3;i++){
  b(ivory,-18,-47.6-i*1.29,.53-i*.09,14.9+i*.5,1.5,.51);
  b(wet,-18,-47.6-i*1.29,.82-i*.09,14.07+i*.41,1.21,.058)
 }
 for(let k=0;k<4;k++){
  b(patina,5.6+k*8.15,-45.83,.481,6,2.45,.23);
  b(lobby,5.6+k*8.15,-45.83,.625,5.8,2.26,.072);
  b(tin,5.6+k*8.15,-45.83,.672,.086,2.26,.081)
 }
 for(let j=0;j<7;j++)b(lantern,4.58+j*4.6,-42.69,.8,.21,.21,1.53);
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
// Street photo and drone pass show a shallow retaining wall and a recessed garage.
// The two deck levels and ramp grades are estimates, measured from the road datum.
{
 const h=hospitalDeck,low=garageLevel,b=hospital('Medical parking',0);
 const concrete=paint('Limestone kerb',0xbdb5a3),drive=paint('Driveway',0x666765),shadow=paint('Parking recess',0x333c3f);
 const deck=(x1,x2,n1,n2,z,thickness,m=concrete)=>b(m,(x1+x2)/2,(n1+n2)/2,z-thickness/2,x2-x1,n2-n1,thickness);
 const lane=h+.158;
 for(let z of [low-3.3,low,h]){
  deck(-39.25,40.5,-58,28,z,.24);

  deck(-44,-39.25,-26,28,z,.25);
  deck(40.5,43.9,-26,28,z,.25);
  if(z===h)break;
  for(let x=-36;x<40;x+=8){
   for(let n of [-53,-40,-24,0,24])b(concrete,x,n,z+1.56,.52,.59,3.12);
   b(light,x,-30.35,z+2.98,2.45,.24,.09);
   for(const n of [-47,-20]){
    const [e,north]=hospitalPoint(x,n);
    car(e,north,10,false,z)
   }
  }
  b(shadow,0,27.92,z+1.55,80,.24,3.3);
  for(let x of [-39,40.2])b(shadow,x,1,z+1.53,.22,54,3.15)
 }
 // The lower road is an open cut along the left, crossing beneath the hospital.
 deck(-45.75,-39.25,-39,-26,low,.25,drive);
 deck(40.5,47.7,-39,-26,low,.25,drive);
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
 for(let x of [-45.61,-39.35])b(limestone,x,-39.01,low+1.59,.3,.47,3.24);
 sign(b,'P    ↓    B1',-42.5,-39.26,h-.22,5.26,.11,180,'white','#234653');
 sign(b,'EXIT    →',-42.04,-26.15,low+1.69,4.82,.12,180,'white','#276055');
 for(let x=-41;x<40;x+=8)for(let s of [-1,1])b(chalk,x,-30.5+s*.41,low+.023,1.22,.17,.023,-s*38);
 // A continuous strip follows each bend. Stations are east, north and surface height.
 function laneStrip(stations,w,m=drive,thick=.18){
  for(let i=1;i<stations.length;i++){
   const [x,y,z]=stations[i-1],[X,Y,Z]=stations[i],length=Y-y;
   const g=unit.clone(),p=g.attributes.position;
   for(let j=0;j<p.count;j++){
    const t=p.getZ(j)+.5;
    p.setXYZ(j,p.getX(j)*w-(X-x)*t,(p.getY(j)-.5)*thick+(Z-z)*t,p.getZ(j)*length)
   }
   g.computeVertexNormals();b(m,x,(y+Y)/2,z,1,1,1,0,g)
  }
 }
 laneStrip([[-42.5,-76,.112],[-42.5,-68,.112],[-42.5,-39,low]],6.5);
 laneStrip([[33.6,-79,.107],[44.1,-61,.12],[44.1,-57,.12],[44.1,-39,low]],7.2);
 // Upper approach, central driveway and east slip lane rejoin the existing road.
 laneStrip([[-32.3,-76.6,.108],[-32.3,-68,.11],[-32.3,-58,lane],[-32.3,-41.7,lane]],6.6);
 laneStrip([[-7.8,-76.8,.11],[-2.1,-58,lane],[-2.1,-53,lane],[-2.25,-51.4,lane],[-2.88,-49.46,lane],[-4.12,-47.48,lane],[-6.17,-45.57,lane],[-7.17,-44.19,lane],[-7.48,-43.11,lane],[-7.5,-41.7,lane]],7);
 laneStrip([[33.53,-78.8,.112],[38,-66,.13],[38,-58,lane],[38,-41.7,lane]],5.99);
 deck(-35.6,41,-41.7,-36,lane,.152,drive);
 deck(-39.2,40.5,-36,-30,h+.097,.11,precast);
 deck(-39,-35.6,-57.74,-40.4,h+.16,.18,lawn);
 deck(-28.91,-5.7,-57.72,-51.32,h+.134,.145,precast);
 deck(1.73,35,-64.6,-58,.2,.18,drive);
 deck(1.73,35,-69.8,-64.6,.13,.18,drive);
 deck(-39.2,-29,-76.46,-68,.094,.1,drive);
 deck(-46,-35.53,-76.3,-68,.096,.13,drive);
 deck(-28.7,-6,-71.8,-58,.11,.17,precast);
 deck(-28.7,-6,-75.1,-71.8,.108,.18,drive);
 for(let x of [-27,-22,-17,-12]){
  b(ivory,x,-64,.18,.16,10,.15)
 }
 // Low concrete returns frame the two basement mouths and follow the east ramp.
 for(let x of [-45.61,-39.39,40.7,47.5]){
  b(precast,x,-32.53,h+.17,.29,12.87,.42);
  b(lantern,x,-39.14,h-.23,.15,.085,.17)
 }
 for(let x of [35.12,40.91]){
  laneStrip([[x,-66,.48],[x,-58,lane+.38],[x,-42,lane+.38]],.24,ivory,.51)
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

// East and north in local metres. Compound origins follow the map pins.
// Facade proportions and setbacks are estimates from exterior photographs.
const landmarkLights=new Map();
{
const saved=seed;seed=94173;
const ivoryStone=paint('Pale stone',0xe9e3d7),recess=paint('Shadow reveal',0x7b756c);
const metal=paint('Window frame',0x303930,.5,.18),fin=paint('Champagne fins',0xac8864,.61,.21);
const clear=veneer('Office wall',0x9bbac5,256,256,true),softGlass=veneer('Glazing',0xb8cfcd,256,256,true);
// An interior layer behind the glass, blended by the existing day/night clock.
function officeWindows(mat,intensity){
 mat.emissive.set(0xffebb7);
 mat.emissiveMap=tex(512,128,(g,w,h)=>{
  g.fillStyle='#15202c';g.fillRect(0,0,w,h);
  for(let i=0;i<16;i++){
   const x=32*i;
   if((i*7)%5!==1){
    const glow=g.createLinearGradient(0,0,0,h);
    glow.addColorStop(0,'#656264');glow.addColorStop(.23,i%5===2?'#d4effb':'#ffdeb1');glow.addColorStop(.99,'#454648');
    g.fillStyle=glow;g.fillRect(x+1,4,30,119);
    g.fillStyle='#fcf6de';g.fillRect(x+4,19,23,4);
    g.fillStyle='#3e3a38';g.fillRect(x,90,32,7);
    g.fillRect(x+2,69+i%3*4,17,21)
   }
  }
 });
 mat.emissiveIntensity=0;landmarkLights.set(mat,intensity)
}
officeWindows(clear,.44);officeWindows(softGlass,.68);
const hedgeLeaf=paint('Hedge',0x3d6731),darkLeaf=paint('Dark foliage',0x284f30);
const slates=paint('Zinc sheet',0x627174),grit=paint('Brick dust',0xbe9c73);
const pathStone=paint('Garden stone',0xbeb7a4);
function place(name,x,n,a=0,z=0){
 const b=site(name,x,n,a,z),c=Math.cos(a*rad),s=Math.sin(a*rad);
 b.at=(u,v)=>[x+c*u-s*v,n+s*u+c*v];
 b.solid=(u,v,w,d,h,turn=0)=>districtSolids.push([...b.at(u,v),w,d,h,a+turn]);
 b.side=(u,v,turn)=>place(name,...b.at(u,v),a+turn,z);
 b.tree=(u,v,h,spin=0)=>{if(!dryLot(...b.at(u,v),.24))return;gardenTree(b,u,v,h,spin);plantedTrunks.push([...b.at(u,v),h])};
 return b
}
function board(name,w,h,draw,cut=false){
 const tx=tex(w,h,draw,false);tx.generateMipmaps=true;tx.minFilter=THREE.LinearMipMapLinearFilter;
 const m=SM({map:tx,roughness:.67,alphaTest:cut?.39:0,emissiveMap:tx,emissive:0xffffff,emissiveIntensity:0});
 m.name='Sign '+name;return m
}
function lowWall(b,x,y,w,a=0,h=1.5){
 const p=b.side(x,y,a);
 p(cement,0,0,h*.5,w,.24,h);p(limestone,0,0,h,w+.15,.36,.12);
 p.solid(0,0,w,.26,h);
 for(let i=0,N=Math.ceil(w/4);i<=N;i++)p(ivoryStone,w*(i/N-.5),0,h*.55,.36,.36,h*1.1)
}
// Repeat carved window reveals as one mipmapped tile. The recesses, piers,
// balusters, cornice, pediments and cupolas are separate meshes in silhouette.
{
 const b=place('A.K. Palace',557,355,8);
 const arch=tex(256,512,(g,w,h)=>{
  g.fillStyle='#c8c2b8';g.fillRect(0,0,w,h);
  for(let i=0;i<21;i++){g.fillStyle='#aaa299';g.fillRect(0,24*i,w,2)}
  function opening(r,tone){
   g.fillStyle=tone;g.beginPath();g.arc(128,170,r,Math.PI,2*Math.PI);g.lineTo(128+r,455+r*.16);g.lineTo(128-r,455+r*.16);g.closePath();g.fill()
  }
  for(const [r,color] of [[115,'#827e73'],[111,'#f7f4ec'],[103,'#aba398'],[95,'#ebe5d8'],[84,'#554f49'],[76,'#313032']])opening(r,color);
  g.strokeStyle='#ede6da';g.lineWidth=6;
  for(let j=0;j<=8;j++){
   g.beginPath();g.moveTo(128,170);g.lineTo(128+77*Math.cos(Math.PI*j/8),170-77*Math.sin(Math.PI*j/8));g.stroke()
  }
  for(let j=0;j<=4;j++)g.fillStyle='#dfd8cb',g.fillRect(48+j*38,167,6,290);
  for(let j=0;j<=10;j++)g.fillRect(49,171+j*28,158,j?4:11);
  g.fillRect(4,466,248,12);g.fillRect(5,168,246,8);
  for(const x of [22,227])for(let i=0;i<3;i++)g.fillRect(x+i*4,185,2,263)
 });
 const sash=SM({map:arch,roughness:.57});sash.name='Palace arches';
 sash.emissiveMap=tex(128,256,g=>{
  g.fillStyle='#191208';g.fillRect(0,0,128,256);
  g.fillStyle='#facd81';g.beginPath();g.arc(64,85,37,Math.PI,2*Math.PI);g.lineTo(101,226);g.lineTo(27,226);g.fill();
  g.fillStyle='#4a3424';
  for(let j=0;j<4;j++)g.fillRect(26+j*24,83,3,146);
  for(let j=0;j<11;j++)g.fillRect(26,83+j*14,76,2)
 });sash.emissive.set(0xffd494);landmarkLights.set(sash,.67);
 const dome=new THREE.SphereGeometry(.5,28,12,0,Math.PI*2,0,Math.PI/2);
 const splay=new THREE.CylinderGeometry(.41,.5,1,20);
 function cupola(x,y,z,r,major){
  const n=major?16:8;
  b(limestone,x,y,z+.08,r*2.17,r*2.17,.31,0,cyl);
  b(recess,x,y,z+.33*r,1.48*r,1.48*r,.72*r,0,cyl);
  for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n,u=x+.92*r*Math.cos(a),v=y+.92*r*Math.sin(a);
   b(ivoryStone,u,v,z+.38*r,r*.103,r*.103,r*.76,0,cyl6)
  }
  for(const [height,diameter,depth,mat] of [[.73,2.13,.08,ivoryStone],[.81,1.95,.1,joint],[.99,1.75,.31,limestone],[1.17,1.83,.07,ivoryStone]])
   b(mat,x,y,z+r*height,diameter*r,diameter*r,depth*r,0,major?tall:cyl);
  for(let i=0;i<n;i++){
   let a=i*360/n;
   b(bronze,x+.875*r*Math.cos(a*rad),y+.875*r*Math.sin(a*rad),z+.996*r,.05,r*.16,r*.235,a)
  }
  b(ivoryStone,x,y,z+1.2*r,1.76*r,1.65*r,1.76*r,0,dome);
  for(let i=0;i<(major?12:5);i++){
   const a=i*180/(major?12:5);
   b(limestone,x,y,z+1.204*r,1.785*r,.043,1.79*r,a,dome)
  }
  b(recess,x,y,z+r*2.13,.37*r,.37*r,.35*r,0,cyl);
  for(let i=0;i<8;i++)b(chalk,x+r*.19*Math.cos(i*Math.PI/4),y+r*.19*Math.sin(i*Math.PI/4),z+2.13*r,.039*r,.039*r,.38*r,0,cyl6);
  b(ivoryStone,x,y,z+2.33*r,.53*r,.53*r,.18*r,0,splay);
  b(joint,x,y,z+2.51*r,.15*r,.15*r,.32*r,0,cone)
 }
 function pediment(p,x,y,z,w,h){
  const a=Math.atan2(h,w*.5)/rad,l=Math.hypot(h,w/2);
  for(let i=0;i<24;i++){
   const u=(i+.5)/24-.5,t=h*(1-2*Math.abs(u));
   p(limestone,x+u*w,y,z+t/2,w/24+.01,.36,t)
  }
  for(const k of [-1,1]){
   p(ivoryStone,x+k*w/4,y-.13,z+h*.5,l+.13,.59,.2,0,unit,k*a);
   p(recess,x+k*w/4,y-.14,z+h*.5-.2,l,.41,.094,0,unit,k*a)
  }
  p(ivoryStone,x,y,z,w+.22,.68,.25)
 }
 function facade(p,w,count,front=true){
  const dx=w/count;
  for(let f=0;f<4;f++){
   const z=f*4.37+.46;
   p(joint,0,-.16,z,w,.46,.25);p(ivoryStone,0,-.23,z+.2,w+.15,.57,.16);
   for(let i=0;i<count;i++){
    const x=dx*(i+.5)-w/2;
    p(sash,x,-.044,z+2.15,dx*.91,.122,3.63);
    p(ivoryStone,x,-.25,z+.46,dx*.84,.43,.15);
    if(front&&f){
     for(let s of [-1,1])p(ivoryStone,x+s*dx*.191,-.26,z+3.91,dx*.427,.31,.117,0,unit,s*22);
    }
   }
   for(let i=0;i<=count;i++){
    const x=dx*i-w/2;
    p(ivoryStone,x,-.22,z+2.22,.28,.32,3.94,0,front?cyl6:unit);
    p(limestone,x,-.21,z+4.01,.51,.53,.27);
    p(ivoryStone,x,-.2,z+3.81,.42,.44,.13)
   }
  }
  p(ivoryStone,0,-.19,17.99,w+.38,.8,.45);p(recess,0,.02,18.36,w,.29,.21);
  for(let i=0;i<count*6;i++)p(limestone,i*w/(count*6)-w/2,0,18.96,.16,.17,1.03,0,cyl6);
  p(ivoryStone,0,0,19.48,w+.16,.41,.16)
 }
 b(pathStone,0,-14,.025,43,34,.16);b(lawn,0,-23,.136,29,11,.075);
 b(pathStone,0,-24,.185,5.9,14,.065);
 b(limestone,0,0,9,41,18,18);b.solid(0,0,41,18,18);
 b(recess,0,0,18,40,17,.2);facade(b.side(0,-9,0),22,7);facade(b.side(0,9,180),41,15,false);
 for(const s of [-1,1]){
  b(ivoryStone,15.75*s,-10,9,9.5,5.5,18);b.solid(15.75*s,-10.875,9.5,3.75,18);
  facade(b.side(15.75*s,-12.75,0),9.5,4);facade(b.side(20.5*s,-1.875,90*s),21.75,8,false);
  facade(b.side(11*s,-10.875,-s*90),3.75,1,false);
  cupola(s*18.7,-10.9,18.2,1.95,false);cupola(s*18.7,7,18,1.73,false);
  for(let j=0;j<5;j++)b.tree(s*(17.5+j%2*1.86),-18-j*2.5,3.7+.73*j,j*71);
  lowWall(b,s*13,-31,18,0,1.29);lowWall(b,s*22,-10,42,90,1.37);
  for(const x of [4.1,21.6]){
   b(ivoryStone,s*x,-31,2.28,1.1,1.2,4.56);b(limestone,s*x,-31,4.63,1.45,1.5,.43);b(ivoryStone,s*x,-31,5.09,.68,.68,.85,0,round)
  }
 }
 lowWall(b,0,11,44);cupola(0,.8,18.13,4.94,true);pediment(b,0,-9.6,17.96,13.3,1.75);
 for(let i=0;i<5;i++){
  const x=(i-2)*3.29;
  b(ivoryStone,x,-16,5.36,.81,.81,8.85,0,cyl);b.solid(x,-16,.9,.9,10);
  for(const [z,w,d] of [[.7,1.47,1.24],[1.36,1.35,.26],[1.57,1.13,.18],[9.09,1,.19],[9.42,1.31,.51],[9.73,1.49,.19]])b(limestone,x,-16,z,w,w,d,0,splay);
  for(let k=0;k<10;k++)b(chalk,x+.41*Math.cos(k*.628),-16+.41*Math.sin(k*.628),5.28,.065,.065,7.35)
 }
 b(limestone,0,-12.95,10.1,15.75,8.07,.85);b(recess,0,-13,10.41,16.03,8.4,.2);
 pediment(b,0,-17,10.64,16.36,3.32);
 b(joint,0,-17.31,11.89,1.56,1.56,.25,0,cyl,0,90);b(ivoryStone,0,-17.48,11.89,1.3,1.3,.16,0,cyl,0,90);
 for(let j=-3;j<=3;j++){
  const x=j*1.11;b(brass,x,-17.43,11.4,.2,.087,.26,45);
  for(let k=0;k<5;k++)b(ivoryStone,x+(k-2)*.168,-17.4,11+.13*Math.sin(k*.85),.154,.116,.144,0,round)
 }
 for(let side of [-1,1])for(let i=0;i<6;i++){
  b(lantern,side*8,-18.46-i*2.27,.98,.17,.17,.43,0,cyl);
  b(metal,side*8,-18.46-i*2.27,.43,.085,.085,.89)
 }
 b(wood,0,-9.33,2.2,5.22,.23,4.45);for(let i=0;i<6;i++)b(limestone,0,-18.46+i*.38,.23+i*.083,15.6-i*.26,.41,.2+i*.166);
 sign(b,'A.K. PALACE',-9.33,-31.19,1.02,7.86,.09,0,'#ead9ae','#39352e')
}
// West-facing reception, four separate office wings, an open court,
// raised links, glass corners, projecting eaves and vertical sun screens.
{
 const b=place('United House',848,354,-102);
 function wing(p,w,d,floors,screen,top=false){
  const high=floors*4.12;
  p.solid(0,0,w-3,d-3,high);
  p(clear,0,0,2.02,w-3,d-3,4.04);
  for(let f=1;f<floors;f++){
   const z=f*4.12;
   p(f%2?clear:softGlass,0,0,z+2.05,w,d,4.06);
   for(const s of [-1,1]){
    p(metal,0,s*(d/2+.06),z+1.11,w,.13,.13);
    p(metal,s*(w/2+.06),0,z+1.11,.13,d,.13);
    for(let j=0;j<8;j++)p(metal,(j/7-.5)*w,s*(d/2+.08),z+2.08,.097,.15,4.08);
    for(let j=0;j<7;j++)p(metal,s*(w/2+.08),(j/6-.5)*d,z+2.08,.15,.102,4.08)
   }
  }
  for(let i=0;i<4;i++)for(let k of [-1,1]){
   const x=(i/3-.5)*(w-1.1);
   p(pathStone,x,k*(d/2-.69),2.07,.56,.56,4.23);p.solid(x,k*(d/2-.69),.56,.56,4.12)
  }
  for(let f=1;f<=floors;f++)p(pathStone,0,0,f*4.12,w+1.8,d+1.8,.32);
  if(screen)for(let s of [-1,1]){
   const side=p.side(0,s*(d/2+.99),s<0?0:180);
   const h=high-4.12;
   for(let i=0;i<=31;i++){
    if(s>0&&i>9&&i<19)continue;
    const x=w*(i/31-.5);
    side(i%4===1?wood:fin,x,0,h/2+4.12,.17,.42,h,-14);
    if(i%7===0)side(ivoryStone,x,-.14,h/2+4.12,.093,.48,h)
   }
   for(let j=1;j<floors;j++)side(limestone,0,0,4.12*j+.06,w+.63,.52,.18);
   for(let j=0;j<=18;j++)p(fin,s*(w/2+.82),d*(j/18-.5),h/2+4.12,.37,.14,h,16)
  }
  if(top){
   p(softGlass,0,.9,high+1.88,w-2.3,d-3.6,3.7);
   p(limestone,0,.6,high+3.86,w+4,d+3.4,.34);
   border(p,0,-d/2+.2,high+.48,w-1.3,1,.76)
  }
  const z=high+(top?4.08:.19);
  for(let i=-2;i<=2;i++){
   p(C.solar,0,i*2.31,z+.15,w*.65,2.14,.13,0,unit,0,5);
   for(let j=-3;j<=3;j++)p(joint,j*w*.09,i*2.31,z+.236,.034,2.12,.03,0,unit,0,5)
  }
 }
 function bridge(p,l){
  p(clear,0,0,10.37,4.36,l,4.06);
  for(let s of [-1,1]){
   p(pathStone,0,0,10.37+s*2.06,4.82,l,.29);
   for(let i=0;i<8;i++){
    const n=l*((i+.5)/8-.5);
    p(edge,s*2.24,n,10.37,.11,.14,4.06);
    p(edge,s*2.29,n,10.37,.13,.16,Math.hypot(4,l/8),0,unit,0,(i%2?1:-1)*Math.atan(l/32)/rad)
   }
  }
 }
 wing(b.side(-16.5,0,0),19.6,25,4,true,true);wing(b.side(16.5,0,0),19.6,25,4,true);
 b(softGlass,0,-2,8.17,13.4,13.3,16.34);b.solid(0,-2,13.4,13.3,16.34);
 for(let j=-4;j<=4;j++)b(metal,j*1.58,-8.72,8.15,.115,.24,16.3);
 for(let j=1;j<5;j++)b(metal,0,-8.74,j*3.29,13.53,.24,.112);
 b(clear,0,0,18.41,20,17,4);b(limestone,0,.8,20.55,23,24,.32);
 b(edge,0,-12,13.48,14,8,.36);b(pathStone,0,-12,13.78,14.3,8.3,.26);
 b(pathStone,0,-12,5.1,14.6,12,.34);b(metal,0,-12,4.86,14.75,12.3,.18);
 for(let i=0;i<6;i++)b(pathStone,0,-13.5+i*.83,.13+i*.082,13.3,.89,.26+i*.164);
 for(let j of [-1,1]){
  const p=b.side(j===1?3.6:-20,44,j===1?0:18);wing(p,19,25,4,j>0);
  bridge(b.side(j===1?9:-17,22,j===1?24:0),23.6);
  for(let n=0;n<8;n++)b(pathStone,j*6.4,9+n*3,.125,3.3,2.77,.18)
 }
 bridge(b.side(-7.5,42,90),10);
 b(lawn,0,25,.028,24,30,.19);
 b(lit,0,19,.143,7.5,17,.08);
 for(let j=0;j<6;j++)b(ivoryStone,(j-2.5)*1.47,20,.266,1.34,2.7,.17);
 b(pathStone,0,-18,.018,28,9,.22);
 for(let s of [-1,1]){
  b(pathStone,s*11,-16,.35,7.2,6,.61);
  border(b,s*11,-16,.91,7.08,4.9,1.25);
  b(ivoryStone,s*2.14,-8.94,1.97,.19,.17,3.94);
  b(metal,s*.22,-9.14,1.63,.063,.21,1.04);
  b(lantern,s*3.86,-15.61,4.71,3.11,.33,.071);
  for(let j=0;j<4;j++)b(pathStone,s*10,-29-j*1.97,.052,4.16,1.62,.18);
 }
 b(edge,0,-8.97,3.97,8.1,.25,.22);
 for(let j=0;j<5;j++)border(b,3.6*j-6.9,-35,.34,3.62,.91,.81);
 for(let j=0;j<8;j++){
  b.tree(j%2?-9:9,10+j*2.54,3.85+j%3,j*23);
  for(let k of [-1,1])b(hedgeLeaf,k*(9+j%3),15+j*1.79,.83,2.5,2.48,1.53,0,bush)
 }
 // The lobby and garden use a separate low, pale porch, trimmed with lights.
 for(let i=0;i<16;i++){
  const x=-6.36+.848*i;
  b(fin,x,-8.98,4.47,.24,.15,.76);
  b(lantern,x,-12.67,4.87,.16,.16,.09)
 }
 for(let j=-3;j<=3;j++)b(metal,j*1.84,-8.95,2.04,.076,.16,4.08);
 b(pathStone,0,-27,.023,6.57,11.1,.15);
 for(let k of [-1,1]){
  for(let i=0;i<5;i++){
   b(pathStone,k*17,-16.7-i*1.92,.056,6.4,1.77,.16);
   b(hedgeLeaf,k*(20+i*.36),-17-i*2,.53,2.77,2.77,1.56,13*i,bush)
  }
  for(let i=0;i<8;i++){
   b(flowerPetal(i),k*(20.13+rr(-.55,.56)),-16.63-i*.66,1.25,.37,.29,.44,i*27,crown)
  }
 }
 function flowerPetal(i){return i%3===0?salmon:chalk}
 const entry=place('United gardens',783,367,7);
 for(let s of [-1,1]){
  border(entry,0,s*5.8,.64,62,1.27,1.1);
  for(let i=-3;i<=3;i++){
   if(i<1||s===1)entry.tree(i*9,s*(14+(i*i)%4),4.84+(i*i)%5,i*53);
   entry(metal,i*9,s*4,.56,.17,.17,1.1);entry(lantern,i*9,s*4,1.15,.18,.18,.31)
  }
 }
 entry(pathStone,-30,-9,1.32,2.11,11,2.64);entry.solid(-30,-9,2.11,11,2.64);
 sign(entry,'UNITED GROUP',-31.18,-9,1.52,9.93,.14,90,'#f7f5e4','#323739');
 const south=place('United gardens',807,311,5.5);
 south(pathStone,0,0,1.24,23,.56,2.48);south.solid(0,0,23,.56,2.48);
 sign(south,'UNITED HOUSE',0,-.36,1.47,15,.11,0,'#f8f5ea','#43484a');
 border(south,0,-.91,.35,24,.71,.62);
 for(let j=0;j<6;j++)south.tree(-47+j*9,11+j%3*4,6.4+j%4,j*71);
 // White boundary piers, garden shrubs and a staggered line of trees
 // meet the avenue without masking the western drop-off.
 for(let j=0;j<16;j++){
  const x=743+j*6.52,y=305+(x-745)*.096;
  if(j>2&&j<8||j>13)south.tree(x-807,7+j%3*1.42,6+j%4,j*17);
  if(j>2&&j<15){
   const q=place('United gardens',x,y+2.8,5.5);
   q(pathStone,0,0,.48,6.56,.31,.96);
   q(cement,-3.2,0,.96,.38,.49,1.92);
   q(metal,0,0,1.7,6.52,.11,.08);
   for(let v=-4;v<=4;v++)q(metal,v*.691,0,1.34,.056,.073,.85);
   q.solid(0,0,6.56,.34,1.76)
  }
 }
 // Set-back residential blocks along the garden drive.
 for(const [i,[x,y,w,d,a]] of [[865,413,23,35,8],[855,462,22,32,6],[815,502,17,28,13],[798,542,16,24,19],[709,483,23,54,8]].entries()){
  const p=place('Executive gardens',x,y,a);
  wing(p,w,d,i===4?2:3,false,i===0);
  for(let j=0;j<3;j++){
   const q=p.side(-w/2-1,0,90);
   q(ivoryStone,(j-1)*d*.32,0,7.8,d*.21,1.1,8.25);
   for(let k=-3;k<=3;k++)q(limestone,(j-1)*d*.32+k*d*.029,-.7,7.8,.115,.88,8.28)
  }
 }
}

// Northern kart entrance. An open passage under the corrugated timing
// room and two separate gate leaves leave space for a turning car.
{
 const b=place('GoKart entrance',205.62,198.3,7.34);
 const yellow=paint('Kart yellow',0xffcd03),wire=paint('Green mesh',0x24513c),box=paint('Container paint',0x425650);
 const mark=board('GoKart',512,128,(g,w,h)=>{
  g.fillStyle='#ffc400';g.textAlign='center';g.font='italic 1000 110px Impact,Arial Black,Arial';
  g.fillText('GOKART',285,104,441);
  for(let i=0;i<6;i++)g.fillRect(i*4,39+10*i,62,4)
 },true);
 const link=tex(128,128,(g,w,h)=>{
  g.strokeStyle='#476952';g.lineWidth=1.8;
  for(let i=-4;i<9;i++)for(let s of [-1,1]){
   g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32+s*w,h);g.stroke()
  }
 });
 const fence=SM({map:link,alphaTest:.22,roughness:.7});fence.userData.openwork=true;
 function mesh(p,w){
  p.solid(0,0,w,.12,2.75);
  for(let v of [-1,1]){
   p(wire,v*w/2,0,1.39,.076,.099,2.78);p(wire,0,0,1.37+v*1.34,w,.078,.075)
  }
  for(let i=0;i<5;i++){
   p(fence,(i-2)*w/5,0,1.37,w/5,.021,2.64);
   p(wire,(i-2.5)*w/5,0,1.37,.038,.044,2.7)
  }
 }
 b(wire,0,0,3.34,7.73,.09,.1);b(mark,0,.07,3.37,2.75,.059,.74);
 for(const s of [-1,1]){
  const x=s*3.67;
  b(yellow,x,0,1.9,.54,.58,3.44);b(yellow,x-s*.57,0,3.37,1.67,.55,.53);
  b.solid(x,0,.57,.56,3.71);
  for(let i=0;i<5;i++)for(let j=0;j<11;j++)if((i+j)%2===0)b(oil,x+(i-2)*.108,.305,.24+j*.108,.109,.03,.11);
  mesh(b.side(s*7.78,0,0),7.64);mesh(b.side(s*3.23,.99,66*s),2.14);
  b(wire,x,-1.78,1.52,.27,.29,3.1);b.solid(x,-1.78,.31,.31,3.15);
  b(wood,5.14*s,-1.14,4.72,.66,.68,9.43,0,cyl6,-s*6);
  b(wood,s*5.9,-1.22,7.51,.44,.51,6.38,0,cyl6,27*s);
  b.tree(s*5.14,-1.15,13.4,39*s);
  b.tree(7.53*s,1.14,12.68,71*s)
 }
 const q=b.side(1.46,-2.48,0);
 q(box,0,0,4.82,10.74,2.88,3.19);q(metal,0,0,3.21,11.12,3.17,.33);
 q(slates,0,0,6.49,11.11,3.26,.23);
 for(let k=-32;k<=32;k++)q(slates,k*.165,1.45,4.86,.046,.09,3.11);
 for(let i of [-1,1]){
  q(oil,i*2.29,1.54,5.01,1.86,.1,2.12);q(clear,i*2.29,1.61,5,1.62,.078,1.83);
  q(oil,i*2.29,1.66,5.42,1.71,.068,.073);q(amber,i*2.29,1.64,5.72,1.47,.04,.06)
 }
 for(const u of [-5,2.55,5])for(const s of [-1,1]){
  q(wire,u,s*1.24,1.61,.17,.18,3.22);q.solid(u,s*1.24,.19,.19,3.21)
 }
 q(box,4.62,0,1.64,3,2.8,3.28);q.solid(4.62,0,3,2.8,3.28);
 for(let j=0;j<15;j++)q(metal,7.97-j*.27, .5,.22+j*.21,.29,1.14,.119);
 b(blueRoof,2.8,-3.45,.55,.47,.58,1,0,cyl);
 for(let i=0;i<10;i++)b(joint,0,1.71-i*.94,.103,5.93,.024,.015)
}
// The Courtside Road turn-in meets the south side of the timing area.
{
 const b=place('GoKart entrance',266.36,162.98,9.08);
 const yellow=paint('Entry yellow',0xf5c30b);
 const panel=board('GoKart Courtside',1024,128,(g,w,h)=>{
  g.fillStyle='#14241f';g.fillRect(0,0,w,h);
  g.fillStyle='#ffda21';g.font='italic 900 98px Impact,Arial';g.textAlign='center';
  g.fillText('GOKART',w*.5,103,604);
  for(const x of [0,w-160])for(let i=0;i<5;i++)for(let j=0;j<4;j++)if((i+j)%2===0)g.fillRect(x+i*32,j*32,32,32)
 });
 for(const side of [-1,1]){
  b(yellow,side*3.86,0,2.03,.47,.6,4.06);b.solid(side*3.86,0,.47,.6,4.08);
  for(let i=0;i<3;i++)b(oil,side*3.86,0,.23+i*.46,.48,.612,.223);
  b(metal,side*4.79,0,1.12,1.46,.15,2.21);b.solid(side*4.79,0,1.46,.15,2.21);
  b(lantern,side*3.48,-.17,3.73,.49,.39,.088)
 }
 b(panel,0,0,4.26,8.21,.53,.98,180);
 b(oil,0,.11,4.29,8.45,.4,1.13);
 // Turn boards face the oncoming traffic, clear of the footway.
 const signs=[-1,1,0].map(turn=>board('Kart approach',512,128,(g,w,h)=>{
  g.fillStyle='#132723';g.fillRect(0,0,w,h);
  g.fillStyle='#ffdc27';g.font='italic 900 80px Impact,Arial';g.fillText('GOKART',26,92,318);
  g.translate(423,64);
  if(!turn){
   g.lineWidth=22;g.strokeStyle=g.fillStyle;
   g.beginPath();g.moveTo(-39,51);g.lineTo(-39,-5);g.arc(0,-5,39,Math.PI,2*Math.PI);g.lineTo(39,21);g.stroke();
   g.beginPath();g.moveTo(5,14);g.lineTo(39,57);g.lineTo(73,14);g.fill();return
  }
  g.scale(turn,1);
  g.beginPath();g.moveTo(-47,48);g.lineTo(-47,-32);g.lineTo(8,-32);
  g.lineTo(8,-55);g.lineTo(62,-18);g.lineTo(8,20);g.lineTo(8,-4);g.lineTo(-18,-4);g.lineTo(-18,48);g.fill()
 }));
 // Face each approach. Eastbound traffic first uses the break beyond Courtside Road.
 for(const [e,n,a,turn] of [[413,225,-82,0],[436,244.02,98,2],[413.1,134,6,1],[292,99.7,-81,1],[221,201.1,-83,0]]){
  const pole=place('GoKart entrance',e,n,a);
  pole(grille,0,0,1.25,.117,.117,2.5);
  pole(signs[turn],0,0,2.52,3.12,.116,.78);
  pole(metal,0,-.08,2.52,3.18,.075,.83)
 }
}
// A low paved dining court continues beneath the glazed upper shop wings.
{
 const p=place('Dining patio',517,148,8);
 const forecourt=place('Dining patio',516.5,172,8);
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){
   const x=side*(6.3+i*.52),n=16.15+2.16*i,z=2.34-i*.57;
   forecourt(umber,x,n,z*.5,2.54,2.09,z);
   forecourt(ochre,x,n,z,2.68,2.18,.18);
   border(forecourt,x,n,z+.26,2.49,1.84,.87);
   for(let j=0;j<4;j++)forecourt(j%3?salmon:chalk,x+(j-1.5)*.47,n+.46,z+.75,.24,.34,.32,0,crown)
  }
  for(let i=0;i<3;i++){
   const x=side*(10.4+i*3.75),y=23.1;
   forecourt(wood,x,y,.83,1.44,1.44,.11,0,cyl);
   forecourt(metal,x,y,.47,.12,.12,.83);
   for(let k=0;k<3;k++){
    const a=k*2.094;
    forecourt(kerbYellow,x+.93*Math.cos(a),y+.93*Math.sin(a),.56,.48,.49,.14,k*120);
    forecourt(metal,x+.93*Math.cos(a),y+.93*Math.sin(a),.33,.12,.13,.54);
    forecourt(kerbYellow,x+1.15*Math.cos(a),y+1.15*Math.sin(a),.81,.092,.48,.56,k*120)
   }
  }
 }

 for(let s of [-1,1])for(let i=0;i<9;i++){
  const q=p.side(s*(12+i%2*6),-21+i*5.4,i*37);
  q(wood,0,0,.8,1.54,.87,.09);q(metal,0,0,.44,.14,.14,.79);
  for(let k of [-1,1])for(let j of [-1,1]){
   q(j===k?kerbYellow:jade,k*.48,j*.74,.478,.46,.46,.074);
   q(metal,k*.48,j*.74,.25,.1,.1,.49);q(j===k?kerbYellow:jade,k*.48,j*.94,.68,.47,.063,.49)
  }
  if(i%3===1){
   q(wood,0,0,1.56,.074,.074,3.14);q(s>0?jade:grit,0,0,3.07,3.66,3.66,.84,0,cone)
  }
 }
 for(const [x,y] of [[559,185],[559,149],[550,92],[536,70],[505,64],[506,39],[523,41],[543,33]]){
  const q=place('Courtside trees',x,y,8);
  for(let j=0;j<7;j++)q.tree(5*Math.cos(j*2.4),6*Math.sin(j*2.4),6.9+j%4,j*51)
 }
}



// Unimart Metro and the connected IFBL sheds. Shopfront faces UIU Road.
{
 const b=place('Unimart Metro',-78,-145,11.5);
 const sheet=paint('Sage sheet metal',0x90a59a),brick=paint('Dark brick',0x814732);
 function shed(p,w,d,h,m){
  p(brick,0,0,h/2,w,d,h);p.solid(0,0,w,d,h+.76);
  for(let s of [-1,1]){
   p(m,0,s*d*.25,h+.43,w+1,d*.526+.48,.22,0,unit,0,s*Math.atan2(1.64,d)/rad);
   p(slates,0,s*(d*.5+.38),h,w+1.16,.14,.31);
   for(let u=0;u<w;u+=1.25)p(joint,u-w/2,s*d*.25,h+.56,.055,d*.527,.052,0,unit,0,s*Math.atan2(1.64,d)/rad)
  }
  p(m,0,0,h+.92,w+1.37,.46,.17);
  for(let i=0;i<=w;i+=4)p(pathStone,i-w/2,-d*.5,h*.5,.31,.48,h)
 }
 shed(b.side(0,0,90),31,23,5.3,sheet);
 const front=b.side(11.5,0,90);
 front(pathStone,0,-8.2,.044,31,16.3,.16);
 for(let j=0;j<12;j++){
  front(pathStone,-10,0,.35+.33*j,9.94,.23,.048);
  front(pathStone,11.4,0,.35+.33*j,7.84,.23,.048)
 }
 for(let j=0;j<5;j++){
  const u=7.8+j*1.16;
  front(wood,u,-3.26,.58,1.14,.92,.96);
  front(metal,u,-3.36,1.1,1.19,1.04,.14);
  for(let k=0;k<10;k++)front([salmon,kerbYellow,jade][j%3],u-.38+(k%5)*.2,-3.23-.25*(k%2),1.29,.23,.24,.3,0,blob)
 }
 front(metal,0,-3.55,4.42,31.58,7.63,.31);
 for(let i=-7;i<=7;i++){
  front(slates,i*2.14,-3.61,4.22,.091,7.43,.15);
  if(i%3===0){front(metal,i*2.14,-6.8,2.17,.16,.19,4.29);front.solid(i*2.14,-6.8,.18,.2,4.29)}
  front(lantern,i*2,-.17,3.87,1.92,.19,.49)
 }
 for(let j=-4;j<=4;j++){
  front(softGlass,j*1.6,-.14,1.98,1.55,.15,3.46);
  front(metal,j*1.6+.78,-.25,1.93,.085,.2,3.57);
  front(salmon,j*1.6,-.24,1.23,1.52,.079,.094)
 }
 for(let j=-44;j<=44;j++)front(metal,j*.185,-6.78,6.91,.077,.138,4.96);
 for(let k=0;k<3;k++)front(edge,0,-6.65,5+k*1.91,16.46,.18,.1);
 const fascia=board('Unimart Metro',1024,256,(g,w,h)=>{
  g.fillStyle='#fb3925';g.font='1000 178px "Arial Black",Arial';g.textAlign='center';g.fillText('unimart',512,153,988);
  g.font='bold 89px Arial';g.fillStyle='#fcf9e8';g.fillText('metro',814,243,327)
 },true);
 front(fascia,0,-6.92,6.91,16.1,.085,4.21);
 for(let j=0;j<5;j++){
  let x=-6-j*.51;
  front(slates,x,-3,.68,.83,.66,.47);front(salmon,x-.4,-3,.96,.048,.72,.092);
  for(let k of [-1,1])front(oil,x+.22*k,-3.34,.22,.16,.16,.105,0,cyl6,0,90)
 }
 for(let u=0;u<3;u++)for(let k of [-1,1])front(k===1?blueRoof:jade,9+u*.97,-2+k,.62,.91,.78,.91);
 shed(b.side(-20,-35,0),48,23,6.81,pathStone);
 shed(b.side(14,-61,0),21,15,5.72,sheet);
 shed(b.side(-12,-80,0),59,6.6,3.78,slates);
 shed(b.side(-48,-59,90),15,9,4.2,joint);
 const dock=b.side(5,-35,90);
 for(let j=-2;j<=2;j++){
  dock(slates,j*4.16,0,2.41,3.96,1.7,4.68);
  for(let k=0;k<9;k++)dock(metal,j*4.16,-.89,k*.49+.23,3.91,.044,.032)
 }
 sign(dock,'INDULGE FOOD & BEVERAGE',0,-1.05,5.63,15,.18,0,'#f3f2df','#285248');
 const atm=b.side(4,-46,90);
 atm(ivoryStone,0,0,1.92,4,3.7,3.84);atm(clear,0,-1.89,1.68,3.41,.1,2.93);
 sign(atm,'City Bank  ATM',0,-2.07,3.41,4.23,.16,0,'#faf4de','#a32320');atm.solid(0,0,4,3.7,3.84);
 for(let j=-4;j<=4;j++)b.tree(j*6,-86,5+j%3,j*52)
}
// A green court between the paired residential wings. Recessed lifts,
// stepped balconies and light concrete end piers define the skyline.
{
 const b=place('Executive apartments',-222,-289,11);
 b(pathStone,0,0,.012,94,76,.18);b(lawn,1,-2,.115,43,41,.13,0,tall);
 ring(b,cement,1,-2,.186,21.5,.41,56);
 for(let k of [-1,1]){
  lowWall(b,k*46,0,74,90,2.26);if(k===1)lowWall(b,0,-36,92,0,2.26);else for(let s of [-1,1])lowWall(b,26.5*s,36,39,0,2.26);
 }
 function apartment(p,n,w,d,t){
  const H=n*3.1;
  p(ivoryStone,0,0,H*.5+1.71,w,d,H-3.32);
  p.solid(0,0,w,d,H);
  p(recess,0,0,1.74,w*.68,d*.68,3.42);
  for(let j of [-1,1]){
   p(pathStone,j*w*.46,0,H*.5,.91,d+1.77,H);
   p(softGlass,j*(w/2+.09),0,H*.5,.28,d*.69,H-.46);
   for(let i of [-1,0,1])p(ivoryStone,j*(w/2+.3),i*d*.338,H*.5,.66,i===0?1.46:.55,H+1.12);
   for(let f=1;f<n;f++){
    const z=f*3.1;
    for(let k of [-1,1]){
     p(metal,j*(w/2+.35),k*d*.17,z+1.12,.14,d*.269,.088);
     p(pathStone,j*(w/2+.31),k*d*.17,z+.35,.36,d*.285,.63);
     if((f+t)%3===0){
      p(limestone,j*(w/2+.48),k*d*.24,z+.67,.67,1.07,.67);
      p(slates,j*(w/2+.838),k*d*.24,z+.67,.062,.83,.45)
     }
    }
   }
   for(let k of [-1,1]){
    p(ivoryStone,j*w*.345,k*(d/2+.89),H/2,1.12,2.68,H+1.04);
    p(pathStone,j*w*.19,k*d*.49,1.73,.46,.47,3.46)
   }
  }
  for(let f=1;f<n;f++){
   const z=3.1*f;
   for(let k of [-1,1]){
    p(clear,0,k*(d/2+.04),z+1.45,.64*w,.13,2.66);
    p(softGlass,0,k*(d/2+.14),z+1.63,w*.26,.18,2.22);
    p(limestone,0,k*(d/2+1),z,w*.72,2.26,.274);
    p(ivoryStone,0,k*(d/2+2.08),z+.87,w*.66,.114,.15);
    p(metal,0,k*(d/2+2.08),z+.46,w*.66,.09,.052);
    for(let j of [-1,0,1])p(ivoryStone,j*w*.277,k*(d/2+2.08),z+.51,.09,.097,.87);
    p(limestone,k*w/2,0,z,.87,d+.28,.29);
    if((f+t)%4===1)p(hedgeLeaf,k*w*.18,-d/2-1.48,z+.56,2.06,.7,.88,0,crown)
   }
  }
  p(ivoryStone,0,0,H+.16,w+.61,d+.58,.42);
  p(pathStone,0,0,H+1.94,w*.44,d*.51,3.71);
  p(chalk,0,0,H+3.92,w*.49,d*.57,.24);
  p(slates,w*.34,0,H+1.18,2.44,2.44,2.05,0,cyl)
 }
 for(let s of [-1,1]){
  for(let j=0;j<3;j++)apartment(b.side(s*32,-21+j*21,90),[11,13,12][j]+(s>0&&j===0?1:0),17.8,16.3,j+s);
  apartment(b.side(s*16,-26,0),s===1?11:12,13.1,12,2);
  for(let k=0;k<7;k++)b.tree(s*42.8,k*9-27,5.1+(k%4)*.62,k*29);
  b.tree(15*s,15,5.66,s*60);
  b(pathStone,7*s,35,2.4,2,3,4.8);b.solid(7*s,35,2,3,4.8)
 }
 b(pathStone,0,36.9,.066,11.68,10,.13);
 b(lawn,0,24,.147,9.51,6.23,.08,0,tall);
 for(let i=0;i<18;i++){
  const a=i*Math.PI/9;
  b(hedgeLeaf,4.24*Math.cos(a),24+2.64*Math.sin(a),.53,1.9,1.45,.92,i*20,bush)
 }
 b(ivoryStone,0,35,4.94,18,4.51,.49);sign(b,'EXECUTIVE APARTMENTS',0,37.31,4.48,9.5,.14,0,'#f5f5e2','#424640');
 // Open the centre of the boundary at the entrance.
 for(let i=0;i<8;i++)b(hedgeLeaf,(i-3.5)*3.1,-12,.71,2.94,1.96,1.38,0,bush);
 const q=place('Neighbouring frame',-116,-294,11);
 for(let f=0;f<=12;f++){
  q(cement,0,0,3.14*f+.14,25,20,.3);
  if(f===12)break;
  for(let k=0;k<=5;k++)for(let v of [-1,0,1]){
   q(joint,k*4.8-12,v*9.4,f*3.14+1.64,.47,.51,3.1);
   if(k<5&&v&&f<11&&rand()<.78)q(umber,k*4.8-9.6,v*9.4,f*3.14+.92,4.49,.29,1.43)
  }
 }
 q(pathStone,2,0,20.4,6,7,40.8);q.solid(0,0,25,20,41)
}
// Therap BD Ltd's smaller south ground lies between the bus drop and canal.
{
 const p=place('Therap ground',54,-196,14);
 const pad=p.side(-23,-10,0);
 pad(slates,0,0,.081,17,12,.05);
 for(const k of [-1,1]){
  pad(pathStone,0,k*3.07,.115,13.45,.055,.018);
  pad(pathStone,6.7*k,0,.115,.055,6.19,.018);
  pad(pathStone,k*1.98,0,.115,.055,6.14,.018);
  pad(pathStone,k*4.34,0,.115,4.72,.055,.018);
  pad(metal,0,3.12*k,.88,.048,.048,1.55)
 }
 pad(pathStone,0,0,1.63,.033,6.21,.058);
 for(let i=0;i<8;i++)pad(metal,0,0,1.55-.09*i,.016,6.17,.016);
 p(grit,0,0,.126,3.18,20.12,.046);
 for(let s of [-1,1]){
  p(chalk,0,s*8.86,.168,3.86,.066,.02);p(chalk,0,s*9.71,.168,2.73,.078,.02);
  for(let j=-1;j<=1;j++)p(wood,j*.105,s*9.7,.54,.046,.046,.77,0,cyl6);
  p(limestone,0,s*9.7,.93,.35,.046,.042);
  for(let j of [-1,1])p(chalk,j*1.22,s*9.1,.172,.064,1.6,.027);
  p(edge,0,s*18.94,1.14,61,.084,.127);
  for(let j=0;j<8;j++)p.tree(-25+7.4*j,s*21.26,5.2+(j*7)%4,j*74)
 }
 for(let i=0;i<3;i++){
  p(slates,-14,16+i*.76,.47+i*.31,16,.64,.16);
  for(let j=-3;j<=3;j++)p(joint,-14+j*2.32,16+i*.76,.27+i*.15,.19,.4,.58+i*.3)
 }
 sign(p,'THERAP BD LTD PLAYGROUND',-8,18.97,2.74,12.17,.132,0,'#f3f2cf','#215b41');
 for(let i of [-1,1])p(metal,-8+i*5.48,18.97,1.55,.11,.11,3.1)
}
// A drive-through forecourt with two double-sided dispensers. The
// branded canopy, service yard and tanks are estimates from station photos.
{
 const p=place('Bashundhara LPG',-126,193,7.5);
 const whitePost=paint('Enamel',0xf3f4ed,.43,.18),green=paint('Autogas green',0x008450),red=paint('Safety red',0xc62331);
 const sw=p.at(-16,-8.9),se=p.at(12,-8.9),ne=p.at(12,8.9),nw=p.at(-16,8.9);
 surface('LPG apron',[[...sw,...se,...ne],[...sw,...ne,...nw]],courtPaving,.127);
 const fascia=board('Bashundhara Autogas',2048,128,(g,w,h)=>{
  g.fillStyle='#087548';g.fillRect(0,0,w,h);
  g.fillStyle='#fff';g.fillRect(0,0,w,97);
  g.fillStyle='#ce2331';g.fillRect(0,102,w,6);
  g.textBaseline='middle';g.font='bold 82px Nirmala UI, sans-serif';
  g.fillStyle='#bd1924';g.fillText('বসুন্ধরা',53,50,295);
  g.fillStyle='#084271';g.fillText('অটো গ্যাস',371,50,460);
  g.fillStyle='#087548';g.font='bold italic 73px Arial';g.fillText('LPG  AUTOGAS',1460,54,545);
  for(let j=0;j<4;j++){g.beginPath();g.moveTo(1264+j*37,91);g.lineTo(1304+j*37,6);g.lineTo(1327+j*37,6);g.lineTo(1287+j*37,91);g.fill()}
 });
 const pumpLabel=board('Pump',512,256,(g,w,h)=>{
  g.fillStyle='#f8f9ed';g.fillRect(0,0,w,h);
  g.fillStyle='#02734a';g.fillRect(0,168,w,88);g.textAlign='center';
  g.font='bold 80px Nirmala UI, sans-serif';g.fillStyle='#bd1924';g.fillText('বসুন্ধরা',256,99,465);
  g.font='bold 53px Arial';g.fillStyle='#fff';g.fillText('LPG AUTOGAS',256,231)
 });
 const meter=board('Dispenser',256,128,(g,w,h)=>{
  g.fillStyle='#111920';g.fillRect(0,0,w,h);
  for(const y of [7,47]){
   g.fillStyle='#88ad9f';g.fillRect(8,y,166,36);
   g.fillStyle='#10201e';g.font='bold 29px Consolas';g.fillText('  0.00',55,y+28);
  }
  g.fillStyle='#fff';g.font='bold 19px Arial';g.fillText('BDT',188,32);g.fillText('Litre',188,71);
  for(let i=0;i<10;i++){g.fillStyle=i===9?'#f64b42':'#99b7b7';g.fillRect(11+24*i,96,17,18)}
 });
 // Slim folded fascia with a recessed ribbed soffit, outriggers and
 // strip lamps. Columns share the island, leaving both lanes open.
 p(metal,1,0.55,5.08,12.4,8.96,.19);
 p(ivoryStone,1,0.55,4.87,12.16,8.8,.34);
 p(green,1,0.55,4.64,12.44,9.01,.16);
 p(tin,1,0.55,5.41,12.49,9.11,.1);
 for(const side of [-1,1]){
  p(fascia,1,0.55+4.505*side,5.04,12.44,.115,.765,side<0?180:0);
  p(green,1+6.2*side,0.55,5.04,.14,9.02,.76);
  p(ivoryStone,1+6.28*side,0.55,5.13,.046,9,.42);
  const e=1+side*2.89;
  p(grille,e,0.55,2.37,.34,.45,4.62);
  p(whitePost,e,0.55,2.36,.39,.48,4.42);
  p(green,e,0.55,.71,.42,.5,.88);
  for(const j of [-1,1]){
   p(grille,e,0.55+1.01*j,4.1,.19,.17,2.34,0,unit,0,58*j);
   p(light,e,0.55+j*2.2,4.525,2.8,.38,.078)
  }
 }
 for(let j=-10;j<=10;j++)p(tin,1+j*.568,.55,4.555,.042,8.79,.045);
 for(let j=-5;j<=5;j++)p(tin,1,0.55+j*.78,5.28,12.16,.044,.26);
 p(pathStone,1,.55,.219,7.05,1.63,.21);p.solid(1,.55,7.05,1.63,2.8);
 p(oil,1,.55,.19,7.13,1.675,.12);
 for(let j=0;j<12;j++)p(kerbYellow,-2.23+j*.59,.55,.19,.291,1.697,.125);
 const tube=new THREE.CatmullRomCurve3([[.57,2.32,0],[.91,2.05,0],[1.04,.87,0],[.86,.56,-.09],[.703,.72,-.16],[.695,1.51,-.23]].map(a=>new THREE.Vector3(...a)));
 const hose=new THREE.TubeGeometry(tube,20,.033,6,false);
 for(const u of [-.56,2.56]){
  p(ivoryStone,u,.55,1.35,1.27,.68,2.09);p(green,u,.55,.48,1.325,.71,.33);
  p(oil,u,.55,1.84,1.295,.712,.65);
  for(const side of [-1,1]){
   p(meter,u,.55+.367*side,1.86,1.12,.027,.54,side<0?180:0);
   p(pumpLabel,u,.55+.348*side,1.08,1.18,.034,.596,side<0?180:0);
   p(oil,u,.55,0,1,1,1,side<0?180:0,hose);
   p(grille,u+side*.71,.55+side*.23,1.595,.107,.115,.29,0,unit,side*18);
   p(red,u+side*.68,.55+side*.26,1.57,.109,.095,.18)
  }
  p(green,u,.55,2.428,1.53,.87,.105)
 }
 const booth=p.side(-8.63,6.86,0);
 booth(patina,0,0,1.62,5.1,3.04,3.16);booth.solid(0,0,5.1,3.04,3.38);
 booth(grille,0,0,.48,5.23,3.12,.58);
 for(const side of [-1,1]){
  booth(pane2,-.66,1.54*side,1.71,3.49,.08,1.66);
  booth(pane,1.76,1.55*side,1.42,1,.08,2.46);
  booth(pane2,2.58*side,0,1.76,.084,2.59,1.52);
  for(const i of [-1,0,1])booth(edge,2.65*side,i*.82,1.76,.06,.057,1.6);
  for(let i=0;i<4;i++)booth(edge,-2.35+i*1.14,1.62*side,1.71,.067,.078,1.72);
  booth(whitePost,-.66,1.68*side,.92,3.56,.36,.112)
 }
 booth(green,0,0,3.24,5.86,3.68,.54);booth(ivoryStone,0,0,3.56,5.94,3.74,.106);
 booth(pumpLabel,0,-1.89,3.03,2.18,.15,1.056,180);
 // Guarded horizontal vessel behind the pumps, with domed ends, saddles and valves.
 const shell=new THREE.SphereGeometry(.5,16,10);
 p(whitePost,7.33,6.51,1.41,1.82,1.82,5.14,0,cyl,90);
 p.solid(7.33,6.34,6.58,2.43,2.65);
 for(let s of [-1,1]){
  p(whitePost,7.33+s*2.55,6.51,1.41,1.28,1.819,1.819,0,shell);
  p(red,7.33+s*1.98,6.51,1.41,1.84,1.84,.11,0,cyl,90);
  p(joint,7.33+s*1.52,6.51,.46,.63,1.56,.73);
  p(grille,7.33+s*.55,6.51,2.42,.135,.135,.38,0,cyl6);
  p(red,7.33+s*.55,6.51,2.64,.35,.35,.061,0,cyl)
 }
 for(const n of [5.59,7.43])p(pumpLabel,7.33,n,1.42,1.58,.067,.704,n<6?180:0);
 for(let i=0;i<9;i++){
  const e=4.26+i*.8;
  p(i%2?red:chalk,e,5.18,.62,.127,.127,1,0,cyl6)
 }
 // Pylon, service yard and directional bay paint.
 p(joint,9,-6.47,.29,1.24,.88,.34);
 p(green,9,-6.47,1.89,.78,.47,3.03);
 p(green,9,-6.47,4.34,4.13,.41,2.1);
 for(const s of [-1,1])p(pumpLabel,9,-6.47+s*.219,4.34,4,.04,2,s<0?180:0);
 p.solid(9,-6.47,.81,.51,5.35);
 for(let j=0;j<12;j++){
  p(j%2?ivoryStone:green,-14.66+j*2.24,8.65,.435,2.24,.18,.6)
 }
 p.solid(-2.36,8.65,26.88,.2,.78);
 for(const u of [-10,-6,7,10])p(chalk,u,-6.61,.154,.083,3.27,.014);
 for(const [n,sign] of [[-1.99,1],[3.22,-1]]){
  for(const x of [-4.4,6.4]){
   p(chalk,x,n,.151,1.38,.11,.015);
   for(const j of [-1,1])p(chalk,x+.48*sign,n+j*.19,.152,.64,.13,.015,-j*sign*39)
  }
 }
 for(const x of [-2.55,4.55])for(const d of [-1,1]){
  p(kerbYellow,x,.55+d*.81,.74,.135,.135,1.22,0,cyl6);
  p(oil,x,.55+d*.81,1.06,.141,.141,.16,0,cyl6)
 }
}

// The low corrugated quarters are confined to the west bridge bank.
// Each row follows the footpath, with lean-tos and shared washing space.
{
 const roofSheets=[0x756960,0x879294,0x847e78,0x8a5b4f,0x6c7675,0xb1a89c].map((c,i)=>paint('Patched metal '+i,c));
 const b=place('Bridge quarters',-374,61,10);
 const foot=paint('Packed dirt',0xb29673);
 b(foot,0,0,-.059,58,53,.16);
 for(let j=0;j<27;j++){
  const a=j*2.4;
  b(foot,29*Math.cos(a),25*Math.sin(a),-.062,rr(10,23),rr(7,12),.15,j*43,cyl);
  b.tree(33*Math.cos(a),31*Math.sin(a),rr(3.8,9.3),j*66)
 }
 for(const [x,y,w,a] of [[9,-21,30,-3],[8,-13,32,1],[5,-5,30,0],[8,4,31,3],[8,13,28,-2],[-20,-11,15,-4],[-21,0,15,8],[-22,10,14,0],[-9,22,10,91]]){
  const row=b.side(x,y,a),d=4.3+rand()*1.51,h=2.3+rand()*.62;
  row(wood,0,0,h/2,w,d,h);row.solid(0,0,w,d,h+.6);
  const count=Math.round(w/3.6),step=w/count;
  for(let i=0;i<count;i++){
   const u=(i+.5)*step-w/2,z=h+rand()*.21;
   for(let s of [-1,1]){
    row(roofSheets[Math.floor(rand()*6)],u,d*.26*s,z+.29,step+.05,d*.61,.123,0,unit,0,s*11);
    row(roofSheets[(i+4)%6],u,s*d*.5,h*.49,step-.09,.1,h);
    row(wood,u-step*.5,s*d*.5,h*.52,.095,.17,h*1.07)
   }
   row(i%3?edge:jade,u-.49,-d*.5-.071,.99,.88,.058,2.02);
   row(recess,u+.76,-d*.5-.071,1.36,.67,.05,.72);
   if(rand()<.6)row(i%3?slates:teal,u,-d*.5-.58,h-.19,step,1.43,.096,0,unit,0,-8);
   if(i%3===0)row(i%2?blueRoof:jade,u+.83,-d*.5-.7,.39,.57,.57,.82,0,cyl)
  }
 }
 for(let j=0;j<7;j++){
  const u=-13+j*.97;
  b([salmon,teal,ivoryStone,blueRoof][j%4],u,-24.9,1.34,.77,.04,.76+(j%3)*.23,j*4)
 }
 for(let k of [-1,1])b(wood,-10+k*4,-24.9,1.23,.11,.11,2.46);
 b(metal,-10,-24.9,1.92,8,.039,.053);
 for(let j=0;j<14;j++)b.tree(-31+(j*13)%62,j%2?25:-26,4+rand()*6,j*43);
 b.tree(-12,7,9);b.tree(-15,-14,7);b.tree(23,11,8)
}
// Irregular foundation bays, temporary mesh, stockpiles and piled forms.
// Leave the existing dirt wheel tracks to the mosque and hospital unobstructed.
{
 const earth=paint('Excavation',0xbc9e7a),sand=paint('Backfill',0xd3b991),mud=paint('Aggregate',0x826954);
 const b=place('Construction site',-159,-48,10);
 // Graded patches and scalloped edges follow the cleared plots.
 const fill=tex(512,512,(g,w,h)=>{
  g.fillStyle='#bea68c';g.fillRect(0,0,w,h);
  for(let j=0;j<13000;j++){
   const l=rr(.55,2.9);
   g.fillStyle=rand()<.54?'#69524224':'#fff7d636';g.fillRect(rand()*w,rand()*h,l*1.87,l)
  }
  for(let j=0;j<34;j++){
   g.save();g.translate(rand()*w,rand()*h);g.rotate(rr(-.31,.31));g.fillStyle='#49331c1c';
   for(let k=0;k<2;k++)g.fillRect(0,k*5,rr(14,68),1.61);g.restore()
  }
 });
 earth.map=fill;earth.color.setHex(0xffffff);fill.repeat.set(5,5);
 b(earth,0,0,-.074,130,138,.189);
 for(let j=0;j<58;j++){
  let t=j/58*2*Math.PI,c=Math.cos(t),s=Math.sin(t),r=1/Math.max(Math.abs(c),Math.abs(s));
  const x=c*r*63,y=s*r*67;
  b(earth,x,y,-.06,rr(11,24),rr(9,19),.152,j*47,cyl);
  for(let k=0;k<4;k++){
   let a=x+rr(-8,8),d=y+rr(-8,8);
   if(dryLot(...b.at(a,d),.55))b(leaves[k],a,d,.14,rr(.7,3.1),rr(.8,2.3),rr(.32,.85),j*13,crown)
  }
 }
 for(let j=0;j<86;j++){
  let x=rr(-64,64),y=rr(-69,68);
  b(j%4===1?sand:grit,x,y,.018,rr(1,6),rr(1,4),.009,j*52,0===j%3?cyl6:cyl)
 }
 for(let [x,n,a,w,d] of [[-209,27,10,10,17],[-177,18,8,9,20],[-104,-77,12,17,31],[-167,-69,9,13,23],[-195,-84,15,14,22],[-121,-89,10,8,17],[-109,-16,8,15,13]]){
  const q=place('Foundations',x,n,a);
  q(mud,0,0,.023,w+3,d+3,.036);
  q(cement,0,0,.08,w,d,.12);
  for(let j=0;j<4;j++){
   const y=(j/3-.5)*(d-.96);
   q(recess,0,y,.31,w,.36,.48);
   for(let i of [-1,1]){
    const x=(w/2-.45)*i;
    q(pathStone,x,y,.59,1.46,1.54,.97);
    for(let k of [-1,1])for(let v of [-1,1])q(wood,x+k*.38,y+v*.38,1.48,.063,.06,2.51)
   }
  }
  for(let s of [-1,1])q(recess,s*(w/2-.45),0,.32,.4,d,.5);
  q.solid(0,0,w,d,1.87)
 }
 for(let [x,n] of [[-193,13],[-168,-8],[-156,-101],[-132,34],[-210,-59],[-183,-97]]){
  const q=place('Stockpiles',x,n,11);
  for(let j=0;j<5;j++)q(j%2?sand:mud,j*1.52-3,Math.sin(j)*2,.44,rr(4,7),rr(3,6),rr(2,4.8),j*46,blob);
  q.solid(0,0,9,6,1.47);
  for(let j=0;j<5;j++){
   q(ochre,j*1.24-3.6,-6,.52,1.16,2.5,.94);
   for(let k=0;k<5;k++)q(fireBrick(),j*1.24-3.6,-6,.2+.18*k,1.2,2.52,.058)
  }
 }
 function fireBrick(){return rand()<.5?umber:joint}
 for(let j=0;j<9;j++)b(metal,38+(j%3)*1.3,-52+Math.floor(j/3)*.33,.39+.16*Math.floor(j/3),.32,15,.32,0,cyl6,0,90);
 // Different working stages along each side of the haul road.
 for(const [x,y,a,n] of [[-103,-77,12,8],[-168,-69,9,4],[-192,-82,15,5]]){
  const p=place('Work detail',x,y,a);
  for(let i=0;i<n;i++){
   const u=4.64*(i%2?1:-1),v=6.4*(Math.floor(i/2)-1.5);
   p(wood,u,v,1.46,1.08,1.09,2.76);
   for(let j=0;j<5;j++)p(metal,u,v,.31+j*.6,1.13,1.18,.071);
   for(let k of [-1,1]){
    p(joint,u+k*.17,v,3.15,.054,.05,1.29);
    p(fin,u+k*.94,v,1.38,.13,.14,3.36,0,unit,29*k)
   }
  }
 }
 for(let [x,y,a,w] of [[-191,24,18,7],[-143,13,8,5],[-186,-57,8,7],[-124,-73,17,11],[-214,-72,11,5]]){
  const p=place('Work detail',x,y,a);
  for(let i=0;i<8;i++)p(i%2?sand:grit,rr(-w*.39,w*.39),rr(-w*.48,w*.48),.47,w*.61,w*.69,rr(1.7,4.4),i*65,blob);
  p.solid(0,0,w,w,1.5)
 }
 for(let j=0;j<2;j++){
  const truck=place('Contractor truck',-111+j*8,-48,10+j*6);
  truck.solid(0,0,2.54,7.5,3.1);
  truck(metal,0,0,.76,2.52,7.32,.49);
  truck(kerbYellow,0,2.57,1.97,2.49,2.14,2.27);
  truck(clear,0,2.69,2.31,2.52,2.02,1.02);
  truck(edge,0,3.71,1.27,2.24,.13,.41);
  truck(blueRoof,0,-1.12,1.76,2.58,5.12,1.77);
  truck(grit,0,-1.12,2.54,2.43,5.05,1.48,0,blob);
  for(let k of [-1,1]){
   for(let i=0;i<7;i++)truck(slates,k*1.3,.99-i*.7,1.83,.09,.09,1.62);
   for(let v of [-2.74,-1.55,2.58]){
    truck(oil,k*1.17,v,.61,1.13,1.13,.32,90,cyl,0,90);
    truck(joint,k*1.35,v,.61,.58,.58,.064,90,cyl,0,90)
   }
  }
 }
 const screen=place('Construction fence',-145,-131,10);
 for(let j=-11;j<=14;j++){
  if(j>=1&&j<=4)continue;
  screen(j%7===0?slates:teal,5*j,0,1.09,5.03,.13,2.18);
  screen(metal,j*5-2.41,0,1.14,.088,.2,2.28);
  screen.solid(5*j,0,5,.14,2.18)
 }
}
// Local context along the new side streets. Keep the open wetlands and
// playing fields unobstructed, especially behind the dining pavilions.
{
 const p=place('East planting',0,0);
 const parcels=[[152,326,20,22,8,4],[248,353,25,17,9,5],[277,337,17,16,8,3],[390,358,19,23,8,4],[445,344,21,22,8,4],[472,411,21,19,6,3],[614,477,18,21,8,4],[681,510,20,22,9,3],[647,162,17,19,12,4],[594,108,18,18,9,3],[699,105,21,17,13,5],[509,-106,21,22,14,4],[565,-137,21,16,15,6],[1003,443,25,23,9,3],[989,553,26,18,7,3],[950,612,21,24,8,4]];
 for(let [i,[x,n,w,d,a,h]] of parcels.entries()){
  const q=place('East buildings',x,n,a),body=[ivoryStone,cement,ochre,pathStone,limestone][i%5];
  q(body,0,0,h*1.56,w,d,h*3.12);q.solid(0,0,w,d,h*3.12);
  for(let j=0;j<h;j++){
   for(let s of [-1,1]){
    q(softGlass,0,s*(d*.5+.044),1.69+3.12*j,w*.83,.14,1.78);
    q(clear,s*(w*.5+.044),0,1.69+3.12*j,.14,d*.63,1.92);
    for(let k=-2;k<=2;k++)q(body,k*w*.151,s*(d*.5+.17),1.69+3.12*j,k===0?w*.115:.41,.39,2.35)
   }
   q(limestone,0,-d*.5-.52,.13+j*3.12,w*.87,1.68,.22);
   q(metal,0,-d*.5-1.26,1+j*3.12,w*.87,.093,.088);
   if((j+i)%3===0)q(hedgeLeaf,w*.22,-d*.5-1,.56+j*3.12,3.1,.74,.85,0,bush)
  }
  q(ivoryStone,0,0,h*3.12+.19,w+1,d+1,.39);
  q(pathStone,w*.22,0,h*3.12+1.53,w*.34,d*.43,2.71);
  if(i%2)q(oil,-w*.26,1,h*3.12+1.41,2.35,2.35,2.66,0,cyl)
 }
 // Playard and the courts south of the dining garden.
 const play=place('Playard',530,21,8);
 play(roofRed,0,0,6.07,32,42,.28);play.solid(0,0,31,41,6.2);
 for(let s of [-1,1]){
  play(slates,0,s*20,2.6,31,.46,5.24);
  for(let j=-4;j<=4;j++)play(metal,s*15,j*5,3,.28,.3,6.13);
  play(limestone,s*15,0,4.3,.24,40,.33)
 }
 sign(play,'PLAYARD',0,20.43,4.92,11,.2,0,'#f6eedb','#27372f');
 // Clumps cluster along the canal bends with occasional open banks.
 const taken=[];
 function plant(x,y,h,t){
  if(reservedLot(x,y)||!dryLot(x,y,h*.28)||taken.some(a=>(a[0]-x)**2+(a[1]-y)**2<13))return;
  if(districtSolids.some(([a,b,w,d])=>Math.abs(a-x)<w*.61+2&&Math.abs(b-y)<d*.61+2))return;
  p.tree(x,y,h,t);taken.push([x,y])
 }
 for(let [x,y,w,d,num] of [[262,404,356,114,112],[471,486,215,80,65],[622,422,179,226,103],[727,556,139,92,55],[959,445,166,238,124],[739,238,252,90,141],[603,51,111,195,102],[624,-78,254,187,93],[994,82,265,315,157],[359,51,137,100,32],[806,-61,133,162,51],[-374,46,80,65,23]]){
  for(let j=0;j<num;j++)plant(x+rr(-w,w)*.5,y+rr(-d,d)*.5,rr(5.5,13),j*51)
 }
 for(let [x,y,a,b] of mapData.banks){
  if(y<248&&x<803)continue;
  const d=Math.hypot(a-x,b-y);
  for(let i=0;i<d;i+=4.87){
   const w=rr(1.7,5.5),u=x+((a-x)*i-(b-y)*w)/d,v=y+((b-y)*i+(a-x)*w)/d;
   if(!dryLot(u,v,.74)||reservedLot(u,v))continue;
   if(rand()>.61)plant(u,v,rr(4,9),i*43);
   else p(rand()<.5?darkLeaf:leaves[2],u,v,.39,rr(2.1,5.2),rr(2.2,4.6),rr(1,2.2),u,crown)
  }
 }
}
seed=saved;finish();
}

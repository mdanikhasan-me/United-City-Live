// UIU academic building, in campus coordinates. +Z faces the playing field.
// Sources and limits of the reconstruction are in CREDITS.md.
{
 const deck=POD+H+.4, garden=deck-FH;
 const savedSeed=seed;
 seed=49033;
 const box=(m,x,z,y,w,d,h,ax=0,ay=0,az=0,shape=unit)=>
  campusPart(m,x,y,z,w,h,d,ax,ay,az,shape);
 const finish=(color,roughness=.87)=>SM({color,roughness});
 const coping=finish(0x9a9998),rust=finish(0x763c33),iron=finish(0x373638),
  blue=finish(0x305083),duct=finish(0x9aa6ad,.57);

 // Keep the same scale and continuous seams across all the re-entrant corners.
 function concrete(ctx,size){
  ctx.fillStyle='#817972';ctx.fillRect(0,0,size,size);
  for(const frequency of [9,23,53,122,298,619,size]){
   const layer=document.createElement('canvas');
   layer.width=layer.height=frequency;
   const g=layer.getContext('2d'),img=g.createImageData(frequency,frequency);
   for(let i=0;i<img.data.length;i+=4){
    const l=rand()*216+19;
    img.data[i]=l+5;img.data[i+1]=l;img.data[i+2]=l-4;img.data[i+3]=255
   }
   g.putImageData(img,0,0);
   ctx.globalAlpha=frequency<300 ? .16 : .085;ctx.drawImage(layer,0,0,size,size)
  }
  ctx.globalAlpha=1;
  // Weathered repairs and water marks. Fine aggregate stays in the mip chain.
  for(let j=0;j<360;j++){
   const x=rand()*size,z=rand()*size,r=rr(3,32);
   ctx.fillStyle=j%3?'rgba(233,222,213,.067)':'rgba(48,40,32,.07)';
   for(let k=0;k<24;k++)ctx.fillRect(x+rr(-r,r),z+rr(-r,r),rr(1,r),rr(.8,r*.52))
  }
  for(let i=0;i<8;i++){
   const x=i*size/8;
   ctx.fillStyle='rgba(34,25,24,.25)';ctx.fillRect(x,0,1.35,size);ctx.fillRect(0,x,size,1.35);
   ctx.fillStyle='rgba(238,226,211,.21)';ctx.fillRect(x+1.5,0,1,size);ctx.fillRect(0,x+1.5,size,1)
  }
 }
 const cast=tex(1024,1024,concrete);
 const stone=SM({map:cast,roughness:.98,color:0xf9f7f3});
 const charcoal=SM({map:cast,roughness:.94,color:0xe3e2dc});
 function slab(points,top,thickness,material,tile=37){
  const outline=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
  const g=new THREE.ExtrudeGeometry(outline,{bevelEnabled:false,depth:thickness}).rotateX(-Math.PI/2);
  const {position:p,normal:n,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
   const u=Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i);
   uv.setXY(i,.5+u/tile,.5+(Math.abs(n.getY(i))>.5?-p.getZ(i):p.getY(i))/tile)
  }
  return mesh(g,material,0,top-thickness,0)
 }
 const perimeter=campusOutline;

 // A single non-repeating roof map. Contact darkening is baked once,
 // including on devices with low-resolution shadow maps.
 const planSize=1024,scale=planSize/112;
 const pavement=tex(planSize,planSize,(g,n)=>{
  g.fillStyle='#878484';g.fillRect(0,0,n,n);
  g.globalAlpha=.54;g.drawImage(cast.image,0,0);g.globalAlpha=1;
  g.translate(n/2,n/2);g.scale(scale,scale);
  for(const [x,z,w,d,c] of [
   [-40,-15,24,24,'#b4b2a9'],[-7,-5,17,49,'#aba69e'],[-24,-39,52,9,'#949593'],
   [24,-25,14,37,'#a9a59e'],[-43,12,9,27,'#aaa59c'],[-24,-24,14,8,'#a7a29d']
  ]){
   g.globalAlpha=.39;g.fillStyle=c;g.fillRect(x,z,w,d)
  }
  g.globalAlpha=1;
  for(let i=0;i<920;i++){
   let x=rr(-51,52),z=rr(-42,42),r=rr(.16,1.68);
   g.fillStyle=i%4?'rgba(237,232,221,.052)':'rgba(70,61,53,.068)';
   for(let k=0;k<16;k++){
    x+=rr(-.5,.5);z+=rr(-.24,.24);
    g.fillRect(x,z,rr(.12,r),rr(.06,.75*r))
   }
  }
  // Shallow pools leave uneven mineral edges, strongest at the drain lines.
  for(let j=0;j<186;j++){
   const x=rr(-48,48),z=rr(-41,41),size=rr(.4,3.82);
   g.beginPath();
   for(let k=0;k<30;k++){
    const angle=k*Math.PI/15,r=size*rr(.52,1.24);
    g.lineTo(x+Math.cos(angle)*r,z+Math.sin(angle)*r*.74)
   }
   g.closePath();g.lineWidth=.077;g.strokeStyle='#ddd2b824';g.stroke();
   g.fillStyle=j%3?'#f8edda17':'#382f3815';g.fill()
  }
  for(let i=-50;i<=50;i+=5){
   g.fillStyle='rgba(60,52,49,.098)';
   g.fillRect(i,-44,.05,88);g.fillRect(-54,i,108,.05)
  }
  for(const x of [-40,-24,-6,10,24,40]){
   g.fillStyle='rgba(78,65,57,.31)';g.fillRect(x,-41,.16,83);
   g.fillStyle='rgba(229,227,219,.66)';g.fillRect(x+.18,-41,.22,83)
  }
  g.beginPath();for(const [x,z] of perimeter)g.lineTo(x,z);g.closePath();
  for(const width of [.62,1.28,2.31]){
   g.strokeStyle='rgba(55,47,42,.106)';g.lineWidth=width;g.stroke()
  }
 });
 const ink=pavement.image.getContext('2d');
 function footing(x,z,w,d,strength=.12){
  ink.fillStyle='rgba(46,41,39,'+strength+')';
  for(const r of [.14,.31,.65,1.09])ink.fillRect(x-w/2-r,z-d/2-r,w+r*2,d+r*2)
 }
 const paving=SM({map:pavement,roughness:.98});
 paving.name='UIU continuous roof';
 slab(perimeter,deck,.43,paving,112);
 function run(m,a,b,y,width,height){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  box(m,(a[0]+b[0])/2,(a[1]+b[1])/2,y,Math.hypot(dx,dz),width,height,0,-Math.atan2(dz,dx))
 }
 function guard(a,b,floor){
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.4);
  run(coping,a,b,floor+.105,.27,.22);
  for(const h of [.45,.91])run(rust,a,b,floor+h,.057,.069);
  for(let i=0;i<=n;i++)box(iron,a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,floor+.55,.061,.061,.84)
 }
 for(let i=0;i<perimeter.length;i++){
  const a=perimeter[i],b=perimeter[(i+1)%perimeter.length];
  if(a[1]===b[1]&&(a[1]<=-38||a[1]>=39)||a[0]<=-40&&b[0]<=-40){
   guard(a,b,deck)
  }else{
   run(coping,a,b,deck+.25,.21,.5);
   run(C.band,a,b,deck+.52,.26,.06)
  }
 }
 // New bridge decks sit a storey below the roof. Their outside edges follow
 // the changing depth of the two recesses, with a jog beside each wing.
 const turf=SM({map:cast,color:0x83b14a,roughness:1});
 const roundBed=new THREE.CylinderGeometry(.5,.5,1,48);
 const disc=(m,x,z,y,d,h)=>box(m,x,z,y,d,d,h,0,0,0,roundBed);
 function shrub(x,z,y,r){
  for(let i=0;i<5;i++){
   const a=i*2.4,s=r*(i===0?1:.78);
   box([C.hedge,C.plant,C.plant2][i%3],x+Math.cos(a)*.35*r,z+Math.sin(a)*.35*r,y+(i===0 ? .62 : .44)*r,s,s,s*.97,0,a,0,blob)
  }
 }
 function skyGarden(left,right,back,edgeA,edgeB,side){
  const mid=(left+right)/2,outer=side<0?left:right;
  const z=(back+(edgeA+edgeB)/2)/2;
  const points=[[left,back],[right,back],[right,edgeB],[left,edgeA]];
  slab(points,garden,.44,stone);
  slab(points,garden+.126,.126,turf,9);
  // Recessed glazing, a sheltered strip on the west stair, and exposed steelwork.
  box(C.darkGlass,mid,back,garden+1.65,right-left,.2,3.53);
  for(let i=0;i<=6;i++)box(C.frame,left+.12+(right-left-.24)*i/6,back+.14,garden+1.62,.16,.22,3.34);
  guard([left,edgeA],[right,edgeB],garden);
  const truss=finish(0x919492,.52),low=garden-2*FH;
  // Recessed window strip behind the exposed diagonal bracing.
  const angle=-Math.atan2(edgeB-edgeA,right-left),span=Math.hypot(right-left,edgeB-edgeA);
  const front=(edgeA+edgeB)/2;
  box(C.darkGlass,mid,front-1.23,garden-3.01,span,.16,5.25,0,angle);
  for(let i=0;i<=10;i++){
   box(C.steel,left+(right-left)*i/10,edgeA+(edgeB-edgeA)*i/10-1.1,garden-3.01,.094,.22,5.29,0,angle)
  }
  for(const dz of [0,-4.7]){
   const pt=t=>new THREE.Vector3(left+t*(right-left),garden-.42,edgeA+(edgeB-edgeA)*t+dz);
   function beam(a,b,width){
    const v=b.clone().sub(a),length=v.length(),m=a.clone().lerp(b,.5);
    const e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0),v.normalize()));
    box(truss,m.x,m.z,m.y,length,width,width,e.x,e.y,e.z)
   }
   const chord=t=>{const p=pt(t);p.y=low+(side<0?t:1-t)*2.38;return p};
   beam(pt(0),pt(1),.43);
   for(let i=0;i<=4;i++){
    const t=i/4;
    beam(pt(t),chord(t),.23);
    if(i===4)continue;
    beam(chord(t),chord(t+.25),.4);
    beam(i%2?chord(t):pt(t),i%2?pt(t+.25):chord(t+.25),.33)
   }
  }
  // Exposed steel floor beams under the suspended garden.
  for(let i=0;i<12;i++){
   const t=(i+.5)/12;
   box(iron,left+t*(right-left),edgeA+(edgeB-edgeA)*t-2.43,low+(side<0?t:1-t)*2.38, .16,4.85,.26)
  }
  // The garden path runs from the sheltered entrance to the circular pad.
  const diameter=4.65;
  disc(coping,mid,z,garden+.19,diameter+.39,.18);
  disc(rust,mid,z,garden+.28,diameter+.19,.09);
  disc(C.pave,mid,z,garden+.337,diameter,.092);
  const length=(right-left-diameter)/2-.1,n=Math.round(length/.44);
  for(let i=0;i<n;i++)box(coping,outer-side*length*(i+.5)/n,z,garden+.18,length/n-.062,1.78,.115);
  for(const x of [left+1.09,right-1.09]){
   const a=x<mid?edgeA:edgeB;
   for(const p of [back+1.34,a-1.34])shrub(x,p,garden+.12,1.24)
  }
  for(let i=0;i<6;i++)shrub(left+2.4+i*.83,back+.69,garden+.1,.76)
 }
 skyGarden(-24,-6,13,29.6,32.15,-1);
 skyGarden(10,24,8,26.3,28.4,1);
 // Infill at the inner ends of the trusses, above the existing stair landings.
 for(const [a,b,z] of [[-24,-21,29.6],[19,24,27.65]]){
  const end=a<0?32:29;
  slab([[a,z],[b,z+(b-a)*.14],[b,end],[a,end]],garden,.45,stone)
 }
 for(let x=10.6;x<=23.6;x+=3.25)box(iron,x,11.85,garden+1.19,.086,.086,2.31);
 box(C.louver,17,11.84,garden+2.14,14,.16,.18);
 const teal=finish(0x147374);
 for(let i=0;i<32;i++)box(teal,10.23+i*.437,10.12,garden+2.35,.44,4.14,i%2 ? .1 : .14,.072);
 // The principal array spans the entrance. A stepped group follows the west
 // return. One plane per tilted table keeps the roof quiet at street scale.
 const cells=tex(64,128,(g,w,h)=>{
  g.fillStyle='#243d60';g.fillRect(0,0,w,h);
  g.fillStyle='#a3b0ba';g.fillRect(0,0,w,3);g.fillRect(0,0,3,h);
  g.fillStyle='#466285';
  for(let x=8;x<w;x+=8)g.fillRect(x,0,1,h);
  for(let y=8;y<h;y+=8)g.fillRect(0,y,w,1)
 });
 const pv=SM({map:cells,metalness:.15,roughness:.44});
 const pane=new THREE.PlaneGeometry(1,1);
 const pitch=.187;
 function rack(x,z,count,rows=2,skew=0){
  const w=count*1.14,d=rows*2.09,mid=deck+.321+d*Math.sin(pitch)*.5;
  footing(x,z,w,d,.06);
  function point(u,v){
   return [x+u*Math.cos(skew)-v*Math.sin(skew),z+u*Math.sin(skew)+v*Math.cos(skew)]
  }
  const glassTilt=new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeRotationY(-skew)
   .multiply(new THREE.Matrix4().makeRotationX(-Math.PI/2-pitch)));
  const panels=pane.clone(),uv=panels.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*count,uv.getY(i)*rows);
  box(pv,x,z,mid,w,1,d,glassTilt.x,glassTilt.y,glassTilt.z,panels);
  const e=new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeRotationY(-skew).multiply(new THREE.Matrix4().makeRotationX(-pitch)));
  box(duct,x,z,mid-.065,w+.05,d+.06,.092,e.x,e.y,e.z);
  for(const v of [-.34,.34]){
   const rise=mid-deck+v*d*Math.sin(pitch)-.1,depth=v*d*Math.cos(pitch);
   run(iron,point(-w/2,depth),point(w/2,depth),deck+rise-.055,.094,.13);
   const n=Math.ceil(w/3.4);
   for(let j=0;j<=n;j++){
    const [xx,zz]=point((w-1)*(j/n-.5),depth);
    box(iron,xx,zz,deck+rise/2,.085,.085,rise);
    box(coping,xx,zz,deck+.084,.36,.41,.17)
   }
  }
 }
 rack(2.42,-34.7,26,2,-.068);
 rack(4.26,-27.1,23,2,.026);
 rack(43.81,-18.21,9,2,-.038);
 rack(39.38,-12.48,8,2,-.02);
 rack(35.1,-6.5,8);
 rack(35.1,-2.19,8);
 rack(36.6,6.99,5);

 // Concrete shafts have a shallow recessed top and a doorway at deck level.
 function shaft(x,z,w,d,h){
  footing(x,z,w,d);
  mesh(wbox(w,h,d,11),stone,x,deck+h/2,z);
  box(iron,x,z,deck+h+.016,w-.27,d-.27,.038);
  for(let s of [-1,1]){
   box(coping,x+s*(w/2-.12),z,deck+h+.26,.24,d,.52);
   box(coping,x,z+s*(d/2-.12),deck+h+.26,w-.48,.24,.52);
   box(iron,x-.4,z+s*(d/2+.014),deck+1.1,1.16,.07,2.21);
   for(let y of [2.8,h-.75])box(coping,x,z+s*(d/2+.021),deck+y,w,.056,.067)
  }
  // Each shaft has an open service well, cross-beam and ladder.
  box(coping,x,z,deck+h+.368,.138,d-.35,.196);
  for(const s of [-1,1])box(iron,x+s*.28,z-d/2-.155,deck+h*.5+.25,.046,.056,h+.49);
  for(let y=.54;y<h+.54;y+=.36)box(iron,x,z-d/2-.17,deck+y,.619,.057,.037);
  for(let k=0;k<2;k++)box(duct,x+.66+k*.28,z+d/2+.086,deck+h*.5,.104,.112,h)
 }
 shaft(5,-14,4.65,6.43,5.38);
 shaft(32.9,-23.8,4.24,4.26,5.29);
 shaft(32.2,23,4.36,4.5,5.19);

 function cabin(x,z,w,d,h){
  footing(x,z,w,d);
  mesh(wbox(w,h,d,4),C.brick,x,deck+h/2,z);
  box(coping,x,z,deck+.16,w+.13,d+.12,.31);
  for(let s of [-1,1])box(coping,x+s*w/2,z,deck+h-.23,.11,d+.15,.24);
  mesh(wbox(w+.37,.18,d+.38,18),charcoal,x,deck+h+.06,z);
  for(let side of [-1,1]){
   box(coping,x+side*(w/2+.076),z,deck+h+.181,.147,d+.38,.121);
   box(coping,x,z+side*(d/2+.084),deck+h+.181,w+.16,.134,.121)
  }
  for(let side of [-1,1]){
   box(coping,x+side*(w/2-.13),z,deck+h/2,.31,d+.04,h);
   box(iron,x-w*.26,z+side*d/2,deck+1.13,1.48,.14,2.24);
   box(duct,x+w*.15,z+side*(d/2+.045),deck+h-.61,w*.5,.11,.64);
   for(let j=0;j<4;j++)box(iron,x+w*.15,z+side*(d/2+.11),deck+h-.8+.13*j,w*.48,.055,.033)
  }
 }
 cabin(-16.4,-19.7,8.6,8.1,2.78);
 cabin(-10.93,-8.7,4.5,13.9,2.49);
 cabin(6.1,-6.25,6.18,9.1,2.61);
 cabin(29,22.1,2.01,6.23,2.44);
 const vermilion=finish(0xc45133);
 for(const x of [35.7,39.05])for(const z of [-25.8,-21.5])box(iron,x,z,deck+1.32,.088,.088,2.64);
 box(vermilion,37.4,-23.65,deck+2.66,4.34,5.44,.136,.026);
 // Four short service rooms terminate in pairs of insulated ventilation ducts.
 const grating=tex(128,128,(g,w,h)=>{
  g.fillStyle='#383a3c';g.fillRect(0,0,w,h);
  for(let y=3;y<h;y+=7){g.fillStyle='#989b9c';g.fillRect(0,y,w,3)}
  g.strokeStyle='#d3cec1';g.lineWidth=8;g.strokeRect(0,0,w,h)
 });
 const screen=SM({map:grating,roughness:.68});
 function plantRoom(x,z,dir){
  const at=d=>z+dir*d;
  cabin(x,z,5.36,7.45,2.42);
  for(const s of [-1,1]){
   const xx=x+1.24*s;
   box(iron,xx,at(6.15),deck+.13,1.57,4.5,.24);
   box(C.panel,xx,at(6.39),deck+.94,1.46,2.72,1.47);
   box(screen,xx,at(7.77),deck+.94,1.29,1,1.24,0,dir<0?Math.PI:0,0,pane);
   box(duct,xx,at(4.37),deck+1.2,1.01,1.55,.87);
   box(duct,xx,at(8),deck+.79,1.04,.55,.98);
   box(duct,xx,at(8.31),deck+1.42,1.04,1.24,.56,-dir*.32);
   for(const k of [4,4.73,5.94,7.1])box(iron,xx,at(k),deck+(k<5?1.65:1.69),k<5?1.06:1.46,.05,.045)
  }
 }
 plantRoom(-33,-30.6,-1);plantRoom(29,-30.45,-1);
 plantRoom(-34,30.4,1);plantRoom(30.9,30.6,1);
 for(const [x,z] of [[-24,-35],[-23,-26],[-13,-29],[-38,-13],[-27,-12],[-21,-7],[-26,-4],
  [-21,2],[-36,1],[-34,12],[-43,7],[-42,21],[19,-18],[24,-14],[28,-9],[30.5,5],[36,15],[41,26]]){
  footing(x,z,1.19,1.34);
  mesh(wbox(1.19,.572,1.34,5),stone,x,deck+.286,z);
  box(iron,x,z,deck+.629,1.06,1.23,.146);
  box(coping,x,z,deck+.779,1.36,1.51,.17)
 }
 for(const [x,z] of [[-38,-39.45],[-23,-40],[-11,-38],[17,-40],[33.9,-35],[42,-34],
  [-38,40],[-32,40],[-23,40],[-5,41],[-1,41],[2,41],[8,35],[20.4,40],[26.4,40],[33,40],[39,37],[47,26]]){
  footing(x,z,.7,.7,.085);
  box(blue,x,z,deck+.285,.76,.76,.57,0,0,0,cyl);
  box(C.band,x,z,deck+.51,.81,.81,.082,0,0,0,cyl);
  const size=.85+.24*Math.sin(x+z);
  box(C.wood,x,z,deck+.97,.091,.091,.85);
  if(z>34&&x%2===0){
   for(let i=0;i<7;i++){
    const a=i*2.4;
    box(i%2?C.hedge:C.plant,x+.41*Math.cos(a),z-.41*Math.sin(a),deck+1.48,.99,.23,.12,0,a,-.33)
   }
  }else shrub(x,z,deck+.88,size)
 }

 // Drainage channels, paired service runs and small inspection hatches.
 for(const x of [-40,40]){
  run(coping,[x,-33],[x,35],deck+.048,.27,.096);
  run(C.band,[x,-33],[x,35],deck+.107,.095,.024)
 }
 for(const [a,b] of [[[-32,27],[-32,-3]],[[-32,-3],[-12,-3]],[[-8.1,-3],[-8.1,-24]],
    [[-8.1,-24],[29,-24]],[[29,-24],[29,-3]],[[29,-3],[9.24,-3]],[[9.24,-3],[9.24,-20]]]){
  const dx=a[0]===b[0] ? .21 : 0,dz=dx?0:.21;
  for(const s of [-1,1])run(duct,[a[0]+s*dx,a[1]+s*dz],[b[0]+s*dx,b[1]+s*dz],deck+.061,.09,.1)
 }
 for(const [x,z] of [[-3.4,7.1],[-30,-15],[17,-15],[32,13]]){
  disc(coping,x,z,deck+.02,2.56,.047);
  disc(C.pave,x,z,deck+.061,2.38,.064)
 }
 for(const [x,z] of [[-33,23],[-30,-23.8],[25,-17]]){
  box(iron,x,z,deck+.17,2.61,2.91,.34);
  box(coping,x,z,deck+.37,2.85,3.15,.083);
  box(C.steel,x,z,deck+.43,2.5,2.81,.075);
  for(let k=-3;k<=3;k++)box(duct,x+k*.35,z,deck+.52,.076,2.76,.13)
 }
 for(let i=0;i<3;i++){
  const x=27.4+1.46*i;
  box(iron,x,-30,deck+2.94,.073,.073,.8);
  box(C.panel,x,-30,deck+3.39,.73,.73,.087,-1.02,-.22,0,cyl)
 }
 seed=savedSeed;
}

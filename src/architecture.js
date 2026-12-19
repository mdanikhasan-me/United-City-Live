// Entrance elevation, local X positive west, local Z positive toward the field.
{
 const stone=SM({color:0x85878a,roughness:.88}),redStone=SM({color:0x954a3e}),bronzeRail=SM({color:0x272e2e,metalness:.23,roughness:.39});
 const canopy=SM({color:0x608587,roughness:.22,metalness:.19,transparent:true,opacity:.48,side:THREE.DoubleSide,depthWrite:false});
 const B=campusPart;
 const rise=POD+FH,base=.18,mid=(base+rise)/2,X=-2;
 const croton=SM({color:0x663147}),sage=SM({color:0x707e39}),rose=SM({color:0xac3854});
 const stairGlass=SM({color:0x596b70,opacity:.33,side:THREE.DoubleSide,transparent:true,depthWrite:false});
 const redFloor=SM({map:rep(tileTex,28,7),color:0xb3948c,roughness:.88});
 flat(69.5,18.24,redFloor,-4.5,-47.44,base);
 const forecourt=SM({map:rep(paveTex,4,9),color:0x948c80,roughness:.91});
 flat(7.22,17.14,forecourt,-42.86,-46.91,base+.008);
 for(let i=0;i<7;i++)B(C.steel,-45.5+i*1.04,3.91,-41.91,.063,.11,7.38);
 for(let i=0;i<5;i++)B(C.cast,-46.12,.41,-46.25+i*1.32,.4,.72,.4,0,0,0,cyl);
 // Contact shadows span the arcade and the foot of each planted screen.
 const contact=SM({map:tex(256,64,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#171518be');grad.addColorStop(.26,'#1a151654');
  grad.addColorStop(1,'#130f1100');g.fillStyle=grad;g.fillRect(0,0,w,h)
 },false),transparent:true,depthWrite:false,roughness:1});
 const footprint=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 for(const [x,z,w,d] of [[-26.9,-43.3,23.88,3.15],[-3.4,-46.1,24.4,5.69],[19.7,-43.3,21.01,3.26]]){
  B(contact,x,base+.022,z,w,1,d,0,Math.PI,0,footprint);
 }
 // Low planting under the classroom sills. Short gaps preserve the side entries.
 for(const [x,w,z] of [[-34.5,9,-42.45],[-20.3,8.9,-43.68],[26.6,8.8,-43.3],[13.7,7.82,-43.96]]){
  B(C.pot,x,.38,z,w,.52,1.26);
  B(C.reveal,x,.66,z,w-.13,.05,1.1);
  for(let i=0;i<w*2;i++){
   const h=campusVariation(i,x);
   B(i%3?C.hedge:C.plant,x-w/2+.24+.5*i,.79+.18*h,z+.26*Math.sin(i),.86,.4+.57*h,.69,0,i,0,blob)
  }
 }
 // Bike entry, bulletin boards and the low glass awning at the canal corner.
 for(const x of [-44.83,-39.62]){
  for(const z of [-45.4,-38.4])B(C.steel,x,1.93,z,.17,3.82,.19);
  B(C.steel,x,3.86,-41.9,.21,.22,7.24);
 }
 B(canopy,-42.23,3.98,-41.9,5.66,.082,7.32);
 for(let i=0;i<7;i++)B(C.steel,-42.23,3.91,-45.44+i*1.18,5.62,.13,.091);
 for(const x of [10.67,13.35]){
  const notice=tex(256,128,(g,w,h)=>{
   g.fillStyle=x<12?'#34659e':'#243e67';g.fillRect(0,0,w,h);
   g.fillStyle='#e8e6d6';g.font='bold 22px sans-serif';
   g.fillText(x<12?'UIU CAMPUS':'STUDENT LIFE',12,30);
   for(let i=0;i<4;i++){
    g.fillRect(12+i*59,44,51,70);
    g.fillStyle=i%2?'#c18359':'#7a9691';g.fillRect(16+i*59,48,43,26);
    g.fillStyle='#6d7676';for(let k=0;k<4;k++)g.fillRect(16+i*59,80+k*7,42-k*2,2);
    g.fillStyle='#e8e6d6';
   }
  });
  const board=mesh(new THREE.PlaneGeometry(2.56,1.91),SM({map:notice}),x,1.38,-44.88);
  board.rotation.y=Math.PI;
  B(C.steel,x,1.38,-44.8,2.67,2.03,.09);
  for(const dx of [-1.04,1.04])B(C.steel,x+dx,.3,-44.8,.07,.54,.07);
 }
 for(let j=-6;j<=6;j++)B(C.pave,X+j*4.1,.189,-53.26,.153,.02,5.98);
 // The entrance monogram runs along the brick wall and faces the stairs.
 // Its width follows the clear length between the last bench and the pier.
 const monogram=new THREE.ShapePath();
 campusMark(monogram,.044);
 const brushed=tex(128,256,(g,w,h)=>{
  const light=g.createLinearGradient(0,0,0,h);
  for(const [at,color] of [[0,'#c8c8bc'],[.26,'#f4f7f6'],[.54,'#a0acaf'],[.71,'#838889'],[1,'#d8d4c8']])light.addColorStop(at,color);
  g.fillStyle=light;g.fillRect(0,0,w,h);
  for(let y=0;y<h;y++){
   g.fillStyle=y%2?'#ffffff16':'#36312e14';
   g.fillRect(0,y,w*campusVariation(y,27),1);
  }
 });
 const silver=SM({map:brushed,metalness:.43,roughness:.32});
 C.entranceMetal=silver;
 const signZ=-45.29,signX=-14.49,letterHeight=2.27;
 const glyph=new THREE.ExtrudeGeometry(monogram.toShapes(true),{
  depth:.22,curveSegments:12,bevelEnabled:true,bevelSize:.003,bevelThickness:.016,bevelSegments:2
 });
 const glyphPos=glyph.attributes.position;
 for(let i=0;i<glyphPos.count;i++){
  glyph.attributes.uv.setXY(i,glyphPos.getX(i)+.5,glyphPos.getY(i)*2.38+.5);
 }
 const type=mesh(glyph,silver,signX,.533+letterHeight/2,signZ);
 type.scale.set(letterHeight/(.4*S.scale.z),letterHeight/.4,1);
 type.rotation.y=Math.PI/2;
 type.name='Stair-facing UIU';
 B(C.grass,signX+.09,.213,signZ,1.41,.089,6.23);
 B(C.core,signX+.09,.279,signZ,1.23,.069,6.04);
 for(let j=0;j<66;j++){
  const z=signZ-2.94+.09*j;
  B(j%3?C.pave:C.band,signX+.527+.044*Math.cos(j),.344,z,.17,.11,.124,0,j,0,blob);
 }
 B(C.reveal,signX+.09,.334,signZ,.51,.07,5.61);
 B(silver,signX+.09,.437,signZ,.62,.189,5.81);
 for(let j=0;j<4;j++){
  const z=signZ+(j-1.5)*1.52;
  B(C.steel,-14.65,4.21,z,1.62,.066,.071);
  B(bronzeRail,-13.85,4.21,z,.32,.114,.44);
  B(C.lamp,-13.85,4.142,z,.22,.042,.36);
 }
 for(let j=0;j<11;j++){
  const z=signZ+(j-5)*.51;
  B(C.pot,-14.94,.421,z,.37,.32,.37,0,0,0,cyl);
  B(C.hedge,-14.94,.608,z,.49,.47,.53,0,j,0,blob);
 }
 // Twin runs with a generous cross landing. Side stairs have separate dark stringers.
 const tread=.44,runLength=12*tread,footZ=-53.9,landingZ=footZ+runLength+.7,topZ=landingZ+.7+runLength;
 for(let side of [-1,1]){
  // Looking up the stairs from the street, -X is the wide right flight.
  const divider=X+.78,width=4.04-side*.78,x=divider+side*(.26+width/2);
  for(let f=0;f<2;f++){
   const start=footZ+f*(runLength+1.4),h=f?mid:base;
   for(let i=0;i<12;i++){
    const top=h+(i+1)*(rise-base)/24,z=start+(i+.5)*tread;
    B(stone,x,(top+base)/2,z,width,top-base,tread);
    B(C.core,x,top+.008,z-tread/2+.024,width,.019,.044);
    const rim=X+side*4.07;
    B(C.pot,rim,top+.12,z,.344,.24,.344,0,0,0,cyl);
    for(let leaf=0;leaf<3;leaf++){
     const a=leaf*Math.PI*2/3+i;
     B(leaf===1?C.hedge:sage,rim+.092*Math.cos(a),top+.32,z+.092*Math.sin(a),.29,.35,.27,0,a,.5,blob);
    }
    if(side<0){
     B(C.core,divider,(top+base)/2,z,.52,top-base,tread);
     B(C.pot,divider,top+.095,z,.41,.21,.41,0,0,0,cyl);
     B(croton,divider,top+.305,z,.57,.41+.16*campusVariation(i,f),.6,0,i,0,blob);
    }
   }
   for(const edge of [divider+side*.21,X+side*4.31]){
    beam(bronzeRail,edge,h+.99,start,edge,h+rise-mid+.99,start+runLength,.065);
    for(let j=0;j<=3;j++)B(bronzeRail,edge,h+.5+(rise-mid)*j/3,start+runLength*j/3,.052,1.01,.052);
    if(f===0)B(bronzeRail,edge,mid+.99,landingZ,.065,.065,1.41);
   }
  }
  B(stone,x,(mid+base)/2,landingZ,width,mid-base,1.4);
  B(stone,divider+side*.13,(mid+base)/2,landingZ,.26,mid-base,1.4);
  const out=X+side*5.29,length=topZ+52.66;
  for(let j=0;j<24;j++){
   const top=base+(rise-base)*(j+1)/24,z=-52.66+(j+.5)*length/24;
   B(bronzeRail,out,(top+base)/2,z,1.33,top-base,length/24);
   B(C.louver,out,top+.01,z-length/48+.025,1.3,.021,.045)
  }
  for(let k of [-1,1]){
   const edge=out+k*.732,z=topZ-length/2,len=Math.hypot(length,rise-base),angle=-Math.atan2(rise-base,length);
   B(stairGlass,edge,mid+.52,z,.079,.88,len,angle);
   B(bronzeRail,edge,mid+1.05,z,.136,.104,len,angle);
   B(C.band,edge,mid+.09,z,.21,.13,len,angle)
  }
  B(C.frame,X+side*4.46,3.9,-44.82,.46,7.64,.54);
  B(C.steel,X+side*4.46,7.52,-41.38,.2,.27,7.1);
  B(C.frame,X+side*4.46,5.82,-38.65,.32,3.45,3.91);
  B(C.steel,X+side*4.46,7.63,-44.82,.51,.33,1.15);
 }
 // Gallery at the head of the stairs. The doors are set back inside
 // the building and the two flanking approaches continue underneath.
 const canopyY=campusLevel(3)-.34;
 const shadow=SM({color:0x848079,roughness:.91});

 // Match the walk surface and the camera grade at both ends of the lobby.
 function pavedSlope(x,w,z0,z1,y0,y1){
  const length=Math.hypot(z1-z0,y1-y0);
  const strip=mesh(wbox(w,.36,length,4.45),C.lobbyFloor,x,(y0+y1)/2-.18,(z0+z1)/2);
  strip.rotation.x=-Math.atan2(y1-y0,z1-z0);
 }
 const insetTile=SM({map:rep(tileTex,3,8),color:0x644d45,roughness:.91});
 for(const [x,w] of [[-11.91,6.83],[5.24,6.48]]){
  B(insetTile,x,.204,-41.79,w,.052,4.09);
  pavedSlope(x,w,-39.75,-26.98,.23,POD+.016);
  for(const side of [-1,1]){
   const jamb=x+side*(w/2-.56);
   B(C.frame,jamb,2.16,-27.45,1.11,3.79,.37);
   B(C.steel,jamb,2.13,-27.66,.91,2.69,.097);
  }
  B(C.lamp,x,3.69,-27.73,w-2.21,.08,.23);
  for(let j=0;j<3;j++){
   const end=x+(x<0?-1:1)*2.26;
   B(C.wood,end,.72,-40.7+j*3.02,.46,.14,2.13);
   B(C.steel,end,.45,-40.7+j*3.02,.19,.45,1.95);
   B(C.lamp,x,rise-.45,-37+j*3,1.82,.056,.12);
  }
  for(let f=1;f<=2;f++){
   const y=campusLevel(f),edge=f===1?-39.73:-37.93;
   B(shadow,x,y-.22,(edge-27)/2,w,.42,-27-edge);
   B(C.cast,x,y-.13,edge,w,.26,.21);
   B(stairLight,x,y+1.5,-29.4,w,3,.18);
   for(let j=-2;j<=2;j++)B(C.core,x+j*1.17,y+1.6,-29.55,.083,3.19,.11);
   B(bronzeRail,x,y+1.04,edge,w,.081,.086);
   B(C.glass,x,y+.53,edge,w,.99,.043);
   for(let j=-2;j<=2;j++)B(C.steel,x+j*1.23,y+.52,edge,.047,1.04,.07);
  }
 }
 B(shadow,X,rise-.19,(topZ-27)/2,12.99,.38,-27-topZ);
 for(const f of [1,2]){
  const y=campusLevel(f);
  B(C.slab,X,y+.024,-19,5,.048,16.2);
  for(let j=0;j<5;j++){
   const z=-26+j*3.45;
   B(C.reveal,X,y+3.12,z,6.54,.31,.28);
   B(C.lamp,X,y+2.94,z,1.69,.051,.16);
   for(const side of [-1,1])B(C.core,X+side*2.6,y+1.5,z,.36,3,.46);
  }
 }
 B(C.slab,X,canopyY-.06,-33.22,24,.12,13.61);
 for(let j=-5;j<=5;j++){
  B(C.core,X+j*1.14,7.62,-35.2,.102,.24,9.14);
  B(C.lamp,X+j*1.14,7.485,-35.2,.073,.028,8.82);
 }
 for(const s of [-1,1]){
  // Brick-lined returns frame the open approach to the lobby.
  mesh(wbox(.26,6.98,8.69,4),C.brick,X+s*5.93,7.72,-33.96);
  B(C.frame,X+s*5.93,7.73,-38.31,.41,7.13,.39);
 }

 for(const f of [1,2]){
  const y=campusLevel(f);
  for(let side of [-1,1]){
   B(stairLight,X+side*4.18,y+1.54,-29.7,4.5,3.08,.13);
   for(let j=0;j<4;j++)B(C.core,X+side*(1.93+j*1.37),y+1.6,-29.82,.079,3.22,.14);
   B(C.reveal,X+side*1.91,y+1.51,-27.63,.17,3.02,4.32);
  }
  B(C.steel,X,y+3.11,-29.81,12.85,.3,.25);
  B(C.lamp,X,y+3.13,-29.97,2.29,.065,.05);
 }
 B(C.cast,X,7.63,-38,12.83,.29,.31);
 B(bronzeRail,X,8.83,-37.88,12.83,.076,.09);
 for(let j=-4;j<=4;j++)B(bronzeRail,X+j*1.38,8.32,-37.88,.06,1.07,.06);
 B(croton,X+.78,mid+.16,landingZ,.46,.39,1.41);
 for(let x of [-15.48,8.76,-7.46,.65]){
  B(C.cast,x,9.51,-37.85,.48,3.62,.55);
  B(C.frame,x,5.53,-30.68,.6,11.06,.64)
 }
 // A single glass plane falls from the viewer's left (+X) to the right.
 // Its outer edge is skewed in plan as well. Derive every rib endpoint,
 // post and brace from that same surface rather than bending the glass.
 const span=24.28,cx=-3.34,backZ=-38.83;
 const lip=x=>-47.25+(x-cx)*.119;
 const roofY=(x,z)=>canopyY+.07+.039*(x-cx)+.013*(z-backZ);
 function point(u,t){
  const x=cx+span*(u-.5),z=backZ+(lip(x)-backZ)*t;
  return [x,roofY(x,z),z];
 }
 const glassPane=new THREE.PlaneGeometry(span,1),verts=glassPane.attributes.position;
 for(let j=0;j<4;j++)verts.setXYZ(j,...point(j%2,j>>1));
 glassPane.computeVertexNormals();
 mesh(glassPane,canopy,0,0,0).name='Entrance glazing';
 for(let i=0;i<=16;i++){
  const [x,y,z]=point(i/16,1);
  beam(C.steel,x,y-.085,z,x,roofY(x,backZ)-.085,backZ,.073,.165);
 }
 for(let j=0;j<=6;j++){
  const [x,y,z]=point(0,j/6),[X,Y,Z]=point(1,j/6);
  const thick=j===6?.24:.121;
  beam(j===6?C.cast:C.steel,x,y-.118,z,X,Y-.118,Z,.128,thick);
 }
 for(const s of [-1,1]){
  const x=cx+s*(span/2+.11),edge=lip(x),d=-34-edge;
  mesh(wbox(.43,11.35,d,4),C.brick,x,5.79,edge+d/2);
  B(C.frame,x,5.78,edge,.47,11.42,.42);
  for(let j=1;j<=3;j++)B(C.core,x,3.62*j,edge+d/2,.49,.081,d);
  const sx=X+4.46*s,head=roofY(sx,-44.82);
  B(C.frame,sx,(head+7.64)/2,-44.82,.46,head-7.64,.54);
  beam(C.steel,sx,roofY(sx,backZ)-.18,backZ,sx,roofY(sx,lip(sx))-.18,lip(sx),.184,.23);
  for(const z of [lip(sx)+.07,-42.65])beam(C.steel,sx,head-1.38,-44.82,sx,roofY(sx,z)-.16,z,.18);
  B(C.lamp,sx,head-.32,-42.64,.094,.061,3.32,-.013);
  B(C.grass,X+7.2*s,.206,-50.57,.42,.09,11.41);
 }
 // Circular planters along the tiled arrival apron.
 for(const x of [X-6.77,X+.78,X+6.77]){
  B(redStone,x,.37,-55.08,2.16,.42,2.16,0,0,0,cyl);
  B(C.hedge,x,.68,-55.08,2.03,.65,2.03,0,0,0,blob);
  for(let i=0;i<19;i++){
   const a=2.4*i,r=.217*Math.sqrt(i);
   const u=x+r*Math.cos(a),z=-55.08+r*Math.sin(a),y=1.25-.6*r*r;
   B(i%2?C.hedge:sage,u,y,z,.64,.61,.58,0,a,0,blob);
   if(i%3!==1)B(rose,u,y+.25,z,.25,.2,.24,0,a,0,blob);
  }
 }
 // Field side. The left entrance stays at grade. Only the right approach rises.
 const level=rise;
 const soffit=SM({color:0x888781,roughness:.94});
 const rails=SM({color:0x454d4f,metalness:.25,roughness:.54});
 const safetyGlass=SM({color:0x344542,opacity:.22,transparent:true,depthWrite:false,roughness:.24,side:THREE.DoubleSide});
 const hedge=SM({color:0x475e24,roughness:.99});
 function beam(m,x,y,z,X,Y,Z,width,height=width){
  const d=new THREE.Vector3(X-x,Y-y,Z-z),len=d.length();
  const rot=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),d.normalize()));
  B(m,(x+X)/2,(y+Y)/2,(z+Z)/2,width,height,len,rot.x,rot.y,rot.z)
 }
 function rail(x,y,z,X,Y,Z){
  const steps=Math.ceil(Math.hypot(x-X,z-Z)/1.85);
  beam(rails,x,y+1.06,z,X,Y+1.06,Z,.068);
  for(let i=0;i<=steps;i++){
   const f=i/steps;B(rails,x+(X-x)*f,y+(Y-y)*f+.53,z+(Z-z)*f,.058,1.06,.062)
  }
  beam(safetyGlass,x,y+.56,z,X,Y+.56,Z,.038,.92)
 }
 // Recess the slab edges and model both switchback stairs as connected flights.
 for(let [a,b]of [[-21,-6],[10,19]]){
  const x=(a+b)/2,w=b-a,outer=a<0?a+2.05:b-2.05,dir=a<0?1:-1;
  const stairZ=a<0?27.74:24.92,inner=stairZ-.75;
  // One shared, splayed balcony per court. Clear both flights between
  // the return and the rear corridor for the full rise of each stair.
  const outerZ=a<0?32.75:29.02,innerZ=stairZ+2.3;
  const ledge=new THREE.Shape([
   [a,innerZ],[b,innerZ],[b,outerZ],[x,outerZ-1.15],[a,outerZ]
  ].map(([u,z])=>new THREE.Vector2(u,-z)));
  const slab=new THREE.ExtrudeGeometry(ledge,{depth:.21,bevelEnabled:false}).rotateX(-Math.PI/2);
  // Two recessed stair courts. Preserve the view into the hall around
  // each core instead of closing the entire opening with a flat wall.
  for(const side of [-1,1]){
   B(C.inside,x+side*w*.46,20,19.45,.58,39.4,8.18);
   B(C.reveal,x+side*w*.24,20.12,17.32,.52,39,.73)
  }
  for(let k of [-1,1])B(C.frame,x+k*(w/2-.34),18.56,outerZ-.37,.54,37.12,.56);
  for(let f=1;f<=10;f++){
   const y=POD+f*FH;
   if(f===1&&a<0){
    // The return landing bridges the walk, leaving the hall open above.
    B(soffit,a+3,y-.18,(inner+19.32)/2,6,.35,inner-19.32);
    B(soffit,x+3,y-.18,inner-1.01,w-6,.35,2.02);
    rail(a+6,y,19.32,a+6,y,inner-2.02);
    rail(a+6,y,inner-2.02,b,y,inner-2.02);
   }else B(soffit,x,y-.18,(inner+19.32)/2,w,.35,inner-19.32);
   B(C.reveal,x,y-.2,inner,w,.29,.23);
   // Keep the first mezzanine clear of infill over the double-height hall.
   if(f>1||a>0){
    for(const side of [-1,1]){
     const leaf=x+side*w*.38;
     B(stairLight,leaf,y+1.64,16.22,w*.2,3.28,.15);
     for(const end of [-1,1])B(C.frame,leaf+end*w*.1,y+1.65,16.24,.13,3.3,.29);
     B(C.steel,x+side*w*.18,y+1.18,16.39,1.22,2.36,.16);
    }
    rail(a+.16,y,18.4,b-.16,y,18.4);
   }
   B(shadow,x,y+FH-.39,(16.57+inner)/2,w,.1,inner-16.57);
   if(f!==1||a>0)B(C.lamp,x+(f%2?1:-1)*w*.25,y+3.13,inner-.47,1.72,.17,.073);
   for(let k of [-1,1])if(f>1||a>0||k<0)B(C.frame,x+k*w*.246,y+1.68,21,.16,3.45,.24);
   if(f===10){
    B(soffit,x,y-.18,inner+1.57,w,.35,3.14);
    continue;
   }
   mesh(slab,soffit,0,y-.21,0);
   for(const side of [-1,1]){
    const u=x+side*(w/2-.21),v=x;
    const za=outerZ,zb=outerZ-1.15;
    beam(C.cast,u,y-.18,za,v,y-.18,zb,.39,.29);
    rail(u,y,za,v,y,zb)
   }
   const gap=outer+dir*.82;
   B(soffit,(gap+outer-dir*2.05)/2,y-.15,stairZ+.78,2.87,.3,3.13);
   for(let j=0;j<2;j++){
    const u=outer+dir*.82,v=outer+dir*(w-3.42),x1=j?v:u,x2=j?u:v;
    const z=stairZ+j*1.56,h=y+j*FH/2;
    B(soffit,(x1+x2)/2,h+.74,z,Math.hypot(x2-x1,1.8),.18,1.5,0,0,Math.atan(1.8/(x2-x1)));
    for(let k=0;k<10;k++){
     const t=(k+.5)/10;
     B(soffit,x1+(x2-x1)*t,h+(k+.5)*.18,z,Math.abs(x2-x1)/10+.015,.18,1.49)
    }
    beam(rails,x1,h+1,z+.736,x2,h+2.8,z+.736,.067);
    for(let k=0;k<=5;k++)B(rails,x1+(x2-x1)*k/5,h+.47+.36*k,z+.736,.044,.97,.052);
    const landing=x2+(j?-dir:dir)*.77;
    if(j===0){
     B(soffit,landing,h+1.66,z+.78,1.58,.28,3.13);
     rail(landing-.77,h+1.8,z+2.3,landing+.77,h+1.8,z+2.3)
    }
   }
   if(f===1)continue;
   const face=a<0?b-1.12:a+1.02;
   const back=a<0?32.28:28.65;
   B(soffit,face,y-.17,(37.15+back)/2,2.04,.31,37.15-back);
   B(C.pot,face,y+.2,36.82,1.81,.35,.48);
   for(let j=0;j<4;j++)B(C.hedge,face-.64+j*.43,y+.39-.08*(j%2),37.06,.59,.41+.26*(j%2),.52,0,j,0,blob)
  }
 }
 for(const x of [-5.78,3.19]){
  B(C.frame,x,3.91,42.69,.61,7.82,.69);
  B(C.frame,x,3.88,36.5,.61,7.76,.62);
  B(C.slab,x,7.54,39.54,.65,.54,6.81)
 }
 B(C.frame,-1.25,7.49,42.7,9.53,.59,.72);
 B(soffit,-1.25,7.57,39.1,9.13,.27,7.3);
 for(const side of [-1,1]){
  B(C.steel,-1.25+side*3.31,5.87,34.76,2,3.24,.17);
  B(C.core,-1.25+side*2.3,5.87,32.42,.18,3.24,4.86);
 }
 // Recess the gallery above the pedestrian entrance.
 const deck=level;
 B(soffit,6.25,level-.23,37.49,25.5,.3,12.14);
 B(soffit,-13.75,level-.2,33.5,14.5,.4,4.16);
 B(C.frame,6.25,level-.19,43.55,25.5,.37,.24);
 rail(-20.69,level,35.63,-6.49,level,35.63);
 rail(-6.5,level,35.63,-6.5,level,43.62);
 // Bake the falloff under the overhang into the paving instead of adding lights.
 const shadedPaving=SM({roughness:.9,map:tex(512,128,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#303b40');grad.addColorStop(.58,'#747c7b');grad.addColorStop(1,'#cbc9c2');
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  g.fillStyle='#191f251e';
  for(let x=0;x<w;x+=16)g.fillRect(x,0,1,h);
  for(let y=0;y<h;y+=16)g.fillRect(0,y,w,1)
 })});
 B(shadedPaving,6.25,level-.04,37.49,25.5,.08,12.14);
 B(redFloor,7.81,deck+.018,37.11,8.21,.035,10.75);
 B(C.lawn,-17.39,.16,40.21,6.31,.09,6.8);
 B(C.grass,15.54,deck+.014,39.9,5.99,.04,6.54);
 B(soffit,6.77,7.63,33.75,6.53,.34,4.81);
 for(const x of [3.88,9.72])B(C.frame,x,5.99,35.89,.46,3.58,.48);
 B(stairLight,6.8,5.88,31.56,6.48,3.36,.17);
 for(let i=0;i<6;i++)B(rails,4.04+i*1.09,5.91,31.69,.065,3.26,.09);
 // Each lobby pane uses one bay of the glazing atlas. Applying the
 // complete atlas to a single pane would show a miniature facade.
 const lobbyPanel=unit.clone();
 const uv=lobbyPanel.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,(4+uv.getX(i))/campusAtlas.columns,(7+uv.getY(i))/campusAtlas.rows);
 for(let x of [-1,7,15]){
  B(C.galWin,x,2,36.17,8,3.75,.17,0,0,0,lobbyPanel);
  for(let j=-2;j<=2;j++)B(rails,x+j*1.6,2.03,36.32,.082,3.8,.13);
  B(C.lamp,x,3.82,39.8,1.65,.05,.21)
 }
 B(shadedPaving,6.25,.11,40.48,25.5,.14,8.93);
 for(let x of [-6.22,3.62,12.41,18.71])B(C.frame,x,2,42.71,.48,4,.56);
 for(const [a,b] of [[-6.48,7.21],[11.39,18.72]])rail(a,deck,43.62,b,deck,43.62);
 for(const x of [-17.33,15.89]){
  B(stone,x,.28,45.85,5.92,.38,3.75);
  B(C.darkGlass,x,.47,45.85,5.65,.12,3.5);
  for(let j=-3;j<=3;j++)B(C.frame,x+j*.79,.56,45.85,.155,.16,3.51)
 }
 // Shear the middle run along X. Every tread shares the full horizontal
 // edge of the next one, including the two straight runs at either end.
 function run(x0,x1,z0,z1,y0,y1,n,w){
  const step=(z0-z1)/n,dx=(x1-x0)/n;
  const tread=dx?unit.clone().applyMatrix4(new THREE.Matrix4().set(
   1,0,-dx/w,0, 0,1,0,0, 0,0,1,0, 0,0,0,1
  )):unit;
  for(let i=0;i<n;i++){
   const top=y0+(i+1)*(y1-y0)/n,x=x0+i*dx,z=z0-i*step;
   B(stone,x+dx/2,top/2,z-step/2,w,top,step,0,0,0,tread);
   B(C.band,x+dx*.07,top+.005,z-.022,w,.013,.044)
  }
 }
 // A full-width entrance stays open under the field canopy. Carry the
 // paving past the stairs to the hall and recess glazing to either side.
 const walkY=.14;
 const walkway=SM({map:rep(paveTex,4.5,3),roughness:.85});
 flat(10.36,7.1,walkway,-10.09,49.57,walkY,Math.PI/2);
 mesh(wbox(7.12,.34,8.94,4.45),C.lobbyFloor,-10.09,walkY-.17,39.94);
 mesh(wbox(15,.34,9.61,4.45),C.lobbyFloor,-13.5,walkY-.17,30.715);
 pavedSlope(-13.5,15,19.32,25.93,POD+.016,walkY);
 for(let z of [36.84,40.47,43.59])B(redStone,-10.09,walkY+.004,z,7.09,.008,.14);
 const awningY=4.12;
 for(let j=0;j<8;j++)B(C.louver,-13.675+j*1.022,awningY-.086,41.91,.073,.105,12.92);
 for(let i=0;i<11;i++){
  B(canopy,-10.1,awningY,36.04+i*1.17,7.14,.053,1.144);
  B(C.louver,-10.1,awningY-.135,36.63+i*1.17,7.34,.108,.08);
 }
 for(let x of [-13.68,-6.51]){
  for(let z of [35.64,41.8,48.28])B(C.frame,x,awningY/2,z,.16,awningY,.155);
  B(C.louver,x,awningY-.18,41.91,.144,.23,12.96);
  B(C.frame,x,1.98,35.43,.36,3.92,.46);
  for(const z of [32.48,27.61,23.47])B(C.frame,x,2.13,z,.43,4.16,.46);
 }
 B(C.galWin,-17.48,1.96,35.43,6.95,3.62,.12,0,0,0,lobbyPanel);
 B(C.louver,-17.48,2.93,35.54,6.98,.097,.14);
 for(let j=0;j<=5;j++)B(C.frame,-20.89+j*1.38,1.94,35.53,.083,3.64,.105);
 for(const x of [7.31,8.4])B(C.louver,x,5.39,31.81,.059,.72,.075);
 for(const z of [34.97,32.14,30.58,26.1])B(C.lamp,-10.09,3.746,z,2.22,.059,.146);
 // A glass return and a low sill run under the landing beside the passage.
 for(const x of [-13.68,-6.51]){
  B(C.slab,x,.274,31.36,.29,.27,8.13);
  B(stairGlass,x,1.96,31.36,.054,3.18,8.13);
  B(C.core,x,2.99,31.36,.095,.081,8.13);
  for(let j=0;j<6;j++)B(C.steel,x,2.04,27.35+1.56*j,.09,3.49,.09);
  for(const z of [35.05,29.31,26.82]){
   const px=x+(x<-10?.71:-.71);
   B(C.core,px,.467,z,.58,.654,.58);
   for(let j=0;j<6;j++)B(j%2?C.plant:C.hedge,px+.19*Math.cos(j),.924+.18*Math.sin(j),z+.19*Math.sin(j),.41,.56,.39,0,j,.39,blob);
  }
 }

 for(const z of [33.5,29.93,26.61]){
  B(C.core,-16.56,.34,z,.73,.39,2.02);
  B(C.wood,-16.56,.58,z,.82,.13,2.09);
 }
 // The narrower approach has a wide foot, a shallow diagonal and a short top flight.
 const foot=5.98,head=9.3,width=4.18;
 B(stone,5.23,.125,53.88,5.68,.22,1.74);
 run(foot,foot,53.01,51.31,.235,1.115,5,width);
 run(foot,head,51.31,45.61,1.115,3.415,13,width);
 run(head,head,45.61,43.56,3.415,deck,5,width);
 // Clipped terraces follow the diagonal without intruding on the stair.
 function bed(left,right,z0,z1,y,dx=0,side=0){
  const w=right-left,d=z0-z1;
  for(const [m,inset,height,top] of [[stone,0,y,y],[C.lawn,.105,.064,y+.046]]){
   const g=new THREE.BoxGeometry(w-2*inset,height,d-2*inset);
   const pos=g.attributes.position;
   for(let i=0;i<pos.count;i++)if(pos.getX(i)*side>0){
    pos.setX(i,pos.getX(i)+dx*(.5-pos.getZ(i)/d))
   }
   g.computeVertexNormals();
   mesh(g,m,(left+right)/2,top-height/2,(z0+z1)/2)
  }
 }
 for(let i=0;i<4;i++){
  const z=51.31-i*1.425,x=foot+i*.83,y=.91+i*.565;
  bed(2.72,x-width/2,z,z-1.425,y,.83,1);
  bed(x+width/2,13.65,z,z-1.425,y,.83,-1)
 }
 bed(2.72,7.21,45.61,43.6,3.23);
 bed(11.39,13.65,45.61,43.6,3.23);
 bed(-6.39,2.72,51.31,44.55,.41);
 bed(-6.39,3.89,53.03,51.31,.29);
 bed(-21.1,-13.79,54.21,47.87,.31);
 bed(13.65,20.8,54.21,47.87,.31);
 bed(8.07,13.65,54.21,51.31,.31);
 for(let s of [-1,1]){
  B(C.lawn,28.6*s,.16,48.18,15,.11,11.21);
  B(C.lawn,17.08*s,.14,44.94,6.74,.096,5.97);
  for(let j=0;j<10;j++)B(C.pave,26.15*s,.23,43.1+j*1.12,1.04,.034,.84)
 }
 for(const [x,z,w] of [[-2.04,54.08,8.79],[13.98,54.08,11.84],[-17.5,54.08,7.05]]){
  B(hedge,x,.43,z,w,.39,.56);
  for(let i=0;i<w/.5;i++)B(C.hedge,x-w/2+.25+i*.5,.64,z,.79,.4,.62,0,i,0,blob)
 }
 for(const [x,z] of [[-17.31,50.4],[-1.87,48.3],[10.31,52.5],[17.3,50.4]]){
  B(C.pot,x,.46,z,2.1,.15,2.1,0,0,0,cyl);
  for(let i=0;i<20;i++){
   const angle=2.4*i,r=.22*Math.sqrt(i);
   B(i%3?C.plant2:C.plant,x+Math.cos(angle)*r,.92-.25*r,z+Math.sin(angle)*r,.71,.83-.35*r,.66,0,angle,0,blob)
  }
 }
}

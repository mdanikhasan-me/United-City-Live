// Entrance elevation, local X positive west, local Z positive toward the field.
// A repeated falloff on the landings replaces a bank of individual fixtures.
const stairLight=SM({color:0x343b41,roughness:.43,emissiveMap:tex(256,64,(g,w,h)=>{
 g.fillStyle='#192127';g.fillRect(0,0,w,h);
 for(const x of [39,125,217]){
  const spot=g.createRadialGradient(x,8,2,x,12,55);
  spot.addColorStop(0,'#ffe4a9');spot.addColorStop(1,'rgba(222,171,113,0)');
  g.fillStyle=spot;g.fillRect(0,0,w,h)
 }
})});
{
 const stone=SM({color:0xc3c1b5,roughness:.82}),redStone=SM({color:0x954a3e}),bronzeRail=SM({color:0x272e2e,metalness:.23,roughness:.39});
 const canopy=SM({color:0x487574,roughness:.17,metalness:.26,transparent:true,opacity:.48,side:THREE.DoubleSide,depthWrite:false});
 const B=campusPart;
 const rise=POD+FH,base=.18,mid=(base+rise)/2,X=-2;
 const redFloor=SM({map:rep(tileTex,23,7),roughness:.88});
 flat(58,16.75,redFloor,1,-48.15,base);
 for(let j=-6;j<=6;j++)B(stone,X+j*4.1,.189,-53.37,.08,.02,6.15);
 // Twin runs with a generous cross landing. Side stairs have separate dark stringers.
 const tread=.44,runLength=12*tread,footZ=-53.9,landingZ=footZ+runLength+.7,topZ=landingZ+.7+runLength;
 for(let side of [-1,1]){
  const x=X+side*2.28;
  for(let f=0;f<2;f++){
   const start=footZ+f*(runLength+1.4),h=f?mid:base;
   for(let i=0;i<12;i++){
    const top=h+(i+1)*(rise-base)/24,z=start+(i+.5)*tread;
    B(stone,x,(top+base)/2,z,4.04,top-base,tread);
    B(C.band,x,top+.008,z-tread/2+.024,4.04,.019,.044);
    if(side<0){
     B(C.hedge,X,top+.095,z,.45,.26,tread);
     if(i%2===0)B(C.plant,X,top+.16,z,.47,.4,.96,0,0,0,blob)
    }
   }
   B(C.core,X+side*.256,h+(rise-base)/4+.11,start+runLength/2,.104,.26,
     Math.hypot(runLength,rise-mid),-Math.atan2(rise-mid,runLength))
  }
  B(stone,x,(mid+base)/2,landingZ,4.04,mid-base,1.4);
  const out=X+side*5.29,length=topZ+52.66;
  for(let j=0;j<24;j++){
   const top=base+(rise-base)*(j+1)/24,z=-52.66+(j+.5)*length/24;
   B(bronzeRail,out,(top+base)/2,z,1.33,top-base,length/24);
   B(C.louver,out,top+.01,z-length/48+.025,1.3,.021,.045)
  }
  for(let k of [-1,1]){
   const edge=out+k*.732,z=topZ-length/2,len=Math.hypot(length,rise-base),angle=-Math.atan2(rise-base,length);
   B(C.darkGlass,edge,mid+.52,z,.127,.88,len,angle);
   B(bronzeRail,edge,mid+1.05,z,.136,.104,len,angle);
   B(C.band,edge,mid+.09,z,.21,.13,len,angle)
  }
  B(C.frame,X+side*4.46,3.9,-44.82,.32,7.64,.32);
  B(C.steel,X+side*4.46,7.52,-43.89,.2,.27,8.07);
  B(C.frame,X+side*4.46,5.82,-38.65,.32,3.45,3.91);
  B(C.steel,X+side*4.46,7.63,-44.82,.51,.33,1.15);
  for(let f=3;f<13;f++)for(let j of [1.57,3.27]){
   B(C.pot,X+j*side,POD+f*FH+.275,-40.17,.45,.55,.45);
   B(C.plant2,X+j*side,POD+f*FH+.84,-40.17,.64,.88,.67,0,0,0,blob)
  }
 }
 // Open lower entries, shaded lobbies, benches and glazing below the upper deck.
 for(const [x,w]of [[-11.91,6.83],[5.24,6.48]]){
  B(C.slab,x,rise+FH-.24,-34.4,w,.48,14.98);
  B(C.darkGlass,x,9.41,-39.35,w-.24,3.12,.14);
  for(let j=-2;j<=2;j++)B(C.steel,x+j*1.24,9.37,-39.48,.09,3.27,.16);
  B(bronzeRail,x,rise-.065,-33.48,w,.13,12.7);
  B(C.slab,x,rise-.24,-33.48,w,.22,12.7);
  B(C.darkGlass,x,1.94,-27.36,w,3.5,.18);
  // Street-level and upper landings are distinct and open to the stair court.
  B(C.darkGlass,x,5.81,-35.58,w,3.42,.21);
  B(bronzeRail,x,3.86,-39.82,w,.19,.31);
  B(bronzeRail,x,5.08,-39.82,w,.094,.14);
  B(C.glass,x,4.52,-39.82,w,1.11,.057);
  for(let j=-2;j<=2;j++){
   B(C.steel,x+1.22*j,4.42,-39.82,.078,1.28,.071);
   B(C.steel,x+1.22*j,5.94,-35.79,.104,3.43,.18);
   B(C.louver,x+1.22*j,2.01,-33.7,.09,3.46,.11)
  }
  for(let s of [-1,1]){
   B(C.frame,x+s*(w*.5-.26),3.9,-39.63,.36,7.7,.47);
   B(C.darkGlass,x+s*w*.359,1.91,-33.58,w*.255,3.44,.2);
   B(C.lamp,x+s*1.12,3.53,-38.14,1.52,.051,.18)
  }
  for(let k=-2;k<=2;k++){
   B(C.steel,x+k*1.26,1.92,-27.49,.09,3.56,.15);
   B(C.lamp,x+k*1.18,3.73,-37.4,.48,.056,.18)
  }
  B(stone,x,.176,-36.93,w,.14,18.91);
  for(let j=0;j<6;j++)B(C.louver,x,3.72,-31-j*1.62,w-.21,.11,.15);
  for(let j=0;j<3;j++){
   B(C.wood,x+(x<0?-1:1)*2.26,.69,-40.7+j*3.02,.46,.14,2.13);
   B(C.steel,x+(x<0?-1:1)*2.26,.46,-40.7+j*3.02,.19,.45,1.95)
  }
 }
 B(C.slab,X,rise-.19,(topZ-28)/2,12.99,.38,-28-topZ);
 B(C.darkGlass,X,rise+1.74,-32.84,12.76,3.52,.15);
 B(C.darkGlass,X,rise+FH+1.74,-38.45,8.15,3.52,.15);
 for(let j=-3;j<=3;j++)B(C.steel,X+j*1.23,rise+FH+1.74,-38.57,.08,3.52,.15);
 B(C.slab,X,rise+FH-.2,-39.13,8.98,.4,2.32);
 for(let j=0;j<12;j++){
  B(C.louver,X,rise+3.08,-33.6-j*.54,8.34,.144,.12);
  if(j%3===0)B(C.lamp,X,rise+2.99,-33.6-j*.54,4.98,.058,.093)
 }
 for(let x of [-5.49,-2.44,-1.56,1.49])B(C.panel,x,rise+1.21,-33.12,.068,1.51,.091);
 B(C.steel,X,rise+3.03,-33,12.81,.12,.26);
 B(C.hedge,X,mid+.11,landingZ,.46,.38,1.41);
 for(let j=-5;j<=5;j++)B(C.frame,X+j*1.22,rise+1.74,-32.94,.096,3.52,.15);
 for(let x of [-15.48,8.76]){
  B(C.frame,x,5.72,-41.72,.6,11.35,.64);
  B(C.frame,x,5.72,-30.68,.6,11.35,.64)
 }
 // Sloping front fascia and tapering glass panes follow the two brick returns.
 const span=24.28,cx=-3.34;
 for(let i=0;i<18;i++){
  const x=cx-span/2+(i+.5)*span/18,d=7.16-(x-cx)*.119;
  B(canopy,x,7.73,-40.24-d/2,span/18-.018,.064,d);
  B(C.steel,x-.66,7.66,-40.24-d/2,.065,.154,d)
 }
 for(let j=0;j<=5;j++)B(C.steel,cx,7.62,-40.24-j*1.432,span,.17,.077,0,-Math.atan(.119*j/5));
 B(C.band,cx,7.56,-47.4,24.47,.23,.223,0,-.11844);
 for(let s of [-1,1]){
  const x=cx+s*(span/2+.11);
  mesh(wbox(.43,11.35,13.12,4),C.brick,x,5.79,-40.73);
  B(C.frame,x,5.78,-47.33,.47,11.42,.42);
  for(let j=1;j<=3;j++)B(C.band,x,3.62*j,-40.76,.49,.081,13.09)
 }
 for(let s of [-1,1]){
  const x=X+7.2*s;
  B(C.grass,x,.206,-50.57,.42,.09,11.41);
  for(let i=0;i<5;i++)B(C.pave,x+s*1.44,.207,-46.71+i*1.1,2.31,.043,.97)
 }
 for(let x of [X-6.32,X+6.32]){
  B(redStone,x,.65,-55.34,1.4,.95,1.26);
 }
 // Field side. The left entrance stays at grade. Only the right approach rises.
 const level=rise;
 const soffit=SM({color:0x767878,roughness:.94}),shade=SM({color:0x343c3b,roughness:.85});
 const rails=SM({color:0x454d4f,metalness:.25,roughness:.54});
 const safetyGlass=SM({color:0x70a6a3,opacity:.42,transparent:true,depthWrite:false,roughness:.24,side:THREE.DoubleSide});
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
  B(shade,x,21.6,19.4,w,42,.24);
  for(let k of [-1,1])B(C.frame,x+k*(w/2-.34),18.56,30.18,.54,37.12,.56);
  for(let f=1;f<=10;f++){
   const y=POD+f*FH;
   B(soffit,x,y-.18,23.41,w,.35,8.18);
   B(C.frame,x,y-.2,27.51,w,.34,.2);
   B(stairLight,x,y+1.64,20.86,w,3.28,.15);
   B(C.lamp,x+(f%2?1:-1)*w*.25,y+3.22,26.91,1.72,.17,.073);
   for(let k of [-1,1])B(C.frame,x+k*w*.246,y+1.68,21,.16,3.45,.24);
   if(f===10)continue;
   rail(a+.3,y,27.51,b-.3,y,27.51);
   for(let j=0;j<2;j++){
    const u=outer+dir*.82,v=outer+dir*(w-3.42),x1=j?v:u,x2=j?u:v;
    const z=28.58+j*1.56,h=y+j*FH/2;
    B(soffit,(x1+x2)/2,h+.74,z,Math.hypot(x2-x1,1.8),.18,1.5,0,0,Math.atan(1.8/(x2-x1)));
    for(let k=0;k<10;k++){
     const t=(k+.5)/10;
     B(soffit,x1+(x2-x1)*t,h+(k+.5)*.18,z,Math.abs(x2-x1)/10+.015,.18,1.49)
    }
    beam(rails,x1,h+1,z+.736,x2,h+2.8,z+.736,.067);
    for(let k=0;k<=5;k++)B(rails,x1+(x2-x1)*k/5,h+.47+.36*k,z+.736,.044,.97,.052);
    const landing=x2+(j?-dir:dir)*.77;
    B(soffit,landing,h+1.66,29.36,1.58,.28,3.13);
    rail(landing-.77,h+1.8,30.88,landing+.77,h+1.8,30.88)
   }
   if(f===1)continue;
   const face=a<0?b-1.12:a+1.02;
   B(C.slab,face,y-.17,33.8,2.04,.31,6.7);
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
 B(C.darkGlass,-1.25,5.87,34.76,8.69,3.24,.17);
 for(let i=-3;i<=3;i++)B(rails,-1.25+i*1.17,5.83,34.94,.069,3.25,.18);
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
 B(C.darkGlass,6.8,5.88,31.56,6.48,3.36,.17);
 for(let i=0;i<6;i++)B(rails,4.04+i*1.09,5.91,31.69,.065,3.26,.09);
 for(let x of [-1,7,15]){
  B(C.darkGlass,x,2,36.17,8,3.75,.17);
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
 // A flush, paved walk continues through the canopy to the ground-floor doors.
 const walkY=.14;
 const walkway=SM({map:rep(paveTex,4.5,3),roughness:.85});
 flat(10.36,7.1,walkway,-10.09,49.57,walkY,Math.PI/2);
 const landing=SM({color:0x357770,roughness:.77});
 B(landing,-10.09,walkY-.08,39.94,7.12,.16,8.9);
 for(let z of [36.84,40.47,43.59])B(redStone,-10.09,walkY+.003,z,7.09,.006,.19);
 for(let j=0;j<8;j++)B(C.louver,-13.675+j*1.022,3.41,41.91,.073,.105,12.92);
 for(let i=0;i<11;i++){
  B(canopy,-10.1,3.51,36.04+i*1.17,7.14,.061,1.144);
  B(C.louver,-10.1,3.37,36.63+i*1.17,7.34,.108,.08)
 }
 for(let x of [-13.68,-6.51]){
  for(let z of [35.64,41.8,48.28])B(C.frame,x,1.78,z,.16,3.36,.155);
  B(C.louver,x,3.33,41.91,.144,.23,12.96)
 }
 B(C.darkGlass,-13.78,1.96,35.43,14.31,3.62,.12);
 for(let j=0;j<=10;j++)B(C.frame,-20.89+j*1.43,1.94,35.53,.083,3.64,.105);
 B(C.steel,-10.09,3.04,35.54,7.14,.097,.18);
 for(const x of [-10.89,-9.46,7.31,8.4]){
  const ground=x<0;
  B(C.louver,x,ground?1.27:5.39,ground?35.63:31.81,.059,.72,.075)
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

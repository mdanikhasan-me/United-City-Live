// The cross streets are mapped. Individual lots and buildings between
// them are illustrative infill, kept back from both carriageways.
const districtSolids=[];
{
 const stations=mapData.lBlock;
 const mainX=n=>{
  let i=1;while(stations[i][1]<n)i++;
  const [x,y]=stations[i-1],[u,v]=stations[i];
  return x+(u-x)*(n-y)/(v-y)
 };
 let state=15839;
 const sample=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const tones=[0x748859,0x929651,0x65814a,0x898c59,0x76864c,0xa59876,0x617e52,0x879959,0x9d9261].map(c=>paint('Plot',c));
 const facades=[joint,cement,limestone,ochre,cement,precast];
 const lots=site('Northern lots'),detail=site('Northern detail');
 const occupied=[...mapData.skyline,...mapData.linkLots].filter(p=>p[1]>900);
 for(const side of [-1,1]){
  const cuts=mapData.crossStreets.filter(p=>p[1]===side);
  for(let i=1;i<cuts.length;i++){
   const [lo,,a]=cuts[i-1],[hi,,b]=cuts[i];
   const outer=side<0?236:331,angle=(a+b)*.5;
   const housing=sample()*.48+.15;
   for(let left=42;left<outer-12;){
    const width=Math.min(outer-left,19+sample()*26),offset=(left+width/2)*side;
    left+=width;
    const south=lo+offset*Math.tan(a*rad),north=hi+offset*Math.tan(b*rad);
    const depth=Math.min(56,north-south-14-Math.abs(a-b)*width*rad);
    if(depth<9)continue;
    const x=mainX((lo+hi)*.5)+offset,y=(south+north)*.5;
    const tone=tones[Math.floor(sample()*tones.length)];
    lots(tone,x,y,-.071,width-1.2,depth,.022,angle);
    const near=occupied.some(([u,v,w,d])=>Math.abs(u-x)<w*.61+width/2&&Math.abs(v-y)<d*.61+depth/2);
    if(near)continue;
    if(sample()<housing){
     const w=Math.min(width-5,10+sample()*9),d=Math.min(depth-3,10+sample()*9);
     const h=3.1*(1+Math.floor(sample()**1.5*7));
     lots(facades[Math.floor(sample()*facades.length)],x,y,h/2-.06,w,d,h,angle);
     lots(sample()<.18?teal:joint,x,y,h,w+.47,d+.47,.31,angle);
     lots(cement,x-w*.25,y,h+.75,w*.32,d*.37,1.55,angle);
     districtSolids.push([x,y,w,d,h,angle]);
     for(let z=1.82;z<h;z+=3.1){
      for(const k of [-1,1]){
       const s=k*d*.499;
       detail(glass,x-s*Math.sin(angle*rad),y+s*Math.cos(angle*rad),z,w*.82,.16,1.22,angle)
      }
     }
    }else{
     const count=1+Math.floor(sample()*5);
     for(let j=0;j<count;j++){
      const e=x+(sample()-.5)*(width-6),n=y+(sample()-.5)*(depth-5),h=4+sample()*6;
      lots(leaves[j],e,n,h*.71,h*.79,h*.75,h*.65,angle,blob);
      detail(wood,e,n,h*.29,.35,.35,h*.64)
     }
    }
   }
  }
 }
}
// The west opening faces the hospital side lane. The red sheet-metal
// wings enclose a paved courtyard. Sizes are estimates from the aerial scale.
const canteenPoint=(e,n,h)=>hospitalPoint(70+e,-57.5+n,h);
const canteenOrigin=canteenPoint(0,0,0),canteenFloor=.165;
{
 const b=site('Canteen',...canteenOrigin.slice(0,2),10);
 const sheet=paint('Red steel',0x992d24,.56,.24),rib=paint('Folded seam',0xbf4833,.48,.23);
 const tile=paint('Floor tile',0xd6cbb7),frost=paint('Frosted panels',0xabc4bf);
 function block(x,y,w,d,h){
  const [u,v]=canteenPoint(x,y,0);
  districtSolids.push([u,v,w,d,h,10])
 }
 b(pavers,0,0,.015,16.3,20.5,.3);
 b(pavers,-14.25,-5.34,.02,12.3,3.3,.24);
 // Back and side walls, corrugations, and folded roof edges.
 function wall(x,n,len,side=false,window=false){
  const a=side?90:0;
  const span=(m,u,z,l,h,t=.12)=>b(m,x+(side?0:u),n+(side?u:0),z,l,t,h,a);
  span(sheet,0,.69,len,1.05);span(sheet,0,2.89,len,.62);
  if(window){
   for(const k of [-1,1])span(sheet,k*(len+1.25)/4,1.9,(len-1.25)/2,1.39);
   span(lit,0,1.9,1.26,1.39,.13);
   for(const k of [-1,1]){
    span(chalk,k*.62,1.9,.06,1.45,.17);
    span(chalk,0,1.9+k*.685,1.27,.063,.17)
   }
   span(chalk,0,1.9,.044,1.38,.157)
  }else span(sheet,0,1.9,len,1.39);
  for(let u=-len/2+.11;u<len/2;u+=.265){
   if(window&&Math.abs(u)<.7)continue;
   span(rib,u,1.68,.057,3.01,.163)
  }
  block(x,n,side?.14:len,side?len:.14,3.2)
 }
 function roof(x,n,w,d){
  b(sheet,x,n,3.24,w+.25,d+.24,.14);
  for(let u=-w/2;u<=w/2;u+=.38)b(rib,x+u,n,3.325,.046,d+.27,.06);
  for(const s of [-1,1])b(edge,x+s*w/2,n,3.21,.075,d+.25,.121)
 }
 wall(-8,5.28,9.44,true);wall(-8,-1.52,4.16,true,true);wall(-8,-8.63,2.74,true,true);
 wall(0,10,16);wall(0,-10,16);wall(8,0,20,true);
 wall(-6.75,-3.59,2.5);wall(-5.5,1.26,9.7,true,true);
 wall(-3,-7.26,10,false,true);
 roof(-6.75,1.3,2.5,9.8);roof(0,8.04,16,3.92);
 roof(5,-.59,6,13.34);roof(0,-8.63,16,2.74);
 // Inward-folding gate leaves on the two returns, with a clear central aisle.
 for(const s of [-1,1]){
  const n=-5.43+s*1.78;
  b(sheet,-7.22,n,1.67,1.58,.075,3);
  for(let i=0;i<6;i++)b(rib,-7.22,n, .21+i*.575,1.62,.116,.065);
  for(const k of [-1,1])b(edge,-7.22+k*.78,n,1.66,.065,.105,3.05)
 }
 b(tile,5,-.58,.165,5.96,13.3,.035);
 for(let i=0;i<10;i++)b(joint,2.05+i*.6,-.58,.184,.013,13.3,.004);
 for(let j=-7;j<=6;j+=.61)b(joint,5,j,.184,5.9,.012,.004);
 // Red mullions, translucent eye-level bands and clear clerestories.
 for(let i=0;i<=8;i++){
  const n=-7.25+i*1.665;
  b(rib,2,n,1.68,.11,.085,3.03);
  if(i===8||i===1||i===5)continue;
  for(const z of [.73,1.32])b(frost,2,n+.83,z,.046,1.59,.521);
  block(2,n+.83,.05,1.6,2);
  b(edge,2,n+.83,.24,.09,1.62,.11)
 }
 for(const z of [2.38,3.07])b(rib,2,-.59,z,.1,13.35,.091);
 for(const n of [-4.76,1.91]){
  b(teal,1.52,n,.185,.84,1.63,.038);
  for(const s of [-1,1])b(brass,2.1,n+s*.73,1.37,.067,.047,.53)
 }
 // Kitchen faces the court, leaving the staff aisle behind the counter.
 b(tile,-1.75,9.84,1.58,12.34,.14,2.74);
 for(let i=-5;i<=6;i+=1.58){
  b(edge,i,9.69,1.91,1.42,.18,1.29);
  b(lit,i,9.55,1.88,1.31,.12,1.17)
 }
 b(sheet,-1.75,6.27,.54,7.4,1.03,.75);block(-1.75,6.27,7.4,1.03,1.21);
 b(tile,-1.75,6.27,.94,7.55,1.13,.102);
 for(const x of [-5.43,-1.33,1.95])b(rib,x,6.15,1.69,.12,.12,3.05);
 for(const x of [-4.67,-3.49,-2.31]){
  b(oil,x,6.24,1.01,.91,.91,.084,0,cyl);
  b(brass,x,6.24,1.075,.73,.73,.102,0,cyl);
  b(precast,x,6.24,1.25,.81,.81,.33,0,cyl);
  b(edge,x,6.24,1.41,.866,.866,.054,0,cyl);
  b(copper,x,6.24,1.437,.74,.74,.018,0,cyl);
  for(const k of [-1,1])b(edge,x+k*.45,6.24,1.30,.184,.112,.08)
 }
 b(tin,-.87,6.24,1.40,.523,.523,.85,0,cyl);
 b(edge,-.87,6.24,1.84,.56,.56,.046,0,cyl);
 b(brass,-.87,5.93,1.26,.09,.23,.076);
 for(let i=0;i<3;i++){
  b(edge,.65,6.21,1.02+i*.31,1.84,.775,.047);
  for(let j=0;j<4;j++)b(i===1?saffron:chalk,.06+j*.39,6.06,1.11+i*.31,.29,.28,.151,0,cyl6)
 }
 for(const x of [-.24,1.53])for(const n of [5.85,6.53])b(edge,x,n,1.34,.06,.06,.82);
 for(const x of [-4.67,-2.31]){
  b(tin,x,7.08,3.42,.397,.397,2.11,0,cyl);
  b(edge,x,7.08,4.25,.449,.449,.07,0,cyl);
  b(sheet,x,7.08,4.59,.62,.62,.21,0,cone)
 }
 b(tin,-3.5,6.63,2.79,3.95,1.61,.36);
 b(edge,-3.5,6.63,2.61,3.99,1.67,.09);
 // Individual chairs and settings along the windows.
 for(const x of [3.53,6.55])for(const n of [-5.48,-2.36,.76,3.88]){
  b(tile,x,n,.961,2.12,.91,.083);
  b(edge,x,n,.558,.143,.14,.77);b(edge,x,n,.22,1.46,.51,.061);
  for(const s of [-1,1]){
   b(chalk,x+s*.51,n,1.034,.356,.356,.038,0,cyl);
   b(saffron,x+s*.51,n,1.069,.22,.23,.06,0,blob);
   b(tin,x+s*.246,n+.23,1.123,.109,.109,.191,0,cyl6);
   for(const k of [-1,1]){
    const e=x+s*.51,y=n+k*.82;
    b(joint,e,y,.62,.52,.49,.09);b(joint,e,y+k*.236,.909,.52,.077,.52);
    for(const f of [-1,1])b(edge,e+f*.211,y,.412,.055,.389,.47)
   }
  }
  b(lantern,x,n,3.094,1.33,.147,.04)
 }
 // Festoon cables droop from the raised centre pole to the eaves.
 b(rib,-1.91,-.86,2.54,.094,.094,4.87,0,cyl);
 for(const [x,n] of [[-5.49,-3.54],[-5.49,1],[-5.49,6.1],[-1.36,6.1],[2,6.1],[2,.61],[2,-3.87],[2,-7.25],[-2,-7.25],[-7.91,-7.25]]){
  const angle=Math.atan2(n+.86,x+1.91),len=Math.hypot(n+.86,x+1.91),count=Math.ceil(len/.82);
  const z=t=>4.93-1.78*t-1.48*t*(1-t);
  for(let i=0;i<count;i++){
   const u=(i+.5)/count,dh=z((i+1)/count)-z(i/count);
   const e=-1.91+u*(x+1.91),y=-.86+u*(n+.86),h=z(u);
   b(edge,e,y,h,Math.hypot(len/count,dh)+.016,.024,.024,angle/rad,unit,-Math.atan2(dh,len/count)/rad);
   b(edge,e,y,h-.083,.033,.033,.162);
   b(lantern,e,y,h-.199,.112,.112,.172,0,round)
  }
 }
 for(const [x,n] of [[-5.1,-2.9],[-5.1,-1],[-5.1,1.46],[1.54,4.92],[1.52,-6.46],[-8.4,-3.16]]){
  b(ochre,x,n,.358,.423,.423,.39,0,cyl);
  for(let j=-2;j<=2;j++)b(leaves[j+2],x+j*.089,n,.82,.23,.41,.67,j*36,blob,j*25)
 }
 for(const n of [-8,-5,0,4,8])gardenTree(b,11.56,n,4.2+Math.sin(n),n*72);
 finish()
}

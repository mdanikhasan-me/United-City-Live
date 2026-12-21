// West parking court. The projecting galleries start above the through aisle.

const parkingLanes=Array.from({length:5},(_,i)=>({
 x:-46.12+1.85*i,n:-46.24,direction:i<2?1:-1
}));
{
 const p=site('Bike park',19.45,-104.16,12.95),c=Math.cos(12.95*rad),s=Math.sin(12.95*rad);
 // The structural frame belongs to the academic wing even when the
 // bikes, flowers and other fine parking details are out of range.
 const frame=site('Parking structure',19.45,-104.16,12.95);
 const paving=SM({map:tex(512,512,(g,w,h)=>{
  g.fillStyle='#82786b';g.fillRect(0,0,w,h);
  for(let j=0;j<24;j++)for(let i=-1;i<=12;i++){
   const a=122+rand()*25;g.fillStyle='rgb('+a+','+(a-8)+','+(a-24)+')';
   g.fillRect((i+.5*(j%2))*w/12+1,j*h/24+1,w/12-1.7,h/24-1.6)
  }
 }),roughness:.92});paving.name='Parking pavers';
 const bump=paint('Safety amber',0xc48339);
 const pave=(x,n,w,l)=>p(paving,x,n,.125,1,1,1,0,wbox(w,.162,l,3.1));
 pave(-41.9,-46.7,12.31,17.22);
 pave(-41.9,34.4,12.31,11.86);
 // Shared surface with a soft contact band under the brick arcade.
 const garageFloor=SM({map:tex(256,512,(g,w,h)=>{
  const wash=g.createLinearGradient(0,0,w,0);
  wash.addColorStop(0,'#71695e');wash.addColorStop(.18,'#8b8176');
  wash.addColorStop(.68,'#a19a8c');wash.addColorStop(1,'#aaa394');
  g.fillStyle=wash;g.fillRect(0,0,w,h);
  for(let i=0;i<4700;i++){
   g.fillStyle=i%2?'#fffde81d':'#41392c20';g.fillRect(campusVariation(i,5)*w,campusVariation(i,6)*h,1.6,1.6);
  }
 }),roughness:.92});
 garageFloor.map.repeat.y=5;
 frame(garageFloor,-41.9,-4.82,.091,12.31,66.61,.23);
 for(let j=-37;j<29;j+=4.42)p(joint,-41.9,j,.209,12.31,.018,.005);
 // Screen wall continues down to the parking slab. Map brick in metres,
 // including the low courses between columns.
 frame(C.brick,-36.35,-.31,4.05,1,1,1,0,wbox(.42,7.84,76.32,4));
 for(let j=-36;j<38;j+=8.1){
  frame(C.cast,-36.59,j,4.05,.19,.32,7.8);
  p(grille,-36.91,j,3.81,.71,.06,.043);
  p(oil,-37.17,j,3.88,.35,.18,.105);
  p(C.lamp,-37.17,j,3.82,.26,.105,.021);
 }
 // The front row carries the brick screens. Beams return to the inner wall.
 for(const [x,j] of parkingPiers){
  frame(patina,x,j,4,.59,.68,7.9);
  frame(patina,(x-36.17)/2,j,7.39,Math.abs(x+36.15)+.5,.65,.54);
  p(grille,-37,j,7.1,1.54,.12,.12);p(lantern,-37.66,j,7,.36,.38,.09);
  frame(precast,x,j,.55,.77,.92,.69)
 }
 for(const [x,n] of parkingPiers){
  const span=-36.36-x;
  frame(C.cast,x+span/2,n,4.42,span,.35,.37);
  p(grille,x-.37,n,3.69,.86,.075,.065);
  p(grille,x-.81,n,3.75,.41,.24,.11);
 }
 // Split-level ramp protected by concrete walls. Depth is estimated from the visible entry.
 const zTop=.19,zBottom=-3.38,y0=-54.97,y1=-36.15,L=y1-y0;
 const slope=Math.atan2(zTop-zBottom,L)/rad;
 p(cement,-31.6,(y0+y1)/2,(zTop+zBottom)/2-.121,5.62,Math.hypot(L,zTop-zBottom),.24,0,unit,0,slope);
 p(edge,-31.6,-35.29,-1.57,5.52,.44,3.81);
 p(oil,-31.6,-32.81,-3.52,5.52,6.97,.25);
 for(let sign of [-1,1]){
  const x=-31.6+sign*2.77;
  p(precast,x,-45.44,-1.21,.36,19.12,3.91);
  for(let i=-54;i<=-37;i+=2.1)p(edge,x,i,1.26,.07,.079,1.22);
  p(edge,x,-45.45,1.88,.08,19.11,.09);
  for(let i=0;i<7;i++)p(lantern,x-sign*.22,-52+i*2.43,.405-i*.46,.18,.46,.16)
 }
 for(let i=0;i<40;i++)p(i%2?joint:precast,-31.61,y0+i*L/40,zTop-i*3.57/40+.03,5.08,.072,.032);
 p(glass,-31.7,-41.34,4.24,7.88,10.93,.132);
 for(let i=1;i<6;i++)p(grille,-35.64+1.31*i,-41.34,4.32,.057,10.91,.069);
 for(let j=-46;j<=-36.8;j+=1.32)p(grille,-31.7,j,4.16,8.06,.136,.22);
 for(let h of [-35.64,-27.79]){p(grille,h,-41.32,4.17,.185,11.08,.26);for(let n of [-45.91,-37.53])p(grille,h,n,2.14,.15,.15,4.28)}
 sign(p,'P    ↓',-31.59,-46.8,3.53,5,.18,0,'#f1f6f9','#24495e');
 // Five short barrier arms, each with a return stand, matching the
 // owner's entrance photo. The clear aisle is between the two rows.
 for(const {x,n:armLine,direction} of parkingLanes){
  p(precast,x,armLine,.285,.64,.61,.16);
  p(bump,x,armLine,.862,.42,.46,1.01);
  p(edge,x,armLine,1.378,.46,.48,.077);
  const reader=armLine-direction*1.14;
  p(edge,x,reader,.82,.104,.104,1.13);
  p(edge,x-.066,reader,1.29,.248,.23,.343);
  p(chalk,x-.202,reader,1.283,.033,.19,.187);
  p(teal,x-.225,reader,1.287,.027,.107,.093);
  for(const s of [-1,1]){
   p(edge,x,armLine+s*.236,.903,.29,.025,.33);
   p(chalk,x,armLine+s*.25,.972,.174,.012,.025);
   p(chalk,x,armLine+s*.25,.865,.112,.012,.074)
  }
  const rest=x-1.52;
  p(C.core,rest,armLine-.05,.33,.24,.25,.25);
  p(C.band,rest,armLine-.05,.776,.076,.086,.7);
  p(C.band,rest+.066,armLine-.05,1.17,.073,.084,.205,0,unit,-41);
  p(joint,x,armLine-1.04,.227,.51,2.4,.038);
  for(let k=0;k<4;k++)p(bump,x,armLine-.46-k*.5,.25,.36,.14,.014);
 }
 // The garden is inside the fence. Keep a clipped hedge on the parking
 // edge, two thin wires, roses and the distinctive row of raised topiary.
 const start=-54.9,end=40.3,mid=(start+end)/2,length=end-start;
 p(leaves[3],-49.95,mid,.135,3.79,length,.21);
 p(wood,-49.66,mid,.236,.81,length,.032);
 p(C.core,-48.07,mid,.226,.17,length,.29);
 border(p,-48.43,mid,.59,length,.66,.76,90);
 for(let n=start;n<=end;n+=3.15)p(grille,-48.14,n,.637,.03,.035,.85);
 for(const h of [.75,1.02])p(edge,-48.14,mid,h,.023,length,.022);
 for(let j=0;j<30;j++){
  const n=start+1.55+3.15*j;
  p(wood,-51.03,n,.78,.081,.081,1.21,0,cyl6);
  p(leaves[j%3],-51.03,n,1.43,1.34,1.49,.65,0,bush);
  if(j%5===2)gardenTree(p,-50.46,n-1.21,4.86+.5*Math.cos(j),j*113);
  for(let i=0;i<3;i++){
   const t=n+i-.87+.39*Math.cos(i*7+j*3),x=-49.66+.21*Math.sin(j+i),height=.32+.57*campusVariation(i,j);
   p(leaves[1],x,t,.23+height*.5,.056,.065,height,0,cyl6);
   for(const side of [-1,1]){
    p(leaves[i+1],x+.12*side,t-.1*side,.17+height*.69,.25,.45,.16,j*22,blob,side*32);
    p(leaves[0],x-.08*side,t+.12*side,.18+height*.44,.23,.35,.13,j*37,blob,-side*19);
   }
   if((i+j)%5!==1)p((i+j)%4?flower:salmon,x,t,.26+height,.153,.165,.136,j*45,blob);
  }
 }
 // Screen between the field and parking with a brick guard post.
 campusFence(p,-51.86,40.3,-35.72,40.3);
 p(C.brick,-50.12,42.12,1.49,1,1,1,0,wbox(2.06,3,1.91,4));
 p(C.cast,-50.12,42.12,3.05,2.59,2.48,.16);
 for(const x of [-50.51,-49.77])p(glass,x,41.13,1.963,.665,.098,1.43);
 let parkedBike=0;
 function bike(e,n,a){
  const x=19.45+e*c-n*s,y=-104.16+n*c+e*s;
  rand();
  parkVehicle(commuterBikes[parkedBike++%commuterBikes.length],x,y,12.95+a,.207)
 }
 // Break the rows at the pier feet and leave the apron clear of bikes.
 for(const outer of [false,true]){
  for(let j=0;j<61;j++){
   const n=-39.2+j*1.23,x=(outer?-46.59:-38.03)+.22*Math.sin(j*3.7);
   if((j+Number(outer)*3)%9===0||j%13===5)continue;
   if(parkingPiers.some(([u,v])=>Math.abs(x-u)<1.65&&Math.abs(n-v)<1.12))continue;
   if(outer&&n>28||!outer&&n<-36)continue;
   p(bump,x,n-.58,.214,2.05,.058,.011,outer?8:-9);
   bike(x,n,outer?rr(69,92):rr(-112,-85))
  }
 }
 for(const [x,y,a,k] of mapData.traffic)if(k===7)rand();
 finish()
}

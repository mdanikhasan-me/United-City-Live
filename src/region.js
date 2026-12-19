// District pass. Supplemental meshes are kept in named collections for editing.
{
seed=3403;
const lot=site('District plots'),wall=site('District walls'),vine=site('District planting');
const tile=paint('District laterite',0x96573f),bamboo=paint('District bamboo',0xb79763),jadeTin=paint('District green',0x336b56,.64,.27),tarp=paint('District construction net',0x22816e),oxide=paint('District weathered steel',0x905245,.75,.27);
const cement2=veneer('District plaster',0xd1c4af,512,128),sandstone=veneer('District sandstone',0xb9785c,512,128),clad=veneer('District slab',0xbababa,256,128);
const gate=paint('District rails',0x313937,.39,.44),parapet=paint('District stone',0xd6d4c5),facing=paint('District tile',0xcab098);
const tint=veneer('District glass',0x527783,256,256,true),shade=veneer('District smoked',0x263842,256,256,true);
const garden=paint('District hedge',0x345423),grassVar=[0x748c45,0x557c2d,0x8d8f49,0x6b8833,0xa59a66,0x407632].map((k,i)=>paint('District field '+i,k));
const cane=new THREE.ConeGeometry(.5,1,4);
const span=(b,m,x0,y0,x1,y1,z,w,h)=>b(m,(x0+x1)/2,(y0+y1)/2,z,Math.hypot(x1-x0,y1-y0),w,h,Math.atan2(y1-y0,x1-x0)/rad);
const gardenWall=(b,x0,y0,x1,y1,h=1.72)=>{
 span(b,cement2,x0,y0,x1,y1,h/2,.22,h);span(b,clad,x0,y0,x1,y1,h+.061,.35,.14);
 const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/3.67);
 for(let i=0;i<=n;i++)b(parapet,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,h*.55,.35,.35,h*1.1)
};

// The hall perimeter is closed. Cars parallel park between the wall and UIU Road.
{
 const lot=site('Hall curb',19.45,-104.16,12.95);
 gardenWall(lot,-20.26,-78.35,-50.52,-78.15);
 gardenWall(lot,-50.52,-78.15,-51.74,-124.63);
 gardenWall(lot,-51.74,-124.63,-49.96,-124.63);
 for(const [i,[x,y,a]] of mapData.privateCars.entries()){
  const b=site('Private cars',x,y,a);
  realCar(b,i===1||i===5?1:0,[silk,chalk,edge,bronze,silk,roofRed,chalk][i])
 }
 for(const x of [-47,-38,-31,-23])gardenTree(lot,x,-79.81,4.14+.71*Math.cos(x),x*13)
}
for(const [x,y,X,Y] of mapData.fieldRing){
 const l=Math.hypot(X-x,Y-y),angle=Math.atan2(Y-y,X-x)/rad;
 const b=site('Field boundary',(x+X)/2,(y+Y)/2,angle);
 b(tile,0,0,.265,l+.021,.259,.55);b(clad,0,0,.595,l+.035,.306,.099);
 b(parapet,-l/2,0,.953,.175,.194,1.907);
 for(let z of [.77,1.82])b(gate,0,0,z,l+.032,.063,.07);
 for(let j=1;j<12;j++)b(gate,-l/2+l*j/12,0,1.289,.039,.044,1.19)
}
for(const [x,y,a,d,k] of mapData.walls){
 const z=k===0?.48:k===1?1.62:k===2?.3:k===3?1.73:k===4?1.26:.73;
 const b=site('District walls',x,y,a);
 if(k===0&&y>144&&x< -47)continue;
 b(k===3||k===0?tile:cement2,0,0,z*.5,d,.246,z);
 b(clad,0,0,z+.065,d,.295,.14);
 b(parapet,d*.5,0,z*.54,.297,.296,z*1.11);
 if(k===0||k===2||k===5){
  const h=k===2?1.77:1.04;
  b(gate,d*.5,0,z+h*.5,.073,.077,h);
  b(gate,0,0,z+h,d,.07,.087);
  if(k===0)for(let i=1;i<=12;i++)b(gate,-d*.5+i*d/12,0,z+h*.5,.039,.037,h);
  else b(gate,0,0,z+h*.5,d,.076,.062)
 }
}
for(const [x,y,w,d,a,i] of mapData.plots){
 const b=site('District plots',x,y,a);
 b(grassVar[i],0,0,-.017,w,d,.11);
 let n=Math.ceil(w/2.5);
 for(let j=0;j<n;j++)b(grassVar[(i+2)%6],j*w/n-w*.5+.18,0,.057,.351,d-.56,.078);
 for(let k of [-1,1])b(grassVar[0],0,k*d*.5,.086,w,.71,.22)
}
for(const [x,y,z] of mapData.reed){
 const c=grassVar[rand()*4|0];
 for(let i=0;i<3;i++)vine(c,x+rr(-.19,.19),y+rr(-.18,.18),z*.39,.174,.19,z*rr(.85,1.22),rand()*360,cane,rr(-31,31))
}
// Unfinished reinforced concrete frames, completed residential pairs and site compounds.
for(const [x,y,w,d,a,n,k] of mapData.towers){
 const b=site('District site '+Math.abs(Math.round(x)),x,y,a),h=n*3.01;
 b(clad,0,0,.065,w+1.95,d+1.68,.206);
 if(k===2){
  for(let j=0;j<=n;j++){
   const z=j*3.01;
   b(clad,0,0,z+.21,w,d,.31);
   if(j===n)break;
   for(let col=0;col<=4;col++){
    const xx=(col-2)*(w-.72)/4;
    for(let yy of [-1,0,1])b(joint,xx,yy*(d*.5-.4),z+1.66,.4,.48,3);
    if(col<4)for(let yy of [-1,1]){
     if(j>=n-2||rand()<.29)continue;
     const mid=xx+w*.126;
     b(umber,mid,yy*(d*.5-.52),z+1.1,w*.248,.22,1.54);
     b(umber,mid+w*.074,yy*(d*.5-.52),z+2.32,w*.088,.206,1.34);
     if(j%3===0)b(cement2,mid,yy*(d*.5-.52),z+2.87,w*.25,.25,.24)
    }
   }
   for(let side of [-1,1]){
    b(clad,0,side*(d/2-.21),z+2.88,w,.39,.32);
    if(j===n-1)for(let col=0;col<8;col++)b(oxide,-w*.46+col*w/8,d*side*.46,h+.91,.047,.047,1.91)
   }
  }
  b(clad,-w*.29,0,h/2,3.6,5,h+1.38);
  if(x<0){
   for(let j=0;j<=7;j++)b(bamboo,-w*.48+j*w*.14,-d*.5-.54,h/2,.098,.11,h+2.81);
   for(let i=1;i<=n;i++)b(bamboo,0,-d*.5-.48,i*3,1.04*w,.11,.11);
   for(let j=0;j<5;j++)b(tarp,-w*.41+j*w*.139,-d*.5-.59,h*.73,w*.131,.062,h*.45-j*.76);
   if(n>11){
    for(let t of [-1,1])for(let v of [-1,1])b(saffron,1+t*.73,v*.73,h*.76,.137,.14,h*1.52);
    for(let i=0;i<h*1.51;i+=1.8){b(saffron,1,0,i,1.49,1.46,.103);b(saffron,1,.69,i+.88,2.27,.11,.097,0,unit,i%3.6<1.8?50:-50)}
    b(saffron,4,0,h*1.5,39,.91,.73);b(joint,-13,0,h*1.5-.75,4.62,1.46,1.55);
    b(grille,21,0,h*1.31,.039,.047,h*.38)
   }
  }
 }else if(k===1){
  const shift=(n%3-1)*.105*w;
  for(let side of [-1,1]){
   let X=side*w*.275;
   b(sandstone,X,0,h*.5,w*.417,d,h);
   for(let f=0;f<n;f++){
    let z=3.01*f;
    b(clad,X,0,z+.22,w*.46,d+1.22,.31);
    for(let j=0;j<3;j++)for(let dir of [-1,1]){
     const xx=X+(j-1)*w*.118;
     b(j%2?shade:tint,xx,dir*(d*.5+.06),z+1.67,.094*w,.17,1.78);
     b(gate,xx,dir*(d*.5+.21),z+1.78,.059,.08,1.83);
    }
    b(tint,X+side*w*.21,0,z+1.61,.18,d*.62,1.82);
    b(grille,X,-d*.5-.89,z+1.07,w*.385,.082,.064);
    b(clad,X,-d*.5-.47,z+.21,w*.41,1.37,.28);
    for(let i=0;i<11;i++)b(gate,X+(i-5)*w*.037,-d*.5-.89,z+.71,.039,.044,.86);
    if(f%3===0)b(leaves[2],X,-d*.5-.65,z+.65,w*.19,.61,.8,0,crown)
   }
   for(let dx of [-.211,.211])b(parapet,X+dx*w,0,h*.51,.59,d+1.34,h*1.02)
  }
  b(clad,0,0,h*.51,w*.21,d*.73,h*1.02);b(shade,0,d*.375,h*.5,w*.13,.2,h*.97);
  b(garden,0,0,h+.13,w*.88,d*.88,.21);
  b(cement2,shift,0,h+1.59,w*.33,d*.35,3.16);
  for(let j=-2;j<=2;j++)b(C.solar,shift+j*1.46,0,h+3.42,1.39,4,.16,0,unit,0,-9)
 }else{
  b(tile,0,0,h/2,w,d,h);
  for(let k of [-1,1]){
   b(jadeTin,0,k*d*.266,h+.51,w+.9,d*.58,.23,0,unit,0,10*k);
   for(let i=0;i<n;i++)b(shade,0,k*d*.502,i*3.01+1.71,w*.8,.21,1.79)
  }
 }
}
// Hospital planter terrace, paving, service joints and screen reveals.
{
 const b=hospital('District hospital');
 for(let side of [-1,1]){
  const top=side<0?23.28:19.54;
  b(sandstone,side*11.1,-31.02,top+(38-top)/2,4.46,.47,38.12-top);
  b(parapet,side*20.2,-31.45,38.04,34.97,1.04,.44);
  for(let i=0;i<5;i++){
   const z=top+i*3.78;
   if(z<38.5)b(parapet,side*11.1,-31.31,z,4.55,.104,.24)
  }
  for(let x=5.1;x<37;x+=4.6){
   b(parapet,side*x,-31.59,top+.15,3.9,.47,.28);
   for(let r=0;r<6;r++)b(garden,side*(x+r*.41),-31.58,top+.47,.681,.45,.63,0,blob)
  }
  for(let j=0;j<11;j++){
   b(cement2,42.96*side,-20,2+j*3.73,.57,12,3.64);
   for(let k=-4;k<=4;k+=1)b(joint,side*43.275,-20+k,2+j*3.73,.092,.027,3.7);
   for(let ix=0;ix<3;ix++)b(tint,side*43.35,-19.02+ix*.66,2+j*3.73,.14,.58,2.18)
  }
 }
 for(let i=0;i<47;i++){
  const x=rr(-28,-7),y=rr(-35.3,-33);
  b(i%2?clad:cement2,x,y,.157,.74,.64,.025)
 }
}
// Fine stone panelization, upper screens, column bases, courtyard lighting and entrance gateway.
{
 const b=site('District mosque',-156,95,-6.67);
 for(let s of [-1,1]){
  b(ivory,s*24.89,0,24.39,.62,50.94,.54);
  b(cement2,0,s*25.57,23.97,50.74,.19,.37);
  b(clad,0,s*25.13,24.35,50.91,1.33,.28);
  b(gate,25.84,s*20.73,13.25,.83,.21,21.56);
  for(let i=-15;i<=15;i++)b(amber,i,s*25.78,19.95,.08,.09,.13);
  for(let j=0;j<20;j++){

   b(clad,25.81,s*23.68,2.76+j*1.03,.024,3.06,.037)
  }
  for(let i=0;i<12;i++)b(grille,-30+s*.42,i*1.66-9.1,19.25,.41,.13,1.34);
  if(s===1){
   b(parapet,25.36,0,24.87,1.9,32,.45);
   for(let i=0;i<19;i++)b(gate,26.14,-15.3+i*1.7,25.58,.15,.47,1.11)
  }
 }
 for(let j=0;j<8;j++){
  b(wood,30+j*.29,0,1.8-j*.16,.24,1.57,.04);
  b(bronze,22.23,31,1.32+j*.124,5.87-j*.12,5.87-j*.12,.137,0,tall)
 }
 // The gate spans only the side driveway. Both posts are outside its curbs.
 const g=site('District gate',-109.15,132,17.35);
 for(let i of [-1,1]){
  g(cement2,4.5*i,0,2.05,.76,.92,4.1);
  g(gate,4.51*i,0,4.1,.91,1.05,.24);
  g(roofRed,5.95*i,-3,.52,2,.67,.95);
  for(let j=0;j<3;j++)g(chalk,i*(5.39+j*.57),-3,.55,.22,.74,.81)
 }
 g(parapet,0,0,4.34,10.87,1.03,.62)
}
// UIU field gate, roof services, cantilevered wall strips, perimeter, seating and drop-off.
{
 const b=site('District UIU',19.45,-104.16,12.95);
 for(let si of [-1,1]){
  for(let u of (si===1?[-32,28]:[-36,13,30])){
   b(clad,u,si*25,48,3.75,2.4,.48);
   b(oxide,u,si*25,48.43,3.7,2.28,.39);
   for(let i=0;i<4;i++)b(gate,u-1.37+.89*i,si*25,48.7,.66,1.82,.26);
   b(clad,u,si*25+1.17,48.94,3.62,.098,1.04)
  }
  for(let j=0;j<=13;j++){
   const z=.69+j*3.59;
   if(j!==13)for(let x of [-34,-28,28,34]){
    const n=si*39.06;
    if(j<10){
     b(grille,x,n,z+1.79,.07,.09,3.07);
     b(clad,x,n,z+.43,1.45,.26,.123)
    }
   }
  }
  if(si===1)for(let n of [-32,-12,4,23]){
   const e=(n===-32?42.1:n===4?48.6:45.13)*si;
   b(cement2,e,n,24.3,.49,.62,48.65)
  }
  for(let j=0;j<11;j++){
   let x=-36+7.23*j;
   if(si===1&&x> -24&&x<24)continue;
   b(gate,x,si*39.76,48.45,.091,.13,1.81);
   b(tin,x,si*39.76,49.29,7.23,.141,.19)
  }
 }
 for(let j of [2,3,10,11,12,13]){
  b(clad,-35+j*5.4,-45.5,.31,4.95,1.6,.22);
  for(let i=0;i<4;i++)b(tile,-35+j*5.4+i*.57,-43.5,.31,.54,2,.19)
 }
 for(let t of [0,1,2])for(let i=3;i<17;i++){
  b(tile,-37+4.6*i,-51+t*.71,.195,4.54,.64,.117)
 }
 const g=site('District monument',-81,144,10);
 g(parapet,0,0,5.2,1.45,1.09,10.41);g(parapet,0,0,10.61,2.12,1.54,2.6);
 const mark=SM({map:roofSignTex(),roughness:.45});mark.name='District insignia';
 g(mark,0,.81,10.56,2,.11,.73);
 for(let i=0;i<2;i++)g(parapet,2.62+i*.67,0,2.5,.25,.53,5);

}
// High polymer shade, painted vault ribs, village verandas and a timber spectator rail.
{
 const b=site('District sports hall',7.467,-211.352,12.95);
 for(let k of [-1,1]){
  for(let n=0;n<16;n++){
   b(sandstone,13.16*k,n*1.43-10.71,4.14,.23,1.32,7.9);
   b(tin,13.36*k,n*1.43-10.71,7.58,.18,1.31,1.14);
   b(gate,13.17*k,n*1.43-10.66,8.99,.12,.085,.35)
  }
  for(let e=-12;e<=12;e+=1.5)b(clad,e,k*12.4,4.21,.14,.3,8.41);
  for(let e=-12;e<=12;e+=1.5)b(shade,e,k*12.41,7.2,1.27,.12,1.72)
 }
 for(let j=0;j<11;j++){
  const t=j/5-1;
  b(tin,t*12.41,0,9.36+2.93*(1-t*t*.816),.061,25.5,.11)
 }
 const lane=site('District lane',32,-285,12);
 for(let k=0;k<8;k++){
  lane(tile,-9+k*2.64,5.68,.148,2.48,2.1,.12);
  lane(gate,-9+k*2.64,4.28,1.16,.13,.17,2.31)
 }
 const shelter=site('District stands',189,163,7);
 for(let row=0;row<4;row++){
  shelter(bamboo,0,-row*1.09,.58+.42*row,21,.69,.16);
  for(let c=-5;c<=5;c++)shelter(gate,c*2,-row*1.09,.28+.21*row,.16,.2,.54+.42*row)
 }
}
finish();
}

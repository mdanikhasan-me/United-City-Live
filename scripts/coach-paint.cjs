/* Offline livery artwork. The same UV strip reads left-to-right on both sides. */
const {createCanvas}=require('@napi-rs/canvas');
function coachPaint(id,wheel){
 const deck=id==='bus',ac=id==='uiuAC',mini=id==='coaster';
 const canvas=createCanvas(1024,800),c=canvas.getContext('2d');
 const orange='#ed641d',gold='#ffac2d',body=deck?'#c5212e':ac?'#e0e5e8':orange;
 const black='#101923',metal='#bac5cb',ivory='#fffbea';
 const rect=(x,y,w,h,color,r=0)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
 function grad(x,y,w,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));rect(x,y,w,h,g)
 }
 function text(s,x,y,size,color,max){
  c.fillStyle=color;c.font='900 '+size+'px "Arial Black", Arial, sans-serif';
  c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,max)
 }
 function line(ps,width,ink){
  c.beginPath();for(const [x,y]of ps)c.lineTo(x,y);c.strokeStyle=ink;c.lineWidth=width;c.stroke()
 }
 function glass(x,y,w,h,n){
  rect(x-4,y-4,w+8,h+8,black,6);
  grad(x,y,w,h,'#18222d','#375062','#1b2833','#0c131e');
  for(let i=0;i<n;i++){
   const u=x+w*i/n;
   rect(u,y,4,h,'#0a121c');rect(u+4,y,1,h,'#697986');
   rect(u+w*.28/n,y+h*.59,w*.41/n,h*.37,'#0a121d79',6)
  }
  rect(x,y+w*.008,w,2,'#60788988')
 }
 rect(0,0,1024,800,body);
 // Flank, roof drip rail, glazing, door and luggage lockers.
 c.save();c.translate(6,6);
 grad(0,0,1012,350,ac?'#f2f2ef':deck?'#dc2932':gold,body,body,ac?'#9ea7b2':deck?'#731520':'#ad421b');
 rect(0,8,1012,5,black);
 if(deck){
  for(const y of [22,157])glass(9,y,994,82,10);
  for(const y of [114,248,304]){rect(0,y,1012,10,'#136751');rect(0,y,1012,2,'#7cb596')}
  rect(377,108,258,43,body);text('BRTC',506,130,42,ivory,212)
 }else{
  glass(8,23,996,139,mini?6:9);
  rect(0,166,1012,60,ac?orange:gold);
  rect(0,226,1012,5,black);
  line([[0,266],[241,266],[740,236],[1012,236]],5,ac?orange:'#ffe7be');
  for(const x of [34,366,550,820]){
   rect(x,268,150,2,'#0a1a2844');rect(x,270,1,59,'#1c26395c');
   rect(x+66,276,24,5,black,2)
  }
  text('UNITED INTERNATIONAL UNIVERSITY',506,196,37,black,726);
  rect(913,169,90,53,black,3);text('UIU',958,197,34,ivory,77)
 }
 const door=mini?24:deck?99:18;
 rect(door,deck?151:23,92,deck?195:325,black,4);
 for(const off of [5,48])glass(door+off+4,deck?161:33,31,deck?135:233,1);
 rect(door+7,322,77,4,metal);rect(door+7,339,77,3,metal);
 for(let i=0;i<9;i++)rect(908,265+i*6,82,3,'#1d252f');
 for(const x of [12,334,626,988])rect(x,316,14,6,'#ffb948',2);
 rect(0,345,1012,5,black);c.restore();
 // Cab and rear cap. Keep the signs on flat surfaces, clear of the corner radii.
 for(const rear of [false,true]){
  c.save();c.translate(rear?364:6,366);
  grad(0,0,348,286,ac?'#f8f7ef':deck?'#ed3439':gold,body,body,deck?'#8b1521':ac?'#a6b0b8':'#bb4814');
  if(deck){
   glass(19,17,310,77,2);glass(19,132,310,82,rear?2:1);
   rect(25,100,298,28,'#b31621');text('B R T C',174,115,27,ivory,226)
  }else{
   glass(17,14,314,rear?143:153,rear?2:1);
   if(!rear){
    line([[53,153],[141,118],[96,148]],3,'#10141a');line([[198,153],[289,118],[240,148]],3,'#10141a');
    rect(58,167,232,49,ac?'#eef1ee':gold);
    text('UIU',174,193,50,ac?black:'#221f23',150)
   }else{
    rect(25,160,298,43,ac?orange:gold);
    text('UNITED INTERNATIONAL UNIVERSITY',174,182,21,black,274)
   }
  }
  if(rear){
   rect(63,deck?221:208,222,56,black,4);
   for(let i=0;i<5;i++)rect(73,(deck?226:215)+i*7,202,3,'#657584');
   for(let x of [27,298]){
    rect(x,198,23,71,black,5);
    for(let i=0;i<4;i++)rect(x+4,202+i*15,15,12,['#ff9029','#ed233c','#9e1627','#eeeeed'][i],2)
   }
   rect(119,5,110,5,'#aa1020',2)
  }else{
   rect(19,220,310,43,black,6);
   for(let i=0;i<4;i++)rect(103,226+i*8,142,3,metal);
   for(let x of [28,253]){
    rect(x,225,67,28,metal,3);
    for(let j=0;j<2;j++)rect(x+3+31*j,228,29,21,'#f8f8e6',4);
    rect(x,254,67,5,gold)
   }
  }
  rect(0,272,348,14,'#172331');rect(5,271,338,3,metal);
  rect(139,254,70,29,'#065247',2);text('DHAKA',174,261,9,ivory,53);text(deck?'11-0622':ac?'11-4082':'11-7580',174,275,13,ivory,62);
  c.restore()
 }
 c.drawImage(wheel,630,663,216,216,736,372,236,236);
 for(const [i,col] of [body,black,'#48505a',metal,ivory,'#1c2b34','#c31223','#ff8f19','#173d75','#057243',orange,gold,'#d32431','#0c131a','#14171e','#23252a'].entries())
  rect(740+i%4*57,634+Math.floor(i/4)*38,56,37,col);
 return canvas
}
module.exports=coachPaint

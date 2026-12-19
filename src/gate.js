// Campus gate and the west-side bicycle entrance. The apron remains continuous.
{
 const b=site('West gate',19.45,-104.16,12.95);
 const gate=paint('Gate steel',0x263431,.54,.41);
 // The west side stays closed. Access is through the south-facing gate.
 const post=(x,y)=>{
  b(patina,x,y,1.32,.37,.39,2.51);
  b(grille,x,y,2.64,.47,.49,.104);
  b(lantern,x,y,2.78,.24,.24,.2)
 };
 post(-51.86,-61.1);post(-36.14,-61.1);
 b(cement,-31.6,-59.1,.079,6.32,8.5,.2);
 // Leave the bike-court gate open directly onto the shuttle road.
 b(cement,-43.92,-62.22,.107,15.6,2.06,.19);
 for(const x of [-49.95,-37.8]){
  b(patina,x,-61.1,.37,3.65,.226,.36);
  for(const z of [.56,1.83])b(gate,x,-61.1,z,3.65,.085,.069);
  for(let j=-8;j<=8;j++)b(gate,x+j*.21,-61.1,1.19,.042,.076,1.39);
  post(x+(x< -44?1.83:-1.83),-61.1);

 }
 // Low equipment cabinets and the paired red-and-white boom barriers.
 for(let i=0;i<4;i++){
  b(chalk,-36.81,-44.08+i*1.34,1.58,1.13,1.23,2.73);
  b(joint,-37.394,-44.08+i*1.34,1.61,.047,.93,2.19);
  for(let j=0;j<12;j++)b(chalk,-37.43,-44.08+i*1.34,.61+j*.18,.042,.98,.034)
 }
 b(asphalt,-9.9,-68.16,.047,86.1,10.64,.105);
 for(let j=0;j<=10;j++)b(chalk,-45+j*7.5,-68.06,.107,3.31,.119,.014);
 b(cement,-9.94,-73.48,.136,86.08,.17,.128);
 b(cement,-6.145,-62.84,.136,66.99,.17,.128);
 for(let x of [-34,-30,-26,-22,-18,-14,-10,-6,-2,2,6,10,14,18,22,26,30]){
  b(grille,x,-76.63,1.62,.12,.12,3.21);
  b(grille,x,-75.96,3.08,.13,2.86,.13)
 }
 for(let x of [-39,39]){
  b(cement,x,-76,.092,9,3.65,.17);
  b(grille,x,-77.4,1.51,8.86,.094,2.83)
 }

 // Gate openings at the bike court and the turning end of the drop-off.
 for(const x of [27.35,37.92,51.86])post(x,-61.1);
 function fence(start,end){
  const mid=(start+end)/2,len=end-start;
  b(patina,mid,-61.1,.24,len,.21,.31);
  for(const z of [.4,1.43])b(gate,mid,-61.1,z,len,.07,.07);
  for(let x=start+.11;x<end;x+=.21)b(gate,x,-61.1,.91,.035,.045,1.05);
  for(let x=start+3.1;x<end-.4;x+=3.1)b(gate,x,-61.1,.84,.11,.12,1.34)
 }
 // Low solid separator along the lane. Only the two ends are open.
 b(patina,-4.395,-61.86,.25,63.49,1.67,.28);
 b(cement,-4.395,-61.86,.407,63.49,1.71,.06);
 fence(37.92,51.86);
 for(const z of [.4,1.43])b(gate,51.86,-50.64,z,.07,20.97,.07);
 for(let n=-60.98;n<-40.12;n+=.21)b(gate,51.86,n,.91,.04,.04,1.05);
 finish()
}

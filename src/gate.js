// South drop-off and perimeter, in the same frame as the traffic loop.
const gateSolids=[];
{
 const b=site('West gate',19.45,-104.16,12.95);
 const {west:[left,innerL],east:[innerR,right],line}=campusGates;
 const fence=(x,y,X,Y)=>{
  campusFence(b,x,y,X,Y);
  gateSolids.push([(x+X)/2,(y+Y)/2,Math.hypot(X-x,Y-y),.235,2.14,Math.atan2(Y-y,X-x)/rad]);
 };
 // Join the perimeter to the existing field fence, including the bend
 // around the old turning area. The roadside tree sits behind this run.
 fence(-51.86,40.3,-51.86,-55.1);
 fence(-51.86,-55.1,-49.8,-60.13);
 fence(-49.8,-60.13,-44.8,line);
 fence(-44.8,line,left,line);
 fence(right,line,46.6,line);
 fence(46.6,line,51.84,-57.02);
 fence(51.84,-57.02,51.84,40.2);
 const edgeL=innerL+.69,edgeR=innerR-.69;
 fence(innerL,line,innerR,line);
 for(const x of [left,innerL,innerR,right]){
  b(precast,x,line,1.28,.39,.48,2.52);
  b(edge,x,line,2.58,.43,.52,.085);
  gateSolids.push([x,line,.39,.48,2.61]);
  // Folded leaves are parked along the side of each opening.
  const dir=x===innerL||x===innerR?-1:1;
  const end=line+dir*2.88;
  gateSolids.push([x,(line+end)/2,.14,2.88,2.06]);
  for(const z of [.32,1.08,2.06])b(edge,x,(line+end)/2,z,.082,2.88,.088);
  for(let j=0;j<=18;j++)b(edge,x,line+dir*j*.16,1.18,j===18?.092:.036,.048,1.77);
  b(grille,x,end,.212,.13,.24,.25,0,cyl);
 }
 // Clipped planting island between the inner and outer carriageways.
 function island(x,y,w,d){
  b(precast,x,y,.186,w,d,.3);
  b(green,x,y,.342,w-.24,d-.23,.068);
  border(b,x,y-d/2+.47,.75,w-.58,.68,.87);
  border(b,x,y+d/2-.48,.68,w-.61,.69,.74);
  gateSolids.push([x,y,w,d,1.26]);
 }
 island((edgeL+edgeR)/2,line,edgeR-edgeL,3.63);
 for(const [x,y] of [[-44,-60.89],[-47.47,-57.18],[45.46,-59.53]]){
  b(precast,x,y,.205,6.51,3.37,.34,0,cyl);
  b(green,x,y,.395,6.23,3.15,.07,0,cyl);
  gateSolids.push([x,y,5.21,3,1.85]);
 }
 for(const [x,y,h] of [[-44,-61.87,8.1],[-47.46,-56.95,6.7],[45.86,-59.51,7.33],
   [-23.35,line,7.37],[-13.78,line,5.63],[11.17,line,6.44],[21.7,line,7.68]]){
  gardenTree(b,x,y,h,x*9);
  gateSolids.push([x,y,.42,.42,h*.52]);
 }
 for(let i=0;i<32;i++){
  const x=edgeL+1+i*1.61;
  b(leaves[i%4],x,line+.43,.89,1.94,1.31,1+.31*Math.cos(i),i*12,bush);
  if(i%2)for(let j=0;j<3;j++)b(flower,x+j*.28,line+.79,1.38+.1*Math.sin(j+i),.36,.29,.24,i,blob);
 }
 for(const [x,n] of [[50,-49],[49.8,-32],[50,-22],[50,-13],[49.8,19],[49.8,33]]){
  gardenTree(b,x,n,5.8+.87*Math.cos(n),n*9);
 }
 b(cement,-31.6,-55.2,.079,6.32,.69,.2);
 gateSolids.push([-49.95,-7.3,3.79,95.2,1.08],[-41.86,40.3,12.4,.25,2.14],[-50.12,42.12,2.06,1.91,3.12]);
 // Low equipment cabinets along the side of the ramp.
 for(let i=0;i<4;i++){
  b(chalk,-36.81,-44.08+i*1.34,1.58,1.13,1.23,2.73);
  b(joint,-37.394,-44.08+i*1.34,1.61,.047,.93,2.19);
  for(let j=0;j<12;j++)b(chalk,-37.43,-44.08+i*1.34,.61+j*.18,.042,.98,.034)
 }
 b(asphalt,-4,-68.16,.047,97.9,10.64,.105);
 for(let j=0;j<=10;j++)b(chalk,-45+j*7.5,-68.06,.107,3.31,.119,.014);
 b(cement,-4,-73.48,.136,97.9,.17,.128);
 for(const [a,bx] of [[-52,left],[innerL,innerR],[right,51.61]])b(cement,(a+bx)/2,line-.62,.136,bx-a,.17,.128);
 for(let x of [-34,-30,-26,-22,-18,-14,-10,-6,-2,2,6,10,14,18,22,26,30]){
  b(grille,x,-76.63,1.62,.12,.12,3.21);
  b(grille,x,-75.96,3.08,.13,2.86,.13)
 }
 for(let x of [-39,39]){
  b(cement,x,-76,.092,9,3.65,.17);
  b(grille,x,-77.4,1.51,8.86,.094,2.83)
 }

 finish()
}

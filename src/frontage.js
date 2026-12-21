// Madani street edges. The field, water and junctions stay open. These are
// representative structures and planting in the mapped land-use bands.
{
 const zinc=paint('Zinc roofing',0x667380),clay=paint('Stock brick',0xa44d34);
 const canvas=paint('Shade cloth',0x2a766a),sand=paint('Fill',0xb49b72);
 const foliageBatch=site('Vegetation'),low=site('Verge');
 const point=avenuePoint;
 let seed=938715;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const range=(a,b)=>a+(b-a)*rand();
 function grove(x,y,h,id){
  if(dryLot(x,y,Math.max(2.3,h*.35)))plantAvenue(foliageBatch,x,y,h,id*47)
 }
 function strip(a,b,k,inner,outer,count,max){
  for(let i=0;i<count;i++){
   const x=range(a,b),d=k*range(inner,outer),[e,n,angle]=point(x,d);
   const h=range(4.2,max);
   if(!dryLot(e,n,Math.max(1.9,h*.35)))continue;
   if(!plantAvenue(foliageBatch,e,n,h,i*47))continue;
   // Small, discontinuous groups at the roots, with bare ground between.
   if(i%3===0||Math.abs(d)<20.2)continue;
   for(let j=-1;j<=1;j++){
    const r=range(.64,1.29);
    low(leaves[(i+j+6)%6],e+j*.83,n+j*.83*Math.tan(angle*rad),r*.24,
        1.58*r,1.23*r,.71*r,angle+j*32,crown)
   }
  }
 }
 // The western warehouses give way to the canal, village and work yards.
 for(const row of [
  [-810,-691,1,20,39,54,10],[-781,-681,-1,21,53,91,13],[-659,-602,-1,21,38,32,9],
  [-580,-485,-1,18,25,32,9],[-548,-477,1,18,28,37,8],
  [-404,-299,1,17,22,38,8],[-394,-330,-1,33,53,48,9],[-313,-225,1,19,23,26,5],
  [-209,-177,1,18,23,22,6],[-197,-124,-1,16,21,21,6],
  [-81,-18,1,19,25,40,8],[79,117,1,23,41,28,10],
  [113,203,1,17,62,179,14],[113,328,-1,18,78,370,16],
  [222,392,1,21,57,149,13],[365,403,-1,17,26,18,8],
  [551,891,-1,19,63,248,15],[577,964,1,17,55,263,15]
 ])strip(...row);
 for(let i=0;i<52;i++)grove(range(-480,-344),range(10,52),range(3,9),i);
 // Low service fronts. Local -N faces the avenue on both sides.
 function shops(x,k,d,count,depth,kind){
  const [e,n,a]=point(x,k*d),angle=a+(k<0?180:0);
  const b=site('Frontage',e,n,angle,roadHeight(e,n));
  const w=4.26*count,H=kind?4.6:3.08;
  districtSolids.push([e,n,w,depth,H,angle]);
  b(joint,0,0,H/2-.57,w,depth,H+1);
  b(cement,0,-depth/2-.72,-.02,w+.78,2.65,.37);
  for(const side of [-1,1]){
   b(zinc,0,side*depth*.25,H+.37,w+.77,depth*.531,.145,0,unit,0,side*Math.atan(1.65/depth)/rad);
   b(edge,0,side*(depth/2+.15),H-.07,w+.84,.145,.22)
  }
  for(let i=0;i<count;i++){
   const u=4.26*(i+.5)-w/2,v=-depth*.5-.09;
   const m=[teal,roofRed,blueRoof,umber,joint][(i+kind)%5];
   b(edge,u,v,H*.453,3.91,.12,H*.89);
   b(i%3?m:glass,u,v-.081,H*.45,3.55,.083,H*.783);
   b(ochre,u-2.02,v-.12,H*.45,.32,.31,H*.91);
   for(let j=0;j<9;j++)b(i%3?zinc:edge,u,v-.13,.52+j*H*.078,3.58,.042,.035);
   b(m,u,v-.72,H-.27,4.25,1.62,.133,0,unit,0,-13);
   b(edge,u-1.87,v-1.36,(H-.45)*.5,.063,.067,H-.45);
   if(i%3===0){
    b(wood,u,v-.61,.54,2.67,.77,.91);
    b(joint,u,v-.61,1.02,2.86,.86,.11);
    for(let j=-2;j<=2;j++)b(j%2?ochre:kerbYellow,u+j*.46,v-.59,1.21,.41,.52,.36,0,blob)
   }
  }
 }
 shops(-544,1,22,5,8,1);shops(-519,1,22,6,9,1);
 shops(-249,1,23,4,8,0);shops(-230,1,23,4,9,0);
 shops(-150,1,29,4,8,1);shops(-68,1,19,3,4,0);
 shops(246,1,37,6,12,1);shops(286,1,37,4,14,1);
 shops(504,1,38,8,13,1);
 // Temporary steel screens, expansion gaps and back bracing.
 function fence(x1,x2,d,material,h=2.31){
  const steps=Math.ceil((x2-x1)/2.44),w=(x2-x1)/steps;
  for(let j=0;j<steps;j++){
   const [x,n,a]=point(x1+(j+.5)*w,d),p=site('Verge',x,n,a);
   p(j%14===5?zinc:material,0,0,h*.47,w+.075,.109,h*1.08);
   p(joint,0,0,.14,w+.111,.32,.33);
   p(edge,-w/2,0,h*.48,.086,.157,h*1.11);
   p(joint,0,0,h,w+.09,.187,.063);
   for(let i=0;i<6;i++)p(joint,(i-2.5)*w/6,0,h*.53,.036,.127,h*.94);
   if(j%3===0)p(wood,-w/2,Math.sign(d)*.71,h*.43,.128,.12,h*1.11,0,unit,0,Math.sign(d)*32);
   roadsideBlock(x,n,w,.21,a)
  }
 }
 fence(-554,-473,17,canvas);fence(-395,-351,-17,zinc);
 fence(-342,-277,-17,canvas);fence(-265,-211,-17,zinc);
 fence(-173,-125,17,teal,1.87);fence(-82,-32,15.67,teal,1.71);
 fence(133,201,-17,canvas,1.91);fence(239,323,-17,joint,1.67);
 // Low material yards and poured-in-place structures beside the hospital.
 function build(x,n,a,w,d,floors){
  const p=site('Construction',x,n,a),b=site('Work detail',x,n,a);
  const roof=floors*3.21;
  p(sand,0,0,-.07,w+10,d+8,.215);
  p(cement,0,0,.113,w+.52,d+.34,.26);
  districtSolids.push([x,n,w,d,roof+2,a]);
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
   const u=(w-.65)*i*.25,v=(d-.61)*j*.5;
   p(joint,u,v,roof/2+.75,.52,.51,roof+1.5);
   for(const k of [-1,1])b(wood,u+k*.166,v,roof+2.08,.064,.065,1.6);
   for(let f=1;f<=floors;f++){
    const h=f*3.21;
    b(cement,u,v,h-.41,.764,.756,.35);
    if(i===2||j===0||f===floors)continue;
    if(rand()<.67)p(clay,u+w*.125,v,h-2.27,w*.24,.24,1.62)
   }
  }
  for(let f=1;f<=floors;f++){
   const h=f*3.21;
   p(cement,0,0,h,w+.12,d+.24,.31);
   for(let j=-1;j<=1;j++)p(joint,0,(d-.61)*j*.5,h-.27,w,.434,.48);
   for(let i=-2;i<=2;i++)p(joint,(w-.65)*i*.25,0,h-.28,.34,d,.48);
   for(let i=-3;i<=3;i++)b(wood,i*w/7,d/2+.55,h-1.62,.092,.1,3.34);
   for(const s of [-1,1])b(wood,s*w/4,d/2+.61,h-1.59,Math.hypot(w/2,3.15),.071,.084,0,unit,s* Math.atan2(3.15,w/2)/rad);
   b(wood,0,d/2+.63,h-.31,w+.52,.55,.091)
  }
  if(floors>2)for(let j=0;j<4;j++){
   p(canvas,w*.35,d*.5+.71,roof-2.48-j*1.26,w*.31,.147,1.27);
   b(edge,w*.35,d*.5+.81,roof-3.11-j*1.26,w*.31,.052,.054)
  }
 }
 function stores(x,n,a){
  const p=site('Construction',x,n,a),b=site('Work detail',x,n,a);
  p(sand,0,0,-.091,21,12,.221);
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
   b(j%2?clay:ochre,i*1.48-8,2,j*.265+.19,1.39,2.86,.25);
   b(joint,i*1.48-8,2,j*.265+.33,1.41,2.88,.039)
  }
  for(let j=0;j<3;j++)for(let i=j;i<6;i++){
   const u=2.11+(i-j/2)*1.06,z=.539+j*.914;
   p(cement,u,-1,z,1.05,1.05,4.37,0,cyl,0,90);
   for(const s of [-1,1])b(edge,u,-1+s*2.192,z,.825,.825,.03,0,cyl,0,90)
  }
  for(let i=0;i<5;i++)p(i<3?sand:joint,-8+i*2.79,-3,.28,range(3,5),range(3,5),range(2,4),i*42,blob);
  districtSolids.push([x,n,18,8,1.47,a])
 }
 build(-323,80,9,26,17,4);build(-365,67,8,23,14,2);
 build(-226,42.6,10,20,16,3);build(-314.5,49.7,10,23,15,1);
 build(-200.3,-19.3,10,18,13,2);build(-183,-51,10,18,11,1);
 build(-159,283,6,24,23,5);build(-227,291,6,21,14,3);
 for(const [x,n] of [[-353,93],[-310,107],[-262,99],[-208.5,79.76],[-290,81],[-268.35,50.82],[-187,-34],[-173.15,261.17],[-197,298]])stores(x,n,9);
 // Excavator on tracks, with independent boom, stick and bucket pivots.
 function digger(x,n,a){
  const b=site('Work detail',x,n,a),yellow=kerbYellow;
  for(const s of [-1,1]){
   b(edge,0,s*.98,.48,3.98,.53,.85);
   for(let i=-3;i<=3;i++)b(oil,i*.51,s*1.255,.46,.46,.46,.062,0,cyl,0,90)
  }
  b(oil,0,0,.996,2.21,2.21,.36,0,cyl);
  b(yellow,-.41,0,1.54,3.48,2.51,.82);
  b(yellow,-1.5,0,2.069,1.33,2.39,.51);
  b(edge,.48,-.61,2.53,1.54,1.13,1.65);
  b(lit,.48,-.61,2.66,1.559,1.157,1.14);
  for(const k of [-1,1])b(edge,.48+k*.712,-1.18,2.65,.09,.083,1.21);
  b(yellow,.48,-.6,3.37,1.76,1.31,.131);
  const link=(m,u,z,v,h,t)=>b(m,(u+v)/2,.43,(z+h)/2,Math.hypot(u-v,z-h),t,t,0,unit,-Math.atan2(h-z,v-u)/rad);
  link(yellow,.56,1.66,2.89,4.94,.49);link(yellow,2.89,4.94,4.44,5.15,.425);
  link(yellow,4.44,5.15,5.66,1.15,.369);link(edge,1.43,1.58,2.72,4.31,.158);
  link(cement,2.71,5.34,4.64,5.58,.124);link(edge,4.79,5.08,5.63,2.16,.152);
  b(joint,5.29,.43,.721,1.21,1.55,1.07,0,unit,22);
  for(let i=-2;i<=2;i++)b(edge,4.55,.43+i*.32,.156,.56,.166,.154)
 }
 digger(-340,97,16);digger(-242,94,112);digger(-181,286,222);digger(-211,12,165);
 // A discontinuous planted edge rather than a continuous suburban hedge.
 for(let x=-812;x<910;x+=range(9,14)){
  const [u,n,a]=point(x,0);
  if(Math.abs(x+625)<18||Math.abs(x+435)<31||Math.abs(x+100)<26||Math.abs(x-47)<70||Math.abs(x-474)<21)continue;
  // Leave sightlines around every candidate so the sign shuffle never moves trees.
  if(mapData.lamp.some(([e,y])=>Math.hypot(e-u,y-n)<10))continue;
  const h=range(4.3,6.4);
  foliageBatch(foliage,u,n,.34,h*.73,h*.73,h,x*33,models[9])
 }
 finish()
}

// West parking court. The projecting galleries start above the through aisle.
{
 const p=site('Bike park',19.45,-104.16,12.95),c=Math.cos(12.95*rad),s=Math.sin(12.95*rad);
 const paving=SM({map:tex(512,512,(g,w,h)=>{
  g.fillStyle='#82786b';g.fillRect(0,0,w,h);
  for(let j=0;j<24;j++)for(let i=-1;i<=12;i++){
   const a=165+rand()*37;g.fillStyle='rgb('+a+','+(a-8)+','+(a-24)+')';
   g.fillRect((i+.5*(j%2))*w/12+1,j*h/24+1,w/12-1.7,h/24-1.6)
  }
 }),roughness:.92});paving.name='Parking pavers';
 const bump=paint('Safety amber',0xf3a324),racing=paint('Reflective strip',0xc8332d);
 const pave=(x,n,w,l)=>p(paving,x,n,.125,1,1,1,0,wbox(w,.162,l,3.1));
 pave(-43.84,-5.3,16.24,88);pave(-43.8,-54.38,16.23,10.41);pave(-43.8,-61,16.23,3.14);
 p(cement,-36.12,0,4,.61,77.8,7.7);
 for(let j=-36;j<38;j+=.8){
  p(umber,-36.53,j,4.07,.27,.774,7.5);
  for(let n=0;n<8;n++)p(umber,-36.76,j+.08*(n%2),.96+n*.85,.23,.29,.116)
 }
 for(let j of [-37.32,-33.5,-26.8,-20.56,-9.07,-2.8,9.94,16.5,28.32,37.13]){
  const x=Math.abs(j)>29?-40.75:(j>0&&j<14||j<0&&j>-5)?-47.9:-44.43;
  p(patina,x,j,4,.58,.73,7.7);p(cladBase(),(x-36.17)/2,j,5.48,Math.abs(x+36.15)+.48,.65,.46);
  p(grille,-37,j,4.79,1.54,.12,.12);p(lantern,-37.66,j,4.66,.36,.38,.09);
  p(precast,x,j,.55,.77,.92,.69)
 }
 function cladBase(){return patina}
 for(let [x,d,ww,ll] of [[-38.65,-32.25,5.6,10.35],[-40.1,-14.72,9.1,12.25],[-41.81,3.78,12.85,13.19],[-40.12,22.24,9.11,12.2],[-38.61,33.1,5.68,9.48]]){
  p(precast,x,d,7.41,ww,ll,.47);for(let j=-3;j<=3;j++)p(joint,x,d+j*ll/7.2,7.13,ww,.094,.22)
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
 p(lobby,-31.7,-41.34,4.24,7.88,10.93,.132);
 for(let j=-46;j<=-36.8;j+=1.32)p(grille,-31.7,j,4.16,8.06,.136,.22);
 for(let h of [-35.64,-27.79]){p(grille,h,-41.32,4.17,.185,11.08,.26);for(let n of [-45.91,-37.53])p(grille,h,n,2.14,.15,.15,4.28)}
 sign(p,'P    ↓',-31.59,-46.8,3.53,5,.18,0,'#f1f6f9','#24495e');
 for(let x of [-45.31,-41.03]){
  p(bump,x,-46.24,.93,.46,.55,1.49);p(oil,x,-46.24,1.73,.47,.57,.169);
  p(chalk,x,-46.31,2.97,.127,.13,3.46);
  for(let j=0;j<4;j++)p(racing,x,-46.31,1.99+j*.77,.14,.145,.36)
 }
 const westStart=-61.1,westEnd=42.42,mid=(westStart+westEnd)/2,length=westEnd-westStart;
 for(let n=westStart+2.63;n<westEnd;n+=2.63)p(grille,-51.86,n,1.28,.072,.08,2.35);
 for(let h of [.59,1.24,2.11])p(edge,-51.86,mid,h,.07,length,.064);
 for(let n=westStart+.12;n<westEnd;n+=.242)p(grille,-51.86,n,1.21,.036,.038,1.94);
 p(umber,-51.86,mid,.26,.33,length,.54);
 border(p,-52.28,mid,.76,length,.58,1.07,90);
 const wheel=new THREE.TorusGeometry(.263,.055,4,10);wheel.rotateY(Math.PI*.5);
 const black=paint('Saddle',0x242127,.63),clutch=paint('Machine steel',0x80878c,.31,.53),colors=[oil,edge,roofRed,blueRoof,black,cement,teal,saffron];
 function bike(e,n,a,moving=false){
  const x=moving?e:19.45+e*c-n*s,y=moving?n:-104.16+n*c+e*s,angle=moving?a:12.95+a;
  const b=site('Motorcycles',x,y,angle,moving?-.112:0);
  const col=colors[rand()*colors.length|0];
  if(typeof distantVehicle==='function'){
   const parked=site('Parked bikes',x,y,angle,moving?-.112:0);
   if(moving){
    for(let k of [-1,1])parked(oil,0,k*.644,.537,.603,.603,.148,0,cyl6,90);
    parked(black,0,0,.84,.32,1.61,.36);
    parked(col,0,0,1.42,.45,.41,.68,0,blob);
    parked(black,0,.08,1.896,.31,.34,.365,0,blob);
    const shirt=[teal,chalk,truckBlue,roofRed,edge][Math.abs(Math.floor(x))%5];
    b(shirt,0,-.09,1.436,.446,.348,.685,0,blob,0,16);
    b(black,0,.028,1.924,.323,.348,.382,0,round);
    b(autoGlass,0,.147,1.931,.304,.18,.183,0,round);
    for(const k of [-1,1]){
     b(shirt,.235*k,.103,1.481,.144,.52,.161,0,blob,0,32);
     b(wood,.268*k,.356,1.309,.101,.27,.096,0,blob,0,16);
     b(edge,.207*k,-.035,1.047,.158,.48,.182,0,blob,0,21);
     b(edge,.218*k,.067,.778,.124,.153,.52,0,blob,0,19);
     b(black,.22*k,.057,.531,.145,.271,.1,0,blob)
    }
   }else parked(black,0,0,.643,.32,1.68,.83);
   parked(col,0,.21,1.055,.53,1.1,.36,0,blob);
   parked(edge,0,.51,1.27,.77,.08,.086)
  }
  for(let sign of [-1,1]){
   b(oil,0,sign*.644,.537,1,1,1,0,wheel);
   b(clutch,0,sign*.644,.537,.419,.419,.066,0,cyl,90);
   b(edge,0,sign*.644,.537,.23,.23,.085,0,cyl,90);
   if(sign===1)for(let k of [-1,1])b(clutch,k*.08,.565,.874,.042,.047,.825,0,unit,0,-17)
  }
  b(edge,0,-.082,.72,.31,.77,.31);b(oil,0,-.54,.873,.22,.62,.187);
  b(col,0,.16,1.031,.477,.713,.414,0,crown);
  b(black,0,-.43,1.11,.394,.65,.14,0,unit,0,-8);
  b(black,0,.463,1.24,.773,.093,.082);
  b(col,0,.61,1.123,.34,.36,.25,0,blob);b(chalk,0,.796,1.15,.202,.053,.13);
  b(roofRed,0,-.84,1.13,.206,.062,.086);
  b(clutch,.192,-.56,.643,.139,.8,.142,0,unit,0,10);
  for(let sign of [-1,1]){
   b(oil,sign*.328,.45,1.388,.027,.027,.33,0,unit,-23*sign);
   b(black,.403*sign,.45,1.53,.171,.081,.114,0,blob)
  }
 }
 for(let side of [-1,1]){
  const x=side===-1?-49.71:-38.05;
  for(let j=0;j<68;j++){
   const n=-39.2+j*1.095;
   if(j%11===3||j%17===0)continue;
   p(chalk,x,n-.51,.217,1.98,.045,.017,side*13);
   bike(x,n,side===-1?-76+rr(-5,5):104+rr(-5,5))
  }
 }
 for(let x of [-49.36,-39.49])for(let i=0;i<5;i++)bike(x,-44.66+i*1.1,x<-43?-82:93);
 for(let x of [-47.55,-38.8])for(let j=0;j<5;j++)p(chalk,x,-51.16+j*1.08,.214,1.8,.059,.014);
 for(const [x,y,a,k] of mapData.traffic)if(k===7)bike(x,y,a,true);
 finish()
}

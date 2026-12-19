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
 const black=paint('Saddle',0x242127,.63),colors=[oil,edge,roofRed,blueRoof,black,cement,teal,saffron];
 const motorcycle=fleet.build('Motorcycle',656,({shell,side,end,box,rod,spoked,face})=>{
  const rubber=0x191d23,steel=0x99a1a7,coat=null;
  for(const s of [-1,1]){
   side(s*.17,-.48,.735,.636,.035,steel);
   side(s*.17,-.49,.668,.513,.032,0xb72127);
   end(-.862,s*.183,.723,.072,.047,0xf09124);
   end(.728,s*.162,.899,.078,.044,0xe89725)
  }
  for(const z of [-.644,.644])spoked(0,.315,z,true);
  shell(coat,[[.645,.115,-.221,.398,.069],[.844,.209,-.151,.464,.108],[.971,.172,-.032,.405,.091],[1.002,.114,.024,.318,.064]],'paint');
  shell(rubber,[[.71,.145,-.896,-.094,.079],[.862,.166,-.845,-.065,.086]],'paint');
  box(coat,0,.722,-.478,.329,.164,.753,'paint');
  box(0x424850,0,.465,.058,.304,.313,.396,'paint');
  for(const s of [-1,1]){
   side(s*.154,.071,.519,.29,.171,0xffffff,'vent');
   rod(rubber,[s*.092,.311,-.644],[s*.092,.445,.01],.04,.052,4);
   rod(steel,[s*.086,.316,.644],[s*.086,1.071,.39],.035,.026,5);
   rod(steel,[s*.314,1.064,.421],[s*.384,1.302,.458],.012,.011,3);
   box(rubber,s*.395,1.315,.459,.152,.087,.056);
   const x=s*.395;
   face([[x+.058,1.287,.425],[x-.058,1.287,.425],[x-.058,1.343,.425],[x+.058,1.343,.425]],steel)
  }
  box(rubber,0,1.046,.417,.681,.057,.048);
  shell(coat,[[.783,.134,.425,.699,.066],[.998,.176,.415,.768,.068],[1.108,.156,.419,.623,.065]],'paint');
  end(.773,0,.938,.224,.132,0xffffff,'head');
  end(-.894,0,.789,.206,.103,0xffffff,'tail');
  end(-.896,0,.641,.182,.117,0xffffff,'plate');
  rod(steel,[-.173,.283,-.073],[-.186,.466,-.828],.064,.082,6);
  end(-.835,-.186,.46,.118,.105,rubber);
  shell(coat,[[.581,.085,.414,.879,.04],[.657,.09,.507,.782,.046],[.672,.071,.587,.692,.026]],'paint');
  for(const s of [-1,1]){
   rod(rubber,[s*.117,.553,.105],[s*.074,.788,.359],.037,.035,4);
   box(steel,s*.192,.259,-.016,.122,.04,.058)
  }
 });
 function farBike(moving){
  return fleet.build('Motorcycle far '+moving,moving?132:44,({face,shell,box})=>{
   for(const z of [-.644,.644])for(const s of [-1,1]){
    const rim=[];
    for(let j=0;j<8;j++)rim.push([s*.066,.315+.315*Math.cos(j*Math.PI/4),z+s*.315*Math.sin(j*Math.PI/4)]);
    face(rim,0x14171a)
   }
   box(0x262d32,0,.54,-.123,.297,.384,1.319);
   box(null,0,.851,.134,.381,.27,.783,'paint');
   if(moving){
    box(0x222328,0,1.688,-.015,.327,.35,.302);
    shell(null,[[.838,.154,-.426,-.138,.054],[1.54,.213,-.217,.025,.065]],'paint');
    for(const s of [-1,1])box(0x24374a,s*.179,.589,.041,.115,.55,.246);
    box(0x212527,0,1.014,.449,.712,.073,.06)
   }
  })
 }
 function bike(e,n,a,moving=false){
  const x=moving?e:19.45+e*c-n*s,y=moving?n:-104.16+n*c+e*s,angle=moving?a:12.95+a;
  const b=site('Motorcycles',x,y,angle,moving?-.112:0);
  const col=colors[rand()*colors.length|0];
  motorcycle(b,col,.222);
  farBike(moving)(site('Parked bikes',x,y,angle,moving?-.112:0),col,.222);
  if(moving)rider(true)(b,[teal,chalk,truckBlue,roofRed,edge][Math.abs(Math.floor(x))%5],.222)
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

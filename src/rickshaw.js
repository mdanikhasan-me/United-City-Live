// Same seated pose construction, different reach, footrests and headwear.
function rider(motor){
 return fleet.build(motor?'Motorcyclist':'Electric rickshaw driver',556,({shell,box,rod})=>{
  const skin=0x9a6544,hair=0x211c1d,jeans=0x24374a,shirt=null;
  const z=motor?-.271:.135,shoulder=z+.173,hand=motor?.417:.606;
  const head=shoulder+.076;
  shell(shirt,[[.878,.146,z-.096,z+.109,.051],[1.146,.182,z-.09,z+.184,.058],[1.415,.205,shoulder-.144,shoulder+.116,.061],[1.466,.125,shoulder-.096,shoulder+.081,.052]],'paint');
  rod(skin,[0,1.435,shoulder],[0,1.583,head],.073,.062);
  if(motor){
   shell(hair,[[1.477,.113,head-.119,head+.157,.057],[1.548,.163,head-.171,head+.174,.081],[1.752,.166,head-.173,head+.163,.086],[1.836,.123,head-.129,head+.109,.066],[1.87,.061,head-.076,head+.05,.046]],'paint');
   shell(0xabc0c9,[[1.586,.168,head-.174,head+.196,.089],[1.713,.171,head-.179,head+.182,.086]],'glass',false);
   shell(0xe0422e,[[1.754,.167,head-.176,head+.165,.085],[1.775,.156,head-.165,head+.15,.078]],'paint',false)
  }else{
   shell(skin,[[1.508,.061,head-.043,head+.098,.04],[1.621,.099,head-.118,head+.117,.043],[1.709,.091,head-.103,head+.112,.049]],'paint');
   shell(hair,[[1.616,.103,head-.131,head+.036,.051],[1.708,.108,head-.126,head+.122,.057],[1.758,.095,head-.095,head+.09,.052]],'paint');
   shell(0xe9d6ae,[[1.679,.111,head-.13,head+.124,.056],[1.715,.11,head-.13,head+.126,.052]],'cloth',false);
   for(const s of [-1,1])box(hair,s*.044,1.641,head+.118,.02,.011,.013);
   box(skin,0,1.613,head+.116,.035,.042,.039)
  }
  for(const s of [-1,1]){
   const elbow=[s*.249,1.193,shoulder+.144],grip=[s*(motor?.294:.181),motor?1.045:1.09,hand];
   rod(shirt,[s*.164,1.381,shoulder],elbow,.093,.073,6);
   rod(skin,elbow,grip,.063,.042,6);
   box(skin,...grip,.092,.089,.109);
   const knee=[s*(motor?.194:.123),motor?.762:.783,z+.386],ankle=[knee[0],motor?.316:.402,motor?-.037:.404];
   rod(jeans,[s*.103,.943,z],knee,.104,.081,6);
   rod(jeans,knee,ankle,.087,.052,6);
   box(hair,ankle[0],ankle[1]-.023,ankle[2]+.059,.124,.103,.242)
  }
 })
}
const canopies=[0xd32e28,0x13736c,0x264887,0xbf263e,0x236134,0xe7561d].map((c,i)=>paint('Hood '+i,c,.6));
// Battery box under the bench, hub drive, flat footrests and a throttle bar.
{
 const cycle=fleet.build('Electric rickshaw',1280,({face,shell,box,side,end,rod})=>{
  const steel=0xb2b7ba,black=0x212024,frame=0x08654d,trim=0xeeb544;
  for(const [x,z] of [[0,.872],[-.427,-.744],[.427,-.744]]){
   const r=.318;
   const p=(j,s,d)=>[x+s*.047,r+Math.cos(j*Math.PI/8)*d,z+Math.sin(j*Math.PI/8)*d];
   for(let i=0;i<16;i++){
    face([p(i,1,r),p(i,-1,r),p(i+1,-1,r),p(i+1,1,r)],black);
    for(const s of [-1,1]){
     const j=i+s;
     face([p(i,s,r),p(j,s,r),p(j,s,r-.055),p(i,s,r-.055)],black);
     face([p(j,s,r-.055),p(j,s,r-.071),p(i,s,r-.071),p(i,s,r-.055)],steel);
     face([p(i,s,.25),p(i+.1*s,s,.25),p(j,s,.077),p(i,s,.077)],steel)
    }
   }
   rod(steel,[x-.067,r,z],[x+.067,r,z],.081,.081,8)
  }
  box(black,0,.347,-.732,.702,.23,.48);
  box(frame,0,.519,-.631,.741,.282,.742,'paint');
  end(-1.009,0,.508,.701,.184,0xffffff,'flowers');
  box(black,0,.292,.019,.664,.077,1.307);
  box(0x882526,0,.714,-.61,.812,.148,.704,'cloth');
  box(frame,0,1.008,-.933,.805,.581,.106);
  end(-1.002,0,.924,.776,.342,0xffffff,'river');
  box(black,0,.826,.14,.294,.104,.293);
  box(frame,0,.571,.147,.231,.46,.214,'paint');
  for(const s of [-1,1]){
   rod(steel,[s*.075,.314,.872],[s*.073,.95,.65],.024);
   rod(frame,[s*.282,.32,.498],[s*.061,.733,.705],.035);
   rod(black,[0,1.022,.668],[s*.221,1.09,.606],.021);
   rod(steel,[s*.399,.781,-.355],[s*.399,1.106,-.368],.019);
   box(trim,s*.398,1.116,-.64,.055,.079,.617);
   side(s*.433,-.644,.938,.582,.239,0xffffff,'flowers');
   end(-1.019,s*.296,.572,.107,.123,0xffffff,'tail');
   side(s*.374,-.65,.514,.614,.152,0xffffff,'vent')
  }
  rod(black,[0,.751,.703],[0,1.031,.663],.055);
  box(black,0,.937,.737,.22,.173,.158);
  end(.822,0,.942,.173,.116,0xffffff,'head');
  end(-1.021,0,.706,.307,.128,0xffffff,'permit');
  const arc=[[-.447,1.128],[-.447,1.461]];
  for(let j=1;j<=10;j++)arc.push([-.447*Math.cos(j*Math.PI/10),1.461+.432*Math.sin(j*Math.PI/10)]);
  arc.push([.447,1.128]);
  const at=([x,y],t)=>[x,y,-1-.079*(y-1.128)+t*(.563+.422*(y-1.128))];
  for(let j=1;j<arc.length;j++){
   const a=arc[j-1],b=arc[j];
   const strip=(l,h)=>[at(a,l),at(a,h),at(b,h),at(b,l)];
   face(strip(0,.9),null,'cloth');face(strip(.9,1),trim,'stripe');
   face(strip(0,1).reverse(),0x662526,'cloth');
   const back=[at(a,0),at(b,0),[0,1.128,-1]];
   face(back,null,'paint');face(back.reverse(),0x6b3228)
  }
  face([[.36,1.226,-1.017],[-.36,1.226,-1.017],[-.36,1.584,-1.046],[.36,1.584,-1.046]],0xffffff,'lotus');
  end(-1.017,0,1.166,.818,.107,0xffffff,'flowers');
  for(const s of [-1,1]){
   end(-1.034,s*.39,1.285,.064,.341,0xffffff,'flowers');
   end(-1.02,s*.369,.947,.047,.344,trim)
  }
 });
 for(const [i,[x,y,a]] of mapData.rickshaws.entries()){
  const b=site('Rickshaw',x,y,a);
  cycle(b,canopies[i%6]);
  if(i>=mapData.parkedRickshaws.length)rider(false)(b,[teal,chalk,truckBlue,saffron,cityRed][i%5])
 }
 finish()
}

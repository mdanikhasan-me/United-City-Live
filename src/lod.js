const pearlCoach=paint('Pearl coach',0xe2ddd2);
for(const [x,y,a] of [[22.4,-175,102.95],...mapData.opposite])
 fleet.distant(7)(site('Coach distance',x,y,a),pearlCoach);
for(const [x,y,k,c] of [[37.02,-171.64,8,0xe85b11],[51.64,-168.28,9,0xb51e2b]])
 fleet.distant(k)(site('Shuttle distance',x,y,102.95),paint('Shuttle',c));
const farCycle=fleet.build('Cycle distance',116,({shell,box,face,end})=>{
 for(const [x,z] of [[-.427,-.744],[.427,-.744],[0,.872]]){
  for(const s of [-1,1]){
   const circle=[];
   for(let j=0;j<8;j++)circle.push([x+s*.023,.318+.318*Math.cos(j*Math.PI/4),z+s*.318*Math.sin(j*Math.PI/4)]);
   face(circle,0x303336)
  }
 }
 box(0x09644d,0,.57,-.521,.776,.539,.962);
 box(0x25282b,0,.3,.342,.54,.096,.878);
 shell(null,[[.855,.395,-.91,-.424],[1.423,.404,-.954,-.314],[1.763,.249,-.984,-.242],[1.846,.131,-.984,-.228]],'paint');
 end(-.966,0,.789,.753,.324,0xffffff,'river')
});
const farRider=fleet.build('Cycle driver distance',40,({shell,box})=>{
 shell(null,[[.836,.139,.02,.247],[1.512,.191,.218,.431]],'paint');
 box(0x563a2e,0,1.633,.375,.199,.266,.215);
 for(const s of [-1,1])box(0x293347,s*.124,.703,.343,.137,.515,.231)
});
for(const [i,[x,y,a]] of mapData.rickshaws.entries()){
 const b=site('Cycle distance',x,y,a);
 farCycle(b,canopies[i%6]);
 if(i>=mapData.parkedRickshaws.length)farRider(b,[teal,chalk,truckBlue,saffron,cityRed][i%5])
}
finish();

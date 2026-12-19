// Match each vehicle's origin and heading at both distances. Small distant
// silhouettes also keep the streets populated in the full district view.
function distantVehicle(name,x,y,a,w,l,h,body){
 const b=site(name,x,y,a),coach=l>7;
 b(body,0,0,.11+h*.31,w,l,h*.62);
 b(autoGlass,0,coach?0:-.16,.11+h*.765,w*.945,l*(coach?.98:.67),h*.31);
 b(body,0,coach?0:-.16,.11+h*.95,w*.95,l*(coach?.98:.62),h*.1);
 if(coach)b(silk,0,-.5,h+.21,w*.72,l*.38,.21)
}
for(const [x,y,a]of [[22.4,-175,102.95],...mapData.opposite])distantVehicle('Coach distance',x,y,a,2.52,10.56,3.4,paint('Pearl coach',0xe2ddd2));
for(const [x,y,a,h,col]of [[37.02,-171.64,102.95,3.32,0xf9560d],[51.64,-168.28,102.95,4.51,0xb72631]])distantVehicle('Shuttle distance',x,y,a,2.6,11.9,h,paint('Coach',col));
for(let [i,[x,y,a]] of mapData.rickshaws.entries()){
 const b=site('Cycle distance',x,y,a);
 b(wood,0,-.53,.79,.79,.83,.39);
 b(edge,0,.39,.52,.07,1.11,.115);
 for(const k of [-1,1])b(roadRubber,k*.411,-.55,.447,.71,.71,.11,0,cyl6,90);
 b(roadRubber,0,.89,.447,.71,.71,.087,0,cyl6,90);
 if(i>=mapData.parkedRickshaws.length){
  b([teal,chalk,truckBlue,saffron,cityRed][i%5],0,.29,1.28,.39,.34,.83,0,blob);
  b(wood,0,.38,1.78,.22,.25,.28,0,blob)
 }
 b([roofRed,teal,indigo,cityRed,taxiGreen,ochre][i%6],0,-.48,1.26,.88,.93,.92,0,blob)
}
finish();

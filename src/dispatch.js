function vehicleHull(id,spec,scale){
 // Mirrors and registration plates don't stop a vehicle. The render
 // fit can shrink a model to its lane slot, never stretch it to fill it.
 const half=spec.size[2]*scale*.5-.024;
 let width=(spec.body?.[1]??spec.size[0])*scale*.5-.02;
 let hull;
 if(id.startsWith('m')){
  width=Math.min(.36,width);
  hull=roadHull([[-half,.082],[-.55*half,.235],[.19*half,width],[.39*half,width],[half,.065]])
 }else if(id==='pedal'||id==='cng'){
  const pedal=id==='pedal';
  width=Math.min(pedal ? .505 : .665,width);
  hull=roadHull([[-half,width*.83],[-half*.84,width],[pedal?-.17:.47,width],[half,pedal ? .055 : .14]])
 }else{
  if(!spec.body)width-=.155*scale;
  const cut=spec.body ? .18 : .105;
  hull=roadHull([[-half,width-cut],[-half+cut*1.5,width],[half-cut*1.7,width],[half,width-cut]])
 }
 return {half,width,hull}
}


// Persistent choices belong to the simulation slot, including depot buses.
const dhakaCatalog=DHAKA_CATALOG,parking=[],fleetCounts=new Map();
const passengerCars=['axio','premio','allion','grace','prius','fielder','vitz','aqua','swift','probox','axio','premio','axio','allion'];
const vans=['noah','voxy','hiace','xpander','ambulance','leguna','ace','noah','hiace','noah','voxy'];
const utilityCars=['cross','vezel','crv','chr','dmax','hilux','elf','tanker','vezel','cross'];
const premiumCars=['prado','x5','range','lc300','harrier','eclass','g63','lx570','alphard'];
const deliveries=['lpt','ranger','lpt','elf','lpt','ranger','tanker','lpt'];
// The depot dispatches a specific service, independent of fleet paint order.
const busBodies=['uiuAC','uiuShuttle','coaster','bus'];
const commuterBikes=Array.from({length:36},(_,i)=>'m'+String(1+(17*i)%36).padStart(2,'0'));
const lineup=[passengerCars,vans,utilityCars,deliveries,busBodies,['cng'],['pedal'],commuterBikes];
let rowsAssigned=0;
function assignFleet(){
 const counters=new Uint16Array(8);
 const rows=Array.from(driverAt.values());
 const north=v=>v.lane?.id===2&&(['turn','feed'].includes(v.lane.kind)||v.lane.kind==='approach'&&v.turn);
 // Spread the premium quota over eligible car slots, without converting motorcycles.
 const zone=rows.filter(north),eligible=zone.filter(v=>v.type<3),premium=new Set();
 const count=Math.min(eligible.length,Math.round(zone.length*.2));
 for(let i=0;i<count;i++)premium.add(eligible[Math.floor((i+.5)*eligible.length/count)]);
 let special=0;
 for(const v of rows){
  const list=lineup[v.type];
  const id=v.coach===2?'bus':v.coach===1?'uiuAC':v.coach===3?(v.phase===0?'coaster':'uiuShuttle'):premium.has(v)?premiumCars[special++%premiumCars.length]:list[counters[v.type]++%list.length];
  const spec=dhakaCatalog[id],size=spec.size;
  v.asset=id;v.coat=spec.alt?(fleetCounts.get(id)||0)%2:0;v.serial=rowsAssigned++;
  v.premiumZone=north(v);
  fleetCounts.set(id,(fleetCounts.get(id)||0)+1);
  // A model can be shorter than the existing safety envelope. Preserve its proportions.
  v.fit=Math.min(1,(v.half*2+.03)/size[2]);
  v.contact=vehicleHull(id,spec,v.fit);
  const w=size[0]*v.fit,h=size[1]*v.fit,l=size[2]*v.fit;
  const motor=v.type===7;
  v.lens=[motor||v.type===5?0:w*.326,h*(motor?.68:.45)+.1,l*.5,motor?0:w*.348,h*(motor?.68:.46)+.1,l*.5];
 }
}
assignFleet();
function parkVehicle(id,x,y,a,elevation,night=false){
 const m=new THREE.Matrix4().makeRotationY(a*rad).setPosition(-x,elevation,y);
 const spec=dhakaCatalog[id],coat=spec.alt?(fleetCounts.get(id)||0)%2:0;
 fleetCounts.set(id,(fleetCounts.get(id)||0)+1);
 parking.push({asset:id,pose:m,night,coat,serial:rowsAssigned++,fit:1,x,y,angle:a*rad,elevation,contact:vehicleHull(id,spec,1)});
 const [w,,l]=spec.size,shadow=m.clone().scale(new THREE.Vector3(w*1.34,1,l*1.23));
 shadow.elements[13]+=.012;parkedShadows.push({shadow,x,y,overnight:night})
}

const parkingModels=['crv','noah','aqua','axio','cross','fielder','hiace','premio','swift','vezel','allion','prius'];
let parkedIndex=0;
function car(x,y,a,elevation=0){
 parkVehicle(parkingModels[parkedIndex++%parkingModels.length],x,y,a,.102+elevation)
}
for(const [x,y,a] of mapData.parkedRickshaws)parkVehicle('pedal',x,y,a,.102);
for(const [x,y,a] of [[22.4,-175,102.95],...mapData.opposite])parkVehicle('uiuAC',x,y,a,.102,true);

const fs=require('node:fs'),THREE=require('../.build/three.cjs'),mapData=require('../assets/data.json');
function inspect(){
 const counts={},seen=new Set(),worst={};
 const tw=[.97,.91,.99,1.11,1.23,.72,.49,.4,1.51,1.02,.5];
 const parked=[];
 function row(places,type,half,kind){
  for(const [x,y,a] of places)parked.push({x,y,angle:a*Math.PI/180,half,type,id:parked.length,lane:{id:'curb-',kind}})
 }
 row(mapData.opposite,8,5.31,'buses');
 row(mapData.privateCars,9,2.49,'cars');
 row([...mapData.parkedRickshaws.slice(0,8),...mapData.parkedRickshaws.slice(15,19)],10,1.26,'rickshaws');
 function contact(v,u){
  if(v.lane===u.lane)return;
  const dx=v.x-u.x,dy=v.y-u.y;if(Math.abs(dx)>11||Math.abs(dy)>11)return;
  const ax=-Math.sin(v.angle),ay=Math.cos(v.angle),bx=-Math.sin(u.angle),by=Math.cos(u.angle);
  const c=Math.abs(ax*bx+ay*by),s=Math.abs(ax*by-ay*bx);
  const da=v.half+u.half*c+tw[u.type]*s-Math.abs(dx*ax+dy*ay);
  const db=u.half+v.half*c+tw[v.type]*s-Math.abs(dx*bx+dy*by);
  const wa=tw[v.type]+tw[u.type]*c+u.half*s-Math.abs(dx*ay-dy*ax);
  const wb=tw[u.type]+tw[v.type]*c+v.half*s-Math.abs(dx*by-dy*bx);
  const overlap=Math.min(da,db,wa,wb);
  if(overlap<.04)return;
  const key=[v.lane.id+v.lane.kind,u.lane.id+u.lane.kind].sort().join(' ');
  const id=[key,v.id,u.id].join('-');
  if(!seen.has(id)){seen.add(id);counts[key]=(counts[key]||0)+1}
  if(!worst[key]||worst[key][0]<overlap)worst[key]=[+overlap.toFixed(3),[v.id,u.id],[v.type,u.type],[Math.round(v.x),Math.round(v.y)],Math.round(trafficClock)]
 }
 const hz=+(process.argv[2]||30);for(let i=0;i<hz*300;i++){
  if(process.argv.includes('--twilight')){
   if(i===hz*25||i===hz*160)setNightTraffic(true);
   if(i===hz*125||i===hz*225)setNightTraffic(false)
  }
  drive(1/hz);
  if(i%Math.max(1,Math.floor(hz/30)))continue;
  const bins=new Map();
  for(const v of drivers){
   if(v.x> -44&&v.x<4&&v.y< -120&&v.y> -289)for(const u of parked)contact(v,u);
   const k=Math.floor(v.x/12)*1000+Math.floor(v.y/12);
   for(let a=k-1000;a<=k+1000;a+=1000)for(let b=a-1;b<=a+1;b++){
    const rows=bins.get(b);
    if(rows)for(const u of rows)contact(v,u)
   }
   if(!bins.has(k))bins.set(k,[]);
   bins.get(k).push(v)
  }
 }
 console.log('Five minutes at',hz,'Hz. Lane and roadside parking conflicts:',counts,JSON.stringify(worst));
 if(seen.size)throw Error('Vehicle envelopes overlap');
}
new Function('mapData','THREE',fs.readFileSync('src/traffic.js','utf8')+'\n('+inspect.toString()+')()')(mapData,THREE);

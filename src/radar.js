// One backing tile feeds a single composited map. Keeping the road and
// buildings in the same canvas avoids mismatched CSS/Canvas frames on rotation.
const mapTileSize=1280;
function paintRoadTile(tile,x,y){
 const g=tile.getContext('2d',{alpha:false});
 const s=1.85,half=tile.width/2,r=half/s;
 g.setTransform(1,0,0,1,0,0);
 g.fillStyle='#454e60';g.fillRect(0,0,tile.width,tile.height);
 g.setTransform(s,0,0,-s,half-x*s,half+y*s);
 g.lineJoin=g.lineCap='round';
 function area(rows,fill,w=.66){
  g.beginPath();
  for(const t of rows){
   if(Math.min(t[0],t[2],t[4])>x+r||Math.max(t[0],t[2],t[4])<x-r||
      Math.min(t[1],t[3],t[5])>y+r||Math.max(t[1],t[3],t[5])<y-r)continue;
   g.moveTo(t[0],t[1]);g.lineTo(t[2],t[3]);g.lineTo(t[4],t[5]);g.closePath()
  }
  g.fillStyle=g.strokeStyle=fill;g.lineWidth=w;g.fill();g.stroke()
 }
 const m=mapData;
 area(m.earth,'#424a58');area(m.field,'#325e52');area(m.recreation,'#325e52');
 area(m.loop,'#99979b');area(m.water,'#2e6685');
 for(const trees of [m.trees,m.linkTrees]){
  g.beginPath();
  for(const [u,v,h] of trees){
   if(Math.abs(u-x)>r||Math.abs(v-y)>r)continue;
   const d=Math.min(h*.49,4.6);
   g.moveTo(u+d,v);g.arc(u,v,d,0,Math.PI*2)
  }
  g.fillStyle='#656e6416';g.fill()
 }
 area(m.walk,'#656e80');area(m.parkPath,'#8fa89d');area(m.mudRoad,'#b6aca0');
 area(m.brickRoad,'#d6d9d9');
 for(const a of [m.road,m.circuit,bridgeAprons]){
  area(a,'#17253b',2);area(a,'#faf7ef',.68)
 }
 for(const d of madaniDecks){
  const a=deckPoint(d,-d.half,5),b=deckPoint(d,d.half,5);
  const e=deckPoint(d,d.half,bridgeSection.outer),f=deckPoint(d,-d.half,bridgeSection.outer);
  area([[...a,...b,...e],[...a,...e,...f]],'#faf7ef')
 }
 g.beginPath();
 for(const [e,n,u,v] of m.lines){
  if(Math.abs(x-e)>r||Math.abs(y-n)>r)continue;
  g.moveTo(e,n);g.lineTo(u,v)
 }
 g.strokeStyle='#b3b9bd';g.lineWidth=.39;g.stroke();
 for(const narrow of [false,true]){
  g.beginPath();
  for(const [e,n,a,l,w] of m.median){
   if(Math.abs(x-e)>r+l*.5||Math.abs(y-n)>r+l*.5||!!bridgeMedian(e,n,w)!==narrow)continue;
   const u=Math.cos(a*rad)*l/2,v=Math.sin(a*rad)*l/2;
   g.moveTo(e-u,n-v);g.lineTo(e+u,n+v)
  }
  if(narrow)for(const {x:e,y:n,c,s,half} of madaniDecks){
   const u=e-s*bridgeSection.divider,v=n+c*bridgeSection.divider;
   g.moveTo(u-half*c,v-half*s);g.lineTo(u+half*c,v+half*s)
  }
  g.lineWidth=narrow?bridgeSection.median:2.5;g.strokeStyle='#537567';g.stroke()
 }
 if(Math.abs(x+126)<r+16&&Math.abs(y-193)<r+12){
  g.save();g.translate(-126,193);g.rotate(7.5*rad);g.fillStyle='#c7c5c3';g.fillRect(-16,-8.9,28,17.8);
  g.fillStyle='#4f8978';g.fillRect(-2.52,-.28,7.04,1.66);g.restore()
 }
 if(Math.abs(x+283)<r+70&&Math.abs(y+125)<r+64){
  g.save();g.translate(-283,-75);g.rotate(10*rad);
  g.fillStyle='#b2b2ab';g.fillRect(-39,-58,80,26);
  g.fillStyle='#faf7ef';g.fillRect(-35.6,-41.7,76.6,5.7);
  for(const {path,width,lower} of hospitalRoutes){
   g.strokeStyle=lower?'#8c9098':'#faf7ef';g.lineWidth=width;g.beginPath();
   for(const [u,v] of path)g.lineTo(u,v);
   g.stroke()
  }
  g.restore()
 }
 const [gx,gy,a,w]=m.bashundhara.gates[0],[bx,by,bw]=m.lBlock.at(-1);
 g.beginPath();
 g.moveTo(gx-w*Math.cos(a*rad),gy-w*Math.sin(a*rad));g.lineTo(gx+w*Math.cos(a*rad),gy+w*Math.sin(a*rad));
 g.moveTo(bx-bw,by);g.lineTo(bx+bw,by);
 g.lineWidth=2.5;g.strokeStyle='#867f7a';g.stroke();
 const buildings=[];
 function lot(e,n,w,d,angle,h){
  if(Math.abs(e-x)>r||Math.abs(n-y)>r||w<3||d<3||h<2.4)return;
  const a=Math.cos(angle*rad),b=Math.sin(angle*rad);
  const corners=[];
  for(const [u,v] of [[-w,-d],[w,-d],[w,d],[-w,d]]){
   corners.push(e+(a*u-b*v)*.5,n+(b*u+a*v)*.5)
  }
  const z=Math.min(21,1.15+Math.pow(h,.755));
  buildings.push({e,n,z,corners,extent:(w+d)*.5,depth:0});
  g.save();g.translate(e+z*.34,n-z*.32);g.rotate(angle*rad);
  g.fillStyle='#312b353c';g.fillRect(-w/2,-d/2,w,d);g.restore()
 }
 for(const b of solids){
  if(b.cameraOnly||b.parked||b.base>5)continue;
  const pad=b.padding??.88;
  lot(b.x,b.y,2*(b.w-pad),2*(b.d-pad),b.angle,b.h-1.16)
 }
 for(const [u,v,w,d,a,h] of m.skyline)lot(u,v,w,d,a,h);
 for(const [u,v,w,d,a,floors] of m.linkLots)lot(u,v,w,d,a,floors*3.1);
 return {x,y,s,buildings,visible:[],points:new Float32Array(16)}
}
// Keep the first tile synchronous so the map is ready at spawn. The
// following ones are painted off the drive thread. A late result must
// never replace the map after a reset, fast travel or vehicle change.
let roadPainter,painting=null,readyTile;
function prepareRoadPainter(){
 if(roadPainter!==undefined||typeof Worker!=='function'||typeof OffscreenCanvas!=='function')return;
 function fail(){roadPainter?.terminate();roadPainter=null;painting=null}
 const code=[paintRoadTile,bridgeMedian,deckPoint].map(f=>f.toString()).join('\n')+`
  let mapData,solids,bridgeAprons,madaniDecks,bridgeSection,hospitalRoutes;
  const rad=Math.PI/180,tile=new OffscreenCanvas(${mapTileSize},${mapTileSize});
  self.onmessage=({data})=>{
   if(data.mapData){({mapData,solids,bridgeAprons,madaniDecks,bridgeSection,hospitalRoutes}=data);return}
   const frame=paintRoadTile(tile,data.x,data.y);
   const image=tile.transferToImageBitmap();
   postMessage({frame,image},[image])
  }`;
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
 try{
  roadPainter=new Worker(url);
  roadPainter.onerror=e=>{e.preventDefault();fail()};
  roadPainter.onmessage=({data})=>{
   if(driving&&painting===roadMap){
    readyTile=data;miniTime=0
   }else data.image.close();
   painting=null
  };
  const fields='earth field recreation loop water trees linkTrees walk parkPath mudRoad brickRoad road circuit lines median bashundhara lBlock skyline linkLots'.split(' ');
  const data=Object.fromEntries(fields.map(k=>[k,mapData[k]]));
  roadPainter.postMessage({mapData:data,solids,bridgeAprons,madaniDecks,bridgeSection,hospitalRoutes})
 }catch{fail()}finally{URL.revokeObjectURL(url)}
}
function bakeMap(x,y){
 const tile=document.createElement('canvas');tile.width=tile.height=mapTileSize;
 return {...paintRoadTile(tile,x,y),tile}
}
function panelMap(){
 const px=-model.car.position.x,py=model.car.position.z;
 // Commit the bitmap and its CSS projection on the same animation frame.
 if(readyTile){
  const {frame,image}=readyTile;
  if(roadMap&&Math.abs(frame.x-px)<77&&Math.abs(frame.y-py)<77){
   const tile=roadMap.tile,g=tile.getContext('2d');
   g.resetTransform();g.drawImage(image,0,0);roadMap={...frame,tile}
  }
  image.close();readyTile=null
 }
 const delta=roadMap?Math.max(Math.abs(px-roadMap.x),Math.abs(py-roadMap.y)):Infinity;
 if(delta>150)roadMap=bakeMap(Math.round(px),Math.round(py));
 else if(delta>95&&roadPainter&&!painting){
  painting=roadMap;roadPainter.postMessage({x:Math.round(px),y:Math.round(py)})
 }
 const {tile,x,y,s,buildings,visible,points}=roadMap;
 const scale=4.24/(1+.46*chasePace.at(Math.min(1,stepDebt*120)));
 const g=$('mini').getContext('2d'),a=followYaw,cos=Math.cos(a),sin=Math.sin(a);
 const pitch=41*rad,up=Math.cos(pitch),tilt=Math.sin(pitch);
 const tone=Math.round(skyU.night.value*48),night=tone/48;
 const yaw=model.car.rotation.y;
 if(roadMap.tone===tone&&roadMap.px===px&&roadMap.py===py&&roadMap.a===a&&
    roadMap.yaw===yaw&&roadMap.compact===compact.matches&&roadMap.scale===scale)return;
 roadMap.px=px;roadMap.py=py;roadMap.a=a;roadMap.yaw=yaw;
 roadMap.compact=compact.matches;roadMap.scale=scale;
 if(roadMap.tone!==tone){
  roadMap.tone=tone;
  const mix=(r,g,b,dr,dg,db)=>'rgb('+Math.round(r+(dr-r)*night)+','+Math.round(g+(dg-g)*night)+','+Math.round(b+(db-b)*night)+')';
  roadMap.roof=mix(127,145,166,72,88,111);
  roadMap.lit=mix(106,125,144,46,61,82);
  roadMap.shade=mix(75,86,108,33,41,66);
 }
 // The cached tile is north-up, raster Y points down. Use the same yaw,
 // scale and pitch as the extruded footprints. Never project past the eye.
 g.setTransform(cos*scale/s,sin*up*scale/s,-sin*scale/s,cos*up*scale/s,280,243.2);
 g.drawImage(tile,(x-px)*s-tile.width/2,(py-y)*s-tile.height/2);
 g.resetTransform();
 if(tone){g.fillStyle='rgba(7,17,42,'+night*.58+')';g.fillRect(0,0,560,320)}
 let X,Y;
 function project(e,n,h=0){
  const dx=e-px,dy=n-py,forward=dy*cos-dx*sin;
  const zoom=scale;
  X=280+(dx*cos+dy*sin)*zoom;Y=243.2-(forward*up+h*tilt)*zoom
 }
 visible.length=0;
 for(const b of buildings){
  const dx=b.e-px,dy=b.n-py,d=dy*cos-dx*sin;
  if(d< -77/(scale*up)-b.extent-b.z||d>244/(scale*up)+b.extent||Math.abs(dx*cos+dy*sin)>280/scale+b.extent)continue;
  b.depth=d;visible.push(b)
 }
 visible.sort((a,b)=>b.depth-a.depth);
 g.lineWidth=1;g.lineJoin=g.lineCap='round';
 const {roof,lit,shade}=roadMap;
 for(const b of visible){
  const p=b.corners;
  for(let i=0;i<8;i+=2){
   project(p[i],p[i+1]);points[i]=X;points[i+1]=Y;
   project(p[i],p[i+1],b.z);points[i+8]=X;points[i+9]=Y
  }
  for(let i=0;i<8;i+=2){
   const j=(i+2)%8;
   const dx=points[j]-points[i],dy=points[j+1]-points[i+1];
   if(dx*(points[i+9]-points[i+1])-dy*(points[i+8]-points[i])>=0)continue;
   g.beginPath();g.moveTo(points[i],points[i+1]);g.lineTo(points[j],points[j+1]);
   g.lineTo(points[j+8],points[j+9]);g.lineTo(points[i+8],points[i+9]);g.closePath();
   g.fillStyle=g.strokeStyle=dy>0?lit:shade;g.fill();g.stroke()
  }
  g.beginPath();
  for(let i=8;i<16;i+=2)g.lineTo(points[i],points[i+1]);
  g.closePath();g.fillStyle=roof;g.fill();g.strokeStyle='#ffffff32';g.stroke()
 }
 // Heading stays legible over roofs, lane paint and shadows.
 g.save();g.translate(280,243.2);g.rotate(a-yaw);
 if(compact.matches||navigator.maxTouchPoints>0)g.scale(1.56,1.56);
 g.fillStyle='#0e1424';g.beginPath();g.arc(0,0,18,0,Math.PI*2);g.fill();
 g.strokeStyle='#ffffff4d';g.lineWidth=1.5;g.stroke();
 g.fillStyle='#e4ff47';g.beginPath();g.moveTo(0,-13);g.lineTo(11,10);g.lineTo(0,6);g.lineTo(-11,10);g.closePath();g.fill();g.restore();
 // The compass rides the frame. Keep it separate from the arrow at due south.
 const edge=Math.min(280/Math.max(.001,Math.abs(sin)),160/Math.max(.001,Math.abs(cos)));
 $('north').style.left=(50+edge*sin/5.6)+'%';$('north').style.top=(50-edge*cos/3.2)+'%';
}

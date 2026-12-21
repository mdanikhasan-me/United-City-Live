// Bake only the ground. The camera and the height projection share the
// same focal length, in units of a 560 × 320 view over the moving map.
function bakeMap(x,y){
 const tile=$('mapGround'),g=tile.getContext('2d',{alpha:false});
 const s=1.85,half=tile.width/2,r=half/s;
 g.setTransform(1,0,0,1,0,0);
 g.fillStyle='#aaa59e';g.fillRect(0,0,tile.width,tile.height);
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
 area(m.earth,'#a8a39e');area(m.field,'#969b91');area(m.recreation,'#969b91');
 area(m.loop,'#a8a19a');area(m.bank,'#9ba1a2');area(m.water,'#788e9e');
 for(const trees of [m.trees,m.linkTrees]){
  g.beginPath();
  for(const [u,v,h] of trees){
   if(Math.abs(u-x)>r||Math.abs(v-y)>r)continue;
   const d=Math.min(h*.49,4.6);
   g.moveTo(u+d,v);g.arc(u,v,d,0,Math.PI*2)
  }
  g.fillStyle='#656e6416';g.fill()
 }
 area(m.walk,'#bdb9b4');area(m.parkPath,'#c4beb7');area(m.mudRoad,'#b4ada5');
 area(m.brickRoad,'#c1bbb4');
 for(const a of [m.road,m.circuit,bridgeAprons]){
  area(a,'#a19d96',2);area(a,'#d6d2cd',.68)
 }
 for(const d of madaniDecks){
  const a=deckPoint(d,-d.half,5),b=deckPoint(d,d.half,5);
  const e=deckPoint(d,d.half,bridgeSection.outer),f=deckPoint(d,-d.half,bridgeSection.outer);
  area([[...a,...b,...e],[...a,...e,...f]],'#d6d2cd')
 }
 g.beginPath();
 for(const [e,n,u,v] of m.lines){
  if(Math.abs(x-e)>r||Math.abs(y-n)>r)continue;
  g.moveTo(e,n);g.lineTo(u,v)
 }
 g.strokeStyle='#b8b4b0';g.lineWidth=.39;g.stroke();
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
  g.lineWidth=narrow?bridgeSection.median:2.5;g.strokeStyle='#a6a29c';g.stroke()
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
 return {tile,x,y,s,buildings,visible:[],points:new Float32Array(16)}
}
function panelMap(){
 const px=-model.car.position.x,py=model.car.position.z;
 if(!roadMap||Math.abs(px-roadMap.x)>84||Math.abs(py-roadMap.y)>84)roadMap=bakeMap(Math.round(px),Math.round(py));
 const {tile,x,y,s,buildings,visible,points}=roadMap;
 const scale=5.5/(1+.56*chasePace.at(Math.min(1,stepDebt*120)));
 const g=$('mini').getContext('2d'),a=followYaw,cos=Math.cos(a),sin=Math.sin(a);
 const pitch=54*rad,up=Math.cos(pitch),tilt=Math.sin(pitch),focal=690;
 // CSS perspective keeps the cached road tile on the compositor. The
 // overlay only projects nearby boxes on top of the ground.
 const tone=Math.round(skyU.night.value*48),night=tone/48;
 const yaw=model.car.rotation.y;
 if(roadMap.tone===tone&&roadMap.px===px&&roadMap.py===py&&roadMap.a===a&&
    roadMap.yaw===yaw&&roadMap.compact===compact.matches&&roadMap.scale===scale)return;
 roadMap.px=px;roadMap.py=py;roadMap.a=a;roadMap.yaw=yaw;
 roadMap.compact=compact.matches;roadMap.scale=scale;
 tile.style.transform='perspective(123.214286cqw) rotateX(54deg) scale('+scale/s+') rotate('+a+'rad) translate('+
  (100*(x-px)*s/tile.width-50)+'%,'+(100*(py-y)*s/tile.width-50)+'%)';
 if(roadMap.tone!==tone){
  roadMap.tone=tone;
  const mix=(r,g,b,dr,dg,db)=>'rgb('+Math.round(r+(dr-r)*night)+','+Math.round(g+(dg-g)*night)+','+Math.round(b+(db-b)*night)+')';
  roadMap.roof=mix(169,171,180,81,91,113);
  roadMap.lit=mix(139,141,148,54,62,82);
  roadMap.shade=mix(108,110,119,33,41,66);
  // Crossfade towards cool slate without rotating the water and park hues.
  tile.style.filter=tone?'brightness('+(1-night*.51)+') contrast('+(1+night*.72)+') saturate('+(1-night*.46)+')':'none';
  tile.style.opacity=String(1-night*.19)
 }
 g.clearRect(0,0,560,320);
 let X,Y;
 function project(e,n,h=0){
  const dx=e-px,dy=n-py,forward=dy*cos-dx*sin;
  // A large campus building can span the eye plane. Clip its back
  // corners behind the map instead of projecting a mirrored roof.
  const zoom=scale/Math.max(.15,1+(forward*tilt-h*up)*scale/focal);
  X=280+(dx*cos+dy*sin)*zoom;Y=243.2-(forward*up+h*tilt)*zoom
 }
 visible.length=0;
 for(const b of buildings){
  const dx=b.e-px,dy=b.n-py,d=dy*cos-dx*sin;
  if(d< -69-b.extent||d>238+b.extent||Math.abs(dx*cos+dy*sin)>280/scale+d*.33+b.extent)continue;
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
 if(compact.matches)g.scale(1.35,1.35);
 g.fillStyle='#101013';g.beginPath();g.arc(0,0,18,0,Math.PI*2);g.fill();
 g.strokeStyle='#ffffff4d';g.lineWidth=1.5;g.stroke();
 g.fillStyle='white';g.beginPath();g.moveTo(0,-13);g.lineTo(11,10);g.lineTo(0,6);g.lineTo(-11,10);g.closePath();g.fill();g.restore();
 // The compass rides the frame. Keep it separate from the arrow at due south.
 const edge=Math.min(280/Math.max(.001,Math.abs(sin)),160/Math.max(.001,Math.abs(cos)));
 $('north').style.left=(50+edge*sin/5.6)+'%';$('north').style.top=(50-edge*cos/3.2)+'%';
}

// Jhao Bon only. One shared skeleton and indexed, vertex-coloured mesh
// per gathering. Coordinates inside a figure are right, up, forward.
const groveLife=(()=>{
 const V=THREE.Vector3,M=THREE.Matrix4,pi=Math.PI;
 const cloth=SM({vertexColors:true,roughness:.87,skinning:true});
 const hair=[0x231b1b,0x251c1a,0x17161a,0x31221e,0x191922];
 const skin=[0xb46e48,0x9b5434,0xd78d60,0x85462f,0xc17d54,0xa05f41];
 const tops=[0x087a77,0xe4aa3d,0x943344,0x335989,0x206553,0xba4929,0x555289,0xe3d5ba,0x212f48,0x46739a,0x688450,0xcd7960];
 const bottoms=[0x243650,0x343338,0x425872,0x373f43,0x5b5047];
 const ivory=0xf6edd9,ink=0x1b1c26;
 const shade=(c,f)=>new THREE.Color(c).multiplyScalar(f).getHex();
 const pick=n=>Math.floor(Math.random()*n);
 const spotGroups=[],smokers=[];
 const softShadow=tex(64,64,g=>{
  const penumbra=g.createRadialGradient(32,32,0,32,32,32);
  penumbra.addColorStop(0,'rgba(12,17,16,.77)');
  penumbra.addColorStop(.42,'rgba(12,17,16,.41)');
  penumbra.addColorStop(1,'rgba(12,17,16,0)');
  g.fillStyle=penumbra;g.fillRect(0,0,64,64)
 },false);
 const contacts=motorPool(roadPlane,new THREE.MeshBasicMaterial({map:softShadow,transparent:true,depthWrite:false}),84,'Grove contact');
 const ball=new THREE.SphereGeometry(.5,8,5),tiny=new THREE.SphereGeometry(.5,6,3);
 const thin=new THREE.CylinderGeometry(.5,.5,1,5),up=new V(0,1,0);
 // Closed elliptical rings let the jaw, chest, waist and cuffs keep their
 // own proportions. The extra channel offsets the centre of a ring.
 function profile(rows,sides=8){
  const g=new THREE.BufferGeometry(),p=[],idx=[];
  rows.forEach(([y,w,d,z=0],j)=>{
   for(let i=0;i<sides;i++){
    const a=2*pi*i/sides,b=j*sides+i,c=j*sides+(i+1)%sides;
    p.push(Math.sin(a)*w*.5,y,z+Math.cos(a)*d*.5);
    if(j)idx.push(b-sides,c-sides,b,b,c-sides,c);
   }
  });
  const last=(rows.length-1)*sides;
  for(let i=1;i<sides-1;i++)idx.push(0,i+1,i,last,last+i,last+i+1);
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g
 }
 const head=profile([[-.133,.087,.119,.03],[-.094,.163,.182,.02],[-.042,.202,.208,.012],[.041,.218,.222,.004],[.101,.186,.209],[.136,.094,.11]],12);
 const torso=profile([[0,.37,.257],[.045,.38,.266],[.206,.348,.235],[.398,.425,.269],[.506,.446,.233],[.556,.204,.162]],10);
 const tapered=profile([[-.5,.7,.73],[-.39,.82,.82],[.26,1,1],[.5,.93,.93]],7);
 const denim=profile([[-.5,.79,.84],[-.422,.76,.8],[.05,.89,.9],[.5,1,1]],7);
 const collar=profile([[-.5,1,1],[.5,.87,.88]],10);
 // A waist, two bouts and a real soundboard edge, shared by both instruments.
 const outline=new THREE.Shape();
 outline.moveTo(-.288,0);
 for(const s of [1,-1]){
  if(s===1)outline.bezierCurveTo(-.297,.211,-.152,.255,-.017,.178);
  else outline.bezierCurveTo(.256,-.159,.161,-.223,.041,-.171);
  if(s===1)outline.bezierCurveTo(.075,.119,.102,.209,.195,.158);
  else outline.bezierCurveTo(-.038,-.135,-.052,-.229,-.159,-.214);
  if(s===1)outline.bezierCurveTo(.255,.132,.264,.058,.264,0);
  else outline.bezierCurveTo(-.247,-.203,-.29,-.113,-.288,0)
 }
 outline.closePath();
 const guitarShape=new THREE.ExtrudeGeometry(outline,{depth:.101,bevelEnabled:false,curveSegments:5});
 const disk=new THREE.CylinderGeometry(.5,.5,1,20).rotateX(pi/2);
 const lensRing=new THREE.TorusGeometry(.031,.0034,4,12);
 const local=new THREE.Object3D(),m=new M(),normal=new THREE.Matrix3(),p=new V(),tint=new THREE.Color();
 const base=new M();
 let coords,normals,rgb,index,trim,distant,bones,weights,joints,joint,detail;
 // Reuse the exact position and colour buffers for far views. Run four
 // strips around the volumes and leave out individual fingers and trims.
 function coarseShape(g,start){
  if(detail)return;
  const sphere=g===ball||g===tiny;
  const stride=sphere?g.parameters.widthSegments+1:g===head?12:g===torso||g===collar?10:g===denim||g===tapered?7:0;
  if(!stride){
   if(g===guitarShape||g===unit){
    const ids=g.index?.array;
    for(let i=0;i<(ids?.length||g.attributes.position.count);i++)distant.push(start+(ids?ids[i]:i))
   }
   return
  }
  const rows=g.attributes.position.count/stride;
  const count=sphere?stride-1:stride;
  for(let j=0;j<4;j++){
   const i=Math.round(j*count/4),k=Math.round((j+1)*count/4)%count;
   if(sphere){
    const r=start+stride*Math.floor(rows/2);
    distant.push(start,r+i,r+k,start+(rows-1)*stride,r+k,r+i)
   }else{
    const a=start+i,b=start+k,offset=(rows-1)*stride;
    distant.push(a,b,a+offset,a+offset,b,b+offset)
   }
  }
 }
 function emit(g,color){
  local.updateMatrix();m.multiplyMatrices(base,local.matrix);normal.getNormalMatrix(m);
  const start=coords.length/3,attr=g.attributes,faces=detail?trim:index;
  coarseShape(g,start);
  tint.setHex(color);
  for(let i=0;i<attr.position.count;i++){
   p.fromBufferAttribute(attr.position,i).applyMatrix4(m);coords.push(p.x,p.y,p.z);
   p.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normal);normals.push(p.x,p.y,p.z);
   rgb.push(tint.r,tint.g,tint.b);joints.push(joint,0,0,0);weights.push(1,0,0,0)
  }
  const ids=g.index?.array;
  for(let j=0;j<(ids?.length||attr.position.count);j++)faces.push(start+(ids?ids[j]:j))
 }
 function shape(g,c,x,y,z,w=1,h=1,d=1,roll=0,pitch=0,yaw=0){
  local.position.set(x,y,z);local.scale.set(w,h,d);local.rotation.set(pitch,yaw,roll,'YXZ');emit(g,c)
 }
 const oval=(...a)=>shape(ball,...a),dot=(...a)=>shape(tiny,...a),box=(...a)=>shape(unit,...a);
 function link(g,c,a,b,w,d=w,extra=0){
  p.set(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  local.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
  local.scale.set(w,p.length()+extra,d);local.quaternion.setFromUnitVectors(up,p.normalize());emit(g,c)
 }
 function attach(parent,x,y,z){
  const b=new THREE.Bone();b.position.set(x,y,z);if(parent)parent.add(b);
  joint=bones.push(b)-1;b.userData.index=joint;return b
 }
 function portrait(id,y,skinTone,style,long,singing,cap){
  const hairTone=hair[id%hair.length],lip=shade(skinTone,.54);
  shape(head,skinTone,0,y,.024);
  oval(hairTone,0,y+.086,-.001,.243,.156,.269);
  oval(hairTone,0,y+.011,-.051,.222,.206,.157);
  for(const s of [-1,1]){
   dot(skinTone,s*.103,y-.023,.019,.045,.061,.04);
   dot(hairTone,s*.097,y+.036,.042,.039,.099,.096)
  }
  if(long){
   oval(hairTone,0,y-.095,-.104,.232,.388,.139,0,.13);
   if(style%2)oval(hairTone,0,y+.081,-.147,.146,.147,.156);
   else for(const s of [-1,1])oval(hairTone,s*.104,y-.086,.008,.056,.295,.088,s*.068,-.24)
  }else if(cap){
   oval(ink,0,y+.124,.016,.26,.137,.279);
   oval(ink,0,y+.087,.151,.246,.023,.19,0,.08);
   box(ivory,0,y+.131,.153,.046,.018,.005)
  }else if(style===0||style===4){
   for(let j=0;j<6;j++)dot(hairTone,.083*Math.sin(j),y+.117+.023*Math.sin(j*2),.043+.064*Math.cos(j),.111,.096,.111)
  }else if(style!==1)oval(hairTone,.006,y+.121,.078,.238,.099,.158,style===2?.24:-.17);
  detail=true;
  for(const s of [-1,1]){
   const x=s*.044;
   dot(0xeee0cf,x,y+.004,.132,.036,.013,.009);
   dot(0x23191a,x,y+.004,.136,.014,.015,.008);
   dot(ink,x,y+.011,.134,.035,.005,.006,s*.04);
   dot(hairTone,s*.046,y+.033,.13,.051,.009,.011,-s*.088);
   if(id%6===0){
    shape(lensRing,ink,x,y+.004,.145,1.15,.88,1);
    box(ink,s*.095,y+.009,.079,.006,.008,.142,0,0,-s*.18)
   }
   if(long)dot(0xeebb6b,s*.112,y-.052,.025,.014,.022,.016)
  }
  if(id%6===0)box(ink,0,y+.009,.146,.023,.007,.006);
  dot(skinTone,0,y-.023,.141,.033,.048,.036);
  const mouthJoint=joint;
  const jaw=singing?attach(bones[joint],0,.08,.13):null;
  dot(singing?0x4d2926:lip,0,y-.069,.13,.06,singing?.033:.009,.012);
  for(const s of [-1,1])dot(lip,s*.024,y-.064,.129,.024,.008,.008,s*.47);
  joint=mouthJoint;
  if(singing)dot(0xffedce,0,y-.06,.137,.036,.006,.006);
  if(!long&&(id%5===1||id%5===4)){
   dot(hairTone,0,y-.046,.147,.066,.011,.011);
   oval(hairTone,0,y-.112,.078,.14,.053,.119);
   for(const s of [-1,1])dot(hairTone,.067*s,y-.085,.081,.036,.1,.079,s*-.5)
  }
  detail=false;return jaw
 }
 function instrument(y,light){
  const wood=light?0xd7893c:0xa94c21;
  const part=(g,c,x,h,z,w,l,d)=>shape(g,c,x*.984-h*.178,y+h*.984+x*.178,z,w,l,d,.179);
  part(guitarShape,0x53261e,-.093,0,.153,1.025,1.027,1);
  part(guitarShape,ivory,-.093,0,.252,1.014,1.016,.048);
  part(guitarShape,wood,-.093,0,.257,1,1,.035);
  part(disk,0x51261c,-.031,0,.263,.147,.147,.005);
  part(disk,0xf4cb78,-.031,0,.267,.133,.133,.004);
  part(disk,0x251a18,-.031,0,.271,.114,.114,.004);
  part(ball,0x57201a,-.071,-.091,.263,.155,.081,.008);
  part(unit,0x502a19,.343,0,.225,.565,.056,.044);
  part(unit,0x2c201e,.339,0,.259,.55,.063,.027);
  part(unit,wood,.661,0,.233,.132,.087,.037);
  part(unit,0x371f17,-.217,0,.267,.033,.119,.018);
  detail=true;
  for(let i=0;i<14;i++)part(unit,0xdfc7a1,.59-.05*i+.00112*i*i,0,.274,.004,.062,.004);
  for(let i=-2.5;i<=2.5;i++)part(unit,0xf8dba0,.197,i*.009,.279,.836,.0022,.0022);
  for(let i=0;i<3;i++)for(const s of [-1,1])part(tiny,ivory,.627+.037*i,s*.051,.235,.021,.032,.019);
  detail=false
 }
 function clothes(id,hip,shirt,accent,hoodie,bag,long){
  shape(torso,shirt,0,hip+.019,0,long?.935:1,1,1);
  shape(collar,accent,0,hip+.041,0,long?.363:.392,.034,.275);
  if(hoodie)oval(shirt,0,hip+.519,-.109,.375,.165,.21);
  if(bag){
   oval(ink,0,hip+.273,-.194,.361,.43,.239);
   oval(shade(ink,1.83),0,hip+.229,-.277,.31,.23,.129);
   box(0x747a8e,0,hip+.25,-.343,.196,.009,.008);
   box(ivory,.088,hip+.232,-.346,.012,.035,.01);
   for(const s of [-1,1]){
    link(cyl6,ink,[s*.133,hip+.553,.072],[s*.146,hip+.403,.113],.046);
    link(cyl6,ink,[s*.146,hip+.403,.113],[s*.178,hip+.179,.046],.044);
    link(cyl6,ink,[s*.133,hip+.553,.072],[s*.132,hip+.414,-.223],.05)
   }
  }
  detail=true;
  shape(collar,accent,0,hip+.555,.003,.209,.046,.177);
  if(hoodie){
   for(const s of [-1,1])link(thin,ivory,[s*.041,hip+.544,.098],[s*.047,hip+.364,.146],.008);
   box(shade(shirt,.83),0,hip+.164,.117,.226,.131,.018)
  }else if(id%3===0){
   box(accent,0,hip+.409,.137,.235,.042,.006);
   box(ivory,0,hip+.371,.137,.232,.013,.005)
  }else{
   box(accent,.093,hip+.397,.119,.084,.089,.019,.016,0,.26);
   box(ivory,.096,hip+.426,.133,.047,.008,.004,.016,0,.26)
  }
  detail=false
 }
 function buildPerson(group,pose,id){
  const {x,n,yaw,seated,guitar,smoke,singer,long,activity}=pose;
  const height=(long?.918:.964)+Math.random()*.067;
  const hip=seated?.166:.886;
  const shirt=tops[id%tops.length],tone=skin[(id*5+pick(3))%skin.length],pants=bottoms[id%5];
  const accent=id%2===0?shade(shirt,.61):ivory;
  const sneaker=id%3===0?ivory:ink,hoodie=id%4===2,bag=!seated&&id%4===1;
  const anchor=attach(null,group.x-x,0,n-group.n);
  anchor.rotation.y=yaw;anchor.scale.setScalar(height);anchor.updateMatrix();
  base.copy(anchor.matrix);
  pose.contacts=[];
  function shadow(u,z,w,d){
   const at=new V(u,0,z).applyMatrix4(base);
   pose.contacts.push(new M().makeRotationY(yaw).scale(new V(w,1,d)).setPosition(at.x-group.x,-.081,at.z+group.n))
  }
  if(seated)shadow(0,.172,1.35,1.31);
  shape(collar,pants,0,hip-.023,0,.356,.176,.24);
  if(seated)oval(pants,0,hip-.06,0,.373,.241,.291);
  const step=(Math.random()-.5)*.21;
  for(const side of [-1,1]){
   const a=[side*.088,hip-.041,0];
   const knee=seated?[side*.319,.168,.259]:[side*.117,.492,step*side*.6+.03];
   const ankle=seated?[-side*.037,.083,.404+side*.069]:[side*.133,.108,step*side];
   link(denim,pants,a,knee,.184,.197,.068);
   link(denim,pants,knee,ankle,.147,.159,.041);
   oval(pants,...knee,.16,.166,.169);
   const sx=seated?-side*.174:ankle[0]+side*.012,sz=ankle[2]+(seated?0:.052),turn=seated?-side*1.55:side*.13;
   oval(sneaker,sx,.074,sz,.136,.129,.28,0,.064,turn);
   oval(0xe9e4d6,sx,.034,sz,.14,.065,.287,0,0,turn);
   if(!seated){
    shadow(sx,sz,.441,.592);
    shape(collar,shade(pants,.82),ankle[0],.157,ankle[2],.132,.049,.139);
    detail=true;
    for(let j=0;j<3;j++)box(sneaker===ink?ivory:ink,sx,.136-j*.006,sz+j*.023,.078,.009,.01,0,0,turn);
    detail=false
   }
  }
  const chest=attach(anchor,0,hip,0);
  shape(collar,tone,0,hip+.591,0,.125,.17,.121);
  clothes(id,hip,shirt,accent,hoodie,bag,long);
  const neck=attach(chest,0,.61,0);
  const jaw=portrait(id,hip+.759,tone,id%5,long,singer,!long&&id%7===3);
  joint=chest.userData.index;
  if(guitar)instrument(hip+.218,guitar===1);
  const arms=[];
  for(const s of [-1,1]){
   const shoulder=[s*.197,hip+.46,0],holding=s===-1&&smoke,strum=guitar&&s===-1;
   const action=holding?'smoke':guitar?(strum?'strum':'chord'):seated?'rest':
      s===1?activity:'idle';
   let el=[s*.248,hip+.161,.043],wrist=[s*.232,hip-.126,.098];
   switch(action){
    case 'smoke':el=[-.229,hip+.245,.21];wrist=[-.07,hip+.585,.221];break;
    case 'chord':el=[.46,hip+.171,.066];wrist=[.443,hip+.254,.237];break;
    case 'strum':el=[-.304,hip+.317,.302];wrist=[-.091,hip+.228,.322];break;
    case 'rest':el=[s*.251,hip+.21,.136];wrist=[s*.207,hip+.067,.341];break;
    case 'phone':el=[.243,hip+.17,.119];wrist=[.137,hip+.39,.349];break;
    case 'cup':el=[.252,hip+.177,.093];wrist=[.185,hip+.236,.362];break;
    case 'talk':el=[.248,hip+.189,.097];wrist=[.278,hip+.337,.36];break;
    case 'beat':el=[.335,hip+.229,.136];wrist=[.373,hip+.401,.373];break;
    case 'pocket':el=[.28,hip+.174,-.068];wrist=[.145,hip-.027,.094];break
   }
   const upper=attach(chest,shoulder[0],shoulder[1]-hip,0);
   const end=shoulder.map((v,j)=>v+(el[j]-v)*.66);
   oval(shirt,...shoulder,.169,.159,.174);
   link(tapered,shirt,shoulder,hoodie?el:end,.166,.173,.03);
   if(!hoodie){
    link(tapered,tone,end,el,.106,.109,.034);
    link(collar,accent,end,end.map((v,j)=>v*.82+el[j]*.18),.149,.149,.006)
   }
   dot(hoodie?shirt:tone,...el,hoodie?.129:.1,hoodie?.133:.1,hoodie?.136:.105);
   const fore=attach(upper,el[0]-shoulder[0],el[1]-shoulder[1],el[2]);
   const cuff=el.map((v,j)=>v*.13+wrist[j]*.87);
   link(tapered,hoodie?shirt:tone,el,hoodie?cuff:wrist,hoodie?.139:.097,hoodie?.137:.098,.029);
   if(hoodie)link(cyl6,shade(shirt,.75),cuff,wrist,.093,.088,.009);
   if(!hoodie&&s===1&&id%3===0){
    link(cyl6,ink,cuff,cuff.map((v,j)=>v*.42+wrist[j]*.58),.091,.092);
    box(ink,cuff[0]+.036,cuff[1],cuff[2],.024,.049,.05)
   }
   const [u,v,z]=wrist;
   const handY=v+(holding?.045:action==='idle'?-.041:0);
   oval(tone,u,handY,z,.083,.115,.087,0,holding?.19:0);
   detail=true;
   dot(tone,u-s*.035,handY+.004,z+.023,.044,.069,.046);
   if(action==='talk'||action==='beat'||action==='strum'){
    const lift=action==='strum'?-.046:.044;
    for(let i=0;i<4;i++)dot(tone,u+(i-1.5)*.016,handY+lift,z+.009,.021,.065-.006*Math.abs(1-i),.037,(1.5-i)*.093)
   }
   if(holding){
    for(const j of [0,1])link(thin,tone,[u,handY+.025+j*.02,z],[-.025,hip+.68+j*.014,.194],.022);
    link(thin,ivory,[-.02,hip+.688,.139],[-.044,hip+.665,.285],.011);
    dot(0xff6524,-.044,hip+.665,.286,.015,.015,.015);
    smokers.push({group,fore,tip:new V(-.044-el[0],hip+.665-el[1],.286-el[2]),phase:Math.random()*6})
   }else if(action==='phone'){
    box(ink,u,v+.05,z,.085,.155,.016,.035,-.36);
    box(0xb3ccd5,u,v+.053,z-.009,.073,.129,.006,.035,-.36)
   }else if(action==='cup'){
    shape(collar,0x9b4023,u-.045,v+.026,z,.081,.124,.081);
    shape(cyl6,ivory,u-.045,v+.091,z,.094,.012,.094)
   }else if(action==='chord'){
    for(let i=0;i<4;i++)dot(tone,u-.034+i*.019,v+.044,z+.053,.02,.068,.02,.21)
   }
   detail=false;arms.push({fore,upper,action})
  }
  pose.rig={chest,neck,jaw,arms,phase:Math.random()*6.28,rate:.69+Math.random()*.61};
  pose.anchor=anchor;pose.height=height;

 }
 // Random choices are made once on entry to the scene. Walking, flying,
 // switching to live traffic and changing the time never reroll the crowd.
 function arrange(group){
  const {key,x,n,people}=group;
  function add(dx,dn,angle,opts={}){
   people.push({x:x+dx,n:n+dn,yaw:angle*rad,activity:'idle',...opts})
  }
  if(key==='music'){
   const seats=4+pick(2),count=10+pick(3);
   add(-.31,-.817,-74,{guitar:1,seated:true,singer:true});
   add(-.23,.785,-109,{guitar:2,seated:true,singer:true});
   add(.65,-1.69,-21,{long:true,seated:true,singer:true});
   add(.64,1.69,-157,{seated:true,singer:true});
   if(seats===5)add(1.02,-.13,78,{seated:true,singer:true});
   for(const [dx,dn,angle] of [[-1.04,-1.5,-43],[-1.04,1.53,-138],[-1.05,-.51,-71],[-1.04,.54,-115],[-.55,2.35,-147],[-.59,-2.37,-30],[.52,2.71,-174],[.51,-2.68,-8]].slice(0,count-seats))
    add(dx,dn,angle,{singer:true,smoke:true,activity:pick(2)?'beat':'talk'});
  }else if(key==='pair'||key==='pairSmoke'){
   const seated=key==='pair';
   add(0,-.39,seated?-54:-18,{seated,smoke:!seated,activity:pick(2)?'talk':'pocket'});
   add(-.035,.39,seated?-123:163,{long:true,seated,activity:pick(2)?'phone':'talk'})
  }else{
   const friends=key==='friends',count=friends?6+pick(3):3+pick(3),offset=Math.random()*2*pi;
   const first=pick(count);
   for(let i=0;i<count;i++){
    const a=offset+2*pi*i/count+(Math.random()-.5)*.21,r=(friends?1.13:.87)+Math.random()*.18;
    const smoke=(i+first)%count<Math.ceil(count*.48);
    const activity=i===0&&key==='photos'?'phone':key==='tea'&&i%2===0?'cup':['idle','phone','talk','pocket','cup'][pick(5)];
    add(r*Math.cos(a),r*Math.sin(a),90+a/rad+(Math.random()-.5)*22,{smoke,activity,long:!smoke&&i%2===1})
   }
  }
 }
 const farCloth=SM({vertexColors:true,roughness:.87});
 let sequence=pick(tops.length);
 for(const [key,x,n] of groveSpots){
  const group={key,x,n,people:[],center:new V(-x,.79,n)};
  arrange(group);
  coords=[];normals=[];rgb=[];index=[];trim=[];distant=[];bones=[];weights=[];joints=[];detail=false;
  for(const pose of group.people)buildPerson(group,pose,sequence++);
  const g=new THREE.BufferGeometry();
  for(const [name,data] of [['position',coords],['normal',normals],['color',rgb]])g.setAttribute(name,new THREE.Float32BufferAttribute(data,3));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));
  g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  g.setIndex(index.concat(trim));g.computeBoundingSphere();g.boundingSphere.radius+=.7;
  const mesh=new THREE.SkinnedMesh(g,cloth);
  mesh.position.set(-x,-.09,n);mesh.name='Jhao Bon · '+key;
  for(const person of group.people)mesh.add(person.anchor);
  mesh.bind(new THREE.Skeleton(bones));mesh.receiveShadow=true;mesh.castShadow=true;mesh.frustumCulled=false;
  // Keep the bones out of the scene traversal. Update matrices only
  // for articulated groups that can actually appear in this frame.
  const rig=new THREE.Group();rig.position.copy(mesh.position);
  for(const person of group.people)rig.add(person.anchor);
  const proxy=new THREE.BufferGeometry();
  for(const field of ['position','normal','color'])proxy.setAttribute(field,g.attributes[field]);
  proxy.setIndex(distant);
  const far=new THREE.Mesh(proxy,farCloth);
  far.position.copy(mesh.position);far.name=mesh.name+' distance';far.frustumCulled=false;
  far.receiveShadow=far.castShadow=true;
  Object.assign(group,{mesh,rig,far,core:index.length});
  root.add(mesh,far);spotGroups.push(group)
 }
 // Keep a single dynamic strip buffer for the wisps. Only visible nearby
 // smokers contribute, and each trail follows its actual fingertip.
 const knots=12,points=new Float32Array(smokers.length*knots*6),faces=[],uv=[];
 const veil=tex(32,64,(g,w,h)=>{
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
   const u=(i+.5)/w,v=(j+.5)/h;
   g.fillStyle='rgba(231,239,248,'+Math.sin(pi*u)**2*(v**.91)*.68+')';g.fillRect(i,j,1,1)
  }
 },false);
 for(let i=0;i<smokers.length;i++)for(let j=0;j<knots;j++){
  const k=2*(i*knots+j),v=j/(knots-1);
  uv.push(0,v,1,v);if(j)faces.push(k-2,k-1,k,k,k-1,k+1)
 }
 const vapor=new THREE.BufferGeometry(),trail=new THREE.BufferAttribute(points,3).setUsage(THREE.DynamicDrawUsage);
 vapor.setAttribute('position',trail);vapor.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));vapor.setIndex(faces);
 const wisps=new THREE.Mesh(vapor,new THREE.MeshBasicMaterial({map:veil,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
 wisps.name='Canal wisps';wisps.frustumCulled=false;root.add(wisps);
 function animate(person,time){
  const {chest,neck,jaw,arms,phase,rate}=person.rig;
  const t=time*rate+phase,song=time*3.42,beat=Math.sin(song+phase*.14),nod=Math.sin(t*2.31);
  if(jaw)jaw.scale.y=.62+.38*Math.sin(song*2+phase*.28);
  chest.rotation.set(person.seated?.054+.017*nod:.015*nod,0,person.singer?.036*beat:.022*Math.sin(t));
  neck.rotation.set(person.activity==='phone'?.26+.03*nod:person.singer?.064*Math.sin(2*song+phase*.24)-.041:.054*nod,
                    .19*Math.sin(t*.8)+.068*Math.sin(t*1.7),0);
  const draw=THREE.MathUtils.smoothstep(Math.sin(t*.81),-.41,.52);
  for(const {upper,fore,action} of arms){
   switch(action){
    case 'strum':fore.rotation.z=.332*Math.sin(song*2);break;
    case 'chord':fore.rotation.y=.135*Math.sin(song*.5);break;
    case 'smoke':upper.rotation.x=.91*draw;fore.rotation.set(.49*draw,0,.24*draw);break;
    case 'talk':fore.rotation.set(.38*nod,.22*Math.sin(t*1.84),0);break;
    case 'beat':fore.rotation.x=.42*beat;upper.rotation.z=.123*beat;break;
    case 'cup':fore.rotation.x=-.31-.23*Math.sin(t);break;
    case 'phone':fore.rotation.x=.12*nod;break;
    case 'idle':upper.rotation.x=.074*nod;break
   }
  }
 }
 const fr=new THREE.Frustum(),proj=new M(),bound=new THREE.Sphere();
 function update(time){
  // The shared clock stops when traffic pauses. Hold the last pose.
  const t=time;
  fr.setFromProjectionMatrix(proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  contacts.count=0;
  for(const group of spotGroups){
   const {mesh,rig,far,center,people}=group,d2=cam.position.distanceToSquared(center);
   bound.copy(mesh.geometry.boundingSphere);bound.center.add(mesh.position);
   const visible=d2<216**2&&fr.intersectsSphere(bound);
   const range=constrained?57:83;
   mesh.visible=visible&&d2<range*range;
   far.visible=visible&&!mesh.visible;
   group.near=mesh.visible&&d2<43**2;
   if(!mesh.visible)continue;
   mesh.geometry.setDrawRange(0,d2<43**2?mesh.geometry.index.count:group.core);
   const weight=1-THREE.MathUtils.smoothstep(d2,range*range*.56,range*range);
   // Distant conversation poses do not need a new skeleton on every
   // high-refresh frame. Always update close faces, gestures and guitars.
   const move=d2<23**2||group.last===undefined||Math.abs(t-group.last)>1/30;
   for(const person of people){
    if(move)animate(person,t);
    for(const shadow of person.contacts)submitMotor(contacts,shadow)
   }
   if(move&&weight<1)for(const bone of mesh.skeleton.bones){
    if(bone.parent===rig)continue;
    const r=bone.rotation;r.set(r.x*weight,r.y*weight,r.z*weight)
   }
   if(move){rig.updateMatrixWorld(true);group.last=t}
  }
  uploadMotor(contacts);
  let count=0;
  for(const {group,fore,tip,phase} of smokers){
   if(!group.near)continue;
   p.copy(tip).applyMatrix4(fore.matrixWorld);
   const drift=t*1.79+phase;
   for(let i=0;i<knots;i++){
    const f=i/(knots-1),w=.016+f*.041;
    const x=p.x+f*(.12+.075*Math.sin(10*f-drift)),z=p.z+f*.085*Math.cos(8*f-drift),y=p.y+f*(.72+.104*Math.sin(drift));
    const m=cam.matrixWorld.elements;
    trail.setXYZ(count++,x-w*m[0],y,z-w*m[2]);
    trail.setXYZ(count++,x+w*m[0],y,z+w*m[2])
   }
  }
  wisps.visible=!!count;
  if(count){
   vapor.setDrawRange(0,count/(2*knots)*(knots-1)*6);
   trail.updateRange.count=count*3;trail.needsUpdate=true;
   wisps.material.opacity=1-.57*skyU.night.value
  }
 }
 return {groups:spotGroups,update,wisps}
})();

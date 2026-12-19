// Vehicle coordinates are metres across, above the road and forward (+Z).
// Build each silhouette once. Only the enamel gets the per-instance colour.
function createFleet(){
 const {map,cells}=fleetAtlas(),white=0xffffff,tyre=0x14181d,seal=0x101b24,metal=0xb1bdc6;
 const enamel=null,sides=[-1,1],models=new Map(),neutral=new THREE.Color(white);
 // One mesh and shader per vehicle, including tyres and glass. Every instance
 // supplies a colour. The surface byte restricts that colour to body panels.
 const finish=SM({vertexColors:true,map,metalness:.08,roughness:.52,shadowSide:THREE.DoubleSide});
 const glassTiles=new Set(['glass','screen','taxiGlass','bus','coachGlass','coachScreen']);
 // One atlas for the entire scene. Plate offsets travel with each instance through
 // culling and batching. The odd multiplier permutes the slots without repeats.
 const plateMap=tex(2048,1024,g=>{
  g.textAlign='center';g.font='bold 10px "Nirmala UI",sans-serif';
  for(let i=0;i<1024;i++){
   const x=i%32*64,y=(i>>5)*32,permit=i>=512;
   const number=100000+(i*36791+47211)%900000;
   const digits=String(number).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
   g.fillStyle=permit?'#05644b':'#e5e9e5';g.fillRect(x,y,64,32);
   g.fillStyle=permit?'#fff':'#10222c';
   g.fillText(permit?'ঢাকা মেট্রো':'ঢাকা মেট্রো গ',x+32,y+12,54);
   g.fillText(digits.slice(0,2)+'–'+digits.slice(2),x+32,y+25,54)
  }
 });
 plateMap.anisotropy=4;
 const plateQuad=new THREE.PlaneGeometry(),plates=SM({map:plateMap,roughness:.69});
 plates.name='Registration';
 const serial=[0,0];
 function tag(b,tags,height,w,d,h,offset){
  const green=+(tags[0].tile==='permit');
  if(serial[green]===512)throw Error('Plate atlas exhausted');
  const id=green*512+((serial[green]++*197+149)%512);
  const uv=new THREE.Color((id%32+.05)/32,(31-(id>>5)+.07)/32,0);
  for(const t of tags)b(plates,-w*t.x,offset+d*t.z,height+h*t.y,t.w*w,1,t.h*h,t.z>0?0:180,plateQuad,0,0,uv)
 }

 function build(name,budget,draw){
  if(models.has(name))return models.get(name);
  const tags=[];
  const v=[],i=[],coords=[],rgb=[],surface=[];
  function face(points,c,tile='white',uv){
   const n=v.length/3,kind=c===enamel?1:glassTiles.has(tile)?2:0;
   const [u,w,tw=240,th=112]=cells[tile],color=c??white;
   for(let j=0;j<points.length;j++){
    surface.push(kind);v.push(...points[j]);rgb.push(color>>16,(color>>8)&255,color&255);
    const a=uv?uv[j][0]:+(j===1||j===2),b=uv?uv[j][1]:+(j>1);
    coords.push((u+(tile==='white'?120:tw*a))/2048,1-(w+(tile==='white'?56:th*(1-b)))/1024);
    if(j>=2)i.push(n,n+j-1,n+j)
   }
  }
  // Rings run counterclockwise as seen from above. Last field bevels corners.
  function ring([y,x,z0,z1,r=0],cx=0){
   const l=cx-x,h=cx+x;
   return r?[[l,y,z0+r],[l,y,z1-r],[l+r,y,z1],[h-r,y,z1],[h,y,z1-r],[h,y,z0+r],[h-r,y,z0],[l+r,y,z0]]:
    [[l,y,z0],[l,y,z1],[h,y,z1],[h,y,z0]]
  }
  function shell(c,rows,tile='white',cap=true,cx=0){
   let last;
   for(const row of rows){
    const next=ring(row,cx);
    if(last)for(let i=0;i<next.length;i++){
     const j=(i+1)%next.length;
     face([last[i],last[j],next[j],next[i]],c,tile)
    }
    last=next
   }
   if(cap)face(last,c)
  }
  function side(x,z,y,w,h,c,tile){
   const d=Math.sign(x)*w/2;
   face([[x,y-h/2,z+d],[x,y-h/2,z-d],[x,y+h/2,z-d],[x,y+h/2,z+d]],c,tile)
  }
  function end(z,x,y,w,h,c,tile){
   if(name!=='Motorcycle'&&(tile==='plate'||tile==='permit')){
    tags.push({x,y,z,w,h,tile});return
   }
   const d=Math.sign(z)*w/2;
   face([[x-d,y-h/2,z],[x+d,y-h/2,z],[x+d,y+h/2,z],[x-d,y+h/2,z]],c,tile)
  }
  function box(c,x,y,z,w,h,l,tile){
   shell(c,[[y-h/2,w/2,z-l/2,z+l/2],[y+h/2,w/2,z-l/2,z+l/2]],tile,true,x)
  }
  // The outside disc carries the rim, lugs and rubber. Keep a real tread
  // around the perimeter so the wheels also read from directly behind.
  function wheels(axles,x,r,width,n,heavy=false){
   for(const z of axles)for(const s of sides){
    const outer=[],inner=[],uv=[];
    for(let j=0;j<n;j++){
     const a=j*2*Math.PI/n,dy=Math.cos(a),dz=Math.sin(a)*s;
     outer.push([s*x,r+r*dy,z+r*dz]);inner.push([s*(x-width),r+r*dy,z+r*dz]);uv.push([.5-.5*dz*s,.5+.5*dy])
    }
    face(outer,name==='UIU AC'?0x515960:white,heavy?'steel':['CR-V','Corolla Cross','Noah'].includes(name)?'splitRim':'alloy',uv);
    for(let i=0;i<n;i++){
     const j=(i+1)%n;
     face([outer[i],inner[i],inner[j],outer[j]],tyre)
    }
   }
  }
  function mirrors(x,y,z,w=.17,h=.11){
   for(const s of sides){
    box(seal,s*(x+.025),y-.042,z,.15,.045,.062);
    box(tyre,s*(x+w*.54),y,z,w,h,.108);
    const a=s*(x+w*.54);
    face([[a+w*.4,y-h*.33,z-.056],[a-w*.4,y-h*.33,z-.056],[a-w*.4,y+h*.33,z-.056],[a+w*.4,y+h*.33,z-.056]],metal,'dash')
   }
  }
  function rod(c,a,b,r,R=r,n=5){
   const axis=new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a)).normalize();
   const u=new THREE.Vector3(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize();
   const v=axis.clone().cross(u),start=[],stop=[];
   for(let i=0;i<n;i++){
    const ang=2*Math.PI*i/n,p=u.clone().multiplyScalar(Math.cos(ang)).addScaledVector(v,Math.sin(ang));
    start.push(a.map((x,k)=>x+p.getComponent(k)*r));stop.push(b.map((x,k)=>x+p.getComponent(k)*R))
   }
   for(let i=0;i<n;i++){
    const j=(i+1)%n;face([start[i],start[j],stop[j],stop[i]],c)
   }
  }
  function spoked(x,y,z,bike=false){
   const n=bike?12:20,r=bike?.315:.356,w=bike?.064:.016,inset=bike?.088:.032;
   const p=(i,s,d)=>[x+s*w,y+d*Math.cos(i*2*Math.PI/n),z+d*Math.sin(i*2*Math.PI/n)];
   for(let i=0;i<n;i++){
    face([p(i,1,r),p(i,-1,r),p(i+1,-1,r),p(i+1,1,r)],tyre);
    for(const s of sides){
     const j=i+s;
     face([p(i,s,r),p(j,s,r),p(j,s,r-inset),p(i,s,r-inset)],tyre);
     face([p(i,s,r-inset),p(j,s,r-inset),p(j,s,r-inset-.016),p(i,s,r-inset-.016)],metal);
     if(!bike||i%2===0){
      const b=bike?.138:.042;
      face([p(i-b*s,s*.67,r-inset),p(i+b*s,s*.67,r-inset),p(i+b*s*4,s*.67,.021),p(i-b*s*4,s*.67,.021)],bike?0x717782:metal)
     }
    }
   }
   for(const s of sides)face(Array.from({length:8},(_,i)=>p(i*s*n/8,s*1.07,bike?.084:.035)),metal)
  }
  draw({face,shell,side,end,box,wheels,mirrors,rod,spoked});
  // Pitch the bonnet toward the nose and sweep the outer corners back.
  const profile=bodies.find(row=>row[0]===name);
  if(profile){
   const [,x,f,r,,front,belt,top,,screen]=profile;
   const drop=[.125,.179,.084,.075,.039,.086,.133][bodies.indexOf(profile)];
   for(let i=0;i<v.length;i+=3){
    const side=Math.abs(v[i]),y=v[i+1],z=v[i+2];
    const hood=THREE.MathUtils.smoothstep(z,screen,f);
    const corner=THREE.MathUtils.smoothstep(side,.36,x);
    const ramp=y>=belt-.065?hood:THREE.MathUtils.smoothstep(z,front+r+.048,f);
    v[i+1]-=ramp*drop*THREE.MathUtils.smoothstep(y,r+.07,belt);
    v[i+2]-=corner*(top<1.8?.097:.051)*THREE.MathUtils.smoothstep(z,f-.438,f);
    // Draw the sills in below the shoulder. Apply the same taper to
    // trim and door gaps so the creases stay attached to the body.
    if(side>x-.13&&y<r+.32&&Math.abs(z-front)>r+.04&&Math.abs(z-profile[4])>r+.04){
     v[i]*=1-.041*THREE.MathUtils.smoothstep(r+.32-y,0,.394)
    }
    v[i+2]+=corner*.081*THREE.MathUtils.smoothstep(-z,f-.382,f);
   }
  }
  const tris=i.length/3;
  if(!tris||tris>budget)throw Error(name+' triangle count '+tris+' exceeds '+budget);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
  g.setAttribute('color',new THREE.Uint8BufferAttribute(rgb,3,true));
  g.setAttribute('finishType',new THREE.Uint8BufferAttribute(surface,1));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2));g.setIndex(i);g.computeVertexNormals();
  // Blend the tangent across painted facets. Keep hard boundaries at
  // apertures, undercuts and from paint to rubber or glass.
  if(profile||name.startsWith('UIU ')){
   const corners=new Map(),normal=g.attributes.normal,avg=new THREE.Vector3();
   for(let j=0;j<surface.length;j++){
    if(profile&&surface[j]!==1)continue;
    const key=v.slice(j*3,j*3+3).map(a=>Math.round(a*1000)).join()+':'+surface[j];
    if(!corners.has(key))corners.set(key,[]);
    corners.get(key).push([j,new THREE.Vector3().fromBufferAttribute(normal,j)])
   }
   for(const group of corners.values())if(group.length>1)for(const [j,n] of group){
    avg.copy(n);
    for(const [k,m] of group)if(k!==j&&n.dot(m)>.49)avg.add(m);
    avg.normalize();normal.setXYZ(j,avg.x,avg.y,avg.z)
   }
  }
  g.name=name;
  const put=(b,col,y=.11,w=1,d=1,h=1,z=0)=>{
   b(finish,0,z,y,w,d,h,0,g,0,0,col?.color||neutral);
   if(tags.length)tag(b,tags,y,w,d,h,z)
  };
  models.set(name,put);return put
 }
 // Across, half-length, tyre radius, rear/front axles, belt and roof heights,
 // lower and upper glass limits. Shorter bodies stay within their route envelopes.
 const bodies=[
  ['Axio',.844,2.136,.305,-1.31,1.27,.889,1.47,-1.683,1.129,-.974,.29],
  ['Aqua',.84,2.018,.307,-1.29,1.27,.926,1.49,-1.923,1.174,-1.384,.281],
  ['Corolla Cross',.898,2.229,.356,-1.33,1.305,1.046,1.635,-2.083,1.118,-1.586,.24],
  ['Noah',.856,2.352,.328,-1.448,1.412,1.011,1.912,-2.252,1.873,-2.063,1.121],
  ['Hiace',.872,2.422,.343,-1.456,1.325,1.125,1.972,-2.334,2.159,-2.189,1.73],
  ['CR-V',.916,2.286,.368,-1.34,1.32,1.048,1.682,-2.174,1.142,-1.794,.328],
  ['Fielder',.85,2.194,.311,-1.326,1.296,.936,1.491,-2.069,1.092,-1.671,.291]
 ];
 function passenger(k){
  const [name,x,f,r,rear,front,belt,top,baseA,baseB,roofA,roofB]=bodies[k];
  const wagon=k===6,van=k===3||k===4,crv=k===5,suv=k===2||crv,hatch=k===1;
  return build(name,930,({face,shell,side,end,box,wheels,mirrors})=>{
   const lip=suv?.245:.185,xe=x-.035,xt=x-(van?.073:hatch?.184:.149),h=top-(van?.074:.092);
   wheels([rear,front],x-.008,r,.194,14);
   const cladding=suv?tyre:enamel;
   // Rockers terminate at the wheel openings. Taper the bumper corners into
   // the fenders and turn a narrow raised lip all the way round each arch.
   const R=r+.048;
   shell(tyre,[[.15,x-.2,-f+.16,f-.14],[lip+.08,x-.18,-f+.15,f-.13]]);
   for(const s of sides){
    const pt=(w,y,z)=>[s*w,y,z];
    function wall(a,b,c,d,color,tile){face(s>0?[a,b,c,d]:[b,a,d,c],color,tile)}
    function strip(z0,z1,w0=x,w1=x){
     wall(pt(w1,lip,z1),pt(w0,lip,z0),pt(w0,r,z0),pt(w1,r,z1),cladding,'paint');
     wall(pt(w1,r,z1),pt(w0,r,z0),pt(w0,belt-.08,z0),pt(w1,belt-.08,z1),enamel,'paint')
    }
    strip(-f,-f+.169,x-.16,x);strip(-f+.169,rear-R);
    strip(rear+R,front-R);strip(front+R,f-.169);strip(f-.169,f,x,x-.16);
    for(const z of [rear,front]){
     const arc=(j,rad,w)=>pt(w,r+rad*Math.sin(j*Math.PI/8),z+rad*Math.cos(j*Math.PI/8));
     for(let j=0;j<8;j++){
      const a=arc(j,R,x),b=arc(j+1,R,x);
      wall(a,b,pt(x,belt-.08,b[2]),pt(x,belt-.08,a[2]),enamel);
      wall(arc(j,r+.009,x+.012),arc(j+1,r+.009,x+.012),b,a,cladding);
      wall(arc(j,r+.009,x-.11),arc(j+1,r+.009,x-.11),arc(j+1,r+.009,x+.012),arc(j,r+.009,x+.012),seal)
     }
    }
    side(s*(x+.002),(front+rear)/2,lip+.045,front-rear-2*R,.044,suv?metal:seal);
    side(s*(x+.004),-.025,belt-.086,front-rear+.33,.012,enamel);
    for(const z of [van?-.29:-.89,van?.578:.054]){
     side(s*(x+.004),z,belt-.152,.147,.029,metal);
     if(!van)side(s*(x+.006),z-.106,belt-.214,.009,.282,0x363a3d)
    }
   }
   for(const s of sides){
    end(s*f,0,(belt-.08+lip)/2,2*x-.32,belt-.08-lip,enamel,'paint');
    end(s*(f+.008),0,lip+.045,2*x-.29,.087,tyre);
    const reach=f+.027;
    end(s*reach,0,lip+.102,1.163,.032,suv?metal:seal)
   }
   // The bumper returns into the wheel openings below the tailgate.
   shell(suv?tyre:enamel,[[lip+.019,x-.086,-f-.018,-f+.221,.116],
    [lip+.101,x-.021,-f-.056,-f+.246,.136],[lip+.196,x-.013,-f-.014,-f+.227,.12]],'paint');
   if(!crv)end(-f-.066,0,lip+.091,.913,.096,seal);
   // Carry the shoulders through matched sections. The cowl must sit on
   // the bonnet, even where the nose drops below the window belt.
   const sections=[
    [-f,x-.16,-f+.082,xe-.158],[-f+.169,x,-f+.24,xe],
    [baseB-.095,x,baseB-.095,xe],[baseB,x,baseB,xe],
    [front+R,x,front+R,xe],[f-.169,x,f-.248,xe],[f,x-.16,f-.09,xe]
   ].sort((a,b)=>a[0]-b[0]);
   const shoulder=sections.map(([z,w,t,u])=>[[-w,belt-.08,z],[-u,belt,t],
    [-u*.64,belt+.021,t],[u*.64,belt+.021,t],[u,belt,t],[w,belt-.08,z]]);
   for(let j=1;j<shoulder.length;j++){
    const a=shoulder[j-1],b=shoulder[j];
    for(let i=0;i<5;i++)face([a[i],b[i],b[i+1],a[i+1]],enamel)
   }
   for(const row of [shoulder[0],shoulder.at(-1).slice().reverse()])face(row,enamel);
   // Swept roof sections and compound glass, with a high C-pillar on
   // the hatch and a long, almost level header on the people carriers.
   const crown=van?.021:hatch?.062:.043;
   const roofRows=[[roofA,h,xt],[roofA+.152,top-crown,xt-.034],
    [(roofA+roofB)/2,top,xt-.048],[roofB-.139,top-crown,xt-.037],[roofB,h,xt]];
   const roof=roofRows.map(([z,y,w])=>[-1,-.79,0,.79,1].map(t=>[w*t,y+(1-t*t)*.034,z]));
   for(let j=1;j<roof.length;j++)for(let i=0;i<4;i++){
    const a=roof[j-1],b=roof[j];face([a[i],b[i],b[i+1],a[i+1]],enamel)
   }
   for(const s of sides){
    const p=(t,z,pad=0)=>[s*(xe+(xt-xe)*t+pad),belt+(h-belt)*t,z];
    const wall=[p(0,baseB),p(0,baseA),...roof.map(row=>row[s>0?4:0])];
    face(s>0?wall:wall.reverse(),enamel);
    const split=van?.461:hatch?-.148:-.071;
    function pane(l,b,r,t,lift=.055,back=lift){
     const coords=[[r,lift],[l+.061,back],[l,back+.055],[b,.799],[b+.07,.889],[t-.047,.913],[t,.851]];
     const points=coords.map(([z,u])=>p(u,z,.009));
     const uv=coords.map(([z,u])=>[(r-z)/(r-l),u]);
     face(s>0?points:points.reverse(),white,'glass',s>0?uv:uv.reverse());
     const rail=[p(lift,r,.01),p(back,l+.058,.01),p(back+.022,l+.058,.01),p(lift+.022,r,.01)];
     face(s>0?rail:rail.reverse(),van?seal:metal)
    }
    pane(split,split+.028,baseB-.118,roofB-.044);
    const cut=van?-1.201:-1.062;
    if(van||suv||wagon)pane(baseA+.203,roofA+.082,cut,cut-.036,.099,van?.099:wagon?.186:crv?.29:.366);
    pane(van||suv||wagon?cut+.054:baseA+.295,van||suv||wagon?cut+.027:roofA+.14,split-.066,split-.046,.055,van?.071:hatch?.238:.117);
    if(van)side(s*(x+.008),-1.46,belt-.106,1.4,.023,metal);
    if(suv){
     const z0=roofA+.173,z1=roofB-.151;
     for(const [a,b,ya,yb] of [[z0,(z0+z1)/2,top-.018,top+.049],[(z0+z1)/2,z1,top+.049,top-.018]]){
      const strip=[[s*.587,ya-.069,a],[s*.587,ya,a],[s*.587,yb,b],[s*.587,yb-.069,b]];
      face(s>0?strip:strip.reverse(),tyre);
      const cap=[[.551*s,ya,a],[.551*s,yb,b],[.587*s,yb,b],[.587*s,ya,a]];
      face(s>0?cap:cap.reverse(),metal)
     };
     side(s*(x+.006),-.05,lip+.074,1.795,.035,metal)
    }
    const z=s>0?baseB:baseA,t=s>0?roofB:roofA;
    const glass=(u,v)=>[s*u*(xe+(xt-xe)*v),belt+(h-belt)*v+.034*(1-u*u)*v,
     z+(t-z)*v+s*(1-u*u)*(.067*(1-v)+.051*Math.sin(v*Math.PI))];
    const knots=[-1,-.884,-.56,0,.56,.884,1];
    for(let j=1;j<knots.length;j++){
     const a=knots[j-1],b=knots[j],pillar=j===1||j===knots.length-1;
     const uv=[[a,0],[b,0],[b,1],[a,1]].map(([u,v])=>[.5+u/.884*.498,v]);
     face([glass(a,0),glass(b,0),glass(b,1),glass(a,1)],pillar?enamel:white,pillar?'white':s>0?'screen':'glass',uv)
    }
   }
   if(k!==0)box(enamel,0,h+.037,roofA-.005,xt*1.91,.052,van?.16:.205);
   mirrors(x-.102,belt+.092,baseB-.243,.135,.092);
   // Six different fascias. Keep the lamps and brightwork set into the
   // leading edge instead of duplicating a generic bumper on every class.
   const y=belt-.152,low=lip+.079,badge=crv?'honda':'toyota';
   const grille=(l,u,w,a,tile='meshGrille',z=.019)=>face([[-w,l,f+z],[w,l,f+z],[a,u,f+z],[-a,u,f+z]],white,tile);
   if(hatch){
    grille(low,y-.092,.516,.246,'vent');
    grille(y-.054,y+.029,.199,.358)
   }else if(crv){
    grille(y-.254,y+.044,.36,.592);grille(low,low+.133,.548,.518,'vent');
    end(f+.042,0,y+.043,1.43,.058,metal)
   }else if(suv){
    grille(low+.118,y+.064,.563,.467);
    end(f+.038,0,low+.04,1.208,.056,metal)
   }else if(k===3){
    grille(low,y+.092,.641,.537,'grille');
    for(const step of [.063,.177,.291,.399])end(f+.038,0,low+step,1.183-step*.36,.055,metal)
   }else if(k===4){
    grille(low,low+.174,.615,.61,'vent');
    grille(y-.166,y+.061,.39,.39,'grille');
    end(f+.034,0,y-.13,1.34,.049,metal)
   }else{
    grille(low,y-.122,.49,.328,'vent');
    grille(y-.12,y+.052,.242,.531);
    end(f+.036,0,y+.044,1.211,.032,metal)
   }
   for(const s of sides){
    const P=(w,dy,z)=>[s*w,y+dy,z];
    const inner=van?.412:hatch?.294:suv?.461:.301;
    const lamp=[P(inner,-.053,f+.043),P(x-.153,van?-.136:-.068,f+.044),P(x-.153,.079,f+.046),P(inner,.042,f+.045)];
    const wrap=[lamp[1],P(x+.016,-.055,f-.162),P(x+.016,.077,f-.157),lamp[2]];
    const tip=[wrap[1],P(x+.009,.019,f-(hatch?.516:van?.212:.328)),P(x+.008,.078,f-(hatch?.582:van?.223:.361)),wrap[2]];
    face(s>0?tip:tip.reverse(),van?0xf19626:0x9ab5c8);
    for(const q of [lamp,wrap]){
     const uv=[[0,0],[1,0],[1,1],[0,1]];
     face(s>0?q:q.slice().reverse(),white,van||k===0||wagon?'head':'projector',s>0?uv:uv.reverse())
    }
    if(crv||k===0||wagon){
     const trim=[P(.056,-.104,f+.054),P(inner,-.04,f+.054),P(inner,.003,f+.054),P(.056,-.057,f+.054)];
     face(s>0?trim:trim.reverse(),metal)
    }
    const fog=[P(x-.298,low-y+.018,f+.039),P(x-.164,low-y+.018,f+.039),P(x-.185,low-y+.234,f+.04),P(x-.241,low-y+.183,f+.041)];
    face(s>0?fog:fog.reverse(),seal);
    end(f+.048,s*(x-.229),low+.088,.084,.025,0xdbeaff);
    const tall=van||hatch||crv;
    const base=van?.512:crv?.207:hatch?.474:suv?.188:.348;
    const tail=[P(base,van?-.264:crv?-.003:-.09,-f-.033),P(x-.151,van?-.26:k===0?-.144:-.098,-f-.032),P(x-.151,.084,-f-.036),P(base+.027,.066,-f-.036)];
    const edgeA=P(x+.013,-.07,-f+.164),edgeB=P(x+.014,.076,-f+.163);
    const cheek=[tail[1],edgeA,edgeB,tail[2]];
    const returnLamp=[edgeA,P(x+.009,-.014,-f+.339),P(x+.011,.081,-f+.385),edgeB];
    for(const q of [tail,cheek,returnLamp])face(s>0?q.slice().reverse():q,white,van||hatch?'tail':'rearLED');
    if(tall){
     // Connect the vertical tail lens to the rear shoulder and turn
     // the outer face into the D-pillar. Both sides follow the glass rake.
     const A=P(xe-.173,.177,baseA-.046),B=P(xe-.052,.177,baseA-.036);
     const C=P(xt-.049,h-belt+.094,roofA-.028),D=P(xt-.122,h-belt+.093,roofA-.029);
     const tiles=[[tail[2],P(x-.292,.075,-f-.032),A,B],[B,A,D,C],[P(xe+.004,.173,baseA+.05),B,C,P(xt+.004,h-belt+.09,roofA+.057)]];
     for(const q of tiles)face(s>0?q:q.reverse(),white,crv?'rearLED':'tail')
    }
    if(crv)end(-f-.062,s*.388,belt-.089,.666,.032,metal);
    end(-f-.068,s*.59,lip+.136,.127,.036,0xc22426)
   }
   end(f+.061,0,y-(suv?.052:.016),suv?.176:.143,.096,white,badge);
   end(-f-.065,0,belt-.125,.139,.084,white,badge);
   if(crv){
    end(-f-.034,.483,belt-.283,.198,.055,white,'badge');
    end(-f-.079,0,lip+.094,1.31,.056,metal)
   }
   end(-f-.016,0,belt-.326,.451,.191,0x43484a);
   end(-f-.006,0,belt-.466,1.024,.014,0x676d6b);
   if(k!==0){
    const z=baseA+(roofA-baseA)*.09-.088;
    face([[.27,belt+.045,z],[-.392,belt+.046,z],[-.392,belt+.065,z],[.27,belt+.066,z]],tyre)
   }
   if(!crv)end(-f-.038,0,belt-.178,van||wagon?1.061:.727,k===2||wagon?.058:.025,k===2?0x952126:metal);
   if(k!==0)end(roofA-.117,0,h+.019,.396,.026,0xc10e21);
   end(f+.042,0,low+.121,.366,.157,white,'plate');
   end(-f-.036,0,belt-.327,.37,.161,white,'plate')
  })
 }

 function goods(large){
  const f=large?3.756:2.13,x=large?1.06:.76,r=large?.442:.302,h=large?2.58:1.81;
  const back=large?1.81:.531,deck=large?1.025:.74,rail=large?1.901:1.251;
  return build(large?'LPT cargo':'Ace flatbed',large?692:578,({shell,side,box,face,end,wheels,mirrors})=>{
   const blue=0x185599;
   wheels(large?[-2.21,2.709]:[-1.23,1.311],x,r,large?.36:.183,large?14:12,true);
   box(tyre,0,r+.09,0,x*1.36,r*.6,2*f-.32);
   shell(enamel,[[r*.92,x-.07,back,f-.055,.092],[deck,x-.02,back,f,.098],[h*.574,x-.015,back,f,.121],
    [h-.117,x-.069,back+.024,f-.234,.126],[h,x-.142,back+.06,f-.329,.127]],'paint');
   const w=x-.144;
   face([[-w,h*.577,f+.006],[w,h*.577,f+.006],[w-.046,h-.127,f-.215],[-w+.046,h-.127,f-.215]],white,'screen');
   box(seal,0,r, f-.047,2*x,.17,.151);
   end(f+.02,0,deck,1.77*x,large?.38:.248,white,'grille');
   end(f+.043,0,r+.106,.365,.157,white,'permit');
   const a=large?2.709:1.311,b=large?-2.21:-1.23;
   const l=f+back-.153,mid=(back-f)/2-.055;
   box(blue,0,deck-.081,mid,2*x,.16,l);
   box(tyre,0,deck+.004,mid,1.84*x,.028,l-.098);
   for(const s of sides){
    const p=(z,t)=>[s*(x-.005-t*.054),h*.588+t*(h*.412-.162),z];
    const q=[p(f-.16,0),p(back+.128,0),p(back+.175,1),p(f-.388,1)];
    face(s>0?q:q.reverse(),white,'glass');
    side(s*x,back+.292,h*.535,.122,.045,seal);
    for(const z of [a,b]){
     for(let j=0;j<9;j++){
      const at=(i,d)=>[s*(x+.008),r+Math.sin(i*Math.PI/9)*d,z+s*Math.cos(i*Math.PI/9)*d];
      face([at(j,r),at(j+1,r),at(j+1,r+.054),at(j,r+.054)],tyre)
     }
    }
    end(f+.028,s*x*.711,deck-.036,.29*x,.162,white,'head');
    side(s*x,mid,(deck+rail)/2,l,rail-deck,white,'cargo');
    for(let j=0;j<=(large?5:3);j++)box(blue,s*(x-.037),(rail+deck+.18)/2,-f+.066+j*(l-.079)/(large?5:3),.061,rail-deck+.186,.055);
    box(blue,s*(x-.031),rail+.167,mid,.067,.065,l);
    box(tyre,s*x*.802,r*.87,b-r-.102,r*.69,r*1.51,.071);
    end(-f,s*x*.696,deck-.179,.315,.139,white,'tail')
   }
   if(large)shell(0x274767,[[rail-.035,x-.067,-f+.052,back-.154,.065],[rail+.611,x-.091,-f+.085,back-.204,.07],[rail+.778,x-.238,-f+.182,back-.28,.09]],'tarp');
   end(-f,0,(deck+rail)/2,2*x,rail-deck,white,'gate');
   end(-f-.009,0,deck-.167,.38,.154,white,'permit');
   end(f+.03,0,deck+.128,x*.845,.021,metal);
   end(f+.034,0,deck+.021,.166,.078,white,'dash');
   for(const s of sides){
    side(s*(x+.015),a,h*.57,.813,.058,0xd4d5d2);
    end(f+.027,s*x*.779,r+.009,.116,.048,0xffb128);
    end(-f-.014,s*x*.774,rail-.062,.16,.066,0xe4b144)
   }
   mirrors(x-.048,h*.764,f-.25,.129,.249)
  })
 }
 // Both UIU coaches have wraparound glass and a single continuous
 // graphic below it. The AC version has a higher crown and a mid-door.
 function campusCoach(ac){
  const f=ac?5.27:5.969,x=ac?1.255:1.277,top=ac?3.267:3.08;
  const belt=ac?1.56:1.555,upper=top-.238,r=.487;
  const coat=ac?0xbfc2c7:0xec5712,orange=0xf25515;
  const rear=ac?-2.425:-2.33,front=ac?3.35:4.305;
  return build(ac?'UIU AC':'UIU shuttle',1210,({face,shell,side,end,wheels,box,rod})=>{
   wheels([rear,front],x+.028,r,.321,22,true);
   shell(coat,[[.209,x-.066,-f+.051,f-.041,.196],[.291,x,-f,f,.176],[belt,x,-f,f,.176]],'white',false);
   shell(seal,[[belt,x-.006,-f+.013,f-.016,.176],[upper,x-.03,-f+.03,f-.181,.149]],'white',false);
   shell(coat,[[upper,x-.026,-f+.028,f-.174,.148],[top-.119,x-.045,-f+.045,f-.217,.161],
    [top-.037,x-.111,-f+.099,f-.298,.176],[top,x-.223,-f+.22,f-.411,.183]]);
   // Roof cooler, vent banks and a fairing on its leading edge.
   shell(ac?0xcacdd0:0xf57323,[[top,.873,-2.62,1.88,.136],[top+.137,.82,-2.57,1.764,.168],
     [top+.208,.711,-2.463,1.497,.176]]);
   for(const z of [-1.953,-1.046,-.139]){
    face([[-.597,top+.211,z-.342],[-.597,top+.211,z+.342],[.597,top+.211,z+.342],[.597,top+.211,z-.342]],ac?white:0xf28a52,'cowl')
   }
   // A continuous front glass band bent around both A-pillars.
   const pane=(u,t)=>{
    const curve=u*u;
    return [u*(x-.058-.026*t),1.339+t*(upper-1.343),f+.116-.157*t-.108*curve]
   };
   for(let j=0;j<8;j++){
    const a=j/4-1,b=(j+1)/4-1;
    face([pane(a,0),pane(b,0),pane(b,1),pane(a,1)],white,'coachScreen',[[j/8,0],[(j+1)/8,0],[(j+1)/8,1],[j/8,1]]);
    const row=(u,h)=>[u*(x-.058),h,f+.113-.108*u*u];
    face([row(a,.795),row(b,.795),row(b,1.34),row(a,1.34)],ac?white:orange,ac?'uiuFront':'white',[[j/8,0],[(j+1)/8,0],[(j+1)/8,1],[j/8,1]]);
    const lip=(u,y)=>{const q=row(u,y);q[2]+=.012;return q};
    face([lip(a,.757),lip(b,.757),lip(b,.86),lip(a,.86)],orange)
   }
   for(const s of sides){
    const X=s*(x+.011),mid=ac?1.917:4.933;
    const cheek=[pane(s,0),[s*(x+.003),1.338,f-.216],[s*(x-.001),upper,f-.349],pane(s,1)];
    face(s>0?cheek:cheek.reverse(),0xb0c7de,'coachGlass');
    const band=(ac?'silver':'orange')+s;
    side(X,0,(belt+.225)/2,2*f-.358,belt-.225,white,band);
    const from=-f+.21,to=f-.351;
    const n=ac?3:7,pitch=(to-from)/n;
    for(let j=0;j<n;j++){
     const z=from+pitch*(j+.5);
     side(s*(x-.001),z,(upper+belt)/2,pitch-(ac?.016:.053),upper-belt-.036,ac?white:0xa2b9b6,ac?'coachGlass':'bus');
     if(!ac)side(s*x,z,(upper+belt)/2,.031,upper-belt,seal)
    }
    side(X,.003,upper,2*f-.672,.042,tyre);
    side(X,.003,belt,2*f-.568,.043,tyre);
    if(ac){
     const q=[[X*1.005,1.063,f-.197],[X*1.005,1.123,f-.624],[X*1.005,belt+.03,f-.989],[X*1.005,belt+.031,f-.197]];
     face(s>0?q:q.reverse(),seal);
     if(s>0){
      side(X*1.008,mid,1.413,.981,2.365,seal);
      side(X*1.01,mid,1.401,.918,2.276,white,'coachDoor');
      side(X*1.012,mid,2.6,1.013,.073,metal);
      box(tyre,X,.216,mid,.132,.053,1.03)
     }
    }else{
     const d=s>0?2.784:mid;
     side(X*1.005,d,1.406,1.176,2.306,seal);
     side(X*1.009,d,1.405,1.129,2.265,coat);
     side(X*1.012,d,1.994,1.096,1.021,0xc1dad4,'bus');
     side(X*1.014,d-.419,1.354,.176,.072,seal);
     if(s>0)side(X*1.018,d,1.04,1.022,1.425,white,'door')
    }
    for(const z of [rear,front]){
     side(s*(x+.02),z,.362,1.016,.348,tyre);
     for(let j=0;j<14;j++){
      const arc=(i,d)=>[s*(x+.029),r+Math.sin(i*Math.PI/14)*d,z+s*Math.cos(i*Math.PI/14)*d];
      face([arc(j,r-.003),arc(j+1,r-.003),arc(j+1,r+.047),arc(j,r+.047)],tyre)
     }
    }
    const reach=x+(ac?.246:.191);
    rod(ac?coat:seal,[s*(x-.103),upper-.09,f-.342],[s*reach,upper-.144,f+.184],ac?.068:.024,ac?.058:.02,6);
    rod(ac?coat:seal,[s*reach,upper-.144,f+.184],[s*reach,upper-.327,f+.28],ac?.061:.019,.024);
    shell(tyre,[[upper-.798,.071,f+.201,f+.361,.036],[upper-.744,.103,f+.163,f+.388,.052],
     [upper-.299,.103,f+.163,f+.388,.052],[upper-.259,.07,f+.209,f+.339,.04]],'white',true,s*reach);
    rod(tyre,[s*.476,1.28,f+.119],[s*.476+.29,1.525,f+.123],.014);
    rod(tyre,[s*.476-.121,1.495,f+.122],[s*.476+.496,1.547,f+.122],.016);
    end(f+.024,s*.838,.648,.553,.202,seal);
    end(f+.029,s*.833,.652,.499,.167,white,'head');
    end(f+.026,s*.871,.388,.387,.152,seal);
    end(f+.031,s*.891,.391,.18,.116,white,'projector');
    end(-f-.02,s*.981,.831,.17,.836,white,'tail');
    end(-f-.021,s*.893,upper+.044,.18,.061,0xb81218)
   }

   end(f+.026,0,.656,1.02,.183,white,'meshGrille');
   face([[-.696,.26,f+.022],[.696,.26,f+.022],[.493,.484,f+.022],[-.493,.484,f+.022]],white,'meshGrille');
   end(f+.041,0,.369,.419,.186,white,'permit');
   end(-f-.019,0,(belt+upper)/2,2.112,upper-belt-.026,white,'coachGlass');
   end(-f-.023,0,1.395,1.736,.278,white,'uiu');
   end(-f-.018,0,.906,1.501,.395,white,'vent');
   end(-f-.021,0,.492,.438,.188,white,'permit');
   end(-f-.019,0,.304,2.074,.078,tyre)
  })
 }
 function coach(kind){
  if(kind===1||kind===3)return campusCoach(kind===3);
  const city=kind===0,dd=kind===2;
  const f=city?5.01:5.969,x=city?1.19:1.277;
  const base=1.473,top=dd?4.348:3.028,r=city?.451:.474;
  const coat=city?enamel:0xc02229;
  const band=dd?0x108049:0xd23a27;
  const rear=dd?-2.785:-3.091,front=dd?3.32:3.096;
  return build(city?'Dhaka city':'BRTC double deck',city?560:1390,({face,shell,side,end,wheels,box,mirrors,rod})=>{
   const upper=dd?2.665:top-.225;
   wheels([rear,front],x+.006,r,.314,city?12:20,true);
   shell(coat,[[.244,x-.094,-f+.098,f-.084,.18],[.518,x,-f,f,.133],
    [base,x,-f,f,.152]],'paint');
   shell(seal,[[base,x-.01,-f+.015,f-.018,.16],[upper,x-.025,-f+.026,f-.176,.163]]);
   if(dd){
    shell(coat,[[upper,x,-f,f-.116,.124],[3.08,x,-f,f-.094,.141]],'paint');
    shell(seal,[[3.08,x-.012,-f+.012,f-.116,.123],[top-.188,x-.023,-f+.046,f-.17,.138]])
   }
   shell(coat,[[top-.23,x-.015,-f+.021,f-.135,.144],[top-.073,x-.054,-f+.061,f-.21,.161],[top,x-.175,-f+.152,f-.29,.176]],'paint');
   const door=dd?4.826:4.209;
   const n=city?8:11,pitch=(2*f-.48)/n;
   for(const s of sides){
    const xx=s*(x+.009);
    for(let j=0;j<n;j++){
     const z=(j-(n-1)/2)*pitch;
     side(s*(x-.004),z,(upper+base)/2,pitch-.062,upper-base-.085,white,'bus');
     if(dd)side(s*(x-.004),z,3.612,pitch-.057,.997,white,'bus')
    }
    if(dd){
     for(const y of [1.05,1.197,2.847,2.986])side(xx,0,y,f*2-.301,.084,band);
     side(xx*1.004,.74,2.858,1.951,.346,white,'brtc')
    }else{
     side(xx,0,1.22,2*f-.31,.222,band);
     side(xx,0,1.41,2*f-.312,.04,metal);
    }
    for(const z of [rear,front]){
     side(s*(x+.003),z,.445,r*1.94,.446,tyre);
     for(let j=0;j<10;j++){
      const arc=(i,d)=>[s*(x+.019),r+Math.sin(i*Math.PI/10)*d,z+s*Math.cos(i*Math.PI/10)*d];
      face([arc(j,r),arc(j+1,r),arc(j+1,r+.053),arc(j,r+.053)],seal)
     }
    }
    if(!city){
     for(let j=-2;j<=2;j++){
      side(xx,.79*j,.687,.021,.498,0x54565a);side(xx,.79*j+.28,.855,.117,.037,seal)
     }
     side(xx,-f+.882,.687,1.138,.438,white,'vent');
     for(const z of [-f+.271,-1.657,1.149,f-.352])side(xx,z,.561,.13,.061,0xffaf29);
    }
    end(f+.015,s*(x-.339),.487,.243,.073,seal);
    end(-f-.025,s*(x-.211),.858,.171,.662,white,'tail');
    end(-f-.023,s*(x-.231),top-.199,.194,.063,0xbc2121)
   }
   side(x+.042,door,1.423,dd?1.34:1.08,2.246,white,'door');
   if(dd)side(x+.042,-1.426,1.423,1.29,2.246,white,'door');
   if(!city){
    box(tyre,x+.017,.311,door,.198,.097,1.109);
    for(const s of sides){
     rod(seal,[s*(x-.129),upper-.153,f-.295],[s*(x+.162),upper-.246,f+.135],.026);
     box(seal,s*(x+.162),upper-.486,f+.135,.135,.481,.146);
     end(-f-.035,s*.878,1.257,.163,.058,band)
    }
   }else mirrors(x-.058,2.28,f-.26,.132,.27);
   if(dd)for(const z of [-3,1.54])box(metal,0,top+.047,z,1.076,.089,1.154);
   const w=x-.133;
   face([[-w,1.156,f+.037],[w,1.156,f+.037],[w-.064,upper-.046,f-.139],[-w+.064,upper-.046,f-.139]],white,'screen');
   end(f+.042,0,1.094,2*w,.114,seal);
   for(const s of sides){
    const p=(u,y,z)=>[s*u,y,z];
    const surround=[p(.609,.631,f+.036),p(x-.134,.548,f+.036),p(x-.143,1.034,f+.036),p(.609,.925,f+.036)];
    face(s>0?surround:surround.reverse(),seal);
    end(f+.053,s*(x-.339),.77,.346,.184,white,'head');
    end(f+.054,s*(x-.33),.637,.286,.034,0xedebcd);
    if(city)end(f+.06,s*.894,.457,.184,.069,metal);
    if(!city){
     // Bus destination strip, mirror arms and two wipers.
     rod(seal,[s*.53,1.213,f+.065],[s*.53+.411,1.421,f+.061],.019);
     rod(seal,[s*.53+.051,1.287,f+.062],[s*.53+.491,1.447,f+.061],.022);
     side(s*(x+.011),-f+.426,1.862,.424,.692,white,'vent')
    }
   }
   end(f+.044,0,.816,1.169,.329,white,'grille');
   end(f+.051,0,.884,.15,.083,metal);
   end(f+.013,0,.513,1.515,.136,seal);
   end(f+.067,0,.497,.463,.196,white,'permit');
   end(-f-.039,0,.967,1.383,.333,white,'vent');
   end(-f-.046,0,.614,.449,.197,white,'permit');
   end(-f-.011,0,2.059,2.02,1.121,white,'glass');
   end(-f-.023,0,1.414,1.814,.16,white,dd?'brtc':'route');
   if(dd){
    end(f-.082,0,3.594,2.181,.965,white,'screen');
    end(-f,0,3.596,2.045,.939,white,'glass')
   }
   end(f-.076,0,dd?2.88:upper-.24,1.394,.251,white,city?'route':'brtc')
  })
 }
 function cng(){
  return build('CNG RE',379,({face,shell,side,end,box})=>{
   shell(enamel,[[.202,.561,-1.298,.365,.084],[.548,.658,-1.358,1.089,.157],[.91,.624,-1.327,1.147,.193]],'paint');
   shell(enamel,[[.402,.114,.881,1.384,.046],[.579,.083,.937,1.294,.05]],'paint');
   shell(tyre,[[.91,.63,-1.347,1.162,.174],[1.497,.589,-1.265,.917,.128],[1.652,.489,-1.131,.745,.145]],'cloth');
   for(const [x,z]of [[0,1.09],[.584,-.905],[-.584,-.905]]){
    for(const s of sides){
     const pts=[],uv=[];
     for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      pts.push([x+s*.082,.249+.249*Math.cos(a),z+s*.249*Math.sin(a)]);uv.push([.5-.5*Math.sin(a),.5+.5*Math.cos(a)])
     }
     face(pts,white,'steel',uv);
     if(!x)for(let i=0;i<5;i++){
      const a=pts[i],b=pts[i+1];face([a,[0,a[1],a[2]],[0,b[1],b[2]],b],tyre)
     }
    }
   }
   for(const s of sides){
    side(s*.661,-.169,.979,1.592,.848,white,'mesh');
    const panel=[[s*.655,.83,-.888],[s*.654,.83,-1.196],[s*.603,1.49,-1.136],[s*.603,1.49,-.888]];
    face(s>0?panel:panel.reverse(),white,'taxiGlass');
    side(s*.666,-.117,1.355,1.644,.042,tyre);
    side(s*.668,.596,.951,.042,.828,metal);
    side(s*.668,-.562,.958,.031,.835,metal);
    side(s*.667,.462,.949,.125,.044,metal);
    side(s*.664,-.19,.586,1.573,.065,0x085137);
    side(s*.665,-.194,.704,1.627,.031,0xe3b316);
    box(tyre,s*.621,1.201,.963,.112,.153,.092);
    end(1.152,s*.302,.679,.296,.222,seal);
    const lens=[],uv=[];
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6,c=Math.cos(a),q=Math.sin(a);
     lens.push([s*.302+c*.094,.675+q*.094,1.163]);uv.push([.28+.19*c,.5+.48*q])
    }
    face(lens,white,'head',uv);
    end(-1.369,s*.46,.607,.114,.209,white,'tail')
   }
   face([[-.452,.944,1.162],[.452,.944,1.162],[.412,1.49,.938],[-.412,1.49,.938]],white,'taxiGlass');
   face([[.401,.989,-1.353],[-.401,.989,-1.353],[-.371,1.358,-1.298],[.371,1.358,-1.298]],white,'cng');
   end(-1.373,0,.328,.973,.053,metal);
   end(-1.373,0,.951,.944,.032,0xd79d34);
   end(-1.375,0,.891,.824,.025,metal);
   end(-1.369,0,.808,.752,.208,white,'vent');
   end(-1.38,0,.505,.344,.159,white,'permit');
   end(1.162,0,.642,.269,.248,white,'grille');
   end(1.173,0,1.494,.911,.056,0x04835c);
   end(1.175,0,.884,.351,.142,white,'permit')
  })
 }

 // Share the same instanced sill, glazing and roof at long range. Scale
 // the panels to the vehicle rather than submitting one batch per type.
 const wheelsFar=build('Distant wheels',8,({face})=>{
  for(const s of sides)for(const z of [-.63,.61]){
   const point=(y,d)=>[s*(1.014-.026*y),y,z+s*d];
   face([point(0,.081),point(0,-.081),point(.425,-.145),point(.425,.145)],tyre)
  }
 });
 const glassBand=[.98,.84].map((top,k)=>build('Distant windows '+k,8,({shell})=>{
  shell(white,[[0,1,-1,1],[1,top,-top,top]],'glass',false)
 }));
 const cap=build('Distant panel',10,({shell})=>shell(enamel,[[0,1,-1,1],[1,.992,-.996,.996]],'paint'));
 const tarp=build('Distant tarp',10,({shell})=>shell(enamel,[[0,1,-1,1],[1,.81,-.946,.946]],'tarp'));
 const stripe=build('Distant livery',4,({side})=>{
  for(const s of sides)side(s*1.012,0,.5,1.96,1,enamel)
 });
 const shuttleOrange=paint('Coach stripe',0xf25317),redBand=paint('City stripe',0xd23a27),deckGreen=paint('BRTC stripe',0x07834f);
 const lorryBlue=paint('Lorry bed',0x205589),canvasBlue=paint('Canvas blue',0x274767),hood=paint('Canvas',tyre);
 function distant(k,body){
  const spec=bodies[body];
  const [x,f,h,y,back,front]=spec?[spec[1],spec[2],spec[7],spec[6],spec[8],spec[9]]:[
   [.86,2.12,1.49,.91,-1.88,1.1],[.88,2.39,1.96,1.04,-2.26,1.99],
   [.93,2.66,1.81,1.11,-.78,1.27],[1.08,3.77,2.48,1.39,2,3.73],
   [1.21,5.04,3,1.58,-5,5],[.65,1.35,1.65,.81,-1.32,.96],
   [.76,2.13,1.81,1.06,.53,2.13],[1.27,5.27,3.31,1.47,-5.2,5.2],
   [1.29,5.99,3.18,1.56,-5.98,5.98],[1.29,5.99,4.4,1.56,-5.98,5.98]
  ][k];
  const cargo=k===3||k===6,bus=k===4||k>=7,sloped=k===0||k===2||body===6;
  const mid=(back+front)/2,length=(front-back)/2,w=x*(bus?.99:.94),scale=sloped?.84:.98;
  return (b,col)=>{
   cap(b,cargo?lorryBlue:col,.11+y*.225,x,f,y*.775);
   wheelsFar(b,null,.11,x,f,y);
   glassBand[+sloped](b,null,y+.11,w,length,h-y-.138,mid);
   cap(b,k===5?hood:col,h-.028,w*scale,length*scale,.138,mid);
   if(k===3)tarp(b,canvasBlue,y+.11,x-.09,(f+back)/2-.11,2.52-y,(back-f)/2);
   if(bus)stripe(b,k===9?deckGreen:k===4?redBand:shuttleOrange,1.092,x,f,k===7?.56:.284);
   if(k===9)stripe(b,deckGreen,2.955,x,f,.23)
  }
 }
 return {finish,build,passenger,goods,coach,cng,distant,plates,serial,bodies}
}

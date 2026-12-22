// The hospital has two roads at the same east/north coordinates. Heights
// here are the actual tops of the paving in the hospital's rotated frame.
const hospitalDeck=1.46,garageLevel=hospitalDeck-3.3,arrivalLevel=hospitalDeck+.158;
const hospitalCos=Math.cos(Math.PI/18),hospitalSin=Math.sin(Math.PI/18);
const hospitalEast=(e,n)=>(e+283)*hospitalCos+(n+75)*hospitalSin;
const hospitalNorth=(e,n)=>(n+75)*hospitalCos-(e+283)*hospitalSin;
function hospitalPoint(x,n,h){
 return [-283+x*hospitalCos-n*hospitalSin,-75+x*hospitalSin+n*hospitalCos,h]
}
const hospitalRoutes=[
 {width:6.6,path:[[-32.3,-76.6,.108],[-32.3,-68,.11],[-32.3,-58,arrivalLevel],[-32.3,-41.7,arrivalLevel]]},
 {width:7,path:[[-7.8,-76.8,.11],[-2.1,-58,arrivalLevel],[-2.1,-53,arrivalLevel],[-2.25,-51.4,arrivalLevel],[-2.88,-49.46,arrivalLevel],[-4.12,-47.48,arrivalLevel],[-6.17,-45.57,arrivalLevel],[-7.17,-44.19,arrivalLevel],[-7.48,-43.11,arrivalLevel],[-7.5,-41.7,arrivalLevel]]},
 {width:5.99,path:[[33.53,-78.8,.112],[38,-66,.13],[38,-58,arrivalLevel],[38,-41.7,arrivalLevel]]},
 {width:6.5,path:[[-42.5,-76,.112],[-42.5,-68,.112],[-42.5,-39,garageLevel]],lower:true},
 {width:7.2,path:[[33.6,-79,.107],[44.1,-61,.12],[44.1,-57,.12],[44.1,-39,garageLevel]],lower:true}
];
function nearHospital(e,n){
 return e> -336&&e< -217&&n> -165&&n< -89
}
function hospitalSurface(e,n,lower=false){
 if(!nearHospital(e,n))return;
 const x=hospitalEast(e,n),z=hospitalNorth(e,n);
 if(z< -79||z> -25||x< -45.86||x>47.8)return;
 if(lower&&z>=-39&&z<=-26)return garageLevel;
 for(const {width,path} of hospitalRoutes){
  if(z<path[0][1]||z>path[path.length-1][1])continue;
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i];
   if(z>b[1])continue;
   const t=(z-a[1])/(b[1]-a[1]);
   if(Math.abs(x-a[0]-(b[0]-a[0])*t)<=width*.5+.005)return a[2]+(b[2]-a[2])*t;
   break
  }
 }
 if(z>=-58&&z<=-30&&x>=-39.25&&x<=40.5){
  if(z>=-36)return hospitalDeck+.097;
  if(z<=-50.91&&x>=-28.91&&x<=-5.57)return hospitalDeck+.134;
  return z>=-41.7?arrivalLevel:hospitalDeck
 }
 if(z>=-76.46&&z<=-68&&x>=-45.8&&x<=-29)return .095;
 if(z>=-75.1&&z< -58&&x>=-28.7&&x<=-6)return .11;
 if(z>=-69.8&&z< -58&&x>=1.4&&x<35)return z< -64.6?.13:.2
}
// Switch floors only inside an open ramp, before the roof begins. The
// driver keeps the same floor across the entire overlapping section.
function garageRoute(e,n,lower){
 if(!nearHospital(e,n))return false;
 const z=hospitalNorth(e,n),x=hospitalEast(e,n);
 if(z< -56||z> -25)return false;
 if(z< -39)return x< -39.25&&x> -45.75||x>40.5&&x<47.7;
 return lower
}
function wheelHeight(e,n,lower){
 const surface=hospitalSurface(e,n,lower);
 return surface===undefined?roadHeight(e,n):surface-.085
}
function driveGrade(e,n,s,c,lower,r=1.2){
 if(!nearHospital(e,n))return roadSlope(e,n,s,c,r);
 return (wheelHeight(e-s*r,n+c*r,lower)-wheelHeight(e+s*r,n-c*r,lower))/(2*r)
}

// Subtract the open cut and the space beneath the podium from the
// ground mesh once. Preserve any triangle portions outside each cut.
function excavateGarage(tris){
 let result=tris;
 for(const [left,right,back,front] of [[-45.75,-39.25,-68,-26],[-39.25,40.5,-58,27.9],[40.5,47.7,-57,-26]]){
  const keep=[];
  for(const tri of result){
   if(Math.max(tri[0],tri[2],tri[4])< -336||Math.min(tri[0],tri[2],tri[4])> -217||
      Math.max(tri[1],tri[3],tri[5])< -165||Math.min(tri[1],tri[3],tri[5])> -39){keep.push(tri);continue}
   let poly=[0,2,4].map(i=>[hospitalEast(tri[i],tri[i+1]),hospitalNorth(tri[i],tri[i+1])]);
   const cuts=[[0,left,1],[0,right,-1],[1,back,1],[1,front,-1]];
   if(cuts.some(([axis,edge,sign])=>poly.every(v=>(v[axis]-edge)*sign<=0))){keep.push(tri);continue}
   for(const [axis,edge,sign] of cuts){
    if(!poly.length)break;
    const outside=[],inside=[];
    let a=poly[poly.length-1];
    for(const b of poly){
     if((a[axis]-edge)*(b[axis]-edge)<0){
      const t=(edge-a[axis])/(b[axis]-a[axis]);
      const q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      inside.push(q);outside.push(q)
     }
     if((b[axis]-edge)*sign>=0)inside.push(b);
     if((b[axis]-edge)*sign<=0)outside.push(b);
     a=b
    }
    const points=outside.map(v=>hospitalPoint(...v).slice(0,2));
    for(let i=2;i<points.length;i++)keep.push([...points[0],...points[i-1],...points[i]]);
    poly=inside
   }
  }
  result=keep
 }
 return result
}

// Metres above the district datum. Crossings are located from the map,
// vertical curves are estimates. Each deck has a level bearing surface.
function roadHeight(x,n){
 const smooth=THREE.MathUtils.smoothstep;
 if(n>279&&n<402&&x< -225&&x> -337)
  return .48*(1-smooth(Math.abs(x+280.6),13,53))*(1-smooth(Math.abs(n-339.76),8,28));
 if(n>320){
  if(n>3450||x< -510||x>390)return 0;
  const d=Math.abs(x+.089*n-131);
  return (.46+.28*Math.sin(n*.011)+.18*Math.sin(n*.024))*smooth(n,330,660)*
   (1-smooth(n,3160,3420))*(1-smooth(d,195,330))
 }
 if(n< -350){
  if(n< -482||x<151||x>296)return 0;
  return .68*(1-smooth(Math.abs(x-223.5),31,71))*(1-smooth(Math.abs(n+416.5),15,65))
 }
 if(n<45||x< -845||x>780)return 0;
 const across=Math.abs(n-185.8-.142*x);
 let h=0;
 if(across<44){
  const pad=1-smooth(across,18,44);
  if(x< -300)h=1.41*(1-smooth(Math.abs(x+435),27,128));
  else if(x> -97&&x<230)h=1.82*(1-smooth(Math.abs(x-47),65,144));
  else if(x>235)h=.47*smooth(x,235,378)*(1-smooth(x,423,550))+.32*smooth(x,546,655)*(1-smooth(x,665,773));
  else h=.33*smooth(x,-299,-233)*(1-smooth(x,-223,-133));
  h*=pad
 }
 if(n>180&&x> -146&&x< -54)
  h+=.59*smooth(n,181,201)*(1-smooth(n,239,306))*(1-smooth(Math.abs(x+101),16,43));
 return h
}
function roadSlope(x,n,s,c,r=1.2){
 return (roadHeight(x-s*r,n+c*r)-roadHeight(x+s*r,n-c*r))/(2*r)
}
// Split long, thin survey triangles along grid boundaries. Adjacent faces
// share the same cuts. Never raise the water plane or bend a building.
function gradedFaces(data,emit,coarse=false){
 function cut(poly){
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  for(const [x,n] of poly){l=Math.min(x,l);r=Math.max(x,r);b=Math.min(n,b);t=Math.max(n,t)}
  const south=l<296&&r>151&&b< -350&&t> -482;
  const north=l<390&&r> -510&&t>330&&b<3420;
  const avenue=l<780&&r> -845&&t>45&&b<312&&t>141+.142*l&&b<231+.142*r;
  const gate=l< -54&&r> -146&&t>181&&b<306;
  const small=l< -225&&r> -337&&t>308&&b<370;
  if(avenue||gate||north||south||small){
   const span=Math.max(r-l,t-b);
   const size=avenue&&r>96&&l<340&&b<220&&t>135?1.5:(coarse?2:1)*(span>50?12:gate&&span<12?1.5:north&&!avenue&&!south&&!small?12:3);
   // Avoid splitting flat stretches and the level portions of the decks.
   if(r-l<24&&t-b<24){
    const h=roadHeight(l,b);
    if(h===roadHeight(r,b)&&h===roadHeight(l,t)&&h===roadHeight(r,t)&&h===roadHeight((l+r)/2,(t+b)/2)){
     for(let i=2;i<poly.length;i++)emit([...poly[0],...poly[i-1],...poly[i]]);
     return
    }
   }
   // A short edge can still straddle a grid line. Stopping on length
   // alone left a T-junction where its neighbour continued subdividing.
   const x0=Math.floor((l+.00001)/size),x1=Math.ceil((r-.00001)/size);
   const z0=Math.floor((b+.00001)/size),z1=Math.ceil((t-.00001)/size);
   if(x1-x0>1||z1-z0>1){
    const axis=x1-x0>z1-z0?0:1;
    const at=Math.floor((axis?z0+z1:x0+x1)*.5)*size;
    const left=[],right=[];
    let a=poly.at(-1);
    for(const v of poly){
     if((a[axis]-at)*(v[axis]-at)<0){
      const f=(at-a[axis])/(v[axis]-a[axis]);
      const q=[a[0]+(v[0]-a[0])*f,a[1]+(v[1]-a[1])*f];q[axis]=at;
      left.push(q);right.push(q)
     }
     if(v[axis]<=at)left.push(v);
     if(v[axis]>=at)right.push(v);
     a=v
    }
    cut(left);cut(right);return
   }
  }
  for(let i=2;i<poly.length;i++)emit([...poly[0],...poly[i-1],...poly[i]])
 }
 for(const [x,y,a,b,u,v] of data)cut([[x,y],[a,b],[u,v]])
}
// Shear pavement markings and flat light pools with the local road plane.
// Poles and trunks stay upright. Called once per static transform.
function liftRoadPart(m,tilt){
 const a=m.elements,x=-a[12],n=a[14],h=roadHeight(x,n);
 if(!h)return;
 a[13]+=h;
 if(tilt){
  const dx=(roadHeight(x-1,n)-roadHeight(x+1,n))*.5;
  const dn=(roadHeight(x,n+1)-roadHeight(x,n-1))*.5;
  a[1]+=a[0]*dx+a[2]*dn;a[9]+=a[8]*dx+a[10]*dn
 }
}

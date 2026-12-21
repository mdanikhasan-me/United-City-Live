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
   const size=(coarse?2:1)*(span>50?12:gate&&span<12?1.5:north&&!avenue&&!south&&!small?12:3);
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

// The two building signs and the smaller district marker share a drawing
// in normalized sign coordinates. Extrusion gives the large letters depth.
function campusMark(pen) {
  for (const x of [-.32, .32]) {
    pen.moveTo(x-.14, .2);
    pen.lineTo(x-.14, -.063);
    pen.bezierCurveTo(x-.14,-.25,x+.14,-.25,x+.14,-.063);
    pen.lineTo(x+.14, .2);
    pen.lineTo(x+.082, .2);
    pen.lineTo(x+.082, -.063);
    pen.bezierCurveTo(x+.082,-.176,x-.082,-.176,x-.082,-.063);
    pen.lineTo(x-.082, .2);
    pen.lineTo(x-.14, .2);
  }
  pen.moveTo(-.029,-.2);
  pen.lineTo(.029,-.2);
  pen.lineTo(.029,.2);
  pen.lineTo(-.029,.2);
  pen.lineTo(-.029,-.2);
}
function roofSignTex() {
  return tex(512, 192, (ctx,w,h) => {
    ctx.fillStyle = '#dfd9cb';
    ctx.fillRect(0,0,w,h);
    ctx.translate(w/2,h/2);
    ctx.scale(w*.88,-h*2);
    ctx.fillStyle = '#e46921';
    ctx.beginPath();
    campusMark(ctx);
    ctx.fill();
  }, false);
}

{
  const logo = new THREE.ShapePath();
  campusMark(logo);
  const letters = new THREE.ExtrudeGeometry(logo.toShapes(true), {depth:.18, bevelEnabled:false});
  const backing = SM({color:0x18212b, roughness:.74});
  const bronzeScreen = SM({color:0x957944, roughness:.36, metalness:.37});
  const B = campusPart;

  function elevation(index) {
    const [x,z,kind,start = 0] = campusRuns[index];
    const [endX,endZ] = campusOutline[(index+1) % campusRuns.length];
    const length = Math.hypot(endX-x, endZ-z);
    const ux = (endX-x)/length, uz = (endZ-z)/length;
    const angle = Math.atan2(-uz,ux);
    const bottom = campusLevel(start), height = (NF-start)*FH, center = bottom+height/2;
    const mid = length/2;

    // Positive depth points into the building for every edge, including
    // both sides of each stair court. Width is measured along its tangent.
    function part(material, s, y, inset, width, h, depth, shape = unit) {
      B(material, x+ux*s-uz*inset, y, z+uz*s+ux*inset, width,h,depth,0,angle,0,shape);
    }
    function wall(material, geometry, inset, y = center) {
      const item = mesh(geometry, material, x+ux*mid-uz*inset, y, z+uz*mid+ux*inset);
      item.rotation.y = angle;
      return item;
    }
    function glazing(inset, bays, material) {
      const pane = new THREE.PlaneGeometry(length, height);
      const uv = pane.attributes.uv;
      const {columns,rows} = campusAtlas;
      for (let i = 0; i < uv.count; ++i) {
        uv.setXY(i, (index*5 + uv.getX(i)*bays)/columns, (start+uv.getY(i)*(NF-start))/rows);
      }
      wall(material, pane, inset).castShadow = false;
    }
    if (kind === 'clay') {
      wall(C.brick, wbox(length+.035, height, .34, 4), .096);
      for (let k=start+1; k<NF; k++) part(C.band,mid,campusLevel(k)-.14,-.094,length,.09,.085);
      for (const s of [.12,length-.12]) part(C.frame,s,center,-.06,.22,height,.28);
      return;
    }
    if (kind === 'return') {
      part(C.core,mid,center,.16,length+.02,height,.42);
      return;
    }
    if (kind === 'screen' || kind === 'curtain') {
      const divisions = Math.ceil(length/1.32);
      glazing(.19, divisions, C.galWin);
      for (let i=0; i<=divisions; ++i) part(C.steel,length*i/divisions,center,.053,.1,height,.22);
      if (kind === 'screen') {
        for (let i=0; i<divisions*3; ++i) part(bronzeScreen,(i+.5)*length/(divisions*3),center,-.13,.14,height,.34);
      }
      return;
    }
    if (['terrace','garden','gallery','court'].includes(kind)) {
      const garden = kind === 'garden', stair = kind === 'court';
      const depth = stair ? .32 : garden ? 3.1 : 2.15;
      const count = Math.ceil(length/2.05);
      glazing(depth,count,C.galWin);
      for (const s of [.16,length-.16]) {
        part(C.frame,s,center,.21,.33,height,.54);
        part(C.core,s,center,depth/2,.11,height,depth);
      }
      if (stair) return;
      for (let k=start; k<NF; ++k) {
        const y = campusLevel(k);
        part(C.steel,mid,y+1.09,.12,length,.075,.105);
        part(C.glass,mid,y+.56,.12,length-.3,.95,.047);
        for (let j=1; j<count; ++j) part(C.steel,j*length/count,y+.54,.12,.058,1.08,.075);
        if (garden || (k+index)%3 === 0) {
          const w = garden ? length-.83 : length*.42;
          part(C.pot,mid,y+.19,.55,w,.38,.68);
          const n = Math.ceil(w/.7);
          for (let p=0; p<n; ++p) {
            const size = .62+.44*campusVariation(p,k,index);
            part(p%3 ? C.hedge : C.plant2, mid-w/2+(p+.5)*w/n, y+.56,.53,.99,size,.91,blob);
          }
        }
      }
      return;
    }

    // Classrooms are grouped into structural spans. The setback behind
    // the slab nose is continuous, even across a change in window width.
    const spans = Math.max(1, Math.round(length/7.8));
    const pitch = length/spans;
    glazing(.58,2*spans,C.win);
    for (let j=0; j<=spans; j++) {
      const s = j===0 ? .21 : j===spans ? length-.21 : j*pitch;
      part(C.frame,s,center,.13,.46,height,.98);
    }
    for (let j=0; j<spans; ++j) {
      const s = (j+.5)*pitch, clear = pitch-.44;
      part(C.steel,s,center,.41,.11,height,.25);
      for (let k=start; k<NF; ++k) {
        const y = campusLevel(k);
        const flip = (j + Math.floor(k/2) + index) % 2 ? 1 : -1;
        part(C.slab,s,y-.115,.04,clear,.29,.52);
        part(C.panel,s,y+2.66,.3,clear,.108,.41);
        part(C.steel,s,y+1.16,.41,clear,.078,.19);
        if (k>0) {
          part(C.panel,s+flip*clear*.235,y+.56,.17,clear*.395,1.11,.47);
          if (campusVariation(j,k,index)>.66) {
            part(C.core,s-flip*clear*.26,y+2.17,.26,clear*.25,.81,.38);
          }
        }
      }
    }
    if (kind === 'sign') {
      const w = length-.84, h = w*.47, y = campusLevel(11)-h/2;
      part(backing,mid,y,-.53,w,h,.19);
      for (let i=0; i<72; ++i) part(C.steel, (length-w)/2+(i+.5)*w/72,y,-.66,.054,h,.1);
      for (const dy of [-h/2,h/2]) part(C.louver,mid,y+dy,-.59,w,.092,.25);
      const text = wall(signM,letters,-.95,y);
      text.scale.set(w*.84,w*.76,1);
    }
  }
  campusRuns.forEach((_, index) => elevation(index));
}

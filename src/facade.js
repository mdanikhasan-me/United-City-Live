// The two building signs and the smaller district marker share a drawing
// in normalized sign coordinates. Extrusion gives the large letters depth.
function campusMark(pen,stroke=.055) {
  // Two concentric semicircles keep the U stroke uniform through the bend.
  for(const x of [-.32,.32]){
    const r=.14,inner=r-stroke,k=.55228475;
    const bottom=(radius,dir)=>{
      const a=dir*radius,y=-.06;
      pen.bezierCurveTo(x-a,y-k*radius,x-k*a,y-radius,x,y-radius);
      pen.bezierCurveTo(x+k*a,y-radius,x+a,y-k*radius,x+a,y);
    };
    pen.moveTo(x-r,.2);
    pen.lineTo(x-r,-.06);
    bottom(r,1);
    pen.lineTo(x+r,.2);
    pen.lineTo(x+inner,.2);
    pen.lineTo(x+inner,-.06);
    bottom(inner,-1);
    pen.lineTo(x-inner,.2);
    pen.lineTo(x-r,.2);
  }
  pen.moveTo(-stroke/2,-.2);
  pen.lineTo(stroke/2,-.2);
  pen.lineTo(stroke/2,.2);
  pen.lineTo(-stroke/2,.2);
  pen.lineTo(-stroke/2,-.2);
}
function roofSignTex() {
  return tex(512, 232, (ctx,w,h) => {
    ctx.fillStyle = '#dfd9cb';
    ctx.fillRect(0,0,w,h);
    ctx.translate(w/2,h/2);
    ctx.scale(w*.88,-w*.88);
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
  const rail=SM({color:0x373d3d,roughness:.6,metalness:.15});
  const plantPot=SM({color:0xb3ada0,roughness:.92});
  // Daylight falls off across the top of each open gallery. The slab
  // remains solid underneath and nothing closes the inner corridor.
  const stoneWalk=SM({map:tex(32,128,(g,w,h)=>{
    const fade=g.createLinearGradient(0,0,0,h);
    fade.addColorStop(0,'#514e4c');fade.addColorStop(.55,'#736f6a');fade.addColorStop(1,'#a59f91');
    g.fillStyle=fade;g.fillRect(0,0,w,h);
    g.fillStyle='#483c3221';
    for(let i=0;i<8;i++)g.fillRect(0,i*16,w,.65);
  }),roughness:.79});
  const walkTop=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const balustrade=SM({color:0x718887,transparent:true,opacity:.25,depthWrite:false,side:THREE.DoubleSide});
  // Thin pendant stems share a cutout card along each projecting garden.
  const vine=SM({map:tex(512,256,(g,w,h)=>{
    for(let i=0;i<42;i++){
      const x=(i+.5)*w/42,len=h*(.12+.86*campusVariation(i,5));
      for(let y=0;y<len;y+=3){
        const u=x+4*Math.sin(i+y*.052);
        g.fillStyle='#546134';g.fillRect(u,y,1.6,4);
        g.fillStyle=y%2?'#748548':'#596e36';
        g.fillRect(u+(y%2?-3:0),y,4,4);
      }
    }
  }),alphaTest:.41,side:THREE.DoubleSide,roughness:1});
  const tendrils=new THREE.PlaneGeometry(1,1);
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
        const floor=start+uv.getY(i)*(NF-start);
        const u=uv.getX(i)*bays;
        uv.setXY(i,((index*7+Math.floor(index/3))+u)/columns,(floor+index*3)/rows);
      }
      wall(material, pane, inset).castShadow = false;
    }
    if(kind==='clay'&&((x===-6&&z===43)||(x===10&&z===8))){
      // Open thresholds on the two sides of the central wing. Avoid a
      // continuous brick wall or a fascia across the corridor at eye height.
      const east=x<0;
      const walls=east?[[13,14.56],[22.68,43]]:[[westStair.landing,westStair.bridge],[westStair.edge,36.15]];
      for(const [lo,hi] of walls){
        mesh(wbox(.34,height,hi-lo,4),C.brick,x+(east?.096:-.096),center,(lo+hi)/2);
        for(const n of [lo+.12,hi-.12])B(C.cast,x,center,n,.46,height,.254)
      }
      for(let f=start;f<NF;f++){
        const y=campusLevel(f);
        B(C.reveal,x,y-.185,(z+endZ)/2,.38,.37,length);
        if(!east&&(f>10||!hasFrontBridge(f)))
          mesh(wbox(.33,3.24,westStair.edge-westStair.bridge,4),C.brick,x,y+1.62,(westStair.edge+westStair.bridge)/2);
        if(f>10){
          const [a,b]=east?[14.56,22.68]:[8,westStair.landing];
          mesh(wbox(.33,3.24,b-a,4),C.brick,x,y+1.62,(a+b)/2)
        }
      }
      return
    }
    if (kind === 'clay') {
      wall(C.brick,wbox(length+.035,height,.34,4),.096);
      for(let k=start+1;k<NF;k++)part(C.core,mid,campusLevel(k)-.12,-.096,length,.068,.078);
      for(const s of [.16,length-.16])part(C.cast,s,center+.32,-.06,.31,height+.64,.41);
      return;
    }
    if (kind === 'return') {
      part(C.core,mid,center,.16,length+.02,height,.42);
      return;
    }
    if(kind==='curtain'){
      const n=Math.max(1,Math.round(length/4.3));
      glazing(.77,n,C.galWin);
      for(let i=0;i<=2*n;i++)part(C.core,length*i/(2*n),center,.61,.11,height,.29);
      for(let k=start;k<NF;k++){
        const y=campusLevel(k);
        part(C.cast,mid,y-.085,.14,length,.18,.63);
        part(C.steel,mid,y+1.12,.28,length,.06,.14);
      }
      return;
    }
    if(kind==='court')return;
    if(['atrium','passage','terrace','garden','gallery','service'].includes(kind)){
      const front=kind==='atrium'||kind==='passage',planted=kind==='garden';
      const depth=front?10.4:planted?3.4:5.25;
      const count=Math.ceil(length/1.72);
      for(const s of [.12,length-.12]){
        part(C.cast,s,center+.22,.08,.29,height+.44,.51);
        part(C.inside,s,center,depth-.41,.4,height,.44);
      }
      for(let k=start;k<NF;k++){
        const y=campusLevel(k);
        part(C.cast,mid,y-.12,.05,length,.26,.44);
        part(stoneWalk,mid,y+.012,depth/2+.24,length-.22,1,depth,walkTop);
        for(const d of [1.23,depth-.41]){
          part(d>2?C.inside:C.core,mid,y+FH-.45,d,length,.32,.29);
        }
        // Short masonry returns and staggered columns leave a cross passage.
        // Avoid filling the full bay with a dark wall behind the rail.
        if(length>2.2){
          part(C.core,.15,y+1.64,depth*.43,.19,3.28,depth*.51);
          part(C.inside,length-.14,y+1.64,depth*.69,.23,3.28,depth*.48);
          part(C.lamp,mid,y+FH-.33,depth*.6,Math.min(1.42,length*.34),.065,.15);
          if(front){
            for(const s of [.31,length-.31]){
              part(C.steel,s,y+1.2,4.3,.12,2.4,1.28);
              part(C.band,s,y+2.45,4.3,.16,.1,1.37);
            }
          }
        }
        if(!k)continue;
        // The east corridor continues directly into the stair lobby.
        // Only the part beyond the full-floor landing overlooks a drop.
        if(kind==='gallery'&&x===24&&z===29&&k<=10){
          // The west gallery meets the landing and field-side bridge.
          continue
        }
        if(kind==='gallery'&&x===-24&&z===13&&k<=10){
          const begin=eastStair.nose-z,span=length-begin,end=begin+span/2;
          const panels=Math.ceil(span/1.57);
          part(rail,end,y+1.06,.22,span,.062,.066);
          part(rail,end,y+.119,.22,span,.054,.06);
          part(balustrade,end,y+.566,.22,span-.052,.89,.025);
          for(let j=0;j<=panels;j++)part(rail,begin+j*span/panels,y+.54,.22,.061,1.08,.066);
          if(span>5){
            part(C.pot,length-1.23,y+.26,.84,1.86,.52,.71);
            for(let j=0;j<5;j++)part(j%2?C.plant:C.hedge,length-2.01+j*.369,y+.69+.112*Math.sin(j),.84,.67,.67,.65,blob)
          }
          continue
        }
        const edge=planted?-1.09:.22;
        if(planted){
          part(C.cast,mid,y-.15,-.55,length,.3,1.52);
          for(const s of [.09,length-.09])part(C.panel,s,y+.5,-.56,.18,1.03,1.44);
          part(C.hedge,mid,y+.07,-1.21,length-.28,.17,.19);
          part(vine,mid,y-1.05,-1.34,length-.28,2.38,1,tendrils);
        }
        part(rail,mid,y+1.04,edge,length,.063,.065);
        part(rail,mid,y+.11,edge,length,.042,.05);
        part(balustrade,mid,y+.56,edge,length-.16,.91,.021);
        for(let j=1;j<count;j++)part(rail,j*length/count,y+.53,edge,.048,1.06,.063);
        if(kind==='gallery'&&Math.abs(x)===24||kind==='atrium'&&k>3){
          const width=kind==='atrium'?length*.36:length-.35;
          part(C.hedge,mid,y+.072,.193,width,.22,.24);
          part(vine,mid,y-.37,.037,width,1.04,1,tendrils);
        }
        const pots=kind==='atrium'?2:length>3.2&&k%4===1?1:0;
        for(let j=0;j<pots;j++){
          const r=campusVariation(j,k,index);
          const s=length*((j+1)/(pots+1)+.12*(r-.5));
          part(plantPot,s,y+.24,.81,.51,.46,.51,cyl);
          part(C.hedge,s,y+.6,.81,.54+r*.24,.42+r*.4,.61,blob);
          part(C.plant,s+.12,y+.71,.76,.43,.46,.41,blob);
        }
      }
      return;
    }

    const spans=Math.max(1,Math.round(length/8.75)),pitch=length/spans;
    const entrySign=kind==='sign'&&z<0;
    glazing(.74,spans,C.win);
    for(let j=0;j<=spans;j++){
      const s=j===0?.22:j===spans?length-.22:j*pitch;
      part(C.frame,s,center+.35,.19,.48,height+.7,1.16);
      part(C.cast,s,center+.35,-.41,.43,height+.7,.09);
    }
    for(let j=0;j<spans;j++){
      const s=(j+.5)*pitch,clear=pitch-.44;
      const flip=(j+index)%2?1:-1;
      for(const dx of [-.254,.254])part(C.core,s+dx*clear,center,.63,.078,height,.18);
      part(C.frame,s,center,.46,.14,height,.49);
      for(let k=start;k<NF;k++){
        const y=campusLevel(k);
        // Deep reveals under the transom. The lower upstand and the upper
        // sun hood occupy opposite halves of each classroom bay.
        part(C.cast,s,y-.12,.14,clear,.25,.55);
        part(C.core,s,y+2.62,.47,clear,.12,.44);
        part(C.reveal,s,y+FH-.34,.47,clear,.11,.59);
        if(k===0||kind==='sign'&&(entrySign?k===9||k===10:k>=9&&k<=11))continue;
        // The upstand rests on the sill. The upper screen hangs from
        // the transom on two returns which meet the glazing line.
        const offset=clear*.238*(k%2?flip:-flip);
        const hood=s-offset;
        part(C.cast,s+offset,y+.445,.34,clear*.35,.89,.22);
        part(C.slab,s+offset,y+.055,.44,clear*.35,.11,.67);
        part(C.cast,hood,y+2.14,.145,clear*.375,.97,.18);
        for(const edge of [-1,1])part(C.core,hood+edge*clear*.176,y+2.15,.48,.077,.96,.56);
        part(C.band,hood,y+2.634,.369,clear*.384,.081,.78);
      }
    }
    if(kind==='sign'){
      const w=length-.64,h=entrySign?4.85:7.68,y=campusLevel(entrySign?11:12)-h*.5-.19;
      // Open vertical fins behind the letters, on two continuous fixing rails.
      for(const dy of [-.48,-.21,.21,.48])part(rail,mid,y+dy*h,-.58,w,.102,.2);
      for(const dx of [-.46,0,.46])part(C.steel,mid+w*dx,y,-.31,.09,h,.65);
      const n=Math.floor(w/.12);
      for(let i=0;i<n;i++)part(C.steel,(length-w)/2+(i+.5)*w/n,y,-.73,.068,h,.21);
      const size=w*(entrySign?.993:.94);
      const text=wall(signM,letters,-1.01,y);
      // Compensate for S's plan scale. Use a single physical scale for both axes.
      const along=Math.hypot(S.scale.x*ux,S.scale.z*uz);
      text.scale.set(size,size*along,1);
    }
  }
  campusRuns.forEach((_, index) => elevation(index));
}

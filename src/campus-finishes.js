// One cell covers a full structural bay. Day and night use the same pane
// layout, so curtains and transoms stay in place through the light change.
const campusAtlas = {columns: 10, rows: 13};
function campusVariation(column, row, layer = 0) {
  const n = Math.sin(column * 29.41 + row * 73.13 + layer * 8.27) * 17387.6;
  return n - Math.floor(n);
}

function classroomMap(afterHours) {
  return tex(afterHours || constrained ? 1024 : 2048, 1024, (ctx,w,h) => {
    const {columns,rows} = campusAtlas;
    ctx.scale(w/(columns*180),h/(rows*80));
    const fill=(color,x,y,width,height)=>{
      ctx.fillStyle=color;
      ctx.fillRect(x,y,width,height);
    };
    const frames=afterHours?'#07090d':'#949895';
    const fabrics=['#6c8186','#778487','#9ba19f','#81979c','#495e6c','#596f78','#888784'];
    for(let row=0;row<rows;row++) for(let bay=0;bay<columns;bay++){
      ctx.save();
      ctx.translate(bay*180,row*80);
      const tone=campusVariation(bay,row,5),lit=afterHours && tone>.58;
      const privacy=campusVariation(bay,row,2);
      const sky=ctx.createLinearGradient(0,0,0,80);
      sky.addColorStop(0,afterHours?'#080b11':'#455968');
      sky.addColorStop(.34,afterHours?lit?'#ffdea6':'#131e29':'#7aa0bf');
      sky.addColorStop(1,afterHours?lit?'#89532e':'#050810':'#344b62');
      fill(sky,0,0,181,81);
      for(let i=0;i<6;i++){
        const x=30*i,variant=campusVariation(bay*6+i,row,11);
        const closed=privacy>.32 || variant>.62;
        if(closed){
          const shade=afterHours?lit?'#f7c790':'#0c1219':fabrics[Math.floor(tone*fabrics.length)];
          const drop=variant>.79?21+variant*18:53;
          fill(shade,x,20,30,drop);
          if(tone<.43){
            for(let j=0;j<30;j+=3){
              fill('#10243338',x+j,20,1.6,drop);
              fill('#ddecf52e',x+j+1.5,20,.8,drop);
            }
          }else fill('#161b2180',x,20+drop-1,30,1.4);
        }else{
          fill(lit?'#fffbe5':'#cbdee37a',x+6,25+variant*3,16,1.5);
          fill('#0c182580',x+5,49,3,25);
          fill('#0c172393',x,60,30,3);
        }
        if(!afterHours){
          // Sky light catches the top panes. The sill and the return at
          // either side have their own shadow, baked into the shared atlas.
          fill('#c4eff945',x,4,30,13);
          fill('#0e203552',x+2,20,2,52);
          fill('#fff4d38a',x+2,71,27,1);
          if(variant>.5)fill('#cde9ff30',x+3,21,25,49);
        }
        fill(variant>.6?'#ccedf220':'#101c302e',x,0,30,78);
        fill('#040a1180',x,0,3,78);
        fill(frames,x,0,2.1,78);
      }
      for(const y of [3,18,72]){
        fill('#08131aba',0,y,180,4);
        fill(frames,0,y,180,2.5);
      }
      const recess=ctx.createLinearGradient(0,0,0,80);
      recess.addColorStop(0,'#0a0c12cc');recess.addColorStop(.36,'#10171c08');
      recess.addColorStop(.73,'#1c1b1805');recess.addColorStop(1,'#0b0d1196');
      fill(recess,0,0,180,80);
      for(const x of [0,167]){
        const edge=ctx.createLinearGradient(x,0,x+13,0);
        edge.addColorStop(x?1:0,'#12171da3');edge.addColorStop(x?0:1,'#0a0e1600');
        fill(edge,x,0,13,80);
      }
      ctx.restore();
    }
  });
}

// Bake formwork marks and runoff once. Long ledges and short panels share
// the same surface, with the darker wash concentrated along their edges.
function castStone() {
  return tex(512,256,(g,w,h)=>{
    g.fillStyle='#99968d';g.fillRect(0,0,w,h);
    for(let i=0;i<2200;i++){
      const d=campusVariation(i,2),x=w*campusVariation(i,8),y=h*campusVariation(i,5);
      g.fillStyle=i%2?'#372e231b':'#e4e0c51d';
      g.fillRect(x,y,1+d*4,1+9*d*d);
      if(i<130)g.fillRect(x,0,1+d*5,d*d*h*.74);
    }
    const wash=g.createLinearGradient(0,0,0,h);
    wash.addColorStop(0,'#372f253b');wash.addColorStop(.28,'#4936220e');
    wash.addColorStop(.93,'#463f3106');wash.addColorStop(1,'#221c1961');
    g.fillStyle=wash;g.fillRect(0,0,w,h);
  });
}

function campusMasonry(across, courses, colors, joint, stagger) {
  return tex(512, 512, (ctx, w, h) => {
    const dx = w / across, dy = h / courses;
    ctx.fillStyle = joint;
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < courses; row++) {
      const shift = stagger && row % 2 ? dx / 2 : 0;
      for (let i = 0; i < across; i++) {
        const left = i * dx + shift, y = row * dy;
        const color = colors[Math.floor(colors.length * campusVariation(i, row, 19))];
        for (let x = left; x + dx > 0; x -= w) {
          ctx.fillStyle = color;
          ctx.fillRect(x + 1, y + 1, dx - 1.7, dy - 1.7);
          ctx.fillStyle = '#fff8db26';
          ctx.fillRect(x + 1, y + 1, dx - 2, 1.2);
          ctx.fillStyle = '#31161127';
          ctx.fillRect(x + 1, y + dy - 2, dx - 2, 1);
        }
      }
    }
  });
}
const tileTex = campusMasonry(5, 5, ['#a55f4c','#ad6653','#a15b45'], '#794737', false);
const paveTex = campusMasonry(4, 4, ['#c7c3b9','#d1ccc1','#c3beb5'], '#827e77', false);
const winNight = classroomMap(true);
const C = (() => {
  const stone = (color, roughness = .86, metalness = 0) => SM({color, roughness, metalness});
  const foliage = color => SM({color, roughness: 1, flatShading: true});
  const win = SM({map: classroomMap(false), emissive: 0xffffff, emissiveIntensity: 0,
                  metalness: .17, roughness: .29, side: THREE.DoubleSide});
  const gallery = win.clone();
  gallery.roughness = .49;
  const clay = campusMasonry(16, 44, ['#974a38','#964a39','#99513e','#884335','#a14e3d'], '#b78870', true);
  // The raised headers in the brick screens form staggered diagonal bands.
  const brick=clay.image.getContext('2d');
  for(let row=0;row<44;row+=2)for(let i=0;i<8;i++){
    const x=i*64+8+(row%8)*6,y=row*512/44;
    brick.fillStyle='#562e24';brick.fillRect(x,y+2,12,10);
    brick.fillStyle='#be8061';brick.fillRect(x,y,10,2);
    brick.fillStyle='#713829';brick.fillRect(x,y+2,9,6);
  }
  return {
    win, galWin: gallery, foundation: stone(0x787367), inside: stone(0x62605b),
    brick: SM({map: clay, roughness: .96}),
    frame: stone(0xb6b2a6), slab: stone(0xaaa69c), band: stone(0xd3ccc1),
    cast: SM({map:castStone(),roughness:.94}), reveal: stone(0x656362),
    panel: stone(0xb3ada1), core: stone(0x7c786e), pave: stone(0xc1beb5),
    louver: stone(0x879098, .52, .42), steel: stone(0x444f58, .42, .48),
    solar: stone(0x1c2a42, .25, .61), darkGlass: stone(0x1b2831, .22, .34),
    glass: SM({color: 0x8fb7bb, roughness: .15, opacity: .37, transparent: true, depthWrite: false}),
    lamp: stone(0xf3f1df), wood: stone(0x805235), pot: stone(0x99573d),
    lawn: stone(0x79a449), grass: stone(0x6d923f), hedge: foliage(0x406b2f),
    plant: foliage(0x517c32), plant2: foliage(0x79a247)
  };
})();
const signM = SM({color: 0xaf3527, roughness: .37, emissive: 0xf33119, emissiveIntensity: .17});

// A repeated falloff on the landings replaces a bank of individual fixtures.
const stairLight=SM({color:0x343b41,roughness:.43,emissiveMap:tex(256,64,(g,w,h)=>{
 g.fillStyle='#192127';g.fillRect(0,0,w,h);
 for(const x of [39,125,217]){
  const spot=g.createRadialGradient(x,8,2,x,12,55);
  spot.addColorStop(0,'#ffe4a9');spot.addColorStop(1,'rgba(222,171,113,0)');
  g.fillStyle=spot;g.fillRect(0,0,w,h)
 }
})});

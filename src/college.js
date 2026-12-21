// Walk the estimated roof edge counterclockwise in X,Z. A run ends at the
// next corner. Its entry level leaves the two street arcades unobstructed.
// Intermediate points along straight runs mark changes in the facade finish.
const campusRuns = [
  // Street elevation, read from the 26.6 s aerial frame. The main void
  // starts above the canopy. Two smaller galleries flank the classrooms.
  [-40,-40.3,'studio'], [-29.2,-41.6,'clay'], [-29.2,-39.3,'passage'],
  [-25.4,-39.3,'clay'], [-25.4,-42.7,'studio'], [-15.3,-42.1,'clay'],
  [-15.3,-39.7,'studio',3], [-7.46,-39.25,'atrium',3], [.65,-39.8,'studio',3],
  [8.7,-40.45,'clay'], [8.7,-42.7,'studio'], [18,-41.6,'clay'],
  [18,-39.2,'passage'], [22.05,-39.2,'clay'], [22.05,-42.3,'sign'],
  [31.35,-41.35,'clay'], [31.35,-36.5,'service'], [33.1,-36.5,'studio'],
  [40,-37.5,'clay'], [40,-35.3,'studio',2], [46.8,-35.3,'clay',2],
  // West wall. Enclosed service bays alternate with the open stairs and
  // planted ledges. The outer brick screens stand on piers above parking.
  [46.8,-26.4,'service',2], [46.8,-21.1,'studio',2], [51.1,-21.1,'clay',2],
  [51.1,-12.1,'return',2], [48.1,-12.1,'gallery',2], [48.1,-6.4,'return',2],
  [53.2,-6.4,'clay',2], [53.2,2,'return',2], [49.6,2,'garden',2],
  [49.6,5.75,'studio',2], [52.4,5.75,'clay',2], [52.4,14.9,'service',2],
  [52.4,20.2,'return',2], [48.5,20.2,'clay',2], [48.5,29.25,'studio',2],
  [44.5,29.25,'gallery',2], [44.5,33.3,'clay',2], [44.5,40,'studio',2],
  // Playing field, two stair courts and the projecting lift bay
  [40,40,'return'], [40,39.2,'studio'], [34.6,39.2,'return'],
  [34.6,42,'sign'], [19,42,'clay'], [19,29,'gallery'],
  [24,29,'gallery'], [24,8,'court'], [10,8,'clay',2],
  [10,36.15,'curtain',2], [4.75,36.15,'service',2], [3.5,36.15,'clay',2], [3.5,43,'studio',2],
  [-6,43,'clay',2], [-6,13,'court'], [-24,13,'gallery'],
  [-24,32,'gallery'], [-21,32,'clay'], [-21,42,'studio'],
  // Canal wing traced from Sky View at 4.15 s. The centre bay projects
  // furthest, with a deep, narrow court towards the entrance.
  [-30.6,40.6,'studio'], [-40,42,'studio'], [-41.6,32.6,'studio'],
  [-50.4,31.1,'studio'], [-51.2,23.7,'clay'], [-46.2,23,'terrace'],
  [-46.7,14.4,'curtain'], [-53,12.9,'studio'], [-53.8,4.9,'clay'],
  [-46.6,4.4,'gallery'], [-47.3,-1.9,'return'], [-45.8,-1.9,'terrace'],
  [-45.8,-6.4,'clay'], [-40.3,-6.9,'gallery'], [-41.1,-16.6,'curtain'],
  [-47.2,-18.2,'studio'], [-48.9,-27.3,'clay'], [-40.3,-27.5,'return'],
  [-40.3,-34.6,'studio',2], [-46.1,-34.6,'studio',2], [-46.1,-38.3,'studio',2], [-40,-38.3,'return']
];
const campusOutline = campusRuns.map(([x,z]) => [x,z]);
// Ground coordinates used by the parking structure and its collision boxes.
const parkingPiers=[];
for(const [i,[x,z,kind,base]] of campusRuns.entries()){
  if(base!==2||x<44||kind!=='clay')continue;
  const end=campusOutline[i+1][1];
  if(end-z>4)for(const at of [z+.34,end-.34]){
    parkingPiers.push([-(x-.32)*S.scale.x,at*S.scale.z]);
  }
}

// Shared edges for the floor plates, the flight ends and walk mode.
const eastStair={back:19.34, nose:21.83, turn:25.38, edge:28.68, inner:-19.32, galleryEnd:42.75};
const westStair={left:11.46, right:17.54, back:12.4, landing:16.18, bridge:25.39, edge:27.59};
const hasFrontBridge=f=>f%2===1||f===10;
// The first-floor plan shows staggered cores on opposite sides of the lobby.
// Each face looks into the aisle. Positions are estimates in the column grid.
const liftBanks=[
  {face:-6.32, z:-8.05, direction:1},
  {face:9.48, z:-14.32, direction:-1}
];
const liftDepth=4.18, liftLength=9.48;
const campusColumns=[];
for(const x of [-34,-26,-18,-9,0,9,18,26,34])for(const z of [-26,-17,-1,7]){
  if(x===9&&z===-17)continue; // Integrated into the west lift core.
  if(x===0&&z===-17)continue; // Clear line of sight between the lift banks.
  campusColumns.push([x,z]);
}
const classroomRows=[[-29,-16,9],[29,-16,9],[-29,7,9],[29,7,9],[-9.5,-20,10],[4.6,-20,8.2]];

function campusPlate(level) {
  const points = [];
  for (let [x,z] of campusOutline) {
    if (level < 2) {
      x = Math.min(x, 40);
      if (z <= -34.6) x = Math.max(-40, x);
      if (x === 40 && z === 40) z = 39.2;
      if (x >= -6 && x <= 10 && z > 30) z = 30;
    }
    if (level < 3 && x >= -15.3 && x <= 8.7 && z < -38 && z > -42) {
      z = level === 2 ? -38 : -27;
    }
    if (level <= 10 && z===13 && x<0) {
      z=eastStair.back;
      // Carry the same continuous slab out to BOTH stair noses and across
      // to the side entrance. The opening beside the stair stays clear.
      if (level && x===-24) {
        points.push(new THREE.Vector2(eastStair.inner,-z),
                    new THREE.Vector2(eastStair.inner,-eastStair.nose));
        z=eastStair.nose;
      }
    }
    if(level && level<=10 && z===8){
      const {left,right,back,landing,edge}=westStair;
      if(x===24) {
        for(const [u,v] of [[19,29],[19,edge],[right,edge],[right,back],[left,back],[left,landing]])
          points.push(new THREE.Vector2(u,-v));
        continue;
      }
      if(x===10)z=landing;
    }
    if (level===0 && z===8 && x>0) z=19.34;
    const last = points.at(-1);
    if (!last || last.x !== x || last.y !== -z) points.push(new THREE.Vector2(x, -z));
  }
  const plan = new THREE.Shape(points);
  // The side corridors behind the stairs are solid on every floor.
  if(level===1){
    // A double-height entrance hall opens up beyond the covered walk.
    plan.holes.push(new THREE.Path([[-15,8.5],[-2,8.5],[-2,18.9],[-15,18.9]].map(([x,z])=>new THREE.Vector2(x,-z))));
  }
  const slab = new THREE.ExtrudeGeometry(plan, {depth: .29, bevelEnabled: false}).rotateX(-Math.PI / 2);
  const {position,uv}=slab.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/112,.5-position.getZ(i)/112);
  return slab;
}

{
  const plates = new Map();
  // Bake the change from the sunlit edge to the shaded centre once.
  // The same plan UVs line up through all floors and both courtyards.
  C.floors=SM({roughness:.93,map:tex(512,512,(g,w,h)=>{
    g.fillStyle='#555555';g.fillRect(0,0,w,h);
    g.translate(w/2,h/2);g.scale(w/112,h/112);
    g.beginPath();
    for(const [x,z] of campusOutline)g.lineTo(x,z);
    g.closePath();g.lineJoin='round';
    for(const [width,color] of [[26,'#676663'],[17,'#777671'],[11,'#82807a'],[6,'#918e86'],[2,'#a6a299']]){
      g.lineWidth=width;g.strokeStyle=color;g.stroke();
    }
    g.fillStyle='#27211a1e';
    for(let k=-52;k<=52;k+=2){g.fillRect(k,-50,.11,100);g.fillRect(-55,k,110,.11)}
  })});
  C.floors.name='Academic floors';
  for (let level = 0; level < NF; ++level) {
    const type = level < 3 ? level : level <= 10 ? 3 : 11;
    if (!plates.has(type)) plates.set(type, campusPlate(type));
    mesh(plates.get(type), C.floors, 0, campusLevel(level) - .29, 0);
    if(level===0){
      // Ground falls to -0.09 in district coordinates. Carry the entire
      // ground plan down past that point, including every canal setback.
      const foot=mesh(plates.get(type),C.foundation,0,-.36,0);
      foot.scale.y=(POD-.29+.36)/.29;
    }
  }

  // One flush tiled surface spans the hall between the two outside walks.
  const floor=SM({map:campusMasonry(5,5,['#92918b','#96948d','#928f89'],'#696965',false),roughness:.53});
  floor.name='Lobby stone';
  C.lobbyFloor=floor;
  const B=campusPart;
  mesh(wbox(47,.044,46.37,4.45),floor,0,POD-.007,-3.83);
  // Pool soft contact shade around the columns, lift doors and benches in
  // one batch. The fade leaves the tiled walking surface visible.
  const shade=SM({map:tex(128,128,g=>{
    const fade=g.createRadialGradient(64,64,4,64,64,64);
    fade.addColorStop(0,'#17191cc2');fade.addColorStop(.33,'#17191c68');fade.addColorStop(1,'#17191c00');
    g.fillStyle=fade;g.fillRect(0,0,128,128);
  },false),transparent:true,depthWrite:false,roughness:1});
  const pad=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  function contact(x,z,w,d){
    B(shade,x,POD+.027,z,w,1,d,0,0,0,pad);
  }
  for(const [x,z] of campusColumns)if(Math.abs(x)<=18)contact(x,z,3.36,3.36);
  for(const x of [-15,-2])for(const z of [8.5,18.9])contact(x,z,3.17,3.17);
  for(const x of [-18,-7,7,18])contact(x,-1.8,5.87,2.2);
  for(const x of [-13.68,-6.51])for(const z of [32.48,27.61,35.44])B(shade,x,.157,z,2.73,1,2.73,0,0,0,pad);
  for(const x of [-15,-2]){
    for(const z of [8.5,18.9])B(C.frame,x,POD+FH,z,.5,FH*2,.51);
    B(C.steel,x,campusLevel(1)+1.05,13.7,.075,.08,10.4);
    B(C.glass,x,campusLevel(1)+.53,13.7,.042,1.06,10.4);
  }
  for(const z of [8.5,18.9]){
    B(C.steel,-8.5,campusLevel(1)+1.05,z,13,.083,.073);
    B(C.glass,-8.5,campusLevel(1)+.53,z,13,1.06,.042);
    for(let i=1;i<8;i++)B(C.steel,-15+i*1.625,campusLevel(1)+.53,z,.053,1.06,.058);
  }
  for(const x of [-12,-5]){
    for(const z of [-23,-17,-11,-5,1,6,11,16]){
      const y=campusLevel(z>8?2:1)-.33;
      B(C.lamp,x,y,z,.112,.067,2.62);
    }
  }
  // Three recessed pairs of sliding leaves per bank. The concrete piers
  // and lintels surround the openings without covering the doors.
  const brushed=SM({roughness:.43,metalness:.25,map:tex(128,256,(g,w,h)=>{
    const sheen=g.createLinearGradient(0,0,w,0);
    for(const [t,c] of [[0,'#727e81'],[.09,'#a9b1b4'],[.33,'#b6bfc2'],[.78,'#979fa3'],[1,'#69777e']])sheen.addColorStop(t,c);
    g.fillStyle=sheen;g.fillRect(0,0,w,h);
    for(let i=0;i<h;i++){
      g.fillStyle=i%3?'#eef5fc0a':'#111b2010';g.fillRect(0,i,w,.55)
    }
  })});
  const bay=liftLength/3;
  for (const {face,z,direction:d} of liftBanks) {
    const x=face-d*liftDepth/2;
    contact(x,z,9.4,14);
    B(C.inside,x-d*.19,POD+H/2,z,liftDepth-.38,H,liftLength);
    for(const j of [-1,0,1]){
      const u=z+j*bay;
      for(const s of [-1,1])B(C.frame,face-d*.19,POD+H/2,u+s*(bay+1.46)/4,.38,H,(bay-1.46)/2);
      for(let k=0;k<NF;k++){
        const y=campusLevel(k);
        B(C.frame,face-d*.19,y+2.94,u,.38,1.32,1.46);
        B(C.darkGlass,face-d*.353,y+1.14,u,.055,2.28,1.46);
        for(const s of [-1,1]){
          B(brushed,face-d*.294,y+1.134,u+s*.36,.075,2.224,.693);
          B(C.pave,face-d*.122,y+1.14,u+s*.858,.39,2.28,.288);
        }
        B(C.pave,face-d*.122,y+2.46,u,.39,.36,2.004);
        B(C.steel,face-d*.116,y+.019,u,.436,.038,1.46);
        B(C.darkGlass,face+d*.085,y+2.46,u,.027,.133,.395);
        B(C.lamp,face+d*.101,y+2.46,u,.01,.028,.116);
        const panel=u-d*1.12;
        B(C.steel,face+d*.022,y+1.14,panel,.053,.365,.143);
        for(const h of [1.064,1.216])B(C.lamp,face+d*.056,y+h,panel,.016,.05,.05);
        B(C.lamp,face+d*1.19,y+FH-.342,u,1.32,.068,.102);
      }
    }
  }
  for(const [x,z] of campusColumns)B(C.inside,x,POD+H/2,z,.54,H,.54);
  for(const z of [-37.94,-35]){
    B(C.cast,-45.74,campusLevel(2)/2,z,.55,campusLevel(2),.61);
  }

  // Continuous room fronts leave the lift approaches and centre aisle clear.
  for (let k = 1; k < NF; k++) {
    const y = campusLevel(k);
    for (const [x,z,w] of classroomRows) {
      B(C.inside, x, y + 1.65, z, w, 3.3, 5);
      for(const side of [-1,1]){
        B(C.reveal,x+side*(w/2-.17),y+1.66,z-2.58,.32,3.32,.17);
        B(C.steel,x+side*w*.26,y+1.48,z-2.52,w*.37,1.63,.09);
        B(C.slab,x+side*w*.26,y+.65,z-2.59,w*.4,.094,.31);
      }
      B(C.darkGlass, x, y + 1.76, z + 2.52, w - .8, 1.47, .08);
      B(C.steel, x + w/2 - 1.1, y + 1.15, z + 2.58, 1.22, 2.3, .1);
    }
  }
  for (const x of [-18,-7,7,18]) {
    B(C.wood, x, POD + .45, -1.8, 3, .11, .68);
    for (const dx of [-1.2,1.2]) B(C.steel, x+dx, POD+.2, -1.8, .14, .4, .55);
    B(C.pot, x, POD+.32, 1, 1.2, .64, 1.2, 0, 0, 0, cyl);
    for(let i=0;i<7;i++){
      const a=i*2.4;
      B(i%2?C.hedge:C.plant,x+.34*Math.cos(a),POD+1.11+.27*Math.sin(i),1+.34*Math.sin(a),.67,1.16,.72,0,a,.38,blob);
    }
  }
}

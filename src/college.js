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

// Clamp the overhanging edges at the lower levels. The stair courts have
// their own landings starting at Z=19.32. Stop the slabs just inside them.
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
    if (level <= 10 && Math.abs(x) <= 24 && (z === 13 || z === 8)) z = 19.34;
    const last = points.at(-1);
    if (!last || last.x !== x || last.y !== -z) points.push(new THREE.Vector2(x, -z));
  }
  const plan = new THREE.Shape(points);
  // The first-floor plan shows two internal courts on opposite sides of
  // the public hall. Stop the voids below the solid roof and keep the
  // crosswalks at z=7 and the whole ground-level floor continuous.
  if(level)for(const [x1,x2] of [[-24,-17],[18.5,24]]){
    plan.holes.push(new THREE.Path([[x1,-5],[x2,-5],[x2,5],[x1,5]].map(([x,z])=>new THREE.Vector2(x,-z))));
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

  // The teaching corridors wrap around two service cores. Paired doors
  // face the long public hall, with a recessed transom over each pair.
  const floor = SM({map: rep(tileTex, 20, 10), roughness: .74});
  flat(46, 23, floor, 0, -7, POD + .012);
  const B = campusPart;
  for (const x of [-13.5, 14.5]) {
    mesh(wbox(5.6, H, 5.1, 4), C.brick, x, POD + H/2, -8);
    for (let k = 0; k < NF; k++) {
      const y = campusLevel(k);
      for (const door of [-1.12, 1.12]) {
        B(C.steel, x + door, y + 1.15, -5.42, 1.76, 2.3, .14);
        B(C.louver, x + door, y + 1.1, -5.34, .025, 2.2, .03);
      }
      B(C.lamp, x, y + 2.49, -5.34, 4.05, .09, .2);
    }
  }
  for (const x of [-34,-26,-18,-9,0,9,18,26,34]) {
    for (const z of [-26,-17,-1,7]) B(C.inside, x, POD + H/2, z, .54, H, .54);
  }
  for(const z of [-37.94,-35]){
    B(C.cast,-45.74,campusLevel(2)/2,z,.55,campusLevel(2),.61);
  }

  // Continuous room fronts leave the lift approaches and centre aisle clear.
  const corridors = [[-29, -16, 9], [29, -16, 9], [-29, 7, 9], [29, 7, 9], [-9.5, -20, 10], [5.5, -20, 10]];
  for (let k = 1; k < NF; k++) {
    const y = campusLevel(k);
    for (const [x,z,w] of corridors) {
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
  for(const [a,b] of [[-24,-17],[18.5,24]]){
    for(let k=1;k<NF;k++){
      const y=campusLevel(k);
      for(const z of [-5,5]){
        B(C.steel,(a+b)/2,y+1.07,z,b-a,.07,.07);
        B(C.glass,(a+b)/2,y+.54,z,b-a,1.03,.042);
      }
      for(const x of [a,b]){
        B(C.steel,x,y+1.07,0,.07,.07,10);
        B(C.glass,x,y+.54,0,.042,1.03,10);
        for(const z of [-5,0,5])B(C.frame,x,y+.53,z,.071,1.07,.071);
      }
    }
  }
  for (const x of [-18,-7,7,18]) {
    B(C.wood, x, POD + .45, -1.8, 3, .11, .68);
    for (const dx of [-1.2,1.2]) B(C.steel, x+dx, POD+.2, -1.8, .14, .4, .55);
    B(C.pot, x, POD+.32, 1, 1.2, .64, 1.2, 0, 0, 0, cyl);
    B(C.plant, x, POD+1.26, 1, 1.5, 1.6, 1.5, 0, x, 0, blob);
  }
}

// Walk the estimated roof edge counterclockwise in X,Z. A run ends at the
// next corner. Its entry level leaves the two street arcades unobstructed.
// Intermediate points along straight runs mark changes in the facade finish.
const campusRuns = [
  // Entrance and central open stair
  [-40,-42,'studio'], [-31.35,-42,'clay'], [-31.35,-38,'terrace'],
  [-26.85,-38,'clay'], [-26.85,-42,'studio'], [-15.3,-42,'clay'],
  [-15.3,-40,'studio',3], [-6,-40,'return',3], [-6,-40.6,'terrace',3],
  [2,-40.6,'return',3], [2,-40,'studio',3], [8.7,-40,'clay'],
  [8.7,-42,'studio'], [22,-42,'clay'], [22,-38,'terrace'],
  [26.5,-38,'clay'], [26.5,-42,'sign'], [40,-42,'return'],
  // Brick wing above the covered parking
  [40,-40,'screen',2], [41,-28,'studio',2], [50.4,-25.7,'clay',2],
  [49.7,-17.6,'return',2], [53.7,-15.7,'garden',2], [53.7,-10.6,'clay',2],
  [51.2,-10.6,'clay',2], [51.2,-1.8,'return',2], [50.2,-1.8,'garden',2],
  [50.2,5.1,'return',2], [53.2,5.1,'clay',2], [52.4,13.9,'studio',2],
  [46.7,14.7,'garden',2], [46.7,22.8,'return',2], [51.2,23.6,'clay',2],
  [50.3,31.2,'studio',2], [42.1,32.6,'clay',2], [42.1,40,'studio',2],
  // Playing field, two stair courts and the projecting lift bay
  [40,40,'return'], [40,39.2,'studio'], [34.6,39.2,'return'],
  [34.6,42,'sign'], [19,42,'clay'], [19,29,'gallery'],
  [24,29,'gallery'], [24,8,'court'], [10,8,'clay',2],
  [10,36.15,'curtain',2], [3.5,36.15,'clay',2], [3.5,43,'studio',2],
  [-6,43,'clay',2], [-6,13,'court'], [-24,13,'gallery'],
  [-24,32,'gallery'], [-21,32,'clay'], [-21,42,'studio'],
  // Canal wing traced from Sky View at 4.15 s. The centre bay projects
  // furthest, with a deep, narrow court towards the entrance.
  [-30.6,40.6,'studio'], [-40,42,'studio'], [-41.6,32.6,'curtain'],
  [-50.4,31.1,'studio'], [-51.2,23.7,'clay'], [-46.2,23,'terrace'],
  [-46.7,14.4,'curtain'], [-53,12.9,'studio'], [-53.8,4.9,'clay'],
  [-46.6,4.4,'gallery'], [-47.3,-1.9,'return'], [-45.8,-1.9,'terrace'],
  [-45.8,-6.4,'clay'], [-40.3,-6.9,'gallery'], [-41.1,-16.6,'curtain'],
  [-47.2,-18.2,'studio'], [-48.9,-27.3,'clay'], [-40.3,-27.5,'studio']
];
const campusOutline = campusRuns.map(([x,z]) => [x,z]);

// Clamp the overhanging edges at the lower levels. The stair courts have
// their own landings starting at Z=19.32. Stop the slabs just inside them.
function campusPlate(level) {
  const points = [];
  for (let [x,z] of campusOutline) {
    if (level < 2) {
      x = Math.min(x, 40);
      if (x === 40 && z === 40) z = 39.2;
      if (x >= -6 && x <= 10 && z > 30) z = 30;
    }
    if (level < 3 && x >= -15.3 && x <= 8.7 && z <= -40 && z > -42) {
      z = level === 2 ? -38 : -27;
    }
    if (level <= 10 && Math.abs(x) <= 24 && (z === 13 || z === 8)) z = 19.34;
    const last = points.at(-1);
    if (!last || last.x !== x || last.y !== -z) points.push(new THREE.Vector2(x, -z));
  }
  const slab = new THREE.ExtrudeGeometry(new THREE.Shape(points), {depth: .29, bevelEnabled: false});
  return slab.rotateX(-Math.PI / 2);
}

{
  const plates = new Map();
  C.slab.name = 'Academic floors';
  for (let level = 0; level < NF; ++level) {
    const type = level < 3 ? level : level <= 10 ? 3 : 11;
    if (!plates.has(type)) plates.set(type, campusPlate(type));
    mesh(plates.get(type), C.slab, 0, campusLevel(level) - .29, 0);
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
    for (const z of [-26,-17,-1,7]) B(C.frame, x, POD + H/2, z, .54, H, .54);
  }
  for (const z of [-24,-14,-2,10,22,30]) {
    B(C.frame, 43.8, campusLevel(2)/2, z, .68, campusLevel(2), .68);
  }

  // Continuous room fronts leave the lift approaches and centre aisle clear.
  const corridors = [[-29, -16, 9], [29, -16, 9], [-29, 7, 9], [29, 7, 9], [0, -20, 15]];
  for (let k = 1; k < NF; k++) {
    const y = campusLevel(k);
    for (const [x,z,w] of corridors) {
      B(C.core, x, y + 1.65, z, w, 3.3, 5);
      B(C.darkGlass, x, y + 1.76, z + 2.52, w - .8, 1.47, .08);
      B(C.steel, x + w/2 - 1.1, y + 1.15, z + 2.58, 1.22, 2.3, .1);
    }
  }
  for (const x of [-18,-7,7,18]) {
    B(C.wood, x, POD + .45, -1.8, 3, .11, .68);
    for (const dx of [-1.2,1.2]) B(C.steel, x+dx, POD+.2, -1.8, .14, .4, .55);
    B(C.pot, x, POD+.32, 1, 1.2, .64, 1.2, 0, 0, 0, cyl);
    B(C.plant, x, POD+1.26, 1, 1.5, 1.6, 1.5, 0, x, 0, blob);
  }
}

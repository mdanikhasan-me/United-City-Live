// Local survey axes: +X towards the brick wing, +Z towards the field, Y up.
// The viewer supplies the scene, renderer and camera.
const POD = 0.6;
const FH = 3.6;
const NF = 13;
const H = NF * FH;
const campusLevel = floor => POD + floor * FH;
S.name = 'UIU';
S.position.set(-19.45, 0.16, -104.16);
S.rotation.y = THREE.MathUtils.degToRad(12.95);
S.scale.set(0.895, 1, 0.948);

// District placement is saved independently of how many rooms the campus has.
// Convert Three r128's normalized sample back to a restorable integer state.
// Other district generators save and restore this state around local detailing.
let seed = 854312540;
function rand() {
  const sample = THREE.MathUtils.seededRandom(seed);
  seed = 1 + Math.round(sample * 2147483646);
  return seed / 2147483647;
}
function rr(low, high) {
  return THREE.MathUtils.lerp(low, high, rand());
}

const unit = new THREE.BoxGeometry();
const cyl6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
const cone = new THREE.ConeGeometry(0.5, 1, 10);
const blob = new THREE.IcosahedronGeometry(0.5);
const SM = options => new THREE.MeshStandardMaterial(options);

function tex(width, height, paintTile, repeat = true) {
  const surface = document.createElement('canvas');
  Object.assign(surface, {width, height});
  paintTile(surface.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(surface);
  if (repeat) {
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
  } else {
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
  }
  map.anisotropy = Math.min(constrained ? 2 : 8, R.capabilities.getMaxAnisotropy());
  return map;
}

function rep(source, across, along) {
  const map = source.clone();
  map.repeat.set(across, along);
  map.needsUpdate = true;
  return map;
}

// Project each side in metres. This also works for the bike stands and
// rooftop plinths, regardless of the vertex ordering of BoxGeometry.
function wbox(width, height, depth, metres) {
  const shape = new THREE.BoxGeometry(width, height, depth);
  const {position, normal, uv} = shape.attributes;
  for (let i = 0; i < position.count; ++i) {
    const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const u = ny ? x : nz * x - nx * z;
    const v = ny ? -ny * z : y + height / 2;
    uv.setXY(i, u / metres, v / metres);
  }
  return shape;
}

function mesh(geometry, material, x, y, z) {
  const item = new THREE.Mesh(geometry, material);
  item.receiveShadow = true;
  item.castShadow = !material.transparent;
  item.position.set(x, y, z);
  S.add(item);
  return item;
}

function flat(width, depth, material, x, z, altitude, angle = 0) {
  const plane = new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2);
  const surface = mesh(plane, material, x, altitude, z);
  surface.castShadow = false;
  surface.rotation.y = angle;
  return surface;
}

// Write matrices once, while the architectural dimensions are in scope.
// The district optimizer subsequently transforms them into world-space cells.
const campusBatches = new Map();
const campusTransform = new THREE.Object3D();
function campusPart(material, x, y, z, w, h, d, pitch = 0, yaw = 0, roll = 0, shape = unit) {
  if (!campusBatches.has(shape)) campusBatches.set(shape, new Map());
  const finishes = campusBatches.get(shape);
  if (!finishes.has(material)) finishes.set(material, []);
  const rows = finishes.get(material);
  campusTransform.position.set(x, y, z);
  campusTransform.rotation.set(pitch, yaw, roll);
  campusTransform.scale.set(w, h, d);
  campusTransform.updateMatrix();
  campusTransform.matrix.toArray(rows, rows.length);
}

function finishCampus() {
  for (const [shape, finishes] of campusBatches) {
    for (const [material, rows] of finishes) {
      const batch = new THREE.InstancedMesh(shape, material, rows.length / 16);
      batch.instanceMatrix.array.set(rows);
      batch.castShadow = !material.transparent;
      batch.receiveShadow = true;
      S.add(batch);
    }
  }
  campusBatches.clear();
}

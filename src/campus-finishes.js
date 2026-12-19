// A cell is one classroom window unit. The same address controls the blinds
// and lamps in both maps, so nothing shifts when the sun goes down.
const campusAtlas = {columns: 12, rows: 16};
function campusVariation(column, row, layer = 0) {
  const n = Math.sin(column * 29.41 + row * 73.13 + layer * 8.27) * 17387.6;
  return n - Math.floor(n);
}

function classroomMap(afterHours) {
  return tex(1024, 1024, (ctx, w, h) => {
    const {columns, rows} = campusAtlas;
    ctx.scale(w / (columns * 84), h / (rows * 64));
    for (let row = 0; row < rows; row++) {
      for (let bay = 0; bay < columns; bay++) {
        ctx.save();
        ctx.translate(bay * 84, row * 64);
        const tone = campusVariation(bay, row);
        const on = afterHours && tone > .61;
        const light = ctx.createLinearGradient(0, 0, 12, 64);
        if (afterHours) {
          light.addColorStop(0, on ? '#ffe7b7' : '#0c1723');
          light.addColorStop(.68, on ? '#a77547' : '#060e16');
        } else {
          light.addColorStop(0, '#293a45');
          light.addColorStop(.28, tone > .52 ? '#607781' : '#536671');
          light.addColorStop(1, '#384854');
        }
        ctx.fillStyle = light;
        ctx.fillRect(-1, 0, 86, 64);
        ctx.fillStyle = on ? '#fffae2' : '#b1d6ed1c';
        ctx.fillRect(8, 9, 24, 1.8);
        ctx.fillRect(52, 9, 24, 1.8);
        for (let pane = 0; pane < 3; pane++) {
          const drop = campusVariation(bay, row, pane + 1);
          const x = 28 * pane;
          if (drop > .42) {
            ctx.fillStyle = afterHours ? '#0f182888' : '#98b2b535';
            ctx.fillRect(x, 2, 28, drop * 39);
            ctx.fillStyle = '#19232e66';
            ctx.fillRect(x, drop * 39, 28, 1.3);
          }
          ctx.fillStyle = afterHours ? '#03070a' : '#202b32';
          ctx.fillRect(x, 0, 1.5, 64);
        }
        ctx.fillRect(0, 42, 84, 1.6);
        ctx.fillRect(0, 0, 84, 3);
        ctx.restore();
      }
    }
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
  const clay = campusMasonry(17, 42, ['#ac5844','#b95e47','#a85141','#9c4c3e','#b4533c'], '#c18f7b', true);
  return {
    win, galWin: gallery,
    brick: SM({map: clay, roughness: .96}),
    frame: stone(0xbebcb2), slab: stone(0xcac6bd), band: stone(0xe1dcd1),
    panel: stone(0xd5d4c9), core: stone(0xaaa398), pave: stone(0xc1beb5),
    louver: stone(0x879098, .52, .42), steel: stone(0x444f58, .42, .48),
    solar: stone(0x1c2a42, .25, .61), darkGlass: stone(0x1b2831, .22, .34),
    glass: SM({color: 0x8fb7bb, roughness: .15, opacity: .37, transparent: true, depthWrite: false}),
    lamp: stone(0xf3f1df), wood: stone(0x805235), pot: stone(0x99573d),
    lawn: stone(0x79a449), grass: stone(0x6d923f), hedge: foliage(0x406b2f),
    plant: foliage(0x517c32), plant2: foliage(0x79a247)
  };
})();
const signM = SM({color: 0xc70e15, roughness: .37, emissive: 0xff0812, emissiveIntensity: .35});

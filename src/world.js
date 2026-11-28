import * as THREE from 'three';

// Builds the New Kingdom Thebes (1279 BCE) stylized low-poly open world:
// - Great Temple Plaza (Center): Pylons, Lotus Columns, Golden Bastet Statue, Pay-n-Purr Shrine
// - The Grand Bazaar (East): Striped market stalls, mudbrick houses with jumpable rooftops, amphorae
// - Nile Riverfront & Docks (West): Shimmering Nile River, sailing feluccas, wooden docks
// - Pyramid Necropolis & Obelisk Avenue (North): Stepped pyramids, twin carved obelisks, stunt ramps
// - Sunken Anubis Kennel Quarter (South): Fortified dog stronghold with ruined walls & bone banners

function flatMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: opts.roughness ?? 0.75,
    metalness: opts.metalness ?? 0.05,
    map: opts.map ?? null,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

export function buildEgyptWorld(scene, textures) {
  const colliders = []; // { minX, maxX, minZ, maxZ, topY, blockSide: true }
  const ramps = []; // { minX, maxX, minZ, maxZ, dir: '+z'|'-z'|'+x'|'-x', baseY, topY, name }
  const pots = []; // smashable clay amphorae
  const scarabs = []; // 20 Golden Scarab collectibles
  const boats = []; // animated Nile feluccas
  const palmLeaves = []; // gentle breeze sway
  const worldBounds = 152;

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const sandMat = flatMat(0xffffff, { map: textures.desertSand, roughness: 0.92 });
  const templeMat = flatMat(0xffffff, { map: textures.templeWall, roughness: 0.8 });
  const mudMat = flatMat(0xffffff, { map: textures.mudbrick, roughness: 0.85 });
  const obeliskMat = flatMat(0xffffff, { map: textures.obeliskTex, roughness: 0.65 });
  const roadMat = flatMat(0xffffff, { map: textures.roadTex, roughness: 0.85 });
  const goldMat = flatMat(0xf4c44e, { metalness: 0.72, roughness: 0.25 });
  const stoneMat = flatMat(0xdcb97a, { roughness: 0.85 });
  const darkStoneMat = flatMat(0x9a774b, { roughness: 0.9 });
  const turquoiseMat = flatMat(0x23b5ae, { roughness: 0.4, metalness: 0.15 });
  const lapisMat = flatMat(0x183f7a, { roughness: 0.5 });
  const woodMat = flatMat(0x805025, { roughness: 0.85 });
  const awningRedMat = flatMat(0xffffff, { map: textures.awningRed, roughness: 0.8 });
  const awningBlueMat = flatMat(0xffffff, { map: textures.awningBlue, roughness: 0.8 });

  // ==================== GROUND & NILE RIVER ====================
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), sandMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // Nile River along West side (x from -165 to -74)
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(92, 360),
    new THREE.MeshStandardMaterial({
      map: textures.nileWater,
      roughness: 0.25,
      metalness: 0.18,
      flatShading: false,
    })
  );
  river.rotation.x = -Math.PI / 2;
  river.position.set(-120, 0.08, 0);
  river.receiveShadow = true;
  worldGroup.add(river);

  // Lush Nile Riverbank Green Strip
  const bankGrass = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 340),
    flatMat(0x5d8f3c, { roughness: 0.9 })
  );
  bankGrass.rotation.x = -Math.PI / 2;
  bankGrass.position.set(-68, 0.05, 0);
  bankGrass.receiveShadow = true;
  worldGroup.add(bankGrass);

  // ==================== PAVED AVENUES (CHARIOT ROAD NETWORK) ====================
  function addRoad(x, z, w, l, rotY = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), roadMat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rotY;
    m.position.set(x, 0.06, z);
    m.receiveShadow = true;
    worldGroup.add(m);
  }
  // North-South Grand Obelisk Avenue (x = 0)
  addRoad(0, 0, 14, 240, 0);
  // East-West Temple-to-Bazaar Avenue (z = 0)
  addRoad(18, 0, 14, 180, Math.PI / 2);
  // Riverfront Promenade (x = -52)
  addRoad(-52, 0, 12, 220, 0);
  // East Bazaar Boulevard (x = 68)
  addRoad(68, 0, 12, 200, 0);
  // North Necropolis Loop (z = -78)
  addRoad(8, -78, 12, 136, Math.PI / 2);
  // South Kennel Road (z = 74)
  addRoad(8, 74, 12, 136, Math.PI / 2);

  // Helper: add solid box with AABB collider (supports walking on top!)
  function addBox(x, y, z, w, h, d, mat, addCol = true, rotY = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
    if (addCol && rotY === 0) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        topY: y + h,
      });
    }
    return mesh;
  }

  // ==================== 1. GREAT TEMPLE PLAZA (CENTER) ====================
  // Raised Temple Dais at (0, 0, -24)
  addBox(0, 0, -24, 34, 1.2, 20, stoneMat, true);
  // Front stepped approach stairs (accessible ramp!)
  ramps.push({
    minX: -6, maxX: 6, minZ: -14, maxZ: -9,
    dir: '-z', baseY: 0, topY: 1.2, name: 'Temple Steps', isStunt: false,
  });
  const stairVisual = new THREE.Mesh(new THREE.BoxGeometry(12, 0.7, 5), stoneMat);
  stairVisual.position.set(0, 0.35, -11.5);
  stairVisual.receiveShadow = true;
  worldGroup.add(stairVisual);

  // Twin Monumental Temple Pylons
  addBox(-14, 1.2, -28, 10, 14, 6, templeMat, true);
  addBox(14, 1.2, -28, 10, 14, 6, templeMat, true);
  // Golden Lintel connecting pylons
  addBox(0, 11.2, -28, 22, 3.2, 4.5, templeMat, true);
  // Decorative gold sun-disc over temple gate
  const gateDisc = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), goldMat);
  gateDisc.position.set(0, 13.0, -25.4);
  worldGroup.add(gateDisc);

  // Giant Sacred Golden Bastet Cat Statue in Plaza Center!
  const statueGroup = new THREE.Group();
  statueGroup.position.set(0, 1.2, -20);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 4.4), lapisMat);
  plinth.position.y = 1.1;
  plinth.castShadow = true;
  statueGroup.add(plinth);
  const catTorso = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 4.2, 6), goldMat);
  catTorso.position.y = 4.2;
  catTorso.castShadow = true;
  statueGroup.add(catTorso);
  const catHead = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.6, 1.7), goldMat);
  catHead.position.set(0, 6.8, 0.25);
  statueGroup.add(catHead);
  const sEarL = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.25, 4), goldMat);
  sEarL.position.set(-0.55, 8.1, 0.25);
  const sEarR = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.25, 4), goldMat);
  sEarR.position.set(0.55, 8.1, 0.25);
  statueGroup.add(sEarL, sEarR);
  worldGroup.add(statueGroup);
  colliders.push({ minX: -2.2, maxX: 2.2, minZ: -22.2, maxZ: -17.8, topY: 3.4 });

  // Lotus Temple Columns lining plaza
  function addColumn(x, z, h = 9) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, h, 7), stoneMat);
    shaft.position.set(x, h / 2, z);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    worldGroup.add(shaft);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.8, 1.4, 7), turquoiseMat);
    cap.position.set(x, h + 0.7, z);
    worldGroup.add(cap);
    colliders.push({ minX: x - 1.0, maxX: x + 1.0, minZ: z - 1.0, maxZ: z + 1.0, topY: h + 1.4 });
  }
  for (const cx of [-20, 20]) {
    for (const cz of [-10, 12, 24]) addColumn(cx, cz, 8.5);
  }

  // PAY-N-PURR GOLDEN SHRINE (Clears Wanted Heat + Heals!) at (-24, 0, 18)
  const shrinePos = new THREE.Vector3(-24, 0, 18);
  const shrineGroup = new THREE.Group();
  shrineGroup.position.copy(shrinePos);
  const shrineBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.8, 8), turquoiseMat);
  shrineBase.position.y = 0.4;
  shrineGroup.add(shrineBase);
  const shrineArch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.42, 6, 12, Math.PI), goldMat);
  shrineArch.position.y = 2.6;
  shrineGroup.add(shrineArch);
  const shrineAnkh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.85, 0),
    flatMat(0x33fff2, { emissive: 0x1ee8dc, emissiveIntensity: 0.9 })
  );
  shrineAnkh.position.y = 3.2;
  shrineGroup.add(shrineAnkh);
  worldGroup.add(shrineGroup);

  // ==================== 2. THE GRAND BAZAAR (EAST) ====================
  // Mudbrick houses with stepped ledges so Basti can parkour across rooftops!
  const bazaarBuildings = [
    [34, -22, 14, 5.2, 12],
    [50, -22, 12, 6.8, 12],
    [34, 22, 14, 5.0, 12],
    [50, 22, 12, 7.2, 14],
    [88, -26, 14, 6.2, 16],
    [88, 18, 14, 5.6, 16],
    [88, 48, 16, 7.0, 14],
    [40, 48, 14, 5.8, 12],
  ];
  for (const [bx, bz, bw, bh, bd] of bazaarBuildings) {
    addBox(bx, 0, bz, bw, bh, bd, mudMat, true);
    // Rooftop low parapet rim
    const trim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.45, bd + 0.4), turquoiseMat);
    trim.position.set(bx, bh + 0.2, bz);
    worldGroup.add(trim);
  }

  // Market Stalls (jumpable awnings for parkour!)
  function addMarketStall(x, z, useBlue = false) {
    const table = addBox(x, 0, z, 5.4, 1.3, 3.2, woodMat, true);
    const postGeo = new THREE.CylinderGeometry(0.1, 0.1, 3.4, 5);
    for (const [px, pz] of [[-2.4, -1.3], [2.4, -1.3], [-2.4, 1.3], [2.4, 1.3]]) {
      const p = new THREE.Mesh(postGeo, woodMat);
      p.position.set(x + px, 1.7, z + pz);
      worldGroup.add(p);
    }
    addBox(x, 3.25, z, 6.0, 0.35, 3.8, useBlue ? awningBlueMat : awningRedMat, true);
    // Decorative produce / spice bowls
    for (let i = -1; i <= 1; i++) {
      const bowl = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 0.45, 6),
        flatMat(i === 0 ? 0xe68a2e : i < 0 ? 0xc93b2b : 0x52a845)
      );
      bowl.position.set(x + i * 1.4, 1.55, z);
      worldGroup.add(bowl);
    }
    return table;
  }

  const stallCoords = [
    [28, -9, false], [42, -9, true], [56, -9, false],
    [28, 10, true], [42, 10, false], [56, 10, true],
    [54, 34, false], [78, 0, true],
  ];
  for (const [sx, sz, blue] of stallCoords) addMarketStall(sx, sz, blue);

  // ==================== 3. NILE RIVERFRONT & DOCKS (WEST) ====================
  const dockCoords = [
    [-70, -28, 16, 0.7, 7],
    [-70, 6, 18, 0.7, 8],
    [-70, 42, 16, 0.7, 7],
  ];
  for (const [dx, dz, dw, dh, dd] of dockCoords) {
    addBox(dx, 0, dz, dw, dh, dd, woodMat, true);
  }
  // Wooden waterfront warehouses
  addBox(-34, 0, -34, 12, 5.2, 12, mudMat, true);
  addBox(-34, 0, 38, 12, 5.4, 12, mudMat, true);

  // Animated Sailing Felucca Boats on the Nile
  for (let i = 0; i < 5; i++) {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 9.0), woodMat);
    hull.position.y = 0.55;
    boat.add(hull);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 7.5, 5), woodMat);
    mast.position.set(0, 4.2, 0.4);
    boat.add(mast);
    const sail = new THREE.Mesh(
      new THREE.ConeGeometry(3.0, 6.2, 3),
      flatMat(0xf7ead0)
    );
    sail.position.set(0, 4.4, 0.8);
    sail.rotation.y = Math.PI / 2;
    boat.add(sail);
    boat.position.set(-92 - (i % 2) * 20, 0.1, -110 + i * 55);
    worldGroup.add(boat);
    boats.push({ mesh: boat, speed: 4.5 + (i % 3) * 1.6, dir: i % 2 === 0 ? 1 : -1 });
  }

  // ==================== 4. PYRAMID NECROPOLIS & OBELISK AVENUE (NORTH) ====================
  // Two iconic stepped low-poly Pyramids (climbable tiers!)
  function addSteppedPyramid(cx, cz, baseSize, tiers) {
    let y = 0;
    const stepH = 3.2;
    for (let t = 0; t < tiers; t++) {
      const sz = baseSize * (1 - t / (tiers + 0.6));
      addBox(cx, y, cz, sz, stepH, sz, t === tiers - 1 ? goldMat : stoneMat, true);
      y += stepH;
    }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(baseSize * 0.17, 4.2, 4), goldMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(cx, y + 2.1, cz);
    cap.castShadow = true;
    worldGroup.add(cap);
  }
  addSteppedPyramid(-22, -118, 34, 6);
  addSteppedPyramid(38, -114, 28, 5);

  // Twin Towering Carved Obelisks along Obelisk Avenue
  function addObelisk(x, z, h = 22) {
    const base = addBox(x, 0, z, 4.8, 2.4, 4.8, darkStoneMat, true);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.75, h, 4), obeliskMat);
    shaft.rotation.y = Math.PI / 4;
    shaft.position.set(x, 2.4 + h / 2, z);
    shaft.castShadow = true;
    worldGroup.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.0, 4), goldMat);
    tip.rotation.y = Math.PI / 4;
    tip.position.set(x, 2.4 + h + 1.5, z);
    worldGroup.add(tip);
    return base;
  }
  addObelisk(-12, -56, 22);
  addObelisk(12, -56, 22);
  addObelisk(-12, -92, 18);
  addObelisk(12, -92, 18);

  // ==================== 5. SUNKEN ANUBIS KENNEL QUARTER (SOUTH) ====================
  // Walled dog-pack courtyard centered around (0, 0, 102)
  addBox(-24, 0, 102, 4, 6.2, 44, darkStoneMat, true);
  addBox(24, 0, 102, 4, 6.2, 44, darkStoneMat, true);
  addBox(0, 0, 124, 52, 6.5, 4, darkStoneMat, true);
  addBox(-15, 0, 82, 18, 5.5, 4, darkStoneMat, true);
  addBox(15, 0, 82, 18, 5.5, 4, darkStoneMat, true);
  // Dark red kennel banners
  for (const bx of [-10, 10]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 9, 5), woodMat);
    pole.position.set(bx, 4.5, 82);
    worldGroup.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.4, 0.16), flatMat(0xb82820));
    flag.position.set(bx, 7.2, 82);
    worldGroup.add(flag);
  }
  // Central Kennel Dais
  addBox(0, 0, 108, 12, 1.4, 10, darkStoneMat, true);

  // ==================== DESERT SANDSTONE STUNT RAMPS (GTA STUNT JUMPS!) ====================
  function addStuntRamp(x, z, w, l, h, dir, name) {
    // Visual sloped wedge
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(l, 0);
    shape.lineTo(l, h);
    shape.closePath();
    const geom = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geom.translate(-l / 2, 0, -w / 2);

    const mesh = new THREE.Mesh(geom, flatMat(0xe5b23a, { roughness: 0.6 }));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (dir === '+z') mesh.rotation.y = -Math.PI / 2;
    else if (dir === '-z') mesh.rotation.y = Math.PI / 2;
    else if (dir === '-x') mesh.rotation.y = Math.PI;
    mesh.position.set(x, 0.04, z);
    worldGroup.add(mesh);

    // Painted turquoise chevron stripe on ramp
    const marker = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.25, 0.7), turquoiseMat);
    marker.position.set(x, h + 0.1, z);
    worldGroup.add(marker);

    const halfX = (dir === '+x' || dir === '-x') ? l / 2 : w / 2;
    const halfZ = (dir === '+z' || dir === '-z') ? l / 2 : w / 2;
    ramps.push({
      minX: x - halfX,
      maxX: x + halfX,
      minZ: z - halfZ,
      maxZ: z + halfZ,
      dir,
      baseY: 0,
      topY: h,
      name,
      isStunt: true,
    });
  }

  addStuntRamp(0, -42, 7.5, 11, 3.4, '-z', 'OBELISK LEAP');
  addStuntRamp(36, 0, 7.5, 11, 3.2, '+x', 'BAZAAR VAULT');
  addStuntRamp(-52, 24, 7.5, 11, 3.3, '-z', 'NILE FLYER');
  addStuntRamp(0, 56, 7.5, 11, 3.5, '+z', 'KENNEL BREAKER');

  // ==================== PALM TREES ====================
  const trunkMat = flatMat(0x8a5b32);
  const leafMat = flatMat(0x4d8c37);
  function addPalmTree(x, z, scale = 1) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 7.2 * scale, 6), trunkMat);
    trunk.position.y = 3.6 * scale;
    trunk.rotation.z = (Math.random() - 0.5) * 0.14;
    trunk.castShadow = true;
    tree.add(trunk);

    const crown = new THREE.Group();
    crown.position.set(0, 7.2 * scale, 0);
    for (let i = 0; i < 6; i++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.72 * scale, 4.2 * scale, 4), leafMat);
      frond.rotation.z = Math.PI / 2.6;
      frond.rotation.y = (i / 6) * Math.PI * 2;
      frond.position.set(Math.cos((i / 6) * Math.PI * 2) * 1.4, -0.2, Math.sin((i / 6) * Math.PI * 2) * 1.4);
      crown.add(frond);
    }
    tree.add(crown);
    worldGroup.add(tree);
    palmLeaves.push(crown);
  }

  const palmSpots = [
    [-62, -55], [-62, -20], [-62, 18], [-62, 54], [-62, 84],
    [-42, -52], [-42, 12], [-42, 62],
    [18, -42], [-18, -42], [22, 34], [-22, 34],
    [60, -45], [76, -45], [78, 36], [62, 64],
    [-36, -86], [26, -86], [64, -74], [-34, 88], [34, 88],
  ];
  for (const [px, pz] of palmSpots) {
    addPalmTree(px, pz, 0.85 + Math.random() * 0.45);
  }

  // ==================== SMASHABLE CLAY AMPHORAE (36 JARS) ====================
  const potMat = flatMat(0xc46b3b);
  const potBandMat = flatMat(0x224a87);
  const potSpots = [
    [16, -6], [17.5, -5.2], [24, -12], [32, -13], [46, -13], [58, -12],
    [24, 13], [36, 14], [48, 13], [60, 14], [74, -4], [75.5, -2.5],
    [-16, -8], [-17, 14], [-32, 6], [-44, -10], [-44, 18], [-60, 4],
    [-60, -26], [-60, 40], [10, -46], [-10, -46], [16, -70], [-16, -70],
    [-16, 78], [16, 78], [-18, 94], [18, 94], [-18, 112], [18, 112],
    [40, 34], [52, 38], [80, 28], [80, -16], [28, -32], [-28, -24],
  ];
  for (const [px, pz] of potSpots) {
    const g = new THREE.Group();
    g.position.set(px, 0, pz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 1.15, 7), potMat);
    body.position.y = 0.58;
    body.castShadow = true;
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.35, 7), potBandMat);
    neck.position.y = 1.28;
    g.add(neck);
    worldGroup.add(g);
    pots.push({ mesh: g, pos: new THREE.Vector3(px, 0.6, pz), broken: false, respawnTimer: 0 });
  }

  // ==================== 20 GOLDEN SCARAB COLLECTIBLES ====================
  const scarabMat = flatMat(0x30f2e6, { emissive: 0x16b8b0, emissiveIntensity: 0.65, metalness: 0.55, roughness: 0.25 });
  const scarabSpots = [
    [0, 3.8, -20],        // Above Bastet statue plinth
    [34, 6.2, -22],       // Bazaar Rooftop 1
    [50, 7.8, -22],       // Bazaar Rooftop 2
    [34, 6.0, 22],        // Bazaar Rooftop 3
    [50, 8.2, 22],        // Bazaar Rooftop 4
    [28, 4.4, -9],        // Market Awning
    [56, 4.4, 10],        // Market Awning 2
    [-74, 1.7, -28],      // North Nile Dock
    [-76, 1.7, 6],        // Center Nile Dock
    [-74, 1.7, 42],       // South Nile Dock
    [-22, 10.6, -118],    // West Pyramid Mid-Tier
    [-22, 20.5, -118],    // West Pyramid Summit!
    [38, 17.2, -114],     // East Pyramid Summit!
    [-12, 3.4, -56],      // West Obelisk Base
    [12, 3.4, -56],       // East Obelisk Base
    [0, 2.5, 108],        // Kennel Quarter Dais
    [88, 7.2, -26],       // East House Roof
    [88, 8.0, 48],        // South-East Roof
    [-34, 6.2, -34],      // Waterfront Warehouse Roof
    [-34, 6.4, 38],       // South Warehouse Roof
  ];
  for (let i = 0; i < scarabSpots.length; i++) {
    const [sx, sy, sz] = scarabSpots[i];
    const g = new THREE.Group();
    g.position.set(sx, sy, sz);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), scarabMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 5, 10), goldMat);
    g.add(gem, ring);
    worldGroup.add(g);
    scarabs.push({
      id: i,
      mesh: g,
      baseY: sy,
      pos: new THREE.Vector3(sx, sy, sz),
      collected: false,
    });
  }

  // ==================== ROAD WAYPOINTS FOR ROAMING SERVANT NILE-TUKS ====================
  const roadLoops = [
    // Outer Grand Loop
    [
      new THREE.Vector3(0, 0, -76),
      new THREE.Vector3(68, 0, -76),
      new THREE.Vector3(68, 0, 74),
      new THREE.Vector3(-52, 0, 74),
      new THREE.Vector3(-52, 0, -76),
    ],
    // Inner Cross Loop
    [
      new THREE.Vector3(-52, 0, 0),
      new THREE.Vector3(68, 0, 0),
      new THREE.Vector3(68, 0, -76),
      new THREE.Vector3(0, 0, -76),
      new THREE.Vector3(0, 0, 74),
      new THREE.Vector3(-52, 0, 74),
    ],
  ];

  // ==================== COLLISION & HEIGHT QUERIES ====================
  function getGroundHeight(x, z, currentY = 0) {
    let h = 0;
    // Slight shallow wading dip if stepping into Nile river
    if (x < -74) h = -0.35;

    // Check sloped ramps
    for (const r of ramps) {
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        let t = 0;
        if (r.dir === '+z') t = (z - r.minZ) / (r.maxZ - r.minZ);
        else if (r.dir === '-z') t = (r.maxZ - z) / (r.maxZ - r.minZ);
        else if (r.dir === '+x') t = (x - r.minX) / (r.maxX - r.minX);
        else if (r.dir === '-x') t = (r.maxX - x) / (r.maxX - r.minX);
        const ry = r.baseY + THREE.MathUtils.clamp(t, 0, 1) * (r.topY - r.baseY);
        if (ry > h && currentY + 1.4 >= ry) h = ry;
      }
    }

    // Check walkable building/plinth/pyramid/awning tops
    for (const c of colliders) {
      if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ) {
        if (currentY + 1.1 >= c.topY && c.topY > h) {
          h = c.topY;
        }
      }
    }
    return h;
  }

  function resolveHorizontalCollision(pos, radius = 0.65) {
    // Keep within Egypt map bounds & prevent swimming far out into Nile
    pos.x = THREE.MathUtils.clamp(pos.x, -77, worldBounds);
    pos.z = THREE.MathUtils.clamp(pos.z, -worldBounds, worldBounds);

    for (const c of colliders) {
      // If entity is above the collider top, allow walking across roof/tier!
      if (pos.y >= c.topY - 0.55) continue;

      const closestX = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          // Inside box: push out nearest edge
          const penL = Math.abs(pos.x - c.minX);
          const penR = Math.abs(c.maxX - pos.x);
          const penT = Math.abs(pos.z - c.minZ);
          const penB = Math.abs(c.maxZ - pos.z);
          const m = Math.min(penL, penR, penT, penB);
          if (m === penL) pos.x = c.minX - radius;
          else if (m === penR) pos.x = c.maxX + radius;
          else if (m === penT) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }
  }

  function getDistrictName(x, z) {
    if (x < -46) return 'NILE RIVERFRONT & DOCKS';
    if (z < -48) return 'PYRAMID NECROPOLIS & OBELISKS';
    if (z > 62) return 'SUNKEN ANUBIS KENNEL QUARTER';
    if (x > 24) return 'THE GRAND BAZAAR';
    return 'GREAT TEMPLE PLAZA';
  }

  function updateWorld(dt, time) {
    textures.nileWater.offset.y = (time * 0.08) % 1;
    shrineAnkh.rotation.y = time * 1.8;
    shrineAnkh.position.y = 3.2 + Math.sin(time * 3) * 0.25;

    for (const b of boats) {
      b.mesh.position.z += b.speed * b.dir * dt;
      b.mesh.position.y = 0.1 + Math.sin(time * 2 + b.mesh.position.z * 0.1) * 0.08;
      if (b.mesh.position.z > 145) b.mesh.position.z = -145;
      if (b.mesh.position.z < -145) b.mesh.position.z = 145;
    }

    for (let i = 0; i < palmLeaves.length; i++) {
      palmLeaves[i].rotation.z = Math.sin(time * 1.4 + i) * 0.05;
    }

    for (const s of scarabs) {
      if (!s.collected) {
        s.mesh.rotation.y = time * 2.2 + s.id;
        s.mesh.position.y = s.baseY + Math.sin(time * 3.2 + s.id) * 0.28;
      }
    }

    for (const p of pots) {
      if (p.broken) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.broken = false;
          p.mesh.visible = true;
        }
      }
    }
  }

  return {
    colliders,
    ramps,
    pots,
    scarabs,
    shrinePos,
    roadLoops,
    getGroundHeight,
    resolveHorizontalCollision,
    getDistrictName,
    updateWorld,
  };
}

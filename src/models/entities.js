import * as THREE from 'three';

// Stylized Low-Poly Hieroglyphic Character, Animal & Vehicle Builders
// Built with crisp flat-shaded faceted primitives so they look great immediately
// AND match a clean low-poly Blender pipeline (easy to swap with .glb models later).

function flatMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: opts.roughness ?? 0.68,
    metalness: opts.metalness ?? 0.08,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

// ==================== PLAYER: BASTI THE SACRED EGYPTIAN CAT ====================
export function createCatModel() {
  const root = new THREE.Group();
  const fur = flatMat(0x282730, { roughness: 0.58 }); // Sleek obsidian-slate Bastet Mau
  const belly = flatMat(0x3f3c4b, { roughness: 0.65 });
  const gold = flatMat(0xf4c44e, { metalness: 0.72, roughness: 0.25 });
  const turquoise = flatMat(0x25c4bd, { roughness: 0.35, metalness: 0.2 });
  const eyeGold = flatMat(0xffef66, { emissive: 0xffd02b, emissiveIntensity: 0.7 });
  const nosePink = flatMat(0xd98a7c);

  // Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 1.24), fur);
  body.position.set(0, 0.76, 0);
  body.castShadow = true;
  root.add(body);

  // Chest tuft
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.4), belly);
  chest.position.set(0, 0.72, 0.46);
  root.add(chest);

  // Royal Golden Usekh Collar + Turquoise Scarab Pendant
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 6, 10), gold);
  collar.rotation.x = Math.PI / 2 + 0.35;
  collar.position.set(0, 0.94, 0.54);
  root.add(collar);

  const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), turquoise);
  pendant.position.set(0, 0.84, 0.77);
  root.add(pendant);

  // Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.18, 0.68);
  root.add(headGroup);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.48, 0.54), fur);
  head.castShadow = true;
  headGroup.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.22), belly);
  snout.position.set(0, -0.08, 0.3);
  headGroup.add(snout);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.08), nosePink);
  nose.position.set(0, -0.02, 0.41);
  headGroup.add(nose);

  // Glowing Egyptian eyes with golden eyeliner look
  const eyeGeo = new THREE.BoxGeometry(0.12, 0.09, 0.06);
  const eyeL = new THREE.Mesh(eyeGeo, eyeGold);
  eyeL.position.set(-0.14, 0.06, 0.27);
  const eyeR = new THREE.Mesh(eyeGeo, eyeGold);
  eyeR.position.set(0.14, 0.06, 0.27);
  headGroup.add(eyeL, eyeR);

  // Tall sacred Bastet ears + tiny gold hoop earring on left ear
  const earGeo = new THREE.ConeGeometry(0.13, 0.36, 4);
  const earL = new THREE.Mesh(earGeo, fur);
  earL.position.set(-0.17, 0.38, 0.02);
  earL.rotation.z = 0.14;
  const earR = new THREE.Mesh(earGeo, fur);
  earR.position.set(0.17, 0.38, 0.02);
  earR.rotation.z = -0.14;
  headGroup.add(earL, earR);

  const earring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 5, 8), gold);
  earring.position.set(-0.26, 0.28, 0.03);
  headGroup.add(earring);

  // Small golden Pharaoh forehead uraeus band
  const crownBand = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 0.56), gold);
  crownBand.position.set(0, 0.18, 0);
  headGroup.add(crownBand);

  // Articulated Legs
  const legs = [];
  const legGeo = new THREE.BoxGeometry(0.17, 0.56, 0.19);
  const pawMat = flatMat(0xf4c44e, { metalness: 0.45, roughness: 0.4 });
  const legOffsets = [
    [-0.2, 0.32, 0.44],
    [0.2, 0.32, 0.44],
    [-0.2, 0.32, -0.44],
    [0.2, 0.32, -0.44],
  ];
  for (const [lx, ly, lz] of legOffsets) {
    const pivot = new THREE.Group();
    pivot.position.set(lx, ly + 0.2, lz);
    const legMesh = new THREE.Mesh(legGeo, fur);
    legMesh.position.y = -0.24;
    legMesh.castShadow = true;
    pivot.add(legMesh);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.09, 0.21), pawMat);
    cuff.position.y = -0.46;
    pivot.add(cuff);
    root.add(pivot);
    legs.push(pivot);
  }

  // Articulated Swishing Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.94, -0.58);
  const tailSeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.62), fur);
  tailSeg1.position.set(0, 0.18, -0.24);
  tailSeg1.rotation.x = 0.65;
  tailPivot.add(tailSeg1);
  const tailTip = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.42), gold);
  tailTip.position.set(0, 0.48, -0.42);
  tailTip.rotation.x = 1.2;
  tailPivot.add(tailTip);
  root.add(tailPivot);

  // Claw Slash Arc Visual (flashes during attack)
  const slashGeo = new THREE.RingGeometry(0.9, 1.8, 12, 1, -0.8, 1.6);
  const slashMat = new THREE.MeshBasicMaterial({
    color: 0xffe47a,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
  });
  const slashMesh = new THREE.Mesh(slashGeo, slashMat);
  slashMesh.rotation.x = Math.PI / 2;
  slashMesh.position.set(0, 0.85, 0.85);
  root.add(slashMesh);

  return {
    root,
    headGroup,
    legs,
    tailPivot,
    slashMesh,
    animate(time, speed, isAirborne, attackTimer) {
      const stride = Math.min(1, speed / 9);
      const freq = 11;
      legs[0].rotation.x = Math.sin(time * freq) * 0.75 * stride;
      legs[3].rotation.x = Math.sin(time * freq) * 0.75 * stride;
      legs[1].rotation.x = -Math.sin(time * freq) * 0.75 * stride;
      legs[2].rotation.x = -Math.sin(time * freq) * 0.75 * stride;

      if (isAirborne) {
        legs[0].rotation.x = -0.6;
        legs[1].rotation.x = -0.6;
        legs[2].rotation.x = 0.6;
        legs[3].rotation.x = 0.6;
      }

      tailPivot.rotation.y = Math.sin(time * (3.5 + stride * 4)) * 0.45;
      headGroup.rotation.y = Math.sin(time * 1.5) * 0.08 * (1 - stride);

      if (attackTimer > 0) {
        const t = attackTimer / 0.24;
        legs[0].rotation.x = -1.35 * Math.sin(t * Math.PI);
        legs[1].rotation.x = -1.15 * Math.sin(t * Math.PI);
        slashMesh.material.opacity = Math.sin(t * Math.PI) * 0.85;
        slashMesh.rotation.z = (1 - t) * 1.8 - 0.9;
      } else {
        slashMesh.material.opacity = 0;
      }
    },
  };
}

// ==================== ENEMY: TROUBLEMAKER EGYPTIAN DOG / JACKAL ====================
export function createDogModel(variant = 'street') {
  const root = new THREE.Group();
  const isBoss = variant === 'boss';
  const isJackal = variant === 'jackal' || isBoss;
  const scale = isBoss ? 1.65 : isJackal ? 1.15 : 1.0;

  const coatColor = isBoss ? 0x2c1b29 : isJackal ? 0x5c3a21 : 0xb3773c;
  const fur = flatMat(coatColor);
  const muzzleMat = flatMat(isBoss ? 0x4f2c3c : 0xd6a66e);
  const redCollar = flatMat(isBoss ? 0xd92b2b : 0xb83828);
  const eyeRed = flatMat(0xff4233, { emissive: 0xff2211, emissiveIntensity: 0.75 });
  const spikeMat = flatMat(0xd9d2c5, { metalness: 0.5 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 1.38), fur);
  body.position.set(0, 0.82, 0);
  body.castShadow = true;
  root.add(body);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.22, 0.26), redCollar);
  collar.position.set(0, 0.96, 0.56);
  root.add(collar);

  // Head + long snout
  const head = new THREE.Group();
  head.position.set(0, 1.24, 0.74);
  root.add(head);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.56), fur);
  skull.castShadow = true;
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.48), muzzleMat);
  snout.position.set(0, -0.08, 0.42);
  head.add(snout);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.1), flatMat(0x1b1717));
  nose.position.set(0, 0.02, 0.67);
  head.add(nose);

  // Grumpy angry eyebrows & glowing red eyes
  const eyeGeo = new THREE.BoxGeometry(0.11, 0.09, 0.06);
  const eyeL = new THREE.Mesh(eyeGeo, eyeRed);
  eyeL.position.set(-0.15, 0.08, 0.29);
  const eyeR = new THREE.Mesh(eyeGeo, eyeRed);
  eyeR.position.set(0.15, 0.08, 0.29);
  head.add(eyeL, eyeR);

  // Ears
  const earGeo = new THREE.ConeGeometry(0.14, 0.44, 4);
  const earL = new THREE.Mesh(earGeo, fur);
  earL.position.set(-0.2, 0.36, -0.02);
  earL.rotation.z = isJackal ? 0.12 : 0.72;
  const earR = new THREE.Mesh(earGeo, fur);
  earR.position.set(0.2, 0.36, -0.02);
  earR.rotation.z = isJackal ? -0.12 : -0.72;
  head.add(earL, earR);

  if (isBoss) {
    // Spiked bronze war-helm for Boss Bark-hotep
    const helm = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.5, 5), flatMat(0xd49c33, { metalness: 0.7 }));
    helm.position.set(0, 0.45, 0);
    head.add(helm);
    for (let s = -1; s <= 1; s++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 4), spikeMat);
      sp.position.set(s * 0.28, 1.12, 0.56);
      sp.rotation.z = -s * 0.4;
      root.add(sp);
    }
  }

  // Legs
  const legs = [];
  const legGeo = new THREE.BoxGeometry(0.2, 0.62, 0.22);
  const offs = [
    [-0.22, 0.54, 0.48],
    [0.22, 0.54, 0.48],
    [-0.22, 0.54, -0.48],
    [0.22, 0.54, -0.48],
  ];
  for (const [x, y, z] of offs) {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const m = new THREE.Mesh(legGeo, fur);
    m.position.y = -0.26;
    m.castShadow = true;
    p.add(m);
    root.add(p);
    legs.push(p);
  }

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.55), fur);
  tail.position.set(0, 1.02, -0.82);
  tail.rotation.x = 0.5;
  root.add(tail);

  root.scale.setScalar(scale);

  return {
    root,
    animate(time, moving) {
      const amp = moving ? 0.7 : 0.05;
      const f = 10;
      legs[0].rotation.x = Math.sin(time * f) * amp;
      legs[3].rotation.x = Math.sin(time * f) * amp;
      legs[1].rotation.x = -Math.sin(time * f) * amp;
      legs[2].rotation.x = -Math.sin(time * f) * amp;
      tail.rotation.y = Math.sin(time * 9) * 0.35;
      head.rotation.x = Math.sin(time * 6) * 0.06;
    },
  };
}

// ==================== ENEMY: NILE CROCODILE ====================
export function createCrocodileModel(scale = 1.0) {
  const root = new THREE.Group();
  const green = flatMat(0x3a6e38);
  const darkGreen = flatMat(0x254a24);
  const belly = flatMat(0xb8ba7a);
  const eyeYellow = flatMat(0xf5e042, { emissive: 0xd4a815, emissiveIntensity: 0.45 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.56, 2.2), green);
  body.position.set(0, 0.45, 0);
  body.castShadow = true;
  root.add(body);

  // Armored dorsal ridges
  for (let i = -2; i <= 2; i++) {
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 4), darkGreen);
    ridge.position.set(0, 0.82, i * 0.4);
    root.add(ridge);
  }

  // Upper & lower jaws
  const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 1.35), green);
  upperJaw.position.set(0, 0.56, 1.55);
  upperJaw.castShadow = true;
  root.add(upperJaw);

  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 1.25), belly);
  lowerJaw.position.set(0, 0.34, 1.5);
  root.add(lowerJaw);

  // Eyes
  const eGeo = new THREE.BoxGeometry(0.16, 0.14, 0.16);
  const eL = new THREE.Mesh(eGeo, eyeYellow);
  eL.position.set(-0.34, 0.74, 1.05);
  const eR = new THREE.Mesh(eGeo, eyeYellow);
  eR.position.set(0.34, 0.74, 1.05);
  root.add(eL, eR);

  // Sweeping tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.42, -1.1);
  const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.46, 2.0, 4), darkGreen);
  tailMesh.rotation.x = -Math.PI / 2;
  tailMesh.position.z = -1.0;
  tailPivot.add(tailMesh);
  root.add(tailPivot);

  // Stubby legs
  const legGeo = new THREE.BoxGeometry(0.36, 0.34, 0.38);
  const legPos = [[-0.68, 0.2, 0.7], [0.68, 0.2, 0.7], [-0.68, 0.2, -0.7], [0.68, 0.2, -0.7]];
  for (const [x, y, z] of legPos) {
    const leg = new THREE.Mesh(legGeo, darkGreen);
    leg.position.set(x, y, z);
    root.add(leg);
  }

  root.scale.setScalar(scale);

  return {
    root,
    animate(time, moving) {
      tailPivot.rotation.y = Math.sin(time * (moving ? 8 : 3)) * (moving ? 0.38 : 0.16);
      upperJaw.rotation.x = -Math.abs(Math.sin(time * 4)) * (moving ? 0.24 : 0.06);
    },
  };
}

// ==================== ANCIENT EGYPTIAN HUMANS (SERVANTS, CITIZENS, PRIESTESS, GUARDS) ====================
export function createHumanModel(role = 'citizen') {
  const root = new THREE.Group();
  const skin = flatMat(0xc58552);
  const linen = flatMat(0xf5ebd2);
  const hair = flatMat(0x1c181d);
  const gold = flatMat(0xf4c44e, { metalness: 0.65, roughness: 0.28 });

  const accentColor =
    role === 'guard' ? 0xb83226 :
    role === 'priestess' ? 0x1d9e9a :
    role === 'servant' ? 0xd99c38 :
    0x215091;
  const accent = flatMat(accentColor);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.22, 0.74, 0.24);
  const legL = new THREE.Group();
  legL.position.set(-0.16, 0.74, 0);
  const legLM = new THREE.Mesh(legGeo, skin);
  legLM.position.y = -0.37;
  legLM.castShadow = true;
  legL.add(legLM);

  const legR = new THREE.Group();
  legR.position.set(0.16, 0.74, 0);
  const legRM = new THREE.Mesh(legGeo, skin);
  legRM.position.y = -0.37;
  legRM.castShadow = true;
  legR.add(legRM);
  root.add(legL, legR);

  // Pleated Egyptian Shendyt Kilt / Robe
  const kilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, role === 'priestess' ? 0.42 : 0.36, role === 'priestess' ? 0.92 : 0.56, 6),
    linen
  );
  kilt.position.set(0, role === 'priestess' ? 0.74 : 0.86, 0);
  kilt.castShadow = true;
  root.add(kilt);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.32), role === 'priestess' ? linen : skin);
  torso.position.set(0, 1.38, 0);
  torso.castShadow = true;
  root.add(torso);

  // Broad Egyptian Collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.16, 6), accent);
  collar.position.set(0, 1.62, 0);
  root.add(collar);

  // Head + Nemes / Wig
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 0.4), skin);
  head.position.set(0, 1.96, 0);
  head.castShadow = true;
  root.add(head);

  if (role === 'priestess') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.34, 6), gold);
    crown.position.set(0, 2.28, 0);
    root.add(crown);
    const disc = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), flatMat(0xffd24d, { emissive: 0xe6a117, emissiveIntensity: 0.4 }));
    disc.position.set(0, 2.52, 0);
    root.add(disc);
  } else if (role === 'guard') {
    // Anubis-style dark red striped nemes helmet + spear
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.46, 0.48), accent);
    helm.position.set(0, 2.02, -0.03);
    root.add(helm);
  } else {
    const wig = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.44), hair);
    wig.position.set(0, 2.02, -0.04);
    root.add(wig);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.46), gold);
    band.position.set(0, 2.1, -0.02);
    root.add(band);
  }

  // Arms
  const armGeo = new THREE.BoxGeometry(0.16, 0.64, 0.18);
  const armL = new THREE.Group();
  armL.position.set(-0.37, 1.62, 0);
  const armLM = new THREE.Mesh(armGeo, skin);
  armLM.position.y = -0.28;
  armL.add(armLM);

  const armR = new THREE.Group();
  armR.position.set(0.37, 1.62, 0);
  const armRM = new THREE.Mesh(armGeo, skin);
  armRM.position.y = -0.28;
  armR.add(armRM);
  root.add(armL, armR);

  if (role === 'guard') {
    // Corrupt Dog-Keeper Spear
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 5), flatMat(0x6b4520));
    spear.position.set(0, -0.2, 0.25);
    spear.rotation.x = Math.PI / 2 - 0.35;
    armR.add(spear);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 4), flatMat(0xd99e38, { metalness: 0.7 }));
    tip.position.set(0, 0.16, 1.25);
    tip.rotation.x = Math.PI / 2 - 0.35;
    armR.add(tip);
  }

  return {
    root,
    animate(time, speed, bowing = false) {
      if (bowing) {
        torso.rotation.x = 0.65;
        head.position.set(0, 1.82, 0.25);
        armL.rotation.x = -1.2;
        armR.rotation.x = -1.2;
        legL.rotation.x = 0;
        legR.rotation.x = 0;
        return;
      }
      torso.rotation.x = 0;
      head.position.set(0, 1.96, 0);
      const amp = Math.min(0.85, speed * 0.12);
      const freq = 9;
      legL.rotation.x = Math.sin(time * freq) * amp;
      legR.rotation.x = -Math.sin(time * freq) * amp;
      armL.rotation.x = -Math.sin(time * freq) * amp * 0.8;
      armR.rotation.x = Math.sin(time * freq) * amp * 0.8;
    },
  };
}

// ==================== ANCIENT EGYPTIAN "TUK-TUK": SERVANT-PULLED NILE-TUK & ROYAL CHARIOT ====================
export function createNileTukModel(style = 'palanquin') {
  const root = new THREE.Group();
  const isChariot = style === 'chariot';

  const wood = flatMat(0x8c5627);
  const gold = flatMat(0xf4c44e, { metalness: 0.68, roughness: 0.26 });
  const canopyMat = flatMat(isChariot ? 0x1a4b8c : 0xc73b2b);
  const cushionMat = flatMat(0x8c193a);
  const trimMat = flatMat(0x23b5ae);

  // Main Deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 2.5), wood);
  deck.position.set(0, 0.86, -0.35);
  deck.castShadow = true;
  deck.receiveShadow = true;
  root.add(deck);

  // Decorative side walls + turquoise trim
  const sideGeo = new THREE.BoxGeometry(0.18, 0.85, 2.4);
  const sideL = new THREE.Mesh(sideGeo, gold);
  sideL.position.set(-0.98, 1.32, -0.35);
  const sideR = new THREE.Mesh(sideGeo, gold);
  sideR.position.set(0.98, 1.32, -0.35);
  root.add(sideL, sideR);

  const frontShield = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 0.22), isChariot ? canopyMat : trimMat);
  frontShield.position.set(0, 1.36, 0.84);
  frontShield.castShadow = true;
  root.add(frontShield);

  // Golden Cat-Head Emblem on front prow
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), gold);
  emblem.position.set(0, 1.48, 0.99);
  root.add(emblem);

  // Plush Royal Velvet Cushion (where Basti sits!)
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 1.25), cushionMat);
  cushion.position.set(0, 1.12, -0.45);
  root.add(cushion);

  // Overhead Canopy (classic Tuk-Tuk silhouette for the Palanquin!)
  if (!isChariot) {
    const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.65, 5);
    const posts = [[-0.92, 2.1, -1.42], [0.92, 2.1, -1.42], [-0.92, 2.1, 0.68], [0.92, 2.1, 0.68]];
    for (const [px, py, pz] of posts) {
      const p = new THREE.Mesh(postGeo, gold);
      p.position.set(px, py, pz);
      root.add(p);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.62, 4), canopyMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 3.16, -0.36);
    roof.castShadow = true;
    root.add(roof);
  } else {
    // Chariot rear gold rail & sun banner
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.9), gold);
    banner.position.set(0.96, 2.15, -1.35);
    root.add(banner);
  }

  // Two Spoked Chariot Wheels
  const wheels = [];
  for (const wx of [-1.22, 1.22]) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(wx, 0.78, -0.4);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.1, 6, 12), wood);
    rim.rotation.y = Math.PI / 2;
    rim.castShadow = true;
    wheelGroup.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 6), gold);
    hub.rotation.z = Math.PI / 2;
    wheelGroup.add(hub);
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.42, 0.07), gold);
      spoke.rotation.x = (s * Math.PI) / 3;
      wheelGroup.add(spoke);
    }
    root.add(wheelGroup);
    wheels.push(wheelGroup);
  }

  // Pull Shafts (Rickshaw/Tuk-Tuk shafts held by the loyal Egyptian servant!)
  const shaftGeo = new THREE.BoxGeometry(0.11, 0.11, 2.2);
  const shaftL = new THREE.Mesh(shaftGeo, wood);
  shaftL.position.set(-0.56, 1.05, 1.85);
  const shaftR = new THREE.Mesh(shaftGeo, wood);
  shaftR.position.set(0.56, 1.05, 1.85);
  root.add(shaftL, shaftR);

  // Loyal Egyptian Servant Pulling the Nile-Tuk!
  const servant = createHumanModel('servant');
  servant.root.position.set(0, 0, 2.35);
  root.add(servant.root);

  // If Chariot, add a second side-by-side royal runner for extra speed & comedy!
  let servant2 = null;
  if (isChariot) {
    servant.root.position.set(-0.52, 0, 2.45);
    servant2 = createHumanModel('servant');
    servant2.root.position.set(0.52, 0, 2.45);
    root.add(servant2.root);
  }

  // Cat seat anchor point
  const seatOffset = new THREE.Vector3(0, 1.26, -0.45);

  return {
    root,
    seatOffset,
    wheels,
    animate(time, speed) {
      for (const w of wheels) {
        w.rotation.x += speed * 0.04;
      }
      servant.animate(time * 1.4, Math.abs(speed) * 0.9, false);
      if (servant2) servant2.animate(time * 1.4 + 0.4, Math.abs(speed) * 0.9, false);
    },
  };
}

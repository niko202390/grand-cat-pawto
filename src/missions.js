import * as THREE from 'three';

// Story Missions (4 handcrafted Ancient Egypt quests) + 2 Free-Roam Arcade Activities
// Each beacon glows in the world and shows up on the GTA circular minimap.

export const STORY_MISSIONS = [
  {
    id: 'm1_market',
    title: 'MISSION 1: MARKET MEOW-HEM',
    giver: 'High Priestess Nefertari',
    beaconPos: new THREE.Vector3(10, 0, -6),
    introLine: 'Nefertari: "O Divine Basti! Feral street dogs are ransacking the Grand Bazaar & a Nile croc is hoarding our sacred tilapia! Banish them all!"',
    reward: 250,
    type: 'eliminate',
    spawns: [
      { kind: 'dog', variant: 'street', pos: [30, 0, -2] },
      { kind: 'dog', variant: 'street', pos: [38, 0, 2] },
      { kind: 'dog', variant: 'street', pos: [48, 0, -4] },
      { kind: 'dog', variant: 'street', pos: [54, 0, 6] },
      { kind: 'dog', variant: 'jackal', pos: [42, 0, 14] },
      { kind: 'dog', variant: 'jackal', pos: [58, 0, -14] },
      { kind: 'croc', scale: 1.15, pos: [-64, 0, 6] },
    ],
  },
  {
    id: 'm2_chariot',
    title: 'MISSION 2: CHARIOT OF THE SUN',
    giver: 'Royal Charioteer Khamun',
    beaconPos: new THREE.Vector3(-8, 0, -36),
    introLine: 'Khamun: "Divine Whiskers! Commandeer a Nile-Tuk or War Chariot, race through the Obelisk checkpoints, and smash the dogs\' contraband crates!"',
    reward: 350,
    type: 'chariot_blitz',
    checkpoints: [
      new THREE.Vector3(0, 0, -56),
      new THREE.Vector3(0, 0, -78),
      new THREE.Vector3(34, 0, -78),
      new THREE.Vector3(68, 0, -54),
      new THREE.Vector3(68, 0, 0),
      new THREE.Vector3(0, 0, 0),
    ],
    crates: [
      new THREE.Vector3(-4, 0, -64),
      new THREE.Vector3(20, 0, -78),
      new THREE.Vector3(68, 0, -32),
      new THREE.Vector3(48, 0, 0),
      new THREE.Vector3(14, 0, 0),
    ],
    spawns: [
      { kind: 'dog', variant: 'street', pos: [20, 0, -76] },
      { kind: 'dog', variant: 'jackal', pos: [68, 0, -28] },
      { kind: 'dog', variant: 'street', pos: [46, 0, 2] },
    ],
  },
  {
    id: 'm3_kennel',
    title: "MISSION 3: ANUBIS'S KENNEL RAID",
    giver: 'Vizier Ptah-Meow',
    beaconPos: new THREE.Vector3(0, 0, 44),
    introLine: 'Vizier Ptah-Meow: "Boss Bark-hotep & his corrupt Dog-Keeper guards have fortified the Sunken Kennel! Storm the gates and drive him out of Egypt!"',
    reward: 500,
    type: 'eliminate',
    spawns: [
      { kind: 'guard', pos: [-6, 0, 86] },
      { kind: 'guard', pos: [6, 0, 86] },
      { kind: 'dog', variant: 'jackal', pos: [-12, 0, 96] },
      { kind: 'dog', variant: 'jackal', pos: [12, 0, 96] },
      { kind: 'croc', scale: 1.35, pos: [-8, 0, 108] },
      { kind: 'dog', variant: 'boss', pos: [0, 1.4, 108] },
    ],
  },
  {
    id: 'm4_purrsuit',
    title: "MISSION 4: PHARAOH'S PURR-SUIT",
    giver: 'High Priestess Nefertari',
    beaconPos: new THREE.Vector3(-28, 0, -4),
    introLine: 'Nefertari: "The last dog raiders are fleeing across all of Thebes! Clear every district pack — beware, Anubis patrols will try to stop you!"',
    reward: 750,
    type: 'eliminate',
    wantedBoost: 2,
    spawns: [
      { kind: 'dog', variant: 'jackal', pos: [-50, 0, -34] },
      { kind: 'dog', variant: 'street', pos: [-50, 0, -24] },
      { kind: 'guard', pos: [-48, 0, -30] },
      { kind: 'dog', variant: 'jackal', pos: [54, 0, -68] },
      { kind: 'dog', variant: 'jackal', pos: [62, 0, -62] },
      { kind: 'dog', variant: 'street', pos: [64, 0, 44] },
      { kind: 'guard', pos: [58, 0, 48] },
      { kind: 'dog', variant: 'boss', pos: [68, 0, 38] },
    ],
  },
];

export const FREE_ROAM_ACTIVITIES = [
  {
    id: 'act_crocbop',
    title: 'NILE DOCK CROC-BOP',
    beaconPos: new THREE.Vector3(-60, 0, 6),
    description: 'Bop 5 snapping Nile Crocodiles along the riverfront within 45 seconds!',
    duration: 45,
    reward: 220,
    kind: 'croc_bop',
  },
  {
    id: 'act_parkour',
    title: 'BAZAAR ROOFTOP PARKOUR',
    beaconPos: new THREE.Vector3(24, 0, -16),
    description: 'Leap across Bazaar awnings & mudbrick roofs through 6 golden rings in 50s!',
    duration: 50,
    reward: 260,
    kind: 'parkour',
    rings: [
      new THREE.Vector3(28, 4.4, -9),
      new THREE.Vector3(34, 6.2, -22),
      new THREE.Vector3(50, 7.8, -22),
      new THREE.Vector3(56, 4.4, -9),
      new THREE.Vector3(56, 4.4, 10),
      new THREE.Vector3(50, 8.2, 22),
    ],
  },
];

export function createBeaconMesh(color = 0xf4c44e) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.7, 2.3, 18),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.14;
  group.add(ring);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.8, 12, 10, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.y = 6;
  group.add(beam);

  const icon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.7, 0),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7, flatShading: true })
  );
  icon.position.y = 2.6;
  group.add(icon);

  return { group, ring, beam, icon };
}

export function createCheckpointRing(color = 0xffe066) {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.24, 8, 18),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.65,
      flatShading: true,
    })
  );
  return mesh;
}

export function createSupplyCrateMesh() {
  const group = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 1.6, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x8f4e22, flatShading: true })
  );
  box.position.y = 0.8;
  box.castShadow = true;
  group.add(box);
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.35, 1.9),
    new THREE.MeshStandardMaterial({ color: 0xd93529, emissive: 0x6b140d, flatShading: true })
  );
  band.position.y = 0.85;
  group.add(band);
  return group;
}

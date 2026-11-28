import * as THREE from 'three';
import { createTextures } from './textures.js';
import {
  createCatModel,
  createDogModel,
  createCrocodileModel,
  createHumanModel,
  createNileTukModel,
} from './models/entities.js';
import { buildEgyptWorld } from './world.js';
import {
  STORY_MISSIONS,
  FREE_ROAM_ACTIVITIES,
  createBeaconMesh,
  createCheckpointRing,
  createSupplyCrateMesh,
} from './missions.js';
import { sound } from './audio.js';

const BANISH_WORDS = ['BANISHED!', 'PURR-FECT!', 'PAW-STED!', 'BEGONE DOG!', 'BASTET SMITE!', 'HISSS-TORIC!'];

const SHOP_CATALOG = [
  {
    id: 'claws',
    name: 'Golden Claws of Bastet',
    desc: 'Increases paw-swipe and Sun-Hiss combat damage by +15 per rank.',
    baseCost: 150,
    maxLevel: 4,
  },
  {
    id: 'lives',
    name: 'Nine Lives Blessing',
    desc: 'Increases Max HP by +35 and immediately restores full health.',
    baseCost: 180,
    maxLevel: 4,
  },
  {
    id: 'speed',
    name: 'Swift Sandals of Thoth',
    desc: 'Boosts cat running speed, jump height, and Nile-Tuk boost power.',
    baseCost: 160,
    maxLevel: 3,
  },
  {
    id: 'sun',
    name: 'Solar Collar of Ra',
    desc: 'Faster Sun energy regeneration and larger Sun-Hiss blast radius.',
    baseCost: 200,
    maxLevel: 3,
  },
  {
    id: 'feast',
    name: 'Royal Tilapia Feast',
    desc: 'Instant full HP & Sun restore, plus lowers Wanted Heat by 2.',
    baseCost: 90,
    maxLevel: 99,
  },
];

export class GrandCatPawtoGame {
  constructor(container) {
    this.container = container;
    this.state = 'title'; // 'title' | 'intro' | 'playing' | 'paused' | 'shop'
    this.time = 0;
    this.dayPhase = 0.12; // starts in gorgeous golden hour

    // Player progression
    this.deben = 100;
    this.dogsBanished = 0;
    this.dogsGoal = 35;
    this.scarabsCollected = 0;
    this.completedMissions = new Set();
    this.upgrades = { claws: 0, lives: 0, speed: 0, sun: 0, feast: 0 };

    // Wanted Heat (0 - 5 Eyes of Anubis)
    this.wantedHeat = 0; // float 0..5
    this.heatDecayTimer = 0;
    this.patrolSpawnTimer = 0;

    // Input state
    this.keys = {};
    this.pointerLocked = false;
    this.camYaw = 0; // behind Basti looking North toward Great Temple Plaza
    this.camPitch = 0.34;
    this.camDist = 8.6;

    // Active mission / activity
    this.activeMission = null;
    this.activeActivity = null;
    this.missionVisuals = [];
    this.missionCrates = [];
    this.missionBeacons = [];
    this.activityBeacons = [];

    // Dynamic entities
    this.vehicles = [];
    this.enemies = [];
    this.citizens = [];
    this.particles = [];
    this.shockwaves = [];

    // Timers & banners
    this.subtitleTimer = 0;
    this.bannerTimer = 0;
    this.stuntPopupTimer = 0;
    this.introElapsed = 0;
    this.introDuration = 10.0;

    this._initRendererAndScene();
    this._initPlayer();
    this._initWorldEntities();
    this._initBeacons();
    this._initIntroCurves();
    this._bindEvents();
    this._cacheUI();

    this.lastTime = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _initRendererAndScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf2b56b);
    this.scene.fog = new THREE.FogExp2(0xebb673, 0.0052);

    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 420);
    this.camera.position.set(0, 18, 28);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.container.appendChild(this.renderer.domElement);

    // Warm Golden Egyptian Sunlight + Turquoise Sky Hemisphere
    this.hemiLight = new THREE.HemisphereLight(0xffe6b3, 0x876238, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1c9, 1.85);
    this.sunLight.position.set(75, 110, 55);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 280;
    const d = 115;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    // Stylized Golden Sun-Disc of Ra in the sky
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(14, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xffec99 })
    );
    this.sunDisc.position.set(140, 130, -180);
    this.scene.add(this.sunDisc);

    this.textures = createTextures();
    this.world = buildEgyptWorld(this.scene, this.textures);
  }

  _initPlayer() {
    this.catModel = createCatModel();
    this.scene.add(this.catModel.root);

    this.player = {
      pos: new THREE.Vector3(0, 0, 8),
      vel: new THREE.Vector3(),
      yaw: Math.PI, // facing temple plaza / north
      hp: 100,
      maxHp: 100,
      sun: 100,
      maxSun: 100,
      grounded: true,
      coyoteTimer: 0,
      attackCooldown: 0,
      attackAnimTimer: 0,
      comboIndex: 0,
      invulnTimer: 0,
      meowCooldown: 0,
      vehicle: null,
      airborneTime: 0,
      launchedRampName: null,
    };
    this.catModel.root.position.copy(this.player.pos);
    this.catModel.root.rotation.y = this.player.yaw;
  }

  _initWorldEntities() {
    // 1. Spawn Servant-Pulled Nile-Tuks & Royal Chariots
    const vehicleSpecs = [
      // Parked right outside Temple Plaza so player can commandeer immediately!
      { style: 'palanquin', pos: new THREE.Vector3(-8, 0, 12), loopIdx: -1, wpIdx: 0 },
      { style: 'chariot', pos: new THREE.Vector3(8, 0, -40), loopIdx: -1, wpIdx: 0 },
      // Roaming traffic along city road loops
      { style: 'palanquin', pos: new THREE.Vector3(0, 0, -76), loopIdx: 0, wpIdx: 1 },
      { style: 'chariot', pos: new THREE.Vector3(68, 0, -20), loopIdx: 0, wpIdx: 2 },
      { style: 'palanquin', pos: new THREE.Vector3(10, 0, 74), loopIdx: 0, wpIdx: 3 },
      { style: 'chariot', pos: new THREE.Vector3(-52, 0, 15), loopIdx: 0, wpIdx: 4 },
      { style: 'palanquin', pos: new THREE.Vector3(24, 0, 0), loopIdx: 1, wpIdx: 1 },
    ];

    for (const spec of vehicleSpecs) {
      const model = createNileTukModel(spec.style);
      model.root.position.copy(spec.pos);
      this.scene.add(model.root);
      this.vehicles.push({
        style: spec.style,
        name: spec.style === 'chariot' ? "PHARAOH'S WAR CHARIOT" : 'ROYAL NILE-TUK',
        model,
        pos: spec.pos.clone(),
        vel: new THREE.Vector3(),
        yaw: 0,
        speed: 0,
        maxSpeed: spec.style === 'chariot' ? 27 : 21,
        grounded: true,
        driver: null, // null = NPC servant AI, 'player' = player commandeered
        loopIdx: spec.loopIdx,
        wpIdx: spec.wpIdx,
      });
    }

    // 2. Spawn Egyptian Citizens (who adore and worship Basti!)
    const citizenSpots = [
      [14, 4], [-14, 6], [24, -2], [38, 4], [52, -3], [64, 16],
      [-38, -8], [-44, 24], [18, 30], [-18, -28], [28, -42], [-28, 46],
    ];
    for (let i = 0; i < citizenSpots.length; i++) {
      const [cx, cz] = citizenSpots[i];
      const model = createHumanModel('citizen');
      model.root.position.set(cx, 0, cz);
      this.scene.add(model.root);
      this.citizens.push({
        model,
        pos: new THREE.Vector3(cx, 0, cz),
        home: new THREE.Vector3(cx, 0, cz),
        yaw: Math.random() * Math.PI * 2,
        wanderTimer: Math.random() * 4,
        bowTimer: 0,
        tributeCooldown: 0,
      });
    }

    // 3. Spawn Ambient Troublemaker Dogs & Riverfront Crocs for Free Roam!
    const ambientEnemies = [
      { kind: 'dog', variant: 'street', pos: [26, 0, 18] },
      { kind: 'dog', variant: 'street', pos: [44, 0, -34] },
      { kind: 'dog', variant: 'street', pos: [62, 0, 26] },
      { kind: 'dog', variant: 'jackal', pos: [16, 0, -68] },
      { kind: 'dog', variant: 'jackal', pos: [-26, 0, -70] },
      { kind: 'dog', variant: 'street', pos: [-44, 0, 56] },
      { kind: 'dog', variant: 'jackal', pos: [-8, 0, 96] },
      { kind: 'dog', variant: 'street', pos: [10, 0, 100] },
      { kind: 'croc', scale: 1.0, pos: [-66, 0, -24] },
      { kind: 'croc', scale: 1.05, pos: [-66, 0, 38] },
    ];
    for (const e of ambientEnemies) {
      this._spawnEnemy(e.kind, new THREE.Vector3(...e.pos), {
        variant: e.variant,
        scale: e.scale,
        ambient: true,
      });
    }
  }

  _spawnEnemy(kind, pos, opts = {}) {
    let model;
    let maxHp = 45;
    let speed = 7.4;
    let damage = 9;
    let radius = 1.0;
    let reward = 25;

    if (kind === 'dog') {
      const variant = opts.variant || 'street';
      model = createDogModel(variant);
      if (variant === 'boss') {
        maxHp = 210;
        speed = 9.2;
        damage = 18;
        radius = 1.5;
        reward = 140;
      } else if (variant === 'jackal') {
        maxHp = 68;
        speed = 8.6;
        damage = 12;
        reward = 40;
      }
    } else if (kind === 'croc') {
      const sc = opts.scale || 1.0;
      model = createCrocodileModel(sc);
      maxHp = Math.round(75 * sc);
      speed = 5.4;
      damage = 15;
      radius = 1.45 * sc;
      reward = 50;
    } else {
      // Corrupt Dog-Keeper Guard
      model = createHumanModel('guard');
      maxHp = 80;
      speed = 7.8;
      damage = 14;
      radius = 0.9;
      reward = 45;
    }

    model.root.position.copy(pos);
    this.scene.add(model.root);
    const enemy = {
      kind,
      variant: opts.variant || kind,
      model,
      pos: pos.clone(),
      home: pos.clone(),
      vel: new THREE.Vector3(),
      yaw: Math.random() * Math.PI * 2,
      hp: maxHp,
      maxHp,
      speed,
      damage,
      radius,
      reward,
      attackCooldown: 0,
      hitFlash: 0,
      dead: false,
      missionTag: opts.missionTag || null,
      activityTag: opts.activityTag || null,
      isPatrol: !!opts.isPatrol,
      ambient: !!opts.ambient,
    };
    this.enemies.push(enemy);
    return enemy;
  }

  _initBeacons() {
    // Story Mission Beacons (Gold + Priestess/Giver NPC standing beside!)
    for (const m of STORY_MISSIONS) {
      const beacon = createBeaconMesh(0xf4c44e);
      beacon.group.position.copy(m.beaconPos);
      this.scene.add(beacon.group);

      const npc = createHumanModel('priestess');
      npc.root.position.set(m.beaconPos.x + 2.6, 0, m.beaconPos.z);
      npc.root.rotation.y = -Math.PI / 2;
      this.scene.add(npc.root);

      this.missionBeacons.push({ mission: m, beacon, npc });
    }

    // Free-Roam Arcade Activity Beacons (Emerald/Turquoise Lotus)
    for (const a of FREE_ROAM_ACTIVITIES) {
      const beacon = createBeaconMesh(0x4be37a);
      beacon.group.position.copy(a.beaconPos);
      this.scene.add(beacon.group);
      this.activityBeacons.push({ activity: a, beacon });
    }
  }

  _initIntroCurves() {
    // 10-second sweeping cinematic tour of Ancient Egypt that ends directly
    // ABOVE your cat (0, 15, 8) and cranes down smoothly into playable 3rd-person view!
    this.introCamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-86, 38, -118),  // 0.0s: Pyramids & Nile golden vista
      new THREE.Vector3(-42, 24, -70),   // 2.5s: Swoop toward Obelisk Avenue
      new THREE.Vector3(38, 16, -24),    // 5.0s: Glide over bustling Bazaar & dogs
      new THREE.Vector3(18, 13, 22),     // 7.2s: Sweep around Great Temple Plaza
      new THREE.Vector3(0, 15.5, 8.2),   // 8.6s: Directly ABOVE Basti the cat!
    ]);

    this.introLookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-12, 8, -108),
      new THREE.Vector3(4, 6, -50),
      new THREE.Vector3(34, 3, 2),
      new THREE.Vector3(0, 5, -16),
      new THREE.Vector3(0, 1.2, 8),
    ]);
  }

  _cacheUI() {
    this.ui = {
      titleScreen: document.getElementById('title-screen'),
      introOverlay: document.getElementById('intro-overlay'),
      introEyebrow: document.getElementById('intro-eyebrow'),
      introCaption: document.getElementById('intro-caption'),
      hud: document.getElementById('hud'),
      hpBar: document.getElementById('hud-hp-bar'),
      hpText: document.getElementById('hud-hp-text'),
      sunBar: document.getElementById('hud-sun-bar'),
      sunText: document.getElementById('hud-sun-text'),
      district: document.getElementById('hud-district'),
      timeLabel: document.getElementById('hud-time'),
      wantedEyes: Array.from(document.querySelectorAll('#hud-wanted .eye')),
      deben: document.getElementById('hud-deben'),
      dogsBanished: document.getElementById('hud-dogs-banished'),
      scarabs: document.getElementById('hud-scarabs'),
      missionTracker: document.getElementById('mission-tracker'),
      missionTitle: document.getElementById('mission-title'),
      missionObj: document.getElementById('mission-objective'),
      missionSub: document.getElementById('mission-sub'),
      stuntPopup: document.getElementById('stunt-popup'),
      bigBanner: document.getElementById('big-banner'),
      bigBannerTitle: document.getElementById('big-banner-title'),
      bigBannerSub: document.getElementById('big-banner-sub'),
      interactPrompt: document.getElementById('interact-prompt'),
      subtitleBox: document.getElementById('subtitle-box'),
      vehicleHud: document.getElementById('vehicle-hud'),
      vehicleName: document.getElementById('vehicle-name'),
      vehicleSpeed: document.getElementById('vehicle-speed'),
      minimapCanvas: document.getElementById('minimap-canvas'),
      minimapNorth: document.getElementById('minimap-north'),
      shopModal: document.getElementById('shop-modal'),
      shopDeben: document.getElementById('shop-deben'),
      shopItems: document.getElementById('shop-items'),
      pauseModal: document.getElementById('pause-modal'),
    };
    this.minimapCtx = this.ui.minimapCanvas.getContext('2d');
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      this.keys[code] = true;

      if (this.state === 'intro' && (code === 'Space' || code === 'Escape')) {
        this.finishIntro();
        return;
      }

      if (code === 'Escape') {
        if (this.state === 'shop') this.closeShop();
        else if (this.state === 'playing') this.pauseGame();
        else if (this.state === 'paused') this.resumeGame();
        return;
      }

      if (this.state !== 'playing') return;

      if (code === 'Space') this._tryJump();
      if (code === 'KeyE' || code === 'KeyF') this._tryInteract();
      if (code === 'KeyQ') this._tryRoyalMeow();
      if (code === 'KeyH' && this.player.vehicle) {
        sound.playHorn();
        this._showSubtitle('Basti honks the Sacred Sistrum-Meow Horn! Citizens cheer!');
      }
      if (code === 'KeyJ') this._tryPawSwipe();
      if (code === 'KeyK') this._trySunHiss();
      if (code === 'KeyB') this.openShop();
      if (code === 'KeyM') {
        const muted = sound.toggleMute();
        this._showSubtitle(muted ? 'Audio muted (press M to unmute).' : 'Audio unmuted!');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    this.renderer.domElement.addEventListener('mousedown', (e) => {
      if (this.state !== 'playing') return;
      sound.init();
      if (!this.pointerLocked) {
        this.renderer.domElement.requestPointerLock?.();
      }
      if (e.button === 0) this._tryPawSwipe();
      if (e.button === 2) this._trySunHiss();
    });

    window.addEventListener('contextmenu', (e) => {
      if (this.state === 'playing') e.preventDefault();
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    });

    window.addEventListener('mousemove', (e) => {
      if (this.state !== 'playing' || !this.pointerLocked) return;
      this.camYaw -= e.movementX * 0.0026;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * 0.0022, 0.08, 1.12);
    });
  }

  // ==================== GAME FLOW CONTROLS ====================
  startWithIntro() {
    sound.playIntroFanfare();
    this.state = 'intro';
    this.introElapsed = 0;
    this.ui.titleScreen.classList.add('hidden');
    this.ui.pauseModal.classList.add('hidden');
    this.ui.hud.classList.add('hidden');
    this.ui.introOverlay.classList.remove('hidden');

    // Place Basti regally at Temple Plaza center for the grand reveal!
    this.player.vehicle = null;
    this.player.pos.set(0, 0, 8);
    this.player.vel.set(0, 0, 0);
    this.player.yaw = Math.PI;
    this.catModel.root.position.copy(this.player.pos);
    this.catModel.root.rotation.y = this.player.yaw;
    this.camYaw = 0;
    this.camPitch = 0.34;
  }

  startFreeRoamImmediate() {
    sound.init();
    this.finishIntro();
  }

  finishIntro() {
    this.state = 'playing';
    this.ui.titleScreen.classList.add('hidden');
    this.ui.introOverlay.classList.add('hidden');
    this.ui.hud.classList.remove('hidden');
    this.camYaw = 0;
    this.camPitch = 0.34;
    this._showSubtitle('Welcome to Thebes, Basti! Walk to the Gold Beacon ahead for Mission 1, or press E by a Nile-Tuk to ride!');
  }

  pauseGame() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    document.exitPointerLock?.();
    this.ui.pauseModal.classList.remove('hidden');
  }

  resumeGame() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.ui.pauseModal.classList.add('hidden');
  }

  warpToPlaza() {
    if (this.player.vehicle) this._dismountVehicle();
    this.player.pos.set(0, 0.2, 8);
    this.player.vel.set(0, 0, 0);
    this.resumeGame();
    this._showSubtitle('Warped back to Great Temple Plaza!');
  }

  openShop() {
    if (this.state !== 'playing') return;
    this.state = 'shop';
    document.exitPointerLock?.();
    this._renderShop();
    this.ui.shopModal.classList.remove('hidden');
  }

  closeShop() {
    if (this.state !== 'shop') return;
    this.state = 'playing';
    this.ui.shopModal.classList.add('hidden');
  }

  _renderShop() {
    this.ui.shopDeben.textContent = this.deben;
    this.ui.shopItems.innerHTML = '';
    for (const item of SHOP_CATALOG) {
      const lvl = this.upgrades[item.id] || 0;
      const maxed = lvl >= item.maxLevel;
      const cost = item.id === 'feast' ? item.baseCost : item.baseCost + lvl * 110;

      const card = document.createElement('div');
      card.className = 'shop-item';
      card.innerHTML = `
        <div>
          <h4>${item.name} ${item.id !== 'feast' ? `<small>(Lv ${lvl}/${item.maxLevel})</small>` : ''}</h4>
          <p>${item.desc}</p>
        </div>
        <button class="shop-buy-btn" ${maxed || this.deben < cost ? 'disabled' : ''}>
          ${maxed ? 'MAXED OUT' : `BUY • ${cost} DEBEN`}
        </button>
      `;
      const btn = card.querySelector('button');
      btn.addEventListener('click', () => this._buyUpgrade(item, cost));
      this.ui.shopItems.appendChild(card);
    }
  }

  _buyUpgrade(item, cost) {
    if (this.deben < cost) return;
    this.deben -= cost;
    this.upgrades[item.id] = (this.upgrades[item.id] || 0) + 1;
    sound.playCoin();

    if (item.id === 'lives') {
      this.player.maxHp = 100 + this.upgrades.lives * 35;
      this.player.hp = this.player.maxHp;
    } else if (item.id === 'feast') {
      this.player.hp = this.player.maxHp;
      this.player.sun = this.player.maxSun;
      this.wantedHeat = Math.max(0, this.wantedHeat - 2);
    }
    this._renderShop();
    this._showSubtitle(`Purchased ${item.name}!`);
  }

  // ==================== PLAYER ACTIONS ====================
  _tryJump() {
    if (this.player.vehicle) {
      this._dismountVehicle(true);
      return;
    }
    if (this.player.grounded || this.player.coyoteTimer > 0) {
      const jumpBoost = 1 + this.upgrades.speed * 0.1;
      this.player.vel.y = 12.2 * jumpBoost;
      this.player.grounded = false;
      this.player.coyoteTimer = 0;
      sound.playJump();
    }
  }

  _tryPawSwipe() {
    if (this.player.vehicle || this.player.attackCooldown > 0) return;
    this.player.attackCooldown = 0.28;
    this.player.attackAnimTimer = 0.24;
    this.player.comboIndex = (this.player.comboIndex + 1) % 3;
    sound.playSwipe(this.player.comboIndex);

    // Small nimble pounce lunge forward
    const fwdX = Math.sin(this.player.yaw);
    const fwdZ = Math.cos(this.player.yaw);
    this.player.vel.x += fwdX * 4.5;
    this.player.vel.z += fwdZ * 4.5;

    const dmg = 26 + this.upgrades.claws * 15 + (this.player.comboIndex === 2 ? 12 : 0);
    const hitCenter = this.player.pos.clone().add(new THREE.Vector3(fwdX * 1.9, 0.8, fwdZ * 1.9));
    this._dealAreaDamage(hitCenter, 2.75, dmg, 11);
    this._smashNearbyPotsAndCrates(hitCenter, 2.75);
  }

  _trySunHiss() {
    if (this.player.sun < 35) {
      this._showSubtitle('Not enough Sun Energy! Wait a moment to recharge.');
      return;
    }
    this.player.sun -= 35;
    sound.playSunHiss();

    const origin = this.player.vehicle ? this.player.vehicle.pos.clone() : this.player.pos.clone();
    origin.y += 0.9;
    const radius = 7.2 + this.upgrades.sun * 1.6;
    const dmg = 48 + this.upgrades.claws * 16;

    // Expanding golden solar shockwave ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.22, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.92 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.copy(origin);
    this.scene.add(ring);
    this.shockwaves.push({ mesh: ring, age: 0, maxAge: 0.45, maxScale: radius / 1.2 });

    this._dealAreaDamage(origin, radius, dmg, 20);
    this._smashNearbyPotsAndCrates(origin, radius);
    this._spawnFloatingText(origin, 'SUN-HISS!', '#ffe77a');
  }

  _tryRoyalMeow() {
    if (this.player.meowCooldown > 0) return;
    this.player.meowCooldown = 1.6;
    sound.playMeow();
    const pos = this.player.vehicle ? this.player.vehicle.pos : this.player.pos;
    this._spawnFloatingText(pos.clone().add(new THREE.Vector3(0, 2.2, 0)), 'MEOW! 𓃠', '#48f0e4');

    let tributeTotal = 0;
    for (const c of this.citizens) {
      if (c.pos.distanceTo(pos) < 13) {
        c.bowTimer = 3.2;
        if (c.tributeCooldown <= 0) {
          c.tributeCooldown = 20;
          const gift = 15 + Math.floor(Math.random() * 16);
          tributeTotal += gift;
          this.deben += gift;
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 10);
        }
      }
    }
    if (tributeTotal > 0) {
      sound.playCoin();
      this._showSubtitle(`Loyal Egyptian servants kneel in worship! +${tributeTotal} Deben & Fish Snack!`);
    }
  }

  _tryInteract() {
    // 1. If driving a Nile-Tuk, dismount
    if (this.player.vehicle) {
      this._dismountVehicle(false);
      return;
    }

    // 2. Check Pay-n-Purr Golden Shrine (clear heat + full heal)
    if (this.player.pos.distanceTo(this.world.shrinePos) < 5.6) {
      this.wantedHeat = 0;
      this.player.hp = this.player.maxHp;
      this.player.sun = this.player.maxSun;
      sound.playMissionPassed();
      this._spawnBurst(this.world.shrinePos.clone().add(new THREE.Vector3(0, 2, 0)), 0x33fff2, 18);
      this._showBigBanner('TEMPLE BLESSING!', 'WANTED HEAT CLEARED • FULL LIVES RESTORED');
      return;
    }

    // 3. Check Story Mission Beacons (if not already in a mission/activity)
    if (!this.activeMission && !this.activeActivity) {
      for (const mb of this.missionBeacons) {
        if (this.player.pos.distanceTo(mb.mission.beaconPos) < 4.5) {
          this._startMission(mb.mission);
          return;
        }
      }
      for (const ab of this.activityBeacons) {
        if (this.player.pos.distanceTo(ab.activity.beaconPos) < 4.5) {
          this._startActivity(ab.activity);
          return;
        }
      }
    }

    // 4. Commandeer nearest Nile-Tuk / War Chariot!
    let bestV = null;
    let bestD = 5.4;
    for (const v of this.vehicles) {
      const d = this.player.pos.distanceTo(v.pos);
      if (d < bestD) {
        bestD = d;
        bestV = v;
      }
    }
    if (bestV) {
      this._mountVehicle(bestV);
    }
  }

  _mountVehicle(v) {
    this.player.vehicle = v;
    v.driver = 'player';
    sound.playMeow();
    this._showSubtitle(`Servant: "At your command, Divine Basti! Where shall we ride?" (${v.name})`);
  }

  _dismountVehicle(leap = false) {
    const v = this.player.vehicle;
    if (!v) return;
    v.driver = null;
    this.player.vehicle = null;
    const sideX = Math.cos(v.yaw) * 2.2;
    const sideZ = -Math.sin(v.yaw) * 2.2;
    this.player.pos.set(v.pos.x + sideX, v.pos.y + 1.0, v.pos.z + sideZ);
    this.player.vel.set(Math.sin(v.yaw) * v.speed * 0.4, leap ? 11.5 : 3.5, Math.cos(v.yaw) * v.speed * 0.4);
    this.player.grounded = false;
    if (leap) sound.playJump();
  }

  // ==================== COMBAT & DESTRUCTION ====================
  _dealAreaDamage(center, radius, dmg, knockback) {
    let hitAny = false;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const dist = e.pos.distanceTo(center);
      if (dist <= radius + e.radius) {
        hitAny = true;
        e.hp -= dmg;
        e.hitFlash = 0.16;
        const dir = e.pos.clone().sub(center).setY(0).normalize();
        e.vel.x += dir.x * knockback;
        e.vel.z += dir.z * knockback;
        e.vel.y = 5.5;
        this._spawnBurst(e.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xffcf54, 8);

        if (e.hp <= 0) {
          this._banishEnemy(e);
        } else {
          this._spawnFloatingText(e.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), `-${dmg}`, '#ff9457');
        }
      }
    }
    if (hitAny) sound.playHit();
  }

  _banishEnemy(e) {
    e.dead = true;
    this.scene.remove(e.model.root);
    sound.playBanish();
    this._spawnBurst(e.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffe478, 18);

    this.deben += e.reward;
    if (e.kind === 'dog') {
      this.dogsBanished++;
      if (this.dogsBanished === this.dogsGoal) {
        this._showBigBanner('EGYPT LIBERATED!', 'ALL 35 DOG PACKS BANISHED — SUPREME PHARAOH CAT!');
        sound.playMissionPassed();
      }
    }
    if (e.kind === 'guard') {
      this._addWantedHeat(1.0);
    }

    const word = BANISH_WORDS[Math.floor(Math.random() * BANISH_WORDS.length)];
    this._spawnFloatingText(e.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), `${word} +${e.reward}`, '#ffe87c');

    // Respawn ambient enemies far later so free roam stays lively
    if (e.ambient) {
      setTimeout(() => {
        if (!this.scene) return;
        this._spawnEnemy(e.kind, e.home.clone(), { variant: e.variant, ambient: true });
      }, 28000);
    }
  }

  _smashNearbyPotsAndCrates(center, radius) {
    for (const p of this.world.pots) {
      if (p.broken) continue;
      if (p.pos.distanceTo(center) <= radius + 0.6) {
        p.broken = true;
        p.mesh.visible = false;
        p.respawnTimer = 40;
        sound.playPotSmash();
        this._spawnBurst(p.pos, 0xc96c3a, 10);
        const coin = 10 + Math.floor(Math.random() * 15);
        this.deben += coin;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 8);
        this._spawnFloatingText(p.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), `+${coin} DEBEN`, '#ffd766');
        this._addWantedHeat(0.22);
      }
    }

    for (const c of this.missionCrates) {
      if (c.broken) continue;
      if (c.pos.distanceTo(center) <= radius + 1.1) {
        c.broken = true;
        this.scene.remove(c.mesh);
        sound.playPotSmash();
        this._spawnBurst(c.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xff6b3d, 14);
        this._spawnFloatingText(c.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 'CRATE SMASHED!', '#ff9b42');
      }
    }
  }

  _addWantedHeat(amount) {
    this.wantedHeat = Math.min(5, this.wantedHeat + amount);
    this.heatDecayTimer = 11.0;
  }

  // ==================== MISSIONS & FREE ROAM ACTIVITIES ====================
  _clearMissionVisuals() {
    for (const obj of this.missionVisuals) this.scene.remove(obj);
    this.missionVisuals = [];
    for (const c of this.missionCrates) {
      if (!c.broken) this.scene.remove(c.mesh);
    }
    this.missionCrates = [];
  }

  _startMission(mission) {
    this._clearMissionVisuals();
    this.activeMission = {
      data: mission,
      checkpointIdx: 0,
      enemies: [],
    };

    sound.playMeow();
    this._showSubtitle(mission.introLine, 7.5);
    if (mission.wantedBoost) this._addWantedHeat(mission.wantedBoost);

    if (mission.spawns) {
      for (const s of mission.spawns) {
        const e = this._spawnEnemy(s.kind, new THREE.Vector3(...s.pos), {
          variant: s.variant,
          scale: s.scale,
          missionTag: mission.id,
        });
        this.activeMission.enemies.push(e);
      }
    }

    if (mission.type === 'chariot_blitz') {
      // Spawn supply crates
      for (const cp of mission.crates) {
        const mesh = createSupplyCrateMesh();
        mesh.position.copy(cp);
        this.scene.add(mesh);
        this.missionCrates.push({ pos: cp.clone(), mesh, broken: false });
      }
      // Show first checkpoint ring
      const ring = createCheckpointRing(0xffe066);
      ring.position.copy(mission.checkpoints[0]).add(new THREE.Vector3(0, 2.2, 0));
      this.scene.add(ring);
      this.missionVisuals.push(ring);
      this.activeMission.ringMesh = ring;
    }
  }

  _completeMission() {
    const m = this.activeMission.data;
    this.completedMissions.add(m.id);
    this.deben += m.reward;
    this.player.hp = this.player.maxHp;
    this._clearMissionVisuals();
    this.activeMission = null;

    sound.playMissionPassed();
    this._showBigBanner('MISSION PASSED!', `${m.title} • +${m.reward} DEBEN`);
  }

  _startActivity(act) {
    this._clearMissionVisuals();
    this.activeActivity = {
      data: act,
      timeLeft: act.duration,
      score: 0,
      target: act.kind === 'croc_bop' ? 5 : act.rings.length,
      enemies: [],
    };
    sound.playStunt();
    this._showSubtitle(`${act.title}: ${act.description}`, 5.5);

    if (act.kind === 'croc_bop') {
      const spots = [[-66, 0, -18], [-67, 0, -4], [-66, 0, 14], [-67, 0, 28], [-65, 0, 44]];
      for (const sp of spots) {
        const e = this._spawnEnemy('croc', new THREE.Vector3(...sp), { scale: 0.95, activityTag: act.id });
        this.activeActivity.enemies.push(e);
      }
    } else if (act.kind === 'parkour') {
      const ring = createCheckpointRing(0x52f284);
      ring.position.copy(act.rings[0]).add(new THREE.Vector3(0, 1.3, 0));
      this.scene.add(ring);
      this.missionVisuals.push(ring);
      this.activeActivity.ringMesh = ring;
    }
  }

  _updateMissionsAndActivities(dt) {
    const playerPos = this.player.vehicle ? this.player.vehicle.pos : this.player.pos;

    // Story mission update
    if (this.activeMission) {
      const m = this.activeMission.data;
      if (m.type === 'eliminate') {
        const remaining = this.activeMission.enemies.filter((e) => !e.dead).length;
        this.ui.missionTracker.classList.remove('hidden');
        this.ui.missionTitle.textContent = m.title;
        this.ui.missionObj.textContent = `Banish targets remaining: ${remaining}`;
        this.ui.missionSub.textContent = 'Follow the red markers on your radar!';
        if (remaining === 0) this._completeMission();
      } else if (m.type === 'chariot_blitz') {
        const cpDone = this.activeMission.checkpointIdx;
        const cpTotal = m.checkpoints.length;
        const cratesLeft = this.missionCrates.filter((c) => !c.broken).length;

        this.ui.missionTracker.classList.remove('hidden');
        this.ui.missionTitle.textContent = m.title;
        this.ui.missionObj.textContent = `Checkpoints: ${cpDone}/${cpTotal} • Crates left: ${cratesLeft}`;
        this.ui.missionSub.textContent = this.player.vehicle
          ? 'Ram crates & race through the golden rings!'
          : 'Press E near any Nile-Tuk or War Chariot to ride!';

        if (cpDone < cpTotal) {
          const targetCp = m.checkpoints[cpDone];
          if (this.activeMission.ringMesh) {
            this.activeMission.ringMesh.rotation.y += dt * 2.5;
          }
          if (playerPos.distanceTo(targetCp) < 5.2) {
            sound.playCoin();
            this.activeMission.checkpointIdx++;
            if (this.activeMission.checkpointIdx < cpTotal) {
              this.activeMission.ringMesh.position
                .copy(m.checkpoints[this.activeMission.checkpointIdx])
                .add(new THREE.Vector3(0, 2.2, 0));
            } else {
              this.activeMission.ringMesh.visible = false;
            }
          }
        }
        if (this.activeMission.checkpointIdx >= cpTotal && cratesLeft === 0) {
          this._completeMission();
        }
      }
    } else if (this.activeActivity) {
      const a = this.activeActivity;
      a.timeLeft -= dt;
      this.ui.missionTracker.classList.remove('hidden');
      this.ui.missionTitle.textContent = a.data.title;

      if (a.data.kind === 'croc_bop') {
        const bopped = a.enemies.filter((e) => e.dead).length;
        this.ui.missionObj.textContent = `Crocs Bopped: ${bopped}/${a.target} • Time: ${Math.max(0, a.timeLeft).toFixed(1)}s`;
        this.ui.missionSub.textContent = 'Swipe or Sun-Hiss the Nile riverfront crocodiles!';
        if (bopped >= a.target) {
          this.deben += a.data.reward;
          sound.playMissionPassed();
          this._showBigBanner('CHALLENGE WON!', `${a.data.title} • +${a.data.reward} DEBEN`);
          this._clearMissionVisuals();
          this.activeActivity = null;
          return;
        }
      } else if (a.data.kind === 'parkour') {
        this.ui.missionObj.textContent = `Rooftop Rings: ${a.score}/${a.target} • Time: ${Math.max(0, a.timeLeft).toFixed(1)}s`;
        this.ui.missionSub.textContent = 'Jump across Bazaar awnings & mudbrick roofs!';
        const targetPos = a.data.rings[a.score];
        if (a.ringMesh) a.ringMesh.rotation.y += dt * 3;
        if (targetPos && playerPos.distanceTo(targetPos) < 3.4) {
          sound.playCoin();
          a.score++;
          if (a.score >= a.target) {
            this.deben += a.data.reward;
            sound.playMissionPassed();
            this._showBigBanner('PARKOUR MASTER!', `BAZAAR ROOFTOP TRIAL • +${a.data.reward} DEBEN`);
            this._clearMissionVisuals();
            this.activeActivity = null;
            return;
          }
          a.ringMesh.position.copy(a.data.rings[a.score]).add(new THREE.Vector3(0, 1.3, 0));
        }
      }

      if (a.timeLeft <= 0) {
        // Time expired
        for (const e of a.enemies) {
          if (!e.dead) {
            e.dead = true;
            this.scene.remove(e.model.root);
          }
        }
        this._clearMissionVisuals();
        this.activeActivity = null;
        this._showBigBanner('TIME UP!', 'TRY AGAIN AT THE GREEN LOTUS BEACON', true);
      }
    } else {
      this.ui.missionTracker.classList.add('hidden');
    }
  }

  // ==================== MAIN UPDATE LOOP ====================
  _loop(now) {
    requestAnimationFrame(this._loop);
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.state === 'title') {
      this.time += dt;
      this.world.updateWorld(dt, this.time);
      this._updateAmbientVisuals(dt);
      // Gentle scenic orbit behind Temple Plaza on Title Screen
      const a = this.time * 0.14;
      this.camera.position.set(Math.sin(a) * 44, 18, Math.cos(a) * 44 - 12);
      this.camera.lookAt(0, 4, -14);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.state === 'intro') {
      this.time += dt;
      this.world.updateWorld(dt, this.time);
      this._updateAmbientVisuals(dt);
      this._updateIntro(dt);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.state === 'playing') {
      this.time += dt;
      this._updateDayNightCycle(dt);
      this.world.updateWorld(dt, this.time);
      this._updateAmbientVisuals(dt);
      this._updatePlayer(dt);
      this._updateVehicles(dt);
      this._updateEnemies(dt);
      this._updateCitizens(dt);
      this._updateWantedSystem(dt);
      this._updateCollectibles();
      this._updateMissionsAndActivities(dt);
      this._updateParticlesAndWaves(dt);
      this._updateCamera(dt);
      this._updateHUD(dt);
      this._drawMinimap();
    }

    this.renderer.render(this.scene, this.camera);
  }

  _updateIntro(dt) {
    this.introElapsed += dt;
    const t = Math.min(1, this.introElapsed / this.introDuration);

    // Captions timed to the 10-second tour
    if (this.introElapsed < 2.8) {
      this.ui.introEyebrow.textContent = 'NEW KINGDOM EGYPT • THEBES • 1279 BCE';
      this.ui.introCaption.textContent = 'Thebes gleams beneath the golden eye of Ra...';
    } else if (this.introElapsed < 5.6) {
      this.ui.introEyebrow.textContent = 'A ROYAL CRISIS';
      this.ui.introCaption.textContent = 'Rival packs of troublemaking dogs & Nile crocs have invaded the kingdom!';
    } else if (this.introElapsed < 8.1) {
      this.ui.introEyebrow.textContent = 'HUMANS SERVE YOU • DOGS FEAR YOU';
      this.ui.introCaption.textContent = 'Ride servant-pulled Nile-Tuks & banish every last dog from Egypt!';
    } else {
      this.ui.introEyebrow.textContent = 'BEHOLD: BASTI THE SACRED CAT';
      this.ui.introCaption.textContent = 'GRAND CAT PAWTO';
    }

    // 0.0 -> 8.6s: Follow sweeping curve culminating directly ABOVE the cat!
    // 8.6 -> 10.0s: Smooth crane transition directly into playable 3rd-person camera!
    const targetPlayCam = this._getPlayableCameraPos();
    const targetPlayLook = this.player.pos.clone().add(new THREE.Vector3(0, 1.5, 0));

    if (this.introElapsed <= 8.6) {
      const curveT = THREE.MathUtils.clamp(this.introElapsed / 8.6, 0, 1);
      const eased = curveT < 0.5 ? 2 * curveT * curveT : 1 - Math.pow(-2 * curveT + 2, 2) / 2;
      const camPos = this.introCamCurve.getPoint(eased);
      const lookPos = this.introLookCurve.getPoint(eased);
      this.camera.position.copy(camPos);
      this.camera.lookAt(lookPos);
    } else {
      const blend = THREE.MathUtils.smoothstep((this.introElapsed - 8.6) / (this.introDuration - 8.6), 0, 1);
      const overheadPos = new THREE.Vector3(0, 15.5, 8.2);
      this.camera.position.lerpVectors(overheadPos, targetPlayCam, blend);
      this.camera.lookAt(targetPlayLook);
    }

    this.catModel.animate(this.time, 0, false, 0);

    if (t >= 1) {
      this.finishIntro();
    }
  }

  _updateDayNightCycle(dt) {
    // Slow, lush Egyptian Golden Hour -> Bright Noon -> Sunset -> Twilight cycle
    this.dayPhase = (this.dayPhase + dt * 0.0045) % 1;
    const sunAngle = this.dayPhase * Math.PI * 2;
    const elev = Math.sin(sunAngle) * 0.5 + 0.5; // 0 = twilight, 1 = bright afternoon

    const skyColor = new THREE.Color().setHSL(
      THREE.MathUtils.lerp(0.06, 0.11, elev),
      THREE.MathUtils.lerp(0.62, 0.72, elev),
      THREE.MathUtils.lerp(0.24, 0.68, elev)
    );
    this.scene.background.copy(skyColor);
    this.scene.fog.color.copy(skyColor);
    this.sunLight.intensity = THREE.MathUtils.lerp(0.75, 2.0, elev);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.45, 0.92, elev);

    if (elev > 0.72) this.ui.timeLabel.textContent = '☀ HIGH SUN';
    else if (elev > 0.35) this.ui.timeLabel.textContent = '🌅 GOLDEN HOUR';
    else this.ui.timeLabel.textContent = '🌙 AMARNA TWILIGHT';
  }

  _updateAmbientVisuals(dt) {
    for (const mb of this.missionBeacons) {
      mb.beacon.icon.rotation.y += dt * 2.2;
      mb.beacon.icon.position.y = 2.6 + Math.sin(this.time * 3) * 0.25;
      mb.beacon.group.visible = !this.activeMission && !this.activeActivity;
      mb.npc.animate(this.time, 0, false);
    }
    for (const ab of this.activityBeacons) {
      ab.beacon.icon.rotation.y -= dt * 2.4;
      ab.beacon.icon.position.y = 2.6 + Math.sin(this.time * 3.4) * 0.25;
      ab.beacon.group.visible = !this.activeMission && !this.activeActivity;
    }
  }

  _updatePlayer(dt) {
    const p = this.player;
    p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.meowCooldown = Math.max(0, p.meowCooldown - dt);

    // Recharge Sun Energy
    const sunRegen = 11 + this.upgrades.sun * 5;
    p.sun = Math.min(p.maxSun, p.sun + sunRegen * dt);

    // Keyboard camera rotation fallback (Arrow keys)
    if (this.keys.ArrowLeft) this.camYaw += 2.2 * dt;
    if (this.keys.ArrowRight) this.camYaw -= 2.2 * dt;
    if (this.keys.ArrowUp) this.camPitch = THREE.MathUtils.clamp(this.camPitch - 1.4 * dt, 0.08, 1.12);
    if (this.keys.ArrowDown) this.camPitch = THREE.MathUtils.clamp(this.camPitch + 1.4 * dt, 0.08, 1.12);

    // If riding a servant-pulled Nile-Tuk, seat Basti on the royal velvet cushion!
    if (p.vehicle) {
      const v = p.vehicle;
      const seatWorld = v.model.seatOffset.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), v.yaw).add(v.pos);
      p.pos.copy(seatWorld);
      p.yaw = v.yaw;
      this.catModel.root.position.copy(p.pos);
      this.catModel.root.rotation.y = p.yaw;
      this.catModel.animate(this.time, 0, false, 0);
      return;
    }

    // On-foot Cat Movement relative to camera yaw
    let moveF = 0;
    let moveR = 0;
    if (this.keys.KeyW) moveF += 1;
    if (this.keys.KeyS) moveF -= 1;
    if (this.keys.KeyD) moveR += 1;
    if (this.keys.KeyA) moveR -= 1;

    const sprinting = !!(this.keys.ShiftLeft || this.keys.ShiftRight);
    const speedBonus = 1 + this.upgrades.speed * 0.14;
    const targetSpeed = (sprinting ? 14.5 : 9.4) * speedBonus;

    let horizSpeed = 0;
    if (moveF !== 0 || moveR !== 0) {
      const forward = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
      const moveDir = new THREE.Vector3()
        .addScaledVector(forward, moveF)
        .addScaledVector(right, moveR)
        .normalize();

      p.vel.x = THREE.MathUtils.lerp(p.vel.x, moveDir.x * targetSpeed, Math.min(1, dt * 12));
      p.vel.z = THREE.MathUtils.lerp(p.vel.z, moveDir.z * targetSpeed, Math.min(1, dt * 12));

      const desiredYaw = Math.atan2(moveDir.x, moveDir.z);
      let diff = desiredYaw - p.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.yaw += diff * Math.min(1, dt * 14);
      horizSpeed = Math.hypot(p.vel.x, p.vel.z);
    } else {
      const damp = Math.max(0, 1 - dt * 11);
      p.vel.x *= damp;
      p.vel.z *= damp;
      horizSpeed = Math.hypot(p.vel.x, p.vel.z);
    }

    // Gravity
    p.vel.y -= 28.5 * dt;
    p.pos.addScaledVector(p.vel, dt);
    this.world.resolveHorizontalCollision(p.pos, 0.58);

    const groundY = this.world.getGroundHeight(p.pos.x, p.pos.z, p.pos.y);
    if (p.pos.y <= groundY) {
      p.pos.y = groundY;
      p.vel.y = 0;
      p.grounded = true;
      p.coyoteTimer = 0.12;
    } else {
      p.grounded = false;
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    this.catModel.root.position.copy(p.pos);
    this.catModel.root.rotation.y = p.yaw;
    this.catModel.animate(this.time, horizSpeed, !p.grounded, p.attackAnimTimer);
  }

  _updateVehicles(dt) {
    for (const v of this.vehicles) {
      if (v.driver === 'player') {
        const accelInput = (this.keys.KeyW ? 1 : 0) - (this.keys.KeyS ? 1 : 0);
        const steerInput = (this.keys.KeyA ? 1 : 0) - (this.keys.KeyD ? 1 : 0);
        const boosting = !!(this.keys.ShiftLeft || this.keys.ShiftRight);
        const maxS = v.maxSpeed * (boosting ? 1.32 : 1.0) * (1 + this.upgrades.speed * 0.1);

        if (accelInput !== 0) {
          v.speed = THREE.MathUtils.clamp(v.speed + accelInput * 26 * dt, -10, maxS);
        } else {
          v.speed *= Math.max(0, 1 - dt * 3.2);
        }

        const turnFactor = Math.min(1, Math.abs(v.speed) / 4) * (v.speed >= 0 ? 1 : -1);
        v.yaw += steerInput * 2.55 * turnFactor * dt;

        v.vel.x = Math.sin(v.yaw) * v.speed;
        v.vel.z = Math.cos(v.yaw) * v.speed;

        // Check Stunt Ramps for launch boost!
        let onStuntRamp = null;
        for (const r of this.world.ramps) {
          if (r.isStunt && v.pos.x >= r.minX && v.pos.x <= r.maxX && v.pos.z >= r.minZ && v.pos.z <= r.maxZ) {
            onStuntRamp = r;
            break;
          }
        }

        v.vel.y -= 26 * dt;
        v.pos.addScaledVector(v.vel, dt);
        this.world.resolveHorizontalCollision(v.pos, 1.45);

        const groundY = this.world.getGroundHeight(v.pos.x, v.pos.z, v.pos.y);
        if (v.pos.y <= groundY) {
          // Check landing after a big stunt jump!
          if (!v.grounded && this.player.airborneTime > 0.65 && this.player.launchedRampName) {
            const bonus = Math.round(75 + this.player.airborneTime * 80);
            this.deben += bonus;
            sound.playStunt();
            this._showStuntPopup(`STUNT JUMP: ${this.player.launchedRampName}! +${bonus} DEBEN`);
          }
          this.player.airborneTime = 0;
          this.player.launchedRampName = null;
          v.pos.y = groundY;
          v.vel.y = 0;
          v.grounded = true;

          // Launch upward when speeding off a stunt ramp peak!
          if (onStuntRamp && v.pos.y > onStuntRamp.topY * 0.68 && v.speed > 13) {
            v.vel.y = Math.min(16, v.speed * 0.62);
            v.grounded = false;
            this.player.launchedRampName = onStuntRamp.name;
            sound.playJump();
          }
        } else {
          v.grounded = false;
          this.player.airborneTime += dt;
        }

        // Ram enemies & smash pots/crates at speed!
        if (Math.abs(v.speed) > 9) {
          this._smashNearbyPotsAndCrates(v.pos, 2.5);
          for (const e of this.enemies) {
            if (e.dead) continue;
            if (e.pos.distanceTo(v.pos) < e.radius + 1.8) {
              e.hp -= 55;
              const push = e.pos.clone().sub(v.pos).setY(0).normalize();
              e.vel.x += push.x * 18;
              e.vel.z += push.z * 18;
              e.vel.y = 8;
              sound.playHit();
              this._spawnBurst(e.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xffcf54, 10);
              if (e.hp <= 0) this._banishEnemy(e);
            }
          }
        }
      } else if (v.loopIdx >= 0) {
        // NPC Servant driving around the ancient city road loop!
        const loop = this.world.roadLoops[v.loopIdx];
        const target = loop[v.wpIdx];
        const toTarget = target.clone().sub(v.pos);
        toTarget.y = 0;
        if (toTarget.length() < 3.8) {
          v.wpIdx = (v.wpIdx + 1) % loop.length;
        } else {
          const desiredYaw = Math.atan2(toTarget.x, toTarget.z);
          let diff = desiredYaw - v.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          v.yaw += diff * Math.min(1, dt * 4);
          v.speed = THREE.MathUtils.lerp(v.speed, 7.2, dt * 3);
          v.pos.x += Math.sin(v.yaw) * v.speed * dt;
          v.pos.z += Math.cos(v.yaw) * v.speed * dt;
          v.pos.y = this.world.getGroundHeight(v.pos.x, v.pos.z, v.pos.y);
        }
      } else {
        // Parked vehicle glides smoothly to halt
        v.speed *= Math.max(0, 1 - dt * 5);
        v.pos.x += Math.sin(v.yaw) * v.speed * dt;
        v.pos.z += Math.cos(v.yaw) * v.speed * dt;
        v.pos.y = this.world.getGroundHeight(v.pos.x, v.pos.z, v.pos.y);
      }

      v.model.root.position.copy(v.pos);
      v.model.root.rotation.y = v.yaw;
      v.model.animate(this.time, v.speed);
    }
  }

  _updateEnemies(dt) {
    const playerPos = this.player.vehicle ? this.player.vehicle.pos : this.player.pos;

    for (const e of this.enemies) {
      if (e.dead) continue;
      e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      const toPlayer = playerPos.clone().sub(e.pos);
      toPlayer.y = 0;
      const dist = toPlayer.length();
      const aggroRange = e.isPatrol ? 55 : e.missionTag ? 42 : 20;

      let moving = false;
      if (dist < aggroRange && dist > e.radius + 1.0) {
        toPlayer.normalize();
        e.vel.x = THREE.MathUtils.lerp(e.vel.x, toPlayer.x * e.speed, dt * 5);
        e.vel.z = THREE.MathUtils.lerp(e.vel.z, toPlayer.z * e.speed, dt * 5);
        e.yaw = Math.atan2(toPlayer.x, toPlayer.z);
        moving = true;
      } else if (dist <= e.radius + 1.15 && e.attackCooldown <= 0) {
        // Bite / spear strike!
        e.attackCooldown = 1.15;
        if (!this.player.vehicle && this.player.invulnTimer <= 0) {
          this._damagePlayer(e.damage);
        }
      } else {
        // Idle wander near home
        e.vel.x *= Math.max(0, 1 - dt * 5);
        e.vel.z *= Math.max(0, 1 - dt * 5);
      }

      e.vel.y -= 24 * dt;
      e.pos.addScaledVector(e.vel, dt);
      this.world.resolveHorizontalCollision(e.pos, e.radius * 0.7);
      const gy = this.world.getGroundHeight(e.pos.x, e.pos.z, e.pos.y);
      if (e.pos.y <= gy) {
        e.pos.y = gy;
        e.vel.y = 0;
      }

      e.model.root.position.copy(e.pos);
      e.model.root.rotation.y = e.yaw;
      e.model.animate(this.time, moving);
    }

    // Prune dead enemies array periodically
    if (this.enemies.length > 60) {
      this.enemies = this.enemies.filter((e) => !e.dead);
    }
  }

  _damagePlayer(amount) {
    this.player.hp = Math.max(0, this.player.hp - amount);
    this.player.invulnTimer = 0.65;
    sound.playDamage();
    this._spawnFloatingText(this.player.pos.clone().add(new THREE.Vector3(0, 2, 0)), `-${amount}`, '#ff5247');

    if (this.player.hp <= 0) {
      // PAW-STED! Respawn at Temple Plaza with full HP (just like GTA!)
      this.player.hp = this.player.maxHp;
      this.player.sun = this.player.maxSun;
      this.wantedHeat = 0;
      this.deben = Math.max(0, this.deben - 50);
      this.player.pos.set(0, 0.2, 8);
      this.player.vel.set(0, 0, 0);
      this._showBigBanner('PAW-STED!', 'REVIVED AT GREAT TEMPLE PLAZA • -50 DEBEN', true);
    }
  }

  _updateCitizens(dt) {
    const playerPos = this.player.vehicle ? this.player.vehicle.pos : this.player.pos;
    for (const c of this.citizens) {
      c.tributeCooldown = Math.max(0, c.tributeCooldown - dt);
      if (c.bowTimer > 0) {
        c.bowTimer -= dt;
        const toP = playerPos.clone().sub(c.pos);
        c.yaw = Math.atan2(toP.x, toP.z);
        c.model.root.rotation.y = c.yaw;
        c.model.animate(this.time, 0, true);
        continue;
      }

      c.wanderTimer -= dt;
      if (c.wanderTimer <= 0) {
        c.wanderTimer = 3 + Math.random() * 4;
        const toHome = c.home.clone().sub(c.pos);
        if (toHome.length() > 12) {
          c.yaw = Math.atan2(toHome.x, toHome.z);
        } else {
          c.yaw = Math.random() * Math.PI * 2;
        }
      }
      const speed = 2.6;
      c.pos.x += Math.sin(c.yaw) * speed * dt;
      c.pos.z += Math.cos(c.yaw) * speed * dt;
      this.world.resolveHorizontalCollision(c.pos, 0.55);
      c.pos.y = this.world.getGroundHeight(c.pos.x, c.pos.z, c.pos.y);
      c.model.root.position.copy(c.pos);
      c.model.root.rotation.y = c.yaw;
      c.model.animate(this.time, speed, false);
    }
  }

  _updateWantedSystem(dt) {
    if (this.wantedHeat <= 0) return;

    this.heatDecayTimer -= dt;
    if (this.heatDecayTimer <= 0) {
      this.wantedHeat = Math.max(0, this.wantedHeat - dt * 0.25);
    }

    const stars = Math.ceil(this.wantedHeat);
    const activePatrols = this.enemies.filter((e) => !e.dead && e.isPatrol).length;
    this.patrolSpawnTimer -= dt;

    if (stars >= 1 && activePatrols < Math.min(5, stars + 1) && this.patrolSpawnTimer <= 0) {
      this.patrolSpawnTimer = 8.5;
      const pPos = this.player.vehicle ? this.player.vehicle.pos : this.player.pos;
      const angle = Math.random() * Math.PI * 2;
      const spawnPos = new THREE.Vector3(
        THREE.MathUtils.clamp(pPos.x + Math.cos(angle) * 28, -62, 110),
        0,
        THREE.MathUtils.clamp(pPos.z + Math.sin(angle) * 28, -110, 110)
      );
      const kind = Math.random() < 0.5 ? 'guard' : 'dog';
      this._spawnEnemy(kind, spawnPos, { variant: 'jackal', isPatrol: true });
    }
  }

  _updateCollectibles() {
    const pPos = this.player.vehicle ? this.player.vehicle.pos : this.player.pos;
    for (const s of this.world.scarabs) {
      if (s.collected) continue;
      if (pPos.distanceTo(s.pos) < 2.2) {
        s.collected = true;
        s.mesh.visible = false;
        this.scarabsCollected++;
        this.deben += 75;
        sound.playCoin();
        this._spawnBurst(s.pos, 0x33fff2, 16);
        this._showStuntPopup(`GOLDEN SCARAB ${this.scarabsCollected}/20! +75 DEBEN`);
      }
    }
  }

  _updateParticlesAndWaves(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vel.y -= 18 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.rotation.x += 5 * dt;
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life / pt.maxLife));
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      const k = sw.age / sw.maxAge;
      sw.mesh.scale.setScalar(1 + k * sw.maxScale);
      sw.mesh.material.opacity = Math.max(0, 1 - k);
      if (sw.age >= sw.maxAge) {
        this.scene.remove(sw.mesh);
        this.shockwaves.splice(i, 1);
      }
    }
  }

  _spawnBurst(pos, color, count = 10) {
    const mat = new THREE.MeshBasicMaterial({ color });
    const geo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 10, 3 + Math.random() * 7, (Math.random() - 0.5) * 10),
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
      });
    }
  }

  _getPlayableCameraPos() {
    const target = this.player.vehicle ? this.player.vehicle.pos : this.player.pos;
    const dist = this.player.vehicle ? 11.4 : this.camDist;
    const horiz = Math.cos(this.camPitch) * dist;
    const vert = Math.sin(this.camPitch) * dist + 1.8;
    return new THREE.Vector3(
      target.x + Math.sin(this.camYaw) * horiz,
      target.y + vert,
      target.z + Math.cos(this.camYaw) * horiz
    );
  }

  _updateCamera(dt) {
    // Smooth GTA-style auto-follow behind vehicle while driving forward
    if (this.player.vehicle && Math.abs(this.player.vehicle.speed) > 3 && !this.pointerLocked) {
      const targetYaw = this.player.vehicle.yaw + Math.PI;
      let diff = targetYaw - this.camYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.camYaw += diff * Math.min(1, dt * 3.2);
    }
    const target = this.player.vehicle ? this.player.vehicle.pos : this.player.pos;
    const desired = this._getPlayableCameraPos();
    // Prevent camera from dipping underground
    desired.y = Math.max(desired.y, this.world.getGroundHeight(desired.x, desired.z, desired.y) + 1.0);
    this.camera.position.lerp(desired, Math.min(1, dt * 11));
    this.camera.lookAt(target.x, target.y + 1.45, target.z);
  }

  // ==================== HUD, PROMPTS & MINIMAP ====================
  _showSubtitle(text, dur = 4.2) {
    this.ui.subtitleBox.textContent = text;
    this.ui.subtitleBox.classList.remove('hidden');
    this.subtitleTimer = dur;
  }

  _showBigBanner(title, sub, danger = false) {
    this.ui.bigBannerTitle.textContent = title;
    this.ui.bigBannerTitle.classList.toggle('danger', danger);
    this.ui.bigBannerSub.textContent = sub;
    this.ui.bigBanner.classList.remove('hidden');
    this.bannerTimer = 3.4;
  }

  _showStuntPopup(text) {
    this.ui.stuntPopup.textContent = text;
    this.ui.stuntPopup.classList.remove('hidden');
    this.stuntPopupTimer = 2.8;
  }

  _spawnFloatingText(worldPos, text, color = '#ffe87c') {
    const proj = worldPos.clone().project(this.camera);
    if (proj.z > 1) return;
    const x = (proj.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-proj.y * 0.5 + 0.5) * window.innerHeight;
    const el = document.createElement('div');
    el.className = 'floating-text';
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  _updateHUD(dt) {
    const p = this.player;
    this.ui.hpBar.style.width = `${(p.hp / p.maxHp) * 100}%`;
    this.ui.hpText.textContent = Math.ceil(p.hp);
    this.ui.sunBar.style.width = `${(p.sun / p.maxSun) * 100}%`;
    this.ui.sunText.textContent = Math.floor(p.sun);

    const pos = p.vehicle ? p.vehicle.pos : p.pos;
    this.ui.district.textContent = this.world.getDistrictName(pos.x, pos.z);
    this.ui.deben.textContent = this.deben;
    this.ui.dogsBanished.textContent = `${this.dogsBanished} / ${this.dogsGoal}`;
    this.ui.scarabs.textContent = `${this.scarabsCollected} / ${this.world.scarabs.length}`;

    const stars = Math.ceil(this.wantedHeat);
    this.ui.wantedEyes.forEach((eye, idx) => {
      eye.classList.toggle('active', idx < stars);
    });

    // Vehicle HUD
    if (p.vehicle) {
      this.ui.vehicleHud.classList.remove('hidden');
      this.ui.vehicleName.textContent = p.vehicle.name;
      this.ui.vehicleSpeed.textContent = Math.round(Math.abs(p.vehicle.speed) * 2.4);
    } else {
      this.ui.vehicleHud.classList.add('hidden');
    }

    // Contextual Interact Prompt
    let promptText = '';
    if (!p.vehicle) {
      if (p.pos.distanceTo(this.world.shrinePos) < 5.6) {
        promptText = 'Press <kbd>E</kbd> — Pay-n-Purr Shrine (Clear Heat & Full Heal)';
      } else if (!this.activeMission && !this.activeActivity) {
        for (const mb of this.missionBeacons) {
          if (p.pos.distanceTo(mb.mission.beaconPos) < 4.8) {
            const doneTag = this.completedMissions.has(mb.mission.id) ? ' (Replay)' : '';
            promptText = `Press <kbd>E</kbd> — Start <strong>${mb.mission.title}</strong>${doneTag}`;
            break;
          }
        }
        if (!promptText) {
          for (const ab of this.activityBeacons) {
            if (p.pos.distanceTo(ab.activity.beaconPos) < 4.8) {
              promptText = `Press <kbd>E</kbd> — Start Free-Roam Activity: <strong>${ab.activity.title}</strong>`;
              break;
            }
          }
        }
      }
      if (!promptText) {
        for (const v of this.vehicles) {
          if (p.pos.distanceTo(v.pos) < 5.4) {
            promptText = `Press <kbd>E</kbd> — Commandeer <strong>${v.name}</strong>`;
            break;
          }
        }
      }
    }

    if (promptText) {
      this.ui.interactPrompt.innerHTML = promptText;
      this.ui.interactPrompt.classList.remove('hidden');
    } else {
      this.ui.interactPrompt.classList.add('hidden');
    }

    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) this.ui.subtitleBox.classList.add('hidden');
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.ui.bigBanner.classList.add('hidden');
    }
    if (this.stuntPopupTimer > 0) {
      this.stuntPopupTimer -= dt;
      if (this.stuntPopupTimer <= 0) this.ui.stuntPopup.classList.add('hidden');
    }
  }

  _drawMinimap() {
    const ctx = this.minimapCtx;
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = 0.85; // pixels per world unit

    const pPos = this.player.vehicle ? this.player.vehicle.pos : this.player.pos;
    // Rotate radar so camera forward is always UP!
    const rot = this.camYaw;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#c2a063';
    ctx.fillRect(0, 0, w, h);

    const toMini = (wx, wz) => {
      const dx = wx - pPos.x;
      const dz = wz - pPos.z;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const rx = dx * cos - dz * sin;
      const rz = dx * sin + dz * cos;
      return [cx + rx * scale, cy + rz * scale];
    };

    ctx.save();
    // Draw Nile River band (West: x < -74)
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.translate(-pPos.x, -pPos.z);

    // Nile water
    ctx.fillStyle = '#198b94';
    ctx.fillRect(-165, -180, 91, 360);

    // Roads
    ctx.fillStyle = '#8f7245';
    ctx.fillRect(-7, -120, 14, 240);
    ctx.fillRect(-72, -7, 180, 14);
    ctx.fillRect(-58, -110, 12, 220);
    ctx.fillRect(62, -100, 12, 200);
    ctx.fillRect(-60, -84, 136, 12);
    ctx.fillRect(-60, 68, 136, 12);

    // Buildings
    ctx.fillStyle = '#5e4526';
    for (const c of this.world.colliders) {
      ctx.fillRect(c.minX, c.minZ, c.maxX - c.minX, c.maxZ - c.minZ);
    }
    ctx.restore();

    // Helper for blips
    const drawBlip = (wx, wz, color, r = 4) => {
      const [mx, my] = toMini(wx, wz);
      const d = Math.hypot(mx - cx, my - cy);
      let bx = mx;
      let by = my;
      if (d > cx - 10) {
        bx = cx + ((mx - cx) / d) * (cx - 10);
        by = cy + ((my - cy) / d) * (cx - 10);
      }
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };

    // Pay-n-Purr Shrine
    drawBlip(this.world.shrinePos.x, this.world.shrinePos.z, '#33fff2', 4.5);

    // Vehicles (cyan)
    for (const v of this.vehicles) {
      if (v !== this.player.vehicle) drawBlip(v.pos.x, v.pos.z, '#29e0d6', 3.2);
    }

    // Story Missions (gold) & Activities (green)
    if (!this.activeMission && !this.activeActivity) {
      for (const mb of this.missionBeacons) {
        drawBlip(mb.mission.beaconPos.x, mb.mission.beaconPos.z, '#ffd44d', 5.2);
      }
      for (const ab of this.activityBeacons) {
        drawBlip(ab.activity.beaconPos.x, ab.activity.beaconPos.z, '#5be376', 4.5);
      }
    }

    // Active Mission Checkpoint or Crates
    if (this.activeMission?.data.type === 'chariot_blitz') {
      const cp = this.activeMission.data.checkpoints[this.activeMission.checkpointIdx];
      if (cp) drawBlip(cp.x, cp.z, '#fff275', 6);
      for (const c of this.missionCrates) {
        if (!c.broken) drawBlip(c.pos.x, c.pos.z, '#ff9838', 4);
      }
    }
    if (this.activeActivity?.data.kind === 'parkour') {
      const rg = this.activeActivity.data.rings[this.activeActivity.score];
      if (rg) drawBlip(rg.x, rg.z, '#5be376', 6);
    }

    // Enemies (red)
    for (const e of this.enemies) {
      if (!e.dead) {
        drawBlip(e.pos.x, e.pos.z, e.variant === 'boss' ? '#ff2988' : '#ff473d', e.missionTag ? 4.8 : 3.4);
      }
    }

    // Center Player Arrow (Basti)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#121826';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Update North Compass indicator around the circular frame
    const nAngle = rot - Math.PI / 2;
    const rad = 82;
    const nx = 94 + Math.cos(nAngle) * rad;
    const ny = 94 + Math.sin(nAngle) * rad;
    this.ui.minimapNorth.style.left = `${nx}px`;
    this.ui.minimapNorth.style.top = `${ny}px`;
    this.ui.minimapNorth.style.transform = 'translate(-50%, -50%)';
  }
}

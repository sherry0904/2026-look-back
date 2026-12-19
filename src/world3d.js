import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import gsap from "gsap";
import { createNangangRoomDiorama } from "./roomBuilder3d.js";

export const LANDMARKS = [
  {
    id: "room",
    x: 12,
    date: "2025.11 – 2026.01",
    title: "南港社宅新家",
    speaker: "B",
    prompt: "哇！空蕩蕩的新家到了！捲尺準備好了沒，快進去把家填滿吧！",
    btnText: "拎著捲尺進新家 ➔",
    clearedSpeaker: "A",
    clearedPrompt: "佈置完真的超溫馨！走吧，我們繼續開往二月～",
    clearedBtnText: null,
  },
  {
    id: "lego",
    x: 30,
    date: "2026.02.13",
    title: "四週年雙人樂高",
    speaker: "B",
    prompt: "欸真的耶！那兩位戴墨鏡穿聖誕毛衣的是誰啦，快下車幫我們換回原本的樣子！",
    btnText: "進去換回本尊 ➔",
    clearedSpeaker: "A",
    clearedPrompt: "哈哈終於變回我們兩個了！下一站出發囉～",
    clearedBtnText: null,
  },
  {
    id: "pmp",
    x: 48,
    date: "2026.02 – 2026.04",
    title: "PMP 黃昏書桌",
    speaker: "A",
    prompt: "嗚哇，讀書會跟題庫全砸過來了！先灌一杯咖啡再上！",
    btnText: "坐上書桌迎戰 ➔",
    clearedSpeaker: "B",
    clearedPrompt: "那兩個月真的辛苦了！繼續往前開往八月吧～",
    clearedBtnText: null,
  },
  {
    id: "august",
    x: 66,
    date: "2026.08",
    title: "八月守護夜",
    speaker: "B",
    prompt: "那幾晚看你那麼不舒服真的超心疼，還好我們一起撐過來了。",
    btnText: "進入八月守護夜 ➔",
    clearedSpeaker: "A",
    clearedPrompt: "平安健康真的最重要！康復後我們飛去濟州島兜風吧～",
    clearedBtnText: null,
  },
  {
    id: "jeju",
    x: 84,
    date: "2026.09.12 – 09.17",
    title: "濟州島海風自駕",
    speaker: "B",
    prompt: "安啦！妹妹們都很乖跟著走～前面就是 9.81 賽道，踩油門出發囉！",
    btnText: "進濟州島開跑 ➔",
    clearedSpeaker: "A",
    clearedPrompt: "濟州島真的超好玩！載著滿滿回憶，繼續往秋冬前進吧～",
    clearedBtnText: null,
  },
  {
    id: "cozy",
    x: 102,
    date: "2026.10 – 2026.12",
    title: "一個人的客廳，兩個人的燈",
    speaker: "B",
    prompt: "快到年底了，進來看看我們平常下班後的客廳吧！",
    btnText: "走進我們的客廳 ➔",
    clearedSpeaker: "A",
    clearedPrompt: "2027 行事曆一定幫你留好位子！最後一段路，開往 2027 終點站吧～",
    clearedBtnText: null,
  },
  {
    id: "finale",
    x: 120,
    date: "2027.01",
    title: "2027 新年啟程",
    speaker: "B",
    prompt: "2026 我們一起走了好多路！新的一年，我有個超棒的秘密企劃要送給你！",
    btnText: "拆開 2027 秘密企劃 ➔",
  },
];

// Vibrant, non-muddy sky & ocean palettes
const SKY_DAY = new THREE.Color(0x5ec2f2);
const SKY_SUNSET = new THREE.Color(0xf4976c);
const SKY_NIGHT = new THREE.Color(0x16224a);
const SKY_DAWN = new THREE.Color(0xf8b195);
const SKY_JEJU = new THREE.Color(0x38bdf8);
const SKY_COZY = new THREE.Color(0x2b3a67);

const OCEAN_DAY = new THREE.Color(0x1e88c9);
const OCEAN_SUNSET = new THREE.Color(0x3d5a80);
const OCEAN_NIGHT = new THREE.Color(0x0d1b38);
const OCEAN_DAWN = new THREE.Color(0x4b89ac);
const OCEAN_JEJU = new THREE.Color(0x06b6d4);
const OCEAN_COZY = new THREE.Color(0x1b2a4e);

const TEMP_SKY = new THREE.Color();
const TEMP_OCEAN = new THREE.Color();

export class World3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.mode = "title"; // 'title' | 'highway' | 'room' | 'pmp' | 'showcase' | 'finale'
    this.showcaseTargetId = null;
    this.truckX = 0;
    this.driveInput = { left: false, right: false };
    this.cleared = { room: false, lego: false, pmp: false, august: false, jeju: false, cozy: false };
    this.roomOrbitOffset = 0;
    this.augustDawnProgress = 0;

    // 3D Jeju 9.81 Coastal Racing state
    this.jejuActive = false;
    this.jejuCarX = 0;
    this.jejuSpeed = 16;
    this.jejuBoostTimer = 0;
    this.jejuTimeLeft = 18;
    this.jejuScore = 0;
    this.jejuSpawnTimer = 0;
    this.jejuItems = [];
    this.onJejuUpdate = null;
    this.onJejuHit = null;
    this.onJejuFinish = null;

    // 3D PMP mini-game state
    this.pmpActive = false;
    this.pmpPaddleX = 0;
    this.pmpOrbs = [];
    this.pmpSpawnTimer = 0;
    this.pmpTimeLeft = 10;
    this.pmpScore = 0;
    this.onPmpUpdate = null;
    this.onPmpFinish = null;
    this.onPmpHit = null;

    this.initRenderer();
    this.initLights();
    this.buildSkyOceanAndCity();
    this.buildHighway();
    this.buildCoupleCar();
    this.buildLandmarks();
    this.bindResize();

    this.clock = new THREE.Clock();
    this.lookAtTarget = new THREE.Vector3(8, 1.5, -2);
    this.flyToTitle(true);
    this.animate();
  }

  initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.background = SKY_DAY.clone();
    this.scene.fog = new THREE.FogExp2(0x5ec2f2, 0.0085);

    this.camera = new THREE.PerspectiveCamera(
      40,
      this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight),
      0.1,
      200
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
  }

  initLights() {
    this.hemiLight = new THREE.HemisphereLight(0xfffef8, 0x3a86ff, 1.1);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4d9, 1.65);
    this.sunLight.position.set(18, 28, 22);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 95;
    this.sunLight.shadow.camera.left = -35;
    this.sunLight.shadow.camera.right = 50;
    this.sunLight.shadow.camera.top = 25;
    this.sunLight.shadow.camera.bottom = -25;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  buildSkyOceanAndCity() {
    // 1. Shimmering Coastal Ocean Plane beneath the highway & islands (Eliminates gray void!)
    this.oceanMat = new THREE.MeshStandardMaterial({
      color: OCEAN_DAY.clone(),
      roughness: 0.22,
      metalness: 0.15,
    });
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(430, 220), this.oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(66, -3.4, -22);
    ocean.receiveShadow = false;
    this.scene.add(ocean);

    // Subtle animated white wave streaks on the ocean surface
    this.waveStreaks = [];
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.35,
    });
    for (let i = 0; i < 28; i++) {
      const wLen = 2.5 + (i % 4) * 1.4;
      const streak = new THREE.Mesh(new THREE.PlaneGeometry(wLen, 0.14), streakMat);
      streak.rotation.x = -Math.PI / 2;
      streak.position.set(-15 + i * 3.4, -3.36, -24 + ((i * 7) % 34));
      this.scene.add(streak);
      this.waveStreaks.push({ mesh: streak, speed: 0.4 + (i % 3) * 0.2 });
    }

    // 2. Fluffy 3D Floating Clouds
    this.clouds = [];
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    for (let i = 0; i < 16; i++) {
      const cloud = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const r = 0.85 + ((i + p) % 3) * 0.42;
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), cloudMat);
        sphere.position.set((p - 1) * 1.05, (p % 2) * 0.32, (p % 2) * 0.28);
        sphere.scale.set(1.25, 0.7, 0.9);
        cloud.add(sphere);
      }
      cloud.position.set(-14 + i * 5.2, 7.5 + (i % 4) * 2.1, -18 - (i % 3) * 6);
      this.scene.add(cloud);
      this.clouds.push({ group: cloud, speed: 0.18 + (i % 3) * 0.08 });
    }

    // 3. Distant Stylized Taipei 101 across the bay
    const t101 = new THREE.Group();
    t101.position.set(22, -3.4, -27);
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x5c9ead, roughness: 0.45 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });

    for (let i = 0; i < 7; i++) {
      const w = 2.6 - i * 0.14;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.65, w * 0.52, 2.2, 4), towerMat);
      seg.rotation.y = Math.PI / 4;
      seg.position.y = i * 2.15 + 1.5;
      t101.add(seg);

      const band = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.16, w * 0.82), trimMat);
      band.position.y = i * 2.15 + 2.3;
      t101.add(band);
    }
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 4.5, 6), trimMat);
    spire.position.y = 18.2;
    t101.add(spire);
    this.scene.add(t101);

    // 4. Warm Coastal Pastel Cityscape behind the bay
    const palette = [0xfff1e6, 0xe2ece9, 0xfde2e4, 0xdbe7f0, 0xf2e8cf];
    const winMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffd166,
      emissiveIntensity: 0.3,
    });

    for (let i = -2; i < 16; i++) {
      const bx = i * 4.6;
      // Keep Jeju Island (x = 84) and beyond 100% open turquoise ocean with zero city buildings!
      if (bx > 66) continue;
      const bh = 4.5 + ((i * 7) % 8);
      const bw = 2.4 + (i % 2) * 0.7;
      const bz = -19 - (i % 3) * 3.8;

      const bldg = new THREE.Mesh(
        new RoundedBoxGeometry(bw, bh, bw, 2, 0.08),
        new THREE.MeshStandardMaterial({ color: palette[Math.abs(i) % palette.length], roughness: 0.75 })
      );
      bldg.position.set(bx, bh / 2 - 3.4, bz);
      this.scene.add(bldg);

      for (let wy = 0; wy < Math.floor(bh / 1.9); wy++) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.58, 0.22, 0.08), winMat);
        win.position.set(bx, wy * 1.4 - 1.5, bz + bw / 2 + 0.02);
        this.scene.add(win);
      }
    }
  }

  buildHighway() {
    const roadGroup = new THREE.Group();
    const roadLen = 216;

    // Elevated Coastal Bridge Asphalt Deck (extends well beyond left/right viewport edges)
    const asphalt = new THREE.Mesh(
      new RoundedBoxGeometry(roadLen, 0.5, 4.4, 2, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x3b475c, roughness: 0.82 })
    );
    asphalt.position.set(64, -0.25, 0);
    asphalt.receiveShadow = true;
    roadGroup.add(asphalt);

    // Crisp White Side Guardrails
    const railMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    const railBack = new THREE.Mesh(new RoundedBoxGeometry(roadLen, 0.22, 0.16, 2, 0.04), railMat);
    railBack.position.set(64, 0.12, -2.12);
    railBack.castShadow = true;
    roadGroup.add(railBack);

    const railFront = railBack.clone();
    railFront.position.z = 2.12;
    roadGroup.add(railFront);

    // Warm Golden Lane Dashes
    const dashMat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.55 });
    for (let dx = -38; dx <= 160; dx += 3.2) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.025, 0.14), dashMat);
      dash.position.set(dx, 0.015, 0);
      roadGroup.add(dash);
    }

    // Bridge Support Pillars + Water Foam Rings
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
    const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
    for (let px = -36; px <= 156; px += 8) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 4.0, 12), pillarMat);
      pillar.position.set(px, -2.2, 0);
      roadGroup.add(pillar);

      const foam = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.92, 18), foamMat);
      foam.rotation.x = -Math.PI / 2;
      foam.position.set(px, -3.35, 0);
      roadGroup.add(foam);
    }

    // Lush Low-Poly Trees along the bridge
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8d5b4c, roughness: 0.85 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x52b788, roughness: 0.78 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x74c69d, roughness: 0.78 });

    for (let tx = -2; tx <= 132; tx += 7.5) {
      if (
        Math.abs(tx - 12) < 4.2 ||
        Math.abs(tx - 30) < 4.2 ||
        Math.abs(tx - 48) < 4.2 ||
        Math.abs(tx - 66) < 4.2 ||
        Math.abs(tx - 84) < 4.2 ||
        Math.abs(tx - 102) < 4.2 ||
        Math.abs(tx - 120) < 4.2
      ) continue;
      const tree = new THREE.Group();
      tree.position.set(tx, 0, -2.6);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 8), trunkMat);
      trunk.position.y = 0.45;
      trunk.castShadow = true;
      tree.add(trunk);

      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.68, 1),
        tx % 2 === 0 ? leafMat1 : leafMat2
      );
      crown.position.y = 1.35;
      crown.castShadow = true;
      tree.add(crown);

      roadGroup.add(tree);
    }

    this.scene.add(roadGroup);
  }

  /* =========================================
     OPTION A: CUTE 2-SEATER COUPLE ROAD-TRIP CONVERTIBLE
  ========================================= */
  buildCoupleCar() {
    this.truck = new THREE.Group();
    this.truck.position.set(0, 0, 0.35);

    this.truckBody = new THREE.Group();
    this.truck.add(this.truckBody);

    // Lower Retro Coral Body
    const lowerBody = new THREE.Mesh(
      new RoundedBoxGeometry(2.55, 0.56, 1.38, 4, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xff5a5f, roughness: 0.35, metalness: 0.08 })
    );
    lowerBody.position.set(0, 0.56, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    this.truckBody.add(lowerBody);

    // Creamy White Side Trim Band
    const creamTrim = new THREE.Mesh(
      new RoundedBoxGeometry(2.58, 0.16, 1.41, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.45 })
    );
    creamTrim.position.set(0, 0.62, 0);
    this.truckBody.add(creamTrim);

    // Open-Top Dark Interior Seat Well
    const interior = new THREE.Mesh(
      new RoundedBoxGeometry(1.15, 0.25, 1.12, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x3d2c2e, roughness: 0.9 })
    );
    interior.position.set(-0.08, 0.78, 0);
    this.truckBody.add(interior);

    // Tilted Windshield Frame + Glass
    const wsFrame = new THREE.Mesh(
      new RoundedBoxGeometry(0.1, 0.46, 1.24, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.4 })
    );
    wsFrame.position.set(0.54, 1.02, 0);
    wsFrame.rotation.z = 0.28;
    this.truckBody.add(wsFrame);

    const wsGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.36, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xbde0fe, roughness: 0.15, metalness: 0.3 })
    );
    wsGlass.position.set(0.54, 1.02, 0);
    wsGlass.rotation.z = 0.28;
    this.truckBody.add(wsGlass);

    // Cute Couple Sitting Side-by-Side inside the Convertible!
    this.passengers = new THREE.Group();
    this.truckBody.add(this.passengers);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde0c8, roughness: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.8 });

    [
      { z: -0.26, shirt: 0x38bdf8 }, // Partner 1 (Sky Blue)
      { z: 0.26, shirt: 0xffd166 },  // Partner 2 (Warm Yellow)
    ].forEach((p) => {
      const person = new THREE.Group();
      person.position.set(-0.02, 0.86, p.z);

      const torso = new THREE.Mesh(
        new RoundedBoxGeometry(0.28, 0.34, 0.32, 3, 0.08),
        new THREE.MeshStandardMaterial({ color: p.shirt, roughness: 0.75 })
      );
      torso.position.y = 0.14;
      torso.castShadow = true;
      person.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), skinMat);
      head.position.y = 0.46;
      head.castShadow = true;
      person.add(head);

      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.21, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        hairMat
      );
      hair.position.set(-0.02, 0.48, 0);
      person.add(hair);

      this.passengers.add(person);
    });

    // Rear Travel Suitcases strapped on the trunk!
    const bag1 = new THREE.Mesh(
      new RoundedBoxGeometry(0.46, 0.36, 0.62, 3, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.65 })
    );
    bag1.position.set(-0.92, 1.0, -0.18);
    bag1.castShadow = true;
    this.truckBody.add(bag1);

    const bag2 = new THREE.Mesh(
      new RoundedBoxGeometry(0.38, 0.28, 0.48, 3, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x2a9d8f, roughness: 0.65 })
    );
    bag2.position.set(-0.94, 1.0, 0.36);
    bag2.rotation.y = 0.22;
    bag2.castShadow = true;
    this.truckBody.add(bag2);

    // Chrome Bumpers & Cute Round Headlights
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.65, roughness: 0.25 });
    const frontBumper = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.16, 1.44, 2, 0.04), chromeMat);
    frontBumper.position.set(1.28, 0.38, 0);
    this.truckBody.add(frontBumper);

    const hlMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffe66d,
      emissiveIntensity: 1.4,
    });
    [-0.44, 0.44].forEach((hz) => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), hlMat);
      hl.position.set(1.26, 0.62, hz);
      this.truckBody.add(hl);
    });

    // 4 Whitewall Retro Tires
    this.wheels = [];
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.4 });

    [
      [-0.78, 0.28, 0.68],
      [-0.78, 0.28, -0.68],
      [0.78, 0.28, 0.68],
      [0.78, 0.28, -0.68],
    ].forEach(([wx, wy, wz]) => {
      const wheel = new THREE.Group();
      wheel.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 18), tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.castShadow = true;
      wheel.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 12), wallMat);
      hub.rotation.x = Math.PI / 2;
      wheel.add(hub);
      this.truck.add(wheel);
      this.wheels.push(wheel);
    });

    this.scene.add(this.truck);
  }

  buildLandmarks() {
    // 1. Nangang Miniature 3D Room Island at (12, 0, -6.8)
    this.nangangRoom = createNangangRoomDiorama(12, -6.8);
    this.scene.add(this.nangangRoom.group);

    // 2. 4th Anniversary Custom Couple LEGO Island at (30, 0, -6.8)
    this.buildLegoIsland(30, -6.8);

    // 3. PMP 3D Study Desk Island at (48, 0, -6.8)
    this.pmpGroup = new THREE.Group();
    this.pmpGroup.position.set(48, 0, -6.8);

    const pmpPlinth = new THREE.Mesh(
      new RoundedBoxGeometry(6.6, 0.9, 5.6, 4, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xe8dfd1, roughness: 0.78 })
    );
    pmpPlinth.position.y = -0.48;
    pmpPlinth.receiveShadow = true;
    this.pmpGroup.add(pmpPlinth);

    const pmpRim = new THREE.Mesh(
      new RoundedBoxGeometry(6.72, 0.16, 5.72, 3, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.7 })
    );
    pmpRim.position.y = -0.02;
    this.pmpGroup.add(pmpRim);

    const deskTop = new THREE.Mesh(
      new RoundedBoxGeometry(3.5, 0.14, 1.65, 3, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xb57c4a, roughness: 0.55 })
    );
    deskTop.position.set(0, 1.12, -0.8);
    deskTop.castShadow = true;
    this.pmpGroup.add(deskTop);

    [-1.5, 1.5].forEach((lx) => {
      const leg = new THREE.Mesh(
        new RoundedBoxGeometry(0.14, 1.1, 1.4, 2, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x475569 })
      );
      leg.position.set(lx, 0.56, -0.8);
      this.pmpGroup.add(leg);
    });

    const laptopBase = new THREE.Mesh(
      new RoundedBoxGeometry(0.95, 0.06, 0.68, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4 })
    );
    laptopBase.position.set(0, 1.22, -0.75);
    this.pmpGroup.add(laptopBase);

    const laptopScreen = new THREE.Mesh(
      new RoundedBoxGeometry(0.95, 0.64, 0.06, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.85 })
    );
    laptopScreen.position.set(0, 1.52, -1.08);
    laptopScreen.rotation.x = -0.15;
    this.pmpGroup.add(laptopScreen);

    [0xff5a5f, 0x4ea8de, 0xffd166].forEach((c, idx) => {
      const book = new THREE.Mesh(
        new RoundedBoxGeometry(0.64, 0.14, 0.48, 2, 0.02),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 })
      );
      book.position.set(-1.15, 1.26 + idx * 0.14, -0.75);
      book.rotation.y = idx * 0.18;
      book.castShadow = true;
      this.pmpGroup.add(book);
    });

    // Sleek Glowing Catcher Tray with Raised Side Rails (clean & unmistakable!)
    this.pmpPaddle = new THREE.Group();
    this.pmpPaddle.position.set(0, 0.48, 1.45);

    this.pmpTrayMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const tray = new THREE.Mesh(new RoundedBoxGeometry(1.85, 0.2, 0.68, 3, 0.08), this.pmpTrayMat);
    tray.castShadow = true;
    this.pmpPaddle.add(tray);

    // Bright glowing white-cyan raised edge rails so it looks like a sleek energy collector
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x7dd3fc,
      emissiveIntensity: 1.0,
    });
    const railLeft = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.26, 0.68, 2, 0.03), railMat);
    railLeft.position.set(-0.9, 0.08, 0);
    this.pmpPaddle.add(railLeft);
    const railRight = railLeft.clone();
    railRight.position.x = 0.9;
    this.pmpPaddle.add(railRight);
    const railBack = new THREE.Mesh(new RoundedBoxGeometry(1.86, 0.22, 0.1, 2, 0.03), railMat);
    railBack.position.set(0, 0.08, -0.32);
    this.pmpPaddle.add(railBack);

    // Subtle "◀ 移動接住 ▶" guide sprite attached to catcher (shown only once game starts)
    this.pmpGuideSprite = this.makeTokenLabelSprite("◀ 移動接住 ▶", true);
    this.pmpGuideSprite.position.set(0, -0.42, 0.35);
    this.pmpGuideSprite.scale.set(1.5, 0.48, 1);
    this.pmpGuideSprite.visible = false;
    this.pmpPaddle.add(this.pmpGuideSprite);

    this.pmpGroup.add(this.pmpPaddle);

    this.pmpOrbsLayer = new THREE.Group();
    this.pmpGroup.add(this.pmpOrbsLayer);
    this.scene.add(this.pmpGroup);

    // 4. August Guardian Night Island at (66, 0, -6.8)
    this.buildAugustIsland(66, -6.8);

    // 5. Jeju Island 9.81 Coastal Racing Island at (84, 0, -6.8)
    this.buildJejuIsland(84, -6.8);

    // 6. Cozy Living Room Island (一個人的客廳，兩個人的燈) at (102, 0, -6.8)
    this.buildCozyIsland(102, -6.8);

    // 7. 2027 Golden New Year Portal Island at (120, 0, -5.8)
    this.portalGroup = new THREE.Group();
    this.portalGroup.position.set(120, 0, -5.8);

    const portalBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 3.2, 0.6, 28),
      new THREE.MeshStandardMaterial({ color: 0x26325b, roughness: 0.5 })
    );
    portalBase.position.y = -0.3;
    this.portalGroup.add(portalBase);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffe66d,
      emissive: 0xffb703,
      emissiveIntensity: 1.2,
      metalness: 0.6,
      roughness: 0.25,
    });
    this.portalRingOuter = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.15, 16, 48), goldMat);
    this.portalRingOuter.position.y = 2.35;
    this.portalGroup.add(this.portalRingOuter);

    this.portalRingInner = new THREE.Mesh(
      new THREE.TorusGeometry(1.48, 0.08, 12, 36),
      new THREE.MeshStandardMaterial({ color: 0x4ea8de, emissive: 0x00f0ff, emissiveIntensity: 1.2 })
    );
    this.portalRingInner.position.y = 2.35;
    this.portalGroup.add(this.portalRingInner);

    this.sparkles = [];
    const sparkMat = new THREE.MeshStandardMaterial({
      color: 0xffe66d,
      emissive: 0xffd166,
      emissiveIntensity: 1.8,
    });
    for (let s = 0; s < 16; s++) {
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), sparkMat);
      const angle = (s / 16) * Math.PI * 2;
      sp.position.set(Math.cos(angle) * 2.6, 1.2 + (s % 4) * 0.8, Math.sin(angle) * 1.4);
      this.portalGroup.add(sp);
      this.sparkles.push({ mesh: sp, baseY: sp.position.y, phase: s * 0.6 });
    }

    const portalLight = new THREE.PointLight(0xffd166, 2.4, 16);
    portalLight.position.set(0, 2.4, 1.2);
    this.portalGroup.add(portalLight);

    this.fireworkLayer = new THREE.Group();
    this.portalGroup.add(this.fireworkLayer);
    this.fireworkParticles = [];

    this.scene.add(this.portalGroup);
  }

  /* =========================================
     STAGE 2: 2026.02.13 4TH ANNIVERSARY COUPLE LEGO ISLAND
  ========================================= */
  buildLegoIsland(cx, cz) {
    this.legoGroup = new THREE.Group();
    this.legoGroup.position.set(cx, 0, cz);
    this.legoComplete = false;
    this.legoParticles = [];

    // Soft bright LEGO display plinth
    const plinth = new THREE.Mesh(
      new RoundedBoxGeometry(7.2, 0.9, 5.4, 4, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.55 })
    );
    plinth.position.y = -0.48;
    plinth.receiveShadow = true;
    this.legoGroup.add(plinth);

    const turf = new THREE.Mesh(
      new RoundedBoxGeometry(6.8, 0.18, 5.0, 3, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78 })
    );
    turf.position.y = 0.06;
    turf.receiveShadow = true;
    this.legoGroup.add(turf);

    // Turntable group holding the white studded LEGO baseplate + all 4 snap-in parts!
    this.legoTurntable = new THREE.Group();
    this.legoTurntable.position.set(0, 0.16, 0.15);
    this.legoGroup.add(this.legoTurntable);

    // Crisp White Studded LEGO Baseplate (matches her real custom LEGO!)
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const basePlate = new THREE.Mesh(new RoundedBoxGeometry(5.6, 0.22, 2.6, 2, 0.04), whiteMat);
    basePlate.position.y = 0.11;
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    this.legoTurntable.add(basePlate);

    const studGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10);
    for (let sx = -2.4; sx <= 2.45; sx += 0.48) {
      for (let sz = -0.96; sz <= 0.98; sz += 0.48) {
        const stud = new THREE.Mesh(studGeo, whiteMat);
        stud.position.set(sx, 0.25, sz);
        this.legoTurntable.add(stud);
      }
    }

    // ---- PART 1: Couple BrickHeadz Bodies & Jackets ----
    const part1 = new THREE.Group();
    const navyDark = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.52 });
    const navyJacket = new THREE.MeshStandardMaterial({ color: 0x254e7a, roughness: 0.48 });
    const charcoal = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6 });

    // Boy (Center-Right, x = 0.35): Charcoal shoes + Deep Navy pants & quilted navy jacket!
    [-0.24, 0.24].forEach((lx) => {
      const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.2, 0.56, 2, 0.03), charcoal);
      shoe.position.set(0.35 + lx, 0.32, 0.08);
      const leg = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.62, 0.42, 2, 0.03), navyDark);
      leg.position.set(0.35 + lx, 0.72, 0);
      part1.add(shoe, leg);
    });
    const boyTorso = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.96, 0.68, 2, 0.05), navyJacket);
    boyTorso.position.set(0.35, 1.5, 0);
    boyTorso.castShadow = true;
    part1.add(boyTorso);
    const boyZip = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.86, 0.72, 2, 0.02), navyDark);
    boyZip.position.set(0.35, 1.5, 0);
    part1.add(boyZip);
    [-0.56, 0.56].forEach((ax) => {
      const arm = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.84, 0.36, 2, 0.04), navyJacket);
      arm.position.set(0.35 + ax, 1.44, 0);
      part1.add(arm);
    });

    // Girl (Right, x = 1.78): White sneakers + Black pants + B&W striped tee + Pastel-Pink Open Jacket!
    const pinkJacket = new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.45 });
    [-0.22, 0.22].forEach((lx) => {
      const sneaker = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.18, 0.54, 2, 0.03), whiteMat);
      sneaker.position.set(1.78 + lx, 0.31, 0.08);
      const leg = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.58, 0.4, 2, 0.03), charcoal);
      leg.position.set(1.78 + lx, 0.68, 0);
      part1.add(sneaker, leg);
    });
    const girlInner = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.9, 0.62, 2, 0.04), whiteMat);
    girlInner.position.set(1.78, 1.42, 0);
    girlInner.castShadow = true;
    part1.add(girlInner);
    for (let st = 0; st < 4; st++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.65), charcoal);
      stripe.position.set(1.78, 1.12 + st * 0.2, 0);
      part1.add(stripe);
    }
    [-0.36, 0.36].forEach((jx) => {
      const lapel = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.92, 0.68, 2, 0.04), pinkJacket);
      lapel.position.set(1.78 + jx, 1.42, 0);
      part1.add(lapel);
    });
    const jacketBack = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.92, 0.22, 2, 0.04), pinkJacket);
    jacketBack.position.set(1.78, 1.42, -0.24);
    part1.add(jacketBack);
    [-0.56, 0.56].forEach((ax) => {
      const arm = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.8, 0.34, 2, 0.04), pinkJacket);
      arm.position.set(1.78 + ax, 1.38, 0);
      part1.add(arm);
    });

    // ---- PART 2: Blocky BrickHeadz Heads + Signature Round Glasses + Black Brick Hair ----
    const part2 = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde0c8, roughness: 0.62 });
    const hairBlack = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
    const glassesMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.35 });

    const addBrickHead = (hx, hy, isGirl) => {
      const hGroup = new THREE.Group();
      hGroup.position.set(hx, hy, 0);
      const head = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.96, 0.96, 2, 0.07), skinMat);
      head.castShadow = true;
      hGroup.add(head);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      [-0.24, 0.24].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), eyeMat);
        eye.position.set(ex, -0.02, 0.48);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 20), glassesMat);
        rim.position.set(ex, -0.02, 0.51);
        hGroup.add(eye, rim);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.03), glassesMat);
      bridge.position.set(0, -0.02, 0.51);
      hGroup.add(bridge);

      const hairTop = new THREE.Mesh(new RoundedBoxGeometry(1.16, 0.34, 1.08, 2, 0.05), hairBlack);
      hairTop.position.set(0, 0.52, -0.02);
      hGroup.add(hairTop);
      const hairBack = new THREE.Mesh(
        new RoundedBoxGeometry(1.14, isGirl ? 1.24 : 0.84, 0.32, 2, 0.05),
        hairBlack
      );
      hairBack.position.set(0, isGirl ? -0.1 : 0.1, -0.44);
      hGroup.add(hairBack);

      if (isGirl) {
        [-0.56, 0.56].forEach((sx) => {
          const side = new THREE.Mesh(new RoundedBoxGeometry(0.2, 1.15, 0.86, 2, 0.04), hairBlack);
          side.position.set(sx, -0.06, -0.04);
          hGroup.add(side);
        });
        const bang = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.2, 0.16, 2, 0.03), hairBlack);
        bang.position.set(-0.08, 0.36, 0.46);
        hGroup.add(bang);
      } else {
        [-0.32, 0, 0.32].forEach((bx) => {
          const spike = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.22, 0.16, 2, 0.03), hairBlack);
          spike.position.set(bx, 0.34, 0.46);
          hGroup.add(spike);
        });
      }
      part2.add(hGroup);
    };

    addBrickHead(0.35, 2.48, false);
    addBrickHead(1.78, 2.36, true);

    // ---- PART 3: Brown Mini Fence + Stacked Red-and-White Gold-Ribbon Gift Boxes ----
    const part3 = new THREE.Group();
    const woodBrown = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.7 });
    for (let f = 0; f < 5; f++) {
      const post = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.56, 0.08, 2, 0.02), woodBrown);
      post.position.set(-2.15 + f * 0.34, 0.5, -0.68);
      part3.add(post);
    }
    const fenceRail = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.1, 0.06, 2, 0.02), woodBrown);
    fenceRail.position.set(-1.47, 0.52, -0.68);
    part3.add(fenceRail);

    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });

    const gBox1 = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.52, 0.85, 2, 0.04), whiteMat);
    gBox1.position.set(-1.3, 0.48, 0.12);
    gBox1.castShadow = true;
    const gStripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.26, 0.87), redMat);
    gStripe1.position.set(-1.3, 0.42, 0.12);
    const gRib1a = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.89), goldMat);
    gRib1a.position.set(-1.3, 0.48, 0.12);
    const gRib1b = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.55, 0.18), goldMat);
    gRib1b.position.set(-1.3, 0.48, 0.12);
    part3.add(gBox1, gStripe1, gRib1a, gRib1b);

    const gBox2 = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.38, 0.52, 2, 0.04), redMat);
    gBox2.position.set(-1.3, 0.93, 0.08);
    const gRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.4, 0.55), goldMat);
    gRib2.position.set(-1.3, 0.93, 0.08);
    const gBow = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.12, 0.18, 2, 0.03), goldMat);
    gBow.position.set(-1.3, 1.15, 0.08);
    part3.add(gBox2, gRib2, gBow);

    // ---- PART 4: Red LEGO Heart Stem + Mini Polaroid Photo Frame ----
    const part4 = new THREE.Group();
    const stem = new THREE.Mesh(new RoundedBoxGeometry(0.12, 1.15, 0.12, 2, 0.02), redMat);
    stem.position.set(-2.12, 0.82, 0.05);
    part4.add(stem);

    const heartG = new THREE.Group();
    heartG.position.set(-2.12, 1.48, 0.24);
    const hL = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.28, 0.22, 2, 0.06), redMat);
    hL.position.set(-0.14, 0.08, 0);
    const hR = hL.clone();
    hR.position.x = 0.14;
    const hB = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.34, 0.22, 2, 0.05), redMat);
    hB.rotation.z = Math.PI / 4;
    hB.position.set(0, -0.08, 0);
    heartG.add(hL, hR, hB);
    part4.add(heartG);

    const pFrame = new THREE.Mesh(new RoundedBoxGeometry(1.02, 1.22, 0.08, 2, 0.02), whiteMat);
    pFrame.position.set(-2.12, 2.15, -0.05);
    pFrame.rotation.y = 0.28;
    pFrame.castShadow = true;
    const pPhoto = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 0.82),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.25 })
    );
    pPhoto.position.set(-2.11, 2.26, 0.0);
    pPhoto.rotation.y = 0.28;
    part4.add(pFrame, pPhoto);

    // Combine Real Props (Fence + Stacked Gift Boxes + Red Heart + Mini Polaroid) into one rich "real" prop group!
    const realProps = new THREE.Group();
    realProps.add(part3, part4);

    // ---- FUNNY SWAP VARIANTS FOR MEMORY QUIZ (PLAYABLE LAUGHS!) ----
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
    const blackSuitMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
    const blondeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });

    // Body Wrong A: Red & Green Christmas Sweaters!
    const bodyXmas = new THREE.Group();
    [
      { x: 0.35, col: redMat, h: 0.96 },
      { x: 1.78, col: greenMat, h: 0.9 },
    ].forEach((b) => {
      [-0.22, 0.22].forEach((lx) => {
        const leg = new THREE.Mesh(new RoundedBoxGeometry(0.33, 0.72, 0.42, 2, 0.03), charcoal);
        leg.position.set(b.x + lx, 0.62, 0);
        bodyXmas.add(leg);
      });
      const torso = new THREE.Mesh(new RoundedBoxGeometry(0.9, b.h, 0.66, 2, 0.05), b.col);
      torso.position.set(b.x, 1.46, 0);
      torso.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.93, 0.16, 0.68), goldMat);
      stripe.position.set(b.x, 1.46, 0);
      bodyXmas.add(torso, stripe);
      [-0.55, 0.55].forEach((ax) => {
        const arm = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.8, 0.34, 2, 0.04), b.col);
        arm.position.set(b.x + ax, 1.4, 0);
        bodyXmas.add(arm);
      });
    });

    // Body Wrong B: All-Black Secret Agent Suits!
    const bodySuit = new THREE.Group();
    [0.35, 1.78].forEach((bx) => {
      [-0.22, 0.22].forEach((lx) => {
        const leg = new THREE.Mesh(new RoundedBoxGeometry(0.33, 0.72, 0.42, 2, 0.03), blackSuitMat);
        leg.position.set(bx + lx, 0.62, 0);
        bodySuit.add(leg);
      });
      const torso = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.94, 0.66, 2, 0.05), blackSuitMat);
      torso.position.set(bx, 1.48, 0);
      const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.5, 0.69), whiteMat);
      shirtV.position.set(bx, 1.66, 0);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.45, 0.71), redMat);
      tie.position.set(bx, 1.56, 0);
      bodySuit.add(torso, shirtV, tie);
      [-0.55, 0.55].forEach((ax) => {
        const arm = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.82, 0.34, 2, 0.04), blackSuitMat);
        arm.position.set(bx + ax, 1.42, 0);
        bodySuit.add(arm);
      });
    });

    // Head Wrong A: Real Two-Lens Wayfarer Sunglasses with White Glint (Zero censor bar!)
    const headShades = new THREE.Group();
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.65 });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    [
      { hx: 0.35, hy: 2.48, isGirl: false },
      { hx: 1.78, hy: 2.36, isGirl: true },
    ].forEach(({ hx, hy, isGirl }) => {
      const hg = new THREE.Group();
      hg.position.set(hx, hy, 0);
      hg.add(new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.96, 0.96, 2, 0.07), skinMat));
      // Two distinct rounded lenses + crisp diagonal white reflection glint + thin bridge!
      [-0.25, 0.25].forEach((lx) => {
        const frame = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.28, 0.09, 2, 0.06), lensMat);
        frame.position.set(lx, 0.0, 0.5);
        const glint = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.02), glintMat);
        glint.position.set(lx - 0.06, 0.06, 0.55);
        glint.rotation.z = 0.65;
        hg.add(frame, glint);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.07), lensMat);
      bridge.position.set(0, 0.04, 0.5);
      hg.add(bridge);

      const topH = new THREE.Mesh(new RoundedBoxGeometry(1.16, 0.34, 1.08, 2, 0.05), hairBlack);
      topH.position.set(0, 0.52, -0.02);
      const backH = new THREE.Mesh(new RoundedBoxGeometry(1.14, isGirl ? 1.24 : 0.84, 0.32, 2, 0.05), hairBlack);
      backH.position.set(0, isGirl ? -0.1 : 0.1, -0.44);
      hg.add(topH, backH);
      headShades.add(hg);
    });

    // Head Wrong B: Bright Blonde Hair + No Glasses!
    const headBlonde = new THREE.Group();
    [
      { hx: 0.35, hy: 2.48, isGirl: false },
      { hx: 1.78, hy: 2.36, isGirl: true },
    ].forEach(({ hx, hy, isGirl }) => {
      const hg = new THREE.Group();
      hg.position.set(hx, hy, 0);
      hg.add(new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.96, 0.96, 2, 0.07), skinMat));
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      [-0.24, 0.24].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), eyeMat);
        eye.position.set(ex, -0.02, 0.48);
        hg.add(eye);
      });
      const topH = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.36, 1.08, 2, 0.05), blondeMat);
      topH.position.set(0, 0.52, -0.02);
      const backH = new THREE.Mesh(new RoundedBoxGeometry(1.16, isGirl ? 1.24 : 0.84, 0.32, 2, 0.05), blondeMat);
      backH.position.set(0, isGirl ? -0.1 : 0.1, -0.44);
      hg.add(topH, backH);
      headBlonde.add(hg);
    });

    // Prop Wrong A: Giant Two-Tier Strawberry LEGO Birthday Cake!
    const propCake = new THREE.Group();
    const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.55, 16), whiteMat);
    c1.position.set(-1.55, 0.52, 0.05);
    const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.45, 16), pinkJacket);
    c2.position.set(-1.55, 1.02, 0.05);
    const cCand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 8), goldMat);
    cCand.position.set(-1.55, 1.4, 0.05);
    propCake.add(c1, c2, cCand);

    // Prop Wrong B: Super Cute Side-Angled LEGO T-Rex Dinosaur (snout, yellow belly, spikes, tiny arms, tail!)
    const propDino = new THREE.Group();
    const dinoPivot = new THREE.Group();
    dinoPivot.position.set(-1.55, 0.22, 0.05);
    dinoPivot.rotation.y = 0.72; // Angled in 3/4 profile so snout, spikes & tail are instantly recognizable!
    const dinoBellyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 });
    const dinoSpikeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });

    // Legs
    [-0.18, 0.18].forEach((lx) => {
      const dLeg = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.34, 0.28, 2, 0.03), greenMat);
      dLeg.position.set(lx, 0.17, 0);
      dinoPivot.add(dLeg);
    });
    // Body + Yellow Belly
    const dBody = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.62, 0.78, 2, 0.06), greenMat);
    dBody.position.set(0, 0.58, 0);
    const dBelly = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.46, 0.12, 2, 0.03), dinoBellyMat);
    dBelly.position.set(0, 0.54, 0.38);
    // Tiny T-Rex Arms
    [-0.3, 0.3].forEach((ax) => {
      const arm = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.14, 0.28, 2, 0.02), greenMat);
      arm.position.set(ax, 0.66, 0.36);
      dinoPivot.add(arm);
    });
    // Big Cute Snout & Head
    const dHead = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.44, 0.78, 2, 0.06), greenMat);
    dHead.position.set(0, 1.08, 0.28);
    const dEyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const dPupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    [-0.27, 0.27].forEach((ex) => {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), dEyeWhite);
      ew.position.set(ex, 1.16, 0.36);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), dPupilMat);
      ep.position.set(ex * 1.12, 1.16, 0.4);
      dinoPivot.add(ew, ep);
    });
    // Yellow Back Spikes + Wagging Tail
    [
      [0, 1.32, 0.02],
      [0, 1.02, -0.34],
      [0, 0.72, -0.56],
    ].forEach(([sx, sy, sz]) => {
      const sp = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.16, 0.16, 2, 0.03), dinoSpikeMat);
      sp.position.set(sx, sy, sz);
      dinoPivot.add(sp);
    });
    const dTail = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.28, 0.68, 2, 0.05), greenMat);
    dTail.position.set(0, 0.48, -0.62);
    dTail.rotation.x = 0.22;
    dinoPivot.add(dBody, dBelly, dHead, dTail);
    propDino.add(dinoPivot);

    this.legoSlots = {
      body: { real: part1, xmas: bodyXmas, suit: bodySuit },
      head: { real: part2, shades: headShades, blonde: headBlonde },
      prop: { real: realProps, cake: propCake, dino: propDino },
    };

    Object.entries(this.legoSlots).forEach(([slotName, variants]) => {
      Object.entries(variants).forEach(([k, g]) => {
        g.visible =
          (slotName === "body" && k === "xmas") ||
          (slotName === "head" && k === "shades") ||
          (slotName === "prop" && k === "dino");
        this.legoTurntable.add(g);
      });
    });

    this.legoFxLayer = new THREE.Group();
    this.legoGroup.add(this.legoFxLayer);
    this.scene.add(this.legoGroup);
  }

  resetLegoBuild() {
    this.legoComplete = false;
    if (this.legoTurntable) this.legoTurntable.rotation.y = 0.12;
    if (this.legoSlots) {
      Object.entries(this.legoSlots).forEach(([slotName, variants]) => {
        Object.entries(variants).forEach(([k, g]) => {
          gsap.killTweensOf(g.position);
          g.visible =
            (slotName === "body" && k === "xmas") ||
            (slotName === "head" && k === "shades") ||
            (slotName === "prop" && k === "dino");
          g.position.set(0, 0, 0);
        });
      });
    }
  }

  setLegoSlotVariant(slotName, variantKey, isCorrect = false) {
    const slot = this.legoSlots && this.legoSlots[slotName];
    if (!slot) return;
    Object.entries(slot).forEach(([k, g]) => {
      gsap.killTweensOf(g.position);
      g.visible = k === variantKey;
      g.position.set(0, 0, 0);
    });
    const active = slot[variantKey];
    if (!active) return;

    gsap.fromTo(active.position, { y: 2.2 }, { y: 0, duration: 0.45, ease: "bounce.out" });

    if (isCorrect) {
      const colors = [0xffd166, 0xf48fb1, 0x38bdf8, 0xef4444, 0xffffff];
      for (let i = 0; i < 20; i++) {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.09, 0.09),
          new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 1 })
        );
        mesh.position.set(slotName === "prop" ? -1.5 : 1.0, 1.7, 0.2);
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.0 + Math.random() * 1.8;
        this.legoFxLayer.add(mesh);
        this.legoParticles.push({
          mesh,
          vx: Math.cos(ang) * spd,
          vy: 1.8 + Math.random() * 2.0,
          vz: Math.sin(ang) * spd,
          life: 0.85 + Math.random() * 0.4,
          maxLife: 1.25,
        });
      }
    }
  }

  finishLegoShowcase() {
    this.legoComplete = true;
  }

  shakeLegoCouple() {
    if (!this.legoTurntable) return;
    const baseY = this.legoTurntable.rotation.y;
    gsap.killTweensOf(this.legoTurntable.rotation);
    gsap.killTweensOf(this.legoTurntable.position);
    const tl = gsap.timeline();
    tl.to(this.legoTurntable.position, { y: 0.28, duration: 0.09, ease: "power2.out" }, 0)
      .to(this.legoTurntable.position, { y: 0, duration: 0.24, ease: "bounce.out" }, 0.09)
      .to(this.legoTurntable.rotation, { y: baseY - 0.16, duration: 0.07, ease: "power1.inOut" }, 0)
      .to(this.legoTurntable.rotation, { y: baseY + 0.16, duration: 0.08, ease: "power1.inOut" }, 0.07)
      .to(this.legoTurntable.rotation, { y: baseY - 0.09, duration: 0.07, ease: "power1.inOut" }, 0.15)
      .to(this.legoTurntable.rotation, { y: baseY, duration: 0.1, ease: "power2.out" }, 0.22);
  }

  getLegoScreenPos() {
    const pos = new THREE.Vector3(30, 1.85, -6.8);
    pos.project(this.camera);
    return {
      x: (pos.x * 0.5 + 0.5) * this.canvas.clientWidth,
      y: (-pos.y * 0.5 + 0.5) * this.canvas.clientHeight,
    };
  }

  flyToLegoIsland() {
    this.mode = "transition";
    this.resetLegoBuild();
    gsap.to(this.camera.position, {
      x: 30 + 0.5,
      y: 4.95,
      z: -6.8 + 9.7,
      duration: 1.0,
      ease: "power3.inOut",
      onComplete: () => {
        this.mode = "lego";
      },
    });
    gsap.to(this.lookAtTarget, {
      x: 30,
      y: 1.05,
      z: -6.8 + 0.35,
      duration: 1.0,
      ease: "power3.inOut",
    });
  }

  buildAugustIsland(cx, cz) {
    this.augustGroup = new THREE.Group();
    this.augustGroup.position.set(cx, 0, cz);
    this.augObjects = {};

    // Island base plinth + soft twilight blue rim (wider to clearly separate Home vs ER!)
    const plinth = new THREE.Mesh(
      new RoundedBoxGeometry(7.8, 0.9, 5.8, 4, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x26324d, roughness: 0.78 })
    );
    plinth.position.y = -0.48;
    plinth.receiveShadow = true;
    this.augustGroup.add(plinth);

    // ZONE A (LEFT): Warm Wood Floor — Home Zone (溫暖的家)
    const homeFloor = new THREE.Mesh(
      new RoundedBoxGeometry(3.55, 0.18, 5.3, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xe6ccb2, roughness: 0.8 })
    );
    homeFloor.position.set(-1.82, 0.08, 0);
    homeFloor.receiveShadow = true;
    this.augustGroup.add(homeFloor);

    // Cozy cream rug under home sofa
    const homeRug = new THREE.Mesh(
      new RoundedBoxGeometry(2.3, 0.04, 1.85, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.95 })
    );
    homeRug.position.set(-1.85, 0.18, 0.95);
    this.augustGroup.add(homeRug);

    // ZONE B (RIGHT): Cool Clinical Tile Floor — Hospital ER Zone (凌晨急診室)
    const erFloor = new THREE.Mesh(
      new RoundedBoxGeometry(3.55, 0.18, 5.3, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.55 })
    );
    erFloor.position.set(1.82, 0.08, 0);
    erFloor.receiveShadow = true;
    this.augustGroup.add(erFloor);

    // Clear Center Zone Divider Rail
    const divider = new THREE.Mesh(
      new RoundedBoxGeometry(0.14, 0.65, 4.6, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 })
    );
    divider.position.set(0, 0.42, -0.2);
    divider.castShadow = true;
    this.augustGroup.add(divider);

    // ER Back Wall with Crisp 3D Red Cross Hospital Sign!
    const erWall = new THREE.Mesh(
      new RoundedBoxGeometry(3.35, 1.55, 0.16, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
    );
    erWall.position.set(1.82, 0.92, -2.42);
    erWall.receiveShadow = true;
    this.augustGroup.add(erWall);

    const crossMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.45,
    });
    const crossV = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.58, 0.08, 2, 0.02), crossMat);
    crossV.position.set(1.82, 1.15, -2.31);
    const crossH = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.18, 0.08, 2, 0.02), crossMat);
    crossH.position.set(1.82, 1.15, -2.31);
    this.augustGroup.add(crossV, crossH);

    // Home Back Accent Wall (Warm Cream)
    const homeWall = new THREE.Mesh(
      new RoundedBoxGeometry(3.35, 1.35, 0.16, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })
    );
    homeWall.position.set(-1.82, 0.82, -2.42);
    homeWall.receiveShadow = true;
    this.augustGroup.add(homeWall);

    // 1. HOME ZONE BACK-LEFT: Birthday Cake on Round Wood Table
    const cakeGroup = new THREE.Group();
    cakeGroup.position.set(-2.05, 0.18, -1.32);
    const bTable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.54, 0.08, 18),
      new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.6 })
    );
    bTable.position.y = 0.67;
    bTable.castShadow = true;
    cakeGroup.add(bTable);
    const bLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 0.67, 10),
      new THREE.MeshStandardMaterial({ color: 0x8d5b4c })
    );
    bLeg.position.y = 0.34;
    cakeGroup.add(bLeg);
    const cakeBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.33, 0.28, 16),
      new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.7 })
    );
    cakeBase.position.y = 0.85;
    cakeGroup.add(cakeBase);
    const frosting = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.09, 16),
      new THREE.MeshStandardMaterial({ color: 0xff8fa3, roughness: 0.6 })
    );
    frosting.position.y = 0.98;
    cakeGroup.add(frosting);
    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8),
      new THREE.MeshStandardMaterial({ color: 0xffe66d })
    );
    candle.position.y = 1.12;
    cakeGroup.add(candle);
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xffb703, emissive: 0xff9f1c, emissiveIntensity: 2.0 })
    );
    flame.position.y = 1.26;
    cakeGroup.add(flame);
    this.augustGroup.add(cakeGroup);
    this.augObjects.cake = { group: cakeGroup, yOffset: 1.65 };

    // 2. HOME ZONE FRONT-LEFT: White Home Recovery Sofa + Warm Dawn Floor Lamp
    const sofaGroup = new THREE.Group();
    sofaGroup.position.set(-1.82, 0.18, 0.95);
    const sofaMat = new THREE.MeshStandardMaterial({ color: 0xfaf6ef, roughness: 0.9 });
    const rSofa = new THREE.Mesh(new RoundedBoxGeometry(1.65, 0.42, 0.96, 3, 0.12), sofaMat);
    rSofa.position.y = 0.22;
    rSofa.castShadow = true;
    sofaGroup.add(rSofa);
    const rBack = new THREE.Mesh(new RoundedBoxGeometry(1.65, 0.66, 0.28, 3, 0.1), sofaMat);
    rBack.position.set(0, 0.56, -0.35);
    sofaGroup.add(rBack);
    this.augustGroup.add(sofaGroup);
    this.augObjects.sofa = { group: sofaGroup, yOffset: 1.45 };

    // Warm Home Floor Lamp beside the Sofa
    const lPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 1.85, 8),
      new THREE.MeshStandardMaterial({ color: 0xd4a373, metalness: 0.4 })
    );
    lPole.position.set(-3.08, 1.05, 0.25);
    this.augustGroup.add(lPole);

    this.augustLampShadeMat = new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0xffb703,
      emissiveIntensity: 0.45,
    });
    const lShade = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.38, 0.42, 16), this.augustLampShadeMat);
    lShade.position.set(-3.08, 2.0, 0.25);
    this.augustGroup.add(lShade);

    this.augustSofaLight = new THREE.PointLight(0xffcb77, 0.9, 12, 1.4);
    this.augustSofaLight.position.set(-2.3, 2.5, 0.3);
    this.augustGroup.add(this.augustSofaLight);

    // 3. ER ZONE CENTER-RIGHT: Elevated Upright Hospital Bed (床頭升到最高坐躺！)
    const bedGroup = new THREE.Group();
    bedGroup.position.set(1.42, 0.18, -0.15);
    const bedFrameMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const bedBase = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.36, 2.15, 3, 0.08), bedFrameMat);
    bedBase.position.y = 0.34;
    bedBase.castShadow = true;
    bedGroup.add(bedBase);

    // Raised Hospital Backrest (~65 deg upright so he SITS PROPPED UP, never flat!)
    const bedBackrest = new THREE.Mesh(new RoundedBoxGeometry(1.42, 1.08, 0.26, 3, 0.08), bedFrameMat);
    bedBackrest.position.set(0, 0.92, -0.78);
    bedBackrest.rotation.x = -0.32;
    bedBackrest.castShadow = true;
    bedGroup.add(bedBackrest);

    // Side safety rails (distinctly hospital ER bed!)
    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.55, roughness: 0.35 });
    [-0.75, 0.75].forEach((rx) => {
      const sideRail = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.26, 1.15, 2, 0.02), railMat);
      sideRail.position.set(rx, 0.62, 0.15);
      bedGroup.add(sideRail);
    });

    // Hospital Blue Blanket over Lower Half (legs)
    const blanket = new THREE.Mesh(
      new RoundedBoxGeometry(1.36, 0.24, 1.25, 3, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.85 })
    );
    blanket.position.set(0, 0.56, 0.42);
    blanket.castShadow = true;
    bedGroup.add(blanket);

    // Upright Pillow Propped Against Raised Backrest
    const pillow = new THREE.Mesh(
      new RoundedBoxGeometry(0.92, 0.5, 0.2, 3, 0.07),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })
    );
    pillow.position.set(0, 0.96, -0.6);
    pillow.rotation.x = -0.32;
    bedGroup.add(pillow);

    this.augustGroup.add(bedGroup);
    this.augObjects.bed = { group: bedGroup, yOffset: 1.7 };

    // 4. ER ZONE: IV Stand beside Raised Bed
    const ivGroup = new THREE.Group();
    ivGroup.position.set(0.48, 0.18, -1.15);
    const ivPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 2.1, 8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 })
    );
    ivPole.position.y = 1.05;
    ivGroup.add(ivPole);
    const ivBag = new THREE.Mesh(
      new RoundedBoxGeometry(0.22, 0.34, 0.1, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.55 })
    );
    ivBag.position.set(0.14, 1.85, 0);
    ivGroup.add(ivBag);
    this.augustGroup.add(ivGroup);
    this.augObjects.iv = { group: ivGroup, yOffset: 2.35 };

    // 5. ER ZONE: Wooden Companion Chair beside Bed
    const chairGroup = new THREE.Group();
    chairGroup.position.set(2.68, 0.18, -0.2);
    const chairMat = new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.7 });
    const cSeat = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.1, 0.56, 2, 0.03), chairMat);
    cSeat.position.y = 0.35;
    cSeat.castShadow = true;
    chairGroup.add(cSeat);
    const cBack = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.52, 0.56, 2, 0.03), chairMat);
    cBack.position.set(0.24, 0.62, 0);
    chairGroup.add(cBack);
    this.augustGroup.add(chairGroup);
    this.augObjects.chair = { group: chairGroup, yOffset: 1.35 };

    // 6. Dynamic Story Lights: Warm Home Party Spotlight + Urgent ER Strobe
    this.augPartyLight = new THREE.PointLight(0xffd166, 2.4, 8, 1.4);
    this.augPartyLight.position.set(-2.05, 2.35, -0.95);
    this.augustGroup.add(this.augPartyLight);

    this.augErStrobeLight = new THREE.PointLight(0xff2e54, 0, 11, 1.4);
    this.augErStrobeLight.position.set(1.55, 2.8, -0.15);
    this.augustGroup.add(this.augErStrobeLight);
    this.augErStrobeActive = false;

    // 7. Cute 3D Couple Characters on the Island (Matching the Convertible Passengers!)
    const makePerson = (shirtColor, isGirl = false) => {
      const g = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde0c8, roughness: 0.7 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.8 });
      const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 });

      const torso = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.44, 0.3, 3, 0.09), shirtMat);
      torso.position.y = 0.24;
      torso.castShadow = true;
      g.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
      head.position.y = 0.62;
      head.castShadow = true;
      g.add(head);

      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.255, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        hairMat
      );
      hair.position.set(0, 0.65, -0.02);
      g.add(hair);

      if (isGirl) {
        // Cute ponytail / back hair bob so the two are instantly distinguishable!
        const bob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), hairMat);
        bob.position.set(0, 0.56, -0.22);
        g.add(bob);
      }

      // Cute eyes facing +Z
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
      [-0.08, 0.08].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
        eye.position.set(ex, 0.63, 0.22);
        g.add(eye);
      });

      return g;
    };

    this.augBoy = makePerson(0x38bdf8, false);
    this.augGirl = makePerson(0xffd166, true);
    this.augustGroup.add(this.augBoy);
    this.augustGroup.add(this.augGirl);

    // Attachable Nose Gauze Pad on Boy's Face (progressively reddens if waiting at home!)
    this.augGauzeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.35,
    });
    this.augGauze = new THREE.Mesh(
      new RoundedBoxGeometry(0.22, 0.11, 0.07, 2, 0.02),
      this.augGauzeMat
    );
    this.augGauze.position.set(0, 0.56, 0.24);
    this.augGauze.visible = false;
    this.augBoy.add(this.augGauze);

    // Attachable Sky-Blue Ice Pack on Boy's Forehead
    this.augIcePack = new THREE.Group();
    const iceBag = new THREE.Mesh(
      new RoundedBoxGeometry(0.26, 0.14, 0.16, 3, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.55 })
    );
    const iceCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.05, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    iceCap.position.y = 0.08;
    this.augIcePack.add(iceBag, iceCap);
    this.augIcePack.position.set(0, 0.78, 0.16);
    this.augIcePack.visible = false;
    this.augBoy.add(this.augIcePack);

    // Cozy Home Recovery Blanket (shown when he sits upright on the white sofa!)
    this.augBlanket = new THREE.Mesh(
      new RoundedBoxGeometry(0.76, 0.22, 0.52, 3, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xfecdd3, roughness: 0.9 })
    );
    this.augBlanket.position.set(-2.12, 0.56, 1.05);
    this.augBlanket.visible = false;
    this.augustGroup.add(this.augBlanket);

    // Warm Glowing Floating Heart between them in ER Zone
    this.augHeart = new THREE.Group();
    const heartMat = new THREE.MeshStandardMaterial({
      color: 0xff5a5f,
      emissive: 0xff2e54,
      emissiveIntensity: 0.95,
      roughness: 0.3,
    });
    const hLeft = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), heartMat);
    hLeft.position.set(-0.08, 0.05, 0);
    const hRight = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), heartMat);
    hRight.position.set(0.08, 0.05, 0);
    const hBottom = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.24, 12), heartMat);
    hBottom.rotation.z = Math.PI;
    hBottom.position.set(0, -0.07, 0);
    this.augHeart.add(hLeft, hRight, hBottom);
    this.augHeart.position.set(2.05, 1.65, -0.35);
    this.augHeart.visible = false;
    this.augustGroup.add(this.augHeart);

    // Calming Expanding 3D Breath Halo Ring around Upright ER Bed
    this.augBreathRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.04, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 })
    );
    this.augBreathRing.rotation.x = Math.PI / 2;
    this.augBreathRing.position.set(1.42, 1.35, -0.45);
    this.augBreathRing.visible = false;
    this.augustGroup.add(this.augBreathRing);
    this.augBreathActive = false;

    // 3D Particle Burst Layer (Confetti / Ice Sparkles / Dawn Sparkles)
    this.augFxLayer = new THREE.Group();
    this.augustGroup.add(this.augFxLayer);
    this.augParticles = [];

    this.setAugustSceneStage("home-cake");
    this.scene.add(this.augustGroup);
  }

  spawnAugustBurst(localPos, colors, count = 18) {
    for (let i = 0; i < count; i++) {
      const col = colors[i % colors.length];
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.09, 0.09),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1 })
      );
      mesh.position.set(localPos.x, localPos.y, localPos.z);
      const angle = Math.random() * Math.PI * 2;
      const spd = 1.0 + Math.random() * 1.9;
      this.augFxLayer.add(mesh);
      this.augParticles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 1.8 + Math.random() * 2.2,
        vz: Math.sin(angle) * spd,
        life: 0.85 + Math.random() * 0.45,
        maxLife: 1.25,
      });
    }
  }

  moveAugCharPath(char, waypoints, finalRot, instant = false) {
    gsap.killTweensOf(char.position);
    gsap.killTweensOf(char.rotation);
    if (instant || waypoints.length === 0) {
      const last = waypoints[waypoints.length - 1];
      if (last) char.position.set(last.x, last.y, last.z);
      if (finalRot) char.rotation.set(finalRot.x, finalRot.y, finalRot.z);
      return;
    }
    const tl = gsap.timeline();
    waypoints.forEach((pt, idx) => {
      const dur = pt.dur ?? (idx === waypoints.length - 1 ? 0.36 : 0.28);
      tl.to(char.position, {
        x: pt.x,
        y: pt.y,
        z: pt.z,
        duration: dur,
        ease: idx === waypoints.length - 1 ? "power2.out" : "none",
      });
    });
    if (finalRot) {
      gsap.to(char.rotation, {
        x: finalRot.x,
        y: finalRot.y,
        z: finalRot.z,
        duration: 0.45,
        ease: "power2.out",
      });
    }
  }

  setAugustGauzeRedness(level) {
    if (!this.augGauzeMat) return;
    // 0 = clean white, 1 = light pink-red stain, 2 = soaked bright red, 3 = deep crimson emergency!
    const palettes = [
      { col: 0xffffff, em: 0xe2e8f0, inten: 0.35 },
      { col: 0xfca5a5, em: 0xf87171, inten: 0.38 },
      { col: 0xef4444, em: 0xdc2626, inten: 0.55 },
      { col: 0xb91c1c, em: 0xef4444, inten: 0.85 },
    ];
    const p = palettes[Math.max(0, Math.min(3, level))];
    this.augGauzeMat.color.setHex(p.col);
    this.augGauzeMat.emissive.setHex(p.em);
    this.augGauzeMat.emissiveIntensity = p.inten;
  }

  playAugustCakeAnim(choice) {
    if (choice === "A") {
      // Both jump happily together + colorful confetti!
      gsap.fromTo(this.augBoy.position, { y: 0.2 }, { y: 0.52, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" });
      gsap.fromTo(this.augGirl.position, { y: 0.2 }, { y: 0.52, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" });
      this.spawnAugustBurst({ x: -2.05, y: 1.5, z: -1.32 }, [0xff5a5f, 0xffd166, 0x38bdf8, 0x4ade80], 24);
    } else {
      // Girl leans in to sneak a bite of strawberry cream + playful spin + pink sparkles!
      gsap.to(this.augGirl.position, { x: -1.55, z: -1.1, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" });
      gsap.to(this.augGirl.rotation, { y: this.augGirl.rotation.y + Math.PI * 2, duration: 0.55, ease: "back.out(1.4)" });
      this.spawnAugustBurst({ x: -2.05, y: 1.45, z: -1.32 }, [0xff8fa3, 0xfff8eb, 0xffd166], 20);
    }
  }

  setAugustSceneStage(stageName, instant = false) {
    const prevStage = this.augStageName;
    this.augStageName = stageName;
    const isErAlert = stageName === "er-upright" || stageName === "er-ice" || stageName === "er-gauze-comfort";
    this.augErStrobeActive = isErAlert;
    this.augBreathActive = stageName === "er-breathe";

    if (this.augPartyLight) this.augPartyLight.intensity = stageName === "home-cake" ? 2.6 : 0.35;
    if (!this.augErStrobeActive && this.augErStrobeLight) this.augErStrobeLight.intensity = 0;

    if (this.augGauze) this.augGauze.visible = stageName !== "home-cake";
    if (this.augIcePack) {
      this.augIcePack.visible = stageName === "er-ice" || stageName === "er-companion" || stageName === "er-breathe";
    }
    if (this.augHeart) this.augHeart.visible = stageName === "er-companion" || stageName === "er-breathe";
    if (this.augBreathRing) this.augBreathRing.visible = stageName === "er-breathe";
    if (this.augBlanket) this.augBlanket.visible = stageName === "home-sofa-dawn";

    if (stageName === "home-cake") {
      this.setAugustGauzeRedness(0);
      // HOME ZONE: Both stand happily beside the pink birthday cake!
      this.moveAugCharPath(this.augBoy, [{ x: -2.75, y: 0.2, z: -0.78 }], { x: 0, y: 0.55, z: 0 }, instant);
      this.moveAugCharPath(this.augGirl, [{ x: -1.35, y: 0.2, z: -0.78 }], { x: 0, y: -0.55, z: 0 }, instant);
    } else if (stageName === "home-bleed") {
      // HOME ZONE: Walk cleanly AROUND the sofa (never through the backrest!), Boy sits upright on front seat!
      this.moveAugCharPath(
        this.augBoy,
        [
          { x: -0.62, y: 0.2, z: -0.2, dur: 0.26 },
          { x: -0.62, y: 0.2, z: 1.65, dur: 0.28 },
          { x: -2.12, y: 0.56, z: 1.02, dur: 0.34 },
        ],
        { x: 0, y: 0.15, z: 0 },
        instant
      );
      this.moveAugCharPath(
        this.augGirl,
        [
          { x: -0.62, y: 0.2, z: 0.35, dur: 0.26 },
          { x: -0.66, y: 0.2, z: 1.56, dur: 0.34 },
        ],
        { x: 0, y: -1.25, z: 0 },
        instant
      );
      this.spawnAugustBurst({ x: -2.12, y: 1.28, z: 1.05 }, [0xef4444, 0xfca5a5, 0xffffff], 14);
    } else if (stageName === "home-wait-fail") {
      // Tried waiting at home: Girl steps closer to change gauze, gauze flashes, then red alert bursts!
      gsap.to(this.augGirl.position, { x: -1.05, z: 1.48, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" });
      if (this.augGauze) {
        gsap.fromTo(this.augGauze.scale, { x: 1.6, y: 1.6, z: 1.6 }, { x: 1, y: 1, z: 1, duration: 0.4, ease: "elastic.out(1, 0.5)" });
      }
      this.bounceAugustObject("sofa");
      this.spawnAugustBurst({ x: -2.12, y: 1.28, z: 1.05 }, [0xffffff, 0xef4444, 0xf87171], 18);
    } else if (stageName === "er-upright") {
      // ER doctor replaces soaked gauze with fresh clean white gauze!
      this.setAugustGauzeRedness(0);
      // ER ZONE: Walk cleanly AROUND the front opening of the center divider (z = 2.05) into Hospital ER!
      this.moveAugCharPath(
        this.augBoy,
        [
          { x: -1.1, y: 0.2, z: 2.05, dur: 0.28 },
          { x: 1.42, y: 0.2, z: 2.05, dur: 0.32 },
          { x: 1.42, y: 0.72, z: -0.52, dur: 0.36 },
        ],
        { x: -0.24, y: 0, z: 0 },
        instant
      );
      this.moveAugCharPath(
        this.augGirl,
        [
          { x: 0.2, y: 0.2, z: 2.05, dur: 0.28 },
          { x: 2.52, y: 0.2, z: 1.6, dur: 0.28 },
          { x: 2.52, y: 0.2, z: 0.52, dur: 0.3 },
        ],
        { x: 0, y: -1.05, z: 0 },
        instant
      );
      this.bounceAugustObject("bed");
    } else if (stageName === "er-ice") {
      // ER ZONE: Ice pack drops from above onto his forehead while sitting upright!
      if (this.augIcePack) {
        gsap.fromTo(
          this.augIcePack.position,
          { y: 1.45 },
          { y: 0.78, duration: 0.42, ease: "bounce.out" }
        );
        gsap.fromTo(
          this.augIcePack.scale,
          { x: 0.2, y: 0.2, z: 0.2 },
          { x: 1, y: 1, z: 1, duration: 0.35, ease: "back.out(2)" }
        );
      }
      this.spawnAugustBurst({ x: 1.42, y: 1.5, z: -0.45 }, [0x38bdf8, 0xbae6fd, 0xffffff], 20);
    } else if (stageName === "er-gauze-comfort") {
      // ER ZONE: Girl steps closer & gently pats/comforts him while fresh white gauze flashes!
      gsap.to(this.augGirl.position, { x: 2.32, y: 0.2, z: 0.15, duration: 0.35, ease: "power2.out" });
      gsap.fromTo(this.augGirl.rotation, { z: 0 }, { z: 0.14, duration: 0.25, yoyo: true, repeat: 1 });
      if (this.augGauze) {
        gsap.fromTo(this.augGauze.scale, { x: 1.65, y: 1.65, z: 1.65 }, { x: 1, y: 1, z: 1, duration: 0.42, ease: "elastic.out(1, 0.5)" });
      }
      this.spawnAugustBurst({ x: 1.42, y: 1.45, z: -0.35 }, [0xffffff, 0xfde68a, 0xfecdd3], 18);
    } else if (stageName === "er-companion") {
      // ER ZONE: Girl sits down on the wooden companion chair beside him, glowing heart rises!
      this.moveAugCharPath(this.augGirl, [{ x: 2.68, y: 0.44, z: -0.2, dur: 0.45 }], { x: 0, y: -Math.PI / 2, z: 0.1 }, instant);
      if (this.augHeart) {
        this.augHeart.position.set(2.05, 1.65, -0.32);
        gsap.fromTo(
          this.augHeart.scale,
          { x: 0.1, y: 0.1, z: 0.1 },
          { x: 1, y: 1, z: 1, duration: 0.55, ease: "elastic.out(1, 0.5)" }
        );
      }
      this.spawnAugustBurst({ x: 2.05, y: 1.65, z: -0.32 }, [0xff5a5f, 0xffd166, 0xfecdd3], 20);
    } else if (stageName === "er-breathe") {
      // ER ZONE: Girl sits on companion chair, red strobe stops, calm blue breath rings rise!
      this.moveAugCharPath(this.augGirl, [{ x: 2.68, y: 0.44, z: -0.2, dur: 0.45 }], { x: 0, y: -Math.PI / 2, z: 0.1 }, instant);
      this.spawnAugustBurst({ x: 1.42, y: 1.5, z: -0.4 }, [0x7dd3fc, 0xffe66d, 0xffffff], 18);
    } else if (stageName === "home-sofa-dawn") {
      // HOME ZONE RETURN: Walk cleanly around the front opening of the center divider back to Home white sofa!
      const fromEr = prevStage && prevStage.startsWith("er-");
      this.moveAugCharPath(
        this.augBoy,
        fromEr
          ? [
              { x: 1.42, y: 0.2, z: 2.05, dur: 0.28 },
              { x: -2.12, y: 0.2, z: 2.05, dur: 0.34 },
              { x: -2.12, y: 0.56, z: 1.02, dur: 0.32 },
            ]
          : [{ x: -2.12, y: 0.56, z: 1.02, dur: 0.4 }],
        { x: 0, y: 0.1, z: 0 },
        instant
      );
      this.moveAugCharPath(
        this.augGirl,
        fromEr
          ? [
              { x: 2.2, y: 0.2, z: 2.05, dur: 0.28 },
              { x: -1.48, y: 0.2, z: 2.05, dur: 0.36 },
              { x: -1.48, y: 0.56, z: 1.02, dur: 0.32 },
            ]
          : [{ x: -1.48, y: 0.56, z: 1.02, dur: 0.4 }],
        { x: 0, y: -0.18, z: 0.05 },
        instant
      );
      this.bounceAugustObject("sofa");
    }
  }

  getAugustObjectScreenPos(key) {
    const entry = this.augObjects[key];
    if (!entry) return { x: this.canvas.clientWidth / 2, y: this.canvas.clientHeight / 2 };
    const worldPos = new THREE.Vector3();
    entry.group.getWorldPosition(worldPos);
    worldPos.y += entry.yOffset;
    worldPos.project(this.camera);
    return {
      x: (worldPos.x * 0.5 + 0.5) * this.canvas.clientWidth,
      y: (-worldPos.y * 0.5 + 0.5) * this.canvas.clientHeight,
    };
  }

  bounceAugustObject(key) {
    const entry = this.augObjects[key];
    if (!entry) return;
    gsap.fromTo(
      entry.group.scale,
      { x: 1.24, y: 1.28, z: 1.24 },
      { x: 1, y: 1, z: 1, duration: 0.5, ease: "elastic.out(1, 0.45)" }
    );
  }

  flyToAugustIsland() {
    this.mode = "transition";
    this.augustDawnProgress = 0;
    this.setAugustDawnProgress(0);
    this.setAugustSceneStage("home-cake");
    gsap.to(this.camera.position, {
      x: 66 + 0.35,
      y: 5.15,
      z: -6.8 + 8.1,
      duration: 1.0,
      ease: "power3.inOut",
      onComplete: () => {
        this.mode = "august";
      },
    });
    gsap.to(this.lookAtTarget, {
      x: 66,
      y: 0.25,
      z: -6.8 + 0.65,
      duration: 1.0,
      ease: "power3.inOut",
    });
  }

  setAugustDawnProgress(ratio) {
    this.augustDawnProgress = Math.max(0, Math.min(1, ratio));
    if (this.augustSofaLight) {
      this.augustSofaLight.intensity = 0.5 + this.augustDawnProgress * 4.2;
    }
    if (this.augustLampShadeMat) {
      this.augustLampShadeMat.emissiveIntensity = 0.35 + this.augustDawnProgress * 1.65;
    }
  }

  /* =========================================
     STAGE 4: 2026.09.12-09.17 JEJU ISLAND & 9.81 COASTAL RACING
  ========================================= */
  buildJejuIsland(cx, cz) {
    this.jejuGroup = new THREE.Group();
    this.jejuGroup.position.set(cx, 0, cz);

    // 1. Lush Jeju Island Base (Black Basalt Coastal Rim + Bright Jeju Green Turf)
    const basaltBase = new THREE.Mesh(
      new RoundedBoxGeometry(7.8, 0.9, 6.2, 4, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
    );
    basaltBase.position.y = -0.48;
    basaltBase.receiveShadow = true;
    this.jejuGroup.add(basaltBase);

    const grassTop = new THREE.Mesh(
      new RoundedBoxGeometry(7.3, 0.18, 5.7, 3, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x52b788, roughness: 0.8 })
    );
    grassTop.position.y = 0.06;
    grassTop.receiveShadow = true;
    this.jejuGroup.add(grassTop);

    // 2. Mini Seongsan Ilchulbong (城山日出峰) Volcanic Peak in the Scenic Distance!
    const peakGroup = new THREE.Group();
    peakGroup.position.set(5.4, -0.3, -24);
    const peakBody = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 4.4, 5.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x40916c, roughness: 0.88 })
    );
    peakBody.position.y = 2.6;
    peakGroup.add(peakBody);
    const peakRim = new THREE.Mesh(
      new THREE.TorusGeometry(2.45, 0.35, 8, 12),
      new THREE.MeshStandardMaterial({ color: 0x74c69d, roughness: 0.85 })
    );
    peakRim.rotation.x = Math.PI / 2;
    peakRim.position.y = 5.15;
    peakGroup.add(peakRim);
    this.jejuGroup.add(peakGroup);

    // 3. Pre-allocated Shared Mario-Kart Racing Geometries & Materials (Zero runtime GC / 60fps!)
    this.jejuGeoCoin = new THREE.CylinderGeometry(0.36, 0.36, 0.1, 16);
    this.jejuMatCoin = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      metalness: 0.55,
      roughness: 0.25,
    });
    // Pre-cached flat glowing Mario-Kart neon chevron boost strip texture (painted ONCE for 60fps!)
    const boostCanvas = document.createElement("canvas");
    boostCanvas.width = 128;
    boostCanvas.height = 192;
    const bg = boostCanvas.getContext("2d");
    bg.clearRect(0, 0, 128, 192);
    // Subtle translucent glowing strip backing
    const grad = bg.createLinearGradient(0, 192, 0, 0);
    grad.addColorStop(0, "rgba(16, 185, 129, 0.25)");
    grad.addColorStop(0.5, "rgba(56, 189, 248, 0.45)");
    grad.addColorStop(1, "rgba(250, 204, 21, 0.55)");
    bg.fillStyle = grad;
    bg.beginPath();
    bg.roundRect(10, 6, 108, 180, 16);
    bg.fill();
    // 3 bold bright forward-pointing chevrons (>>> pointing up/-Z!)
    const colors = ["#4ade80", "#38bdf8", "#fde047"];
    [142, 92, 42].forEach((cy, idx) => {
      bg.strokeStyle = colors[idx];
      bg.lineWidth = 16;
      bg.lineCap = "round";
      bg.lineJoin = "round";
      bg.beginPath();
      bg.moveTo(26, cy + 26);
      bg.lineTo(64, cy - 14);
      bg.lineTo(102, cy + 26);
      bg.stroke();
    });
    const boostTex = new THREE.CanvasTexture(boostCanvas);
    boostTex.needsUpdate = true;

    this.jejuGeoBoost = new THREE.PlaneGeometry(1.45, 2.2);
    this.jejuMatBoost = new THREE.MeshBasicMaterial({
      map: boostTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.jejuGeoCone = new THREE.ConeGeometry(0.38, 0.78, 10);
    this.jejuMatCone = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    this.jejuGeoConeRing = new THREE.CylinderGeometry(0.18, 0.24, 0.16, 10);
    this.jejuMatConeRing = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // 4. Jeju 9.81 Coastal Race Track (extends 44 units along -Z!)
    this.jejuTrackLen = 44;
    const trackDeck = new THREE.Mesh(
      new RoundedBoxGeometry(5.6, 0.24, this.jejuTrackLen, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })
    );
    trackDeck.position.set(0, 0.12, -this.jejuTrackLen / 2 + 2.4);
    trackDeck.receiveShadow = true;
    this.jejuGroup.add(trackDeck);

    // Red & White 9.81 Racing Curbs on Left & Right
    const curbRed = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
    const curbWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    this.jejuScrollProps = [];
    for (let i = 0; i < 22; i++) {
      const zPos = 2.0 - i * 2.0;
      const mat = i % 2 === 0 ? curbRed : curbWhite;
      const cL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 1.85), mat);
      cL.position.set(-2.92, 0.24, zPos);
      const cR = cL.clone();
      cR.position.x = 2.92;
      this.jejuGroup.add(cL, cR);
      this.jejuScrollProps.push(cL, cR);
    }

    // Scrolling White Lane Dashes (2 divider lines for 3 crisp lanes!)
    const laneMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 15; i++) {
      const zPos = 1.5 - i * 3.0;
      [-0.95, 0.95].forEach((lx) => {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 1.35), laneMat);
        dash.position.set(lx, 0.25, zPos);
        this.jejuGroup.add(dash);
        this.jejuScrollProps.push(dash);
      });
    }

    // Scrolling Seaside Jeju Scenery: Tangerine Trees + Coastal Wind Turbines!
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8d5b4c, roughness: 0.85 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.8 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.35 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

    this.jejuTurbineBlades = [];
    for (let i = 0; i < 8; i++) {
      const zPos = -1.5 - i * 5.5;
      // Right side: Tangerine Tree with glowing orange Jeju tangerines
      const tree = new THREE.Group();
      tree.position.set(3.85, 0.18, zPos);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 8), trunkMat);
      tr.position.y = 0.4;
      const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), leafMat);
      cr.position.y = 1.25;
      tree.add(tr, cr);
      for (let o = 0; o < 4; o++) {
        const ang = o * (Math.PI / 2) + i;
        const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), orangeMat);
        fruit.position.set(Math.cos(ang) * 0.56, 1.2 + (o % 2) * 0.2, Math.sin(ang) * 0.56);
        tree.add(fruit);
      }
      this.jejuGroup.add(tree);
      this.jejuScrollProps.push(tree);

      // Left side (alternating): Jeju Coastal White Wind Turbine!
      if (i % 2 === 0) {
        const turb = new THREE.Group();
        turb.position.set(-4.1, 0.1, zPos - 2.0);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 3.6, 8), whiteMat);
        pole.position.y = 1.8;
        turb.add(pole);

        const hub = new THREE.Group();
        hub.position.set(0, 3.55, 0.12);
        for (let b = 0; b < 3; b++) {
          const blade = new THREE.Mesh(new RoundedBoxGeometry(0.14, 1.35, 0.04, 2, 0.02), whiteMat);
          blade.position.y = 0.65;
          const wrap = new THREE.Group();
          wrap.rotation.z = (b * Math.PI * 2) / 3;
          wrap.add(blade);
          hub.add(wrap);
        }
        turb.add(hub);
        this.jejuTurbineBlades.push(hub);
        this.jejuGroup.add(turb);
        this.jejuScrollProps.push(turb);
      }
    }

    // 5. Iconic 9.81 JEJU Finish Arch at the distant horizon (never blocks incoming items!)
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0.2, -38.5);
    const archMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
    const postL = new THREE.Mesh(new RoundedBoxGeometry(0.32, 3.8, 0.32, 2, 0.04), archMat);
    postL.position.set(-3.1, 1.9, 0);
    const postR = postL.clone();
    postR.position.x = 3.1;
    const beam = new THREE.Mesh(new RoundedBoxGeometry(6.6, 0.62, 0.36, 2, 0.05), archMat);
    beam.position.set(0, 3.8, 0);
    archGroup.add(postL, postR, beam);

    const archSign = this.makeTokenLabelSprite("9.81 JEJU", true);
    archSign.position.set(0, 3.8, 0.28);
    archSign.scale.set(2.4, 0.72, 1);
    archGroup.add(archSign);
    this.jejuGroup.add(archGroup);

    // 6. WHITE 9-SEATER JEJU VAN with Panoramic Sunroof & 4 Cute Passengers Clearly Visible!
    this.jejuVan = new THREE.Group();
    this.jejuVan.position.set(0, 0.26, 0.4);
    this.jejuVanBody = new THREE.Group();
    this.jejuVan.add(this.jejuVanBody);

    const vanWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.1 });
    const vanGlassMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.28,
      roughness: 0.15,
    });

    // Lower body + panoramic glass roof frame (tall 9-seater MPV with clear view of all 4 passengers!)
    const vanLower = new THREE.Mesh(new RoundedBoxGeometry(1.26, 0.48, 2.38, 3, 0.1), vanWhiteMat);
    vanLower.position.y = 0.42;
    vanLower.castShadow = true;
    this.jejuVanBody.add(vanLower);

    // Sleek white roof rails + panoramic sunroof glass so all 4 heads are clearly visible from chase cam
    [-0.54, 0.54].forEach((rx) => {
      const rRail = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.09, 1.92, 2, 0.03), vanWhiteMat);
      rRail.position.set(rx, 1.04, 0.06);
      this.jejuVanBody.add(rRail);
    });
    const vanSunroof = new THREE.Mesh(new RoundedBoxGeometry(0.98, 0.05, 1.82, 2, 0.02), vanGlassMat);
    vanSunroof.position.set(0, 1.04, 0.06);
    this.jejuVanBody.add(vanSunroof);

    const vanGlass = new THREE.Mesh(new RoundedBoxGeometry(1.14, 0.42, 1.84, 2, 0.04), vanGlassMat);
    vanGlass.position.set(0, 0.82, 0.06);
    this.jejuVanBody.add(vanGlass);

    // Glowing Red Taillights (facing chase camera at +Z!)
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2e54, emissive: 0xef4444, emissiveIntensity: 1.5 });
    [-0.44, 0.44].forEach((tx) => {
      const tl = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.14, 0.06, 2, 0.02), tailMat);
      tl.position.set(tx, 0.46, 1.19);
      this.jejuVanBody.add(tl);
    });

    // 4 Cute Q-version Passengers Inside the 9-Seater Van!
    // Front Left: Boy (Sky Blue), Front Right: Girl (Warm Yellow), Back Row: 2 Sisters (Pink & Mint)!
    const pSkin = new THREE.MeshStandardMaterial({ color: 0xfde0c8, roughness: 0.7 });
    const pHair = new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.8 });
    [
      { x: -0.26, z: -0.35, shirt: 0x38bdf8 },
      { x: 0.26, z: -0.35, shirt: 0xffd166 },
      { x: -0.26, z: 0.42, shirt: 0xf472b6 },
      { x: 0.26, z: 0.42, shirt: 0x34d399 },
    ].forEach((p) => {
      const seatGroup = new THREE.Group();
      seatGroup.position.set(p.x, 0.56, p.z);
      const t = new THREE.Mesh(
        new RoundedBoxGeometry(0.22, 0.22, 0.2, 2, 0.05),
        new THREE.MeshStandardMaterial({ color: p.shirt })
      );
      t.position.y = 0.08;
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), pSkin);
      h.position.y = 0.28;
      const hr = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
        pHair
      );
      hr.position.y = 0.3;
      seatGroup.add(t, h, hr);
      this.jejuVanBody.add(seatGroup);
    });

    // 4 Spinning Wheels
    this.jejuWheels = [];
    const wMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    [
      [-0.64, 0.22, -0.72],
      [0.64, 0.22, -0.72],
      [-0.64, 0.22, 0.72],
      [0.64, 0.22, 0.72],
    ].forEach(([wx, wy, wz]) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14), wMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, wy, wz);
      this.jejuVan.add(wheel);
      this.jejuWheels.push(wheel);
    });

    this.jejuGroup.add(this.jejuVan);

    this.jejuItemsLayer = new THREE.Group();
    this.jejuGroup.add(this.jejuItemsLayer);

    // 7. Three Cute Mario-Kart Rival Karts with Pre-Cached Overhead Racer Tags (Zero runtime GC!)
    const makeRivalKart = (color, tagText, hasBunnyEars = false) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new RoundedBoxGeometry(0.92, 0.38, 1.35, 3, 0.08),
        new THREE.MeshStandardMaterial({ color, roughness: 0.35 })
      );
      body.position.y = 0.34;
      body.castShadow = true;
      g.add(body);

      const drvHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xfde0c8 })
      );
      drvHead.position.set(0, 0.68, 0.05);
      g.add(drvHead);

      if (hasBunnyEars) {
        const earMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
        [-0.18, 0.18].forEach((ex) => {
          const ear = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.42, 0.08, 2, 0.04), earMat);
          ear.position.set(ex, 0.96, -0.15);
          g.add(ear);
        });
      }

      // Pre-cached crisp overhead racer badge so players immediately recognize rivals to overtake!
      const tag = this.makeTokenLabelSprite(tagText, false);
      tag.position.set(0, hasBunnyEars ? 1.52 : 1.28, 0);
      tag.scale.set(1.5, 0.48, 1);
      g.add(tag);

      const wMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
      [
        [-0.48, 0.18, -0.45],
        [0.48, 0.18, -0.45],
        [-0.48, 0.18, 0.45],
        [0.48, 0.18, 0.45],
      ].forEach(([wx, wy, wz]) => {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 10), wMat);
        wh.rotation.z = Math.PI / 2;
        wh.position.set(wx, wy, wz);
        g.add(wh);
      });
      return g;
    };

    this.jejuRivals = [
      { mesh: makeRivalKart(0xf472b6, "對手 · 兔兔車", true), laneX: -1.8, dist: 16, baseSpeed: 15.2, passed: false },
      { mesh: makeRivalKart(0xfb923c, "對手 · 橘子車", false), laneX: 1.8, dist: 42, baseSpeed: 15.8, passed: false },
      { mesh: makeRivalKart(0x34d399, "對手 · 9.81車", false), laneX: 0.0, dist: 68, baseSpeed: 16.2, passed: false },
    ];
    this.jejuRivals.forEach((r) => {
      r.mesh.visible = false;
      this.jejuGroup.add(r.mesh);
    });

    this.scene.add(this.jejuGroup);
  }

  flyToJejuRace() {
    this.mode = "transition";
    this.jejuCarX = 0;
    this.jejuVan.position.x = 0;
    this.jejuVanBody.rotation.z = 0;
    this.clearJejuItems();
    // Dynamic Behind-the-Car Chase Camera (frames the entire White 9-Seater Van + all 4 wheels + 3-lane track!)
    gsap.to(this.camera.position, {
      x: 84,
      y: 4.1,
      z: -6.8 + 8.1,
      duration: 1.0,
      ease: "power3.inOut",
      onComplete: () => {
        this.mode = "jeju";
      },
    });
    gsap.to(this.lookAtTarget, {
      x: 84,
      y: 0.65,
      z: -6.8 - 10.5,
      duration: 1.0,
      ease: "power3.inOut",
    });
  }

  prepJejuStartingGrid() {
    this.clearJejuItems();
    this.jejuCarX = 0;
    this.jejuVan.position.x = 0;
    this.jejuVanBody.rotation.z = 0;
    const startSpecs = [
      { laneX: -1.8, dist: 11, speed: 15.2 },
      { laneX: 1.8, dist: 22, speed: 15.8 },
      { laneX: 0.0, dist: 34, speed: 16.2 },
    ];
    this.jejuRivals.forEach((r, idx) => {
      r.laneX = startSpecs[idx].laneX;
      r.dist = startSpecs[idx].dist;
      r.baseSpeed = startSpecs[idx].speed;
      r.passed = false;
      r.mesh.visible = true;
      r.mesh.position.set(r.laneX, 0.24, -r.dist + 0.4);
    });
  }

  startJejuRace({ onUpdate, onHit, onFinish }) {
    this.prepJejuStartingGrid();
    this.jejuActive = true;
    this.jejuSpeed = 16.5;
    this.jejuDist = 0;
    this.jejuBoostTimer = 0;
    this.jejuTimeLeft = 18.0;
    this.jejuCoins = 0;
    this.jejuRank = 4;
    this.jejuSpawnTimer = 0.25;
    this.onJejuUpdate = onUpdate;
    this.onJejuHit = onHit;
    this.onJejuFinish = onFinish;
  }

  stopJejuRace() {
    this.jejuActive = false;
    this.clearJejuItems();
    if (this.jejuRivals) {
      this.jejuRivals.forEach((r) => {
        r.mesh.visible = false;
      });
    }
    if (this.camera.fov !== 44) {
      gsap.to(this.camera, {
        fov: 44,
        duration: 0.35,
        onUpdate: () => this.camera.updateProjectionMatrix(),
      });
    }
  }

  clearJejuItems() {
    if (!this.jejuItemsLayer) return;
    this.jejuItems.forEach((item) => this.jejuItemsLayer.remove(item.mesh));
    this.jejuItems = [];
  }

  getJejuVanScreenPos() {
    const pos = new THREE.Vector3();
    this.jejuVan.getWorldPosition(pos);
    pos.y += 1.45;
    pos.project(this.camera);
    return {
      x: (pos.x * 0.5 + 0.5) * this.canvas.clientWidth,
      y: (-pos.y * 0.5 + 0.5) * this.canvas.clientHeight,
    };
  }

  pulseJejuVan(kind) {
    if (kind === "boost") {
      this.jejuBoostTimer = 1.4;
      gsap.to(this.camera, {
        fov: 53,
        duration: 0.22,
        onUpdate: () => this.camera.updateProjectionMatrix(),
      });
    }
    gsap.fromTo(
      this.jejuVanBody.scale,
      { x: kind === "bad" ? 0.88 : 1.12, y: kind === "bad" ? 1.14 : 0.92, z: 1.06 },
      { x: 1, y: 1, z: 1, duration: 0.35, ease: "elastic.out(1, 0.45)" }
    );
  }

  /* =========================================
     STAGE 5: 2026.10-12 COZY LIVING ROOM (一個人的客廳，兩個人的燈)
  ========================================= */
  buildCozyIsland(cx, cz) {
    this.cozyGroup = new THREE.Group();
    this.cozyGroup.position.set(cx, 0, cz);
    this.cozyWarmth = 0;

    // 1. Base Plinth + Left (Late-Night Office) / Right (Home Living Room) Split Floor
    const plinth = new THREE.Mesh(
      new RoundedBoxGeometry(7.8, 0.9, 5.8, 4, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x26324d, roughness: 0.78 })
    );
    plinth.position.y = -0.48;
    plinth.receiveShadow = true;
    this.cozyGroup.add(plinth);

    const officeFloor = new THREE.Mesh(
      new RoundedBoxGeometry(3.55, 0.18, 5.3, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65 })
    );
    officeFloor.position.set(-1.82, 0.08, 0);
    officeFloor.receiveShadow = true;
    this.cozyGroup.add(officeFloor);

    const homeFloor = new THREE.Mesh(
      new RoundedBoxGeometry(3.55, 0.18, 5.3, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xe6ccb2, roughness: 0.82 })
    );
    homeFloor.position.set(1.82, 0.08, 0);
    homeFloor.receiveShadow = true;
    this.cozyGroup.add(homeFloor);

    // Center Divider (stops short of front walkway at z = 2.05 so characters walk cleanly around!)
    const divider = new THREE.Mesh(
      new RoundedBoxGeometry(0.14, 0.72, 4.4, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 })
    );
    divider.position.set(0, 0.44, -0.35);
    divider.castShadow = true;
    this.cozyGroup.add(divider);

    // Back Accent Walls
    const offWall = new THREE.Mesh(
      new RoundedBoxGeometry(3.35, 1.4, 0.16, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 })
    );
    offWall.position.set(-1.82, 0.86, -2.42);
    this.cozyGroup.add(offWall);

    const homeWall = new THREE.Mesh(
      new RoundedBoxGeometry(3.35, 1.4, 0.16, 2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })
    );
    homeWall.position.set(1.82, 0.86, -2.42);
    this.cozyGroup.add(homeWall);

    // 2. LEFT ZONE: Late-Night Office Desk + Glowing Laptop + Cold Desk Lamp
    const deskTop = new THREE.Mesh(
      new RoundedBoxGeometry(2.1, 0.12, 1.0, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 })
    );
    deskTop.position.set(-1.85, 0.92, -1.1);
    deskTop.castShadow = true;
    this.cozyGroup.add(deskTop);
    [-2.7, -1.0].forEach((lx) => {
      const leg = new THREE.Mesh(
        new RoundedBoxGeometry(0.12, 0.78, 0.86, 2, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      );
      leg.position.set(lx, 0.52, -1.1);
      this.cozyGroup.add(leg);
    });

    const lapBase = new THREE.Mesh(
      new RoundedBoxGeometry(0.62, 0.04, 0.44, 2, 0.01),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4 })
    );
    lapBase.position.set(-1.85, 1.0, -1.05);
    this.cozyLaptopMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.2,
    });
    const lapScreen = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.42, 0.04, 2, 0.01), this.cozyLaptopMat);
    lapScreen.position.set(-1.85, 1.21, -1.27);
    lapScreen.rotation.x = -0.15;
    this.cozyGroup.add(lapBase, lapScreen);

    this.cozyOfficeLight = new THREE.PointLight(0xbae6fd, 2.2, 8, 1.5);
    this.cozyOfficeLight.position.set(-1.85, 2.2, -0.9);
    this.cozyGroup.add(this.cozyOfficeLight);

    // 3. RIGHT ZONE: Cozy Home Living Room (Sofa, TV Console, Dining Table + Dish, Warm Lamp)
    const rug = new THREE.Mesh(
      new RoundedBoxGeometry(2.6, 0.04, 2.5, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.95 })
    );
    rug.position.set(1.75, 0.18, 0.15);
    this.cozyGroup.add(rug);

    // Cream Home Sofa facing the TV
    const sofaMat = new THREE.MeshStandardMaterial({ color: 0xfaf6ef, roughness: 0.9 });
    const sofaSeat = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.4, 0.94, 3, 0.12), sofaMat);
    sofaSeat.position.set(1.75, 0.38, -0.45);
    sofaSeat.castShadow = true;
    const sofaBack = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.64, 0.26, 3, 0.1), sofaMat);
    sofaBack.position.set(1.75, 0.7, -0.82);
    this.cozyGroup.add(sofaSeat, sofaBack);

    // TV Console + TV Screen in front of Sofa
    const tvStand = new THREE.Mesh(
      new RoundedBoxGeometry(1.65, 0.36, 0.46, 3, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.7 })
    );
    tvStand.position.set(1.75, 0.34, 1.28);
    tvStand.castShadow = true;
    const tvFrame = new THREE.Mesh(
      new RoundedBoxGeometry(1.38, 0.76, 0.08, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
    );
    tvFrame.position.set(1.75, 0.92, 1.28);
    this.cozyTvMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.05,
    });
    const tvGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.64), this.cozyTvMat);
    tvGlow.position.set(1.75, 0.92, 1.23);
    tvGlow.rotation.y = Math.PI;
    this.cozyGroup.add(tvStand, tvFrame, tvGlow);

    // Back-Right Round Dining Table + Hidden Home-Cooked Dish!
    const dTable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.54, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.6 })
    );
    dTable.position.set(2.65, 0.72, -1.72);
    const dLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 0.56, 10),
      new THREE.MeshStandardMaterial({ color: 0x8d5b4c })
    );
    dLeg.position.set(2.65, 0.44, -1.72);
    this.cozyGroup.add(dTable, dLeg);

    this.cozyDish = new THREE.Group();
    this.cozyDish.position.set(2.65, 0.8, -1.72);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.16, 14),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
    );
    pot.position.y = 0.08;
    const food = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.06, 14),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.4 })
    );
    food.position.y = 0.16;
    this.cozyDish.add(pot, food);
    this.cozyDish.visible = false;
    this.cozyGroup.add(this.cozyDish);

    // Warm Living Room Floor Lamp
    const lampPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 1.85, 8),
      new THREE.MeshStandardMaterial({ color: 0xd4a373, metalness: 0.4 })
    );
    lampPole.position.set(0.58, 1.08, -1.62);
    this.cozyLampShadeMat = new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0xffb703,
      emissiveIntensity: 0.55,
    });
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.38, 0.42, 16), this.cozyLampShadeMat);
    lampShade.position.set(0.58, 2.02, -1.62);
    this.cozyGroup.add(lampPole, lampShade);

    // Warm Living Room Fairy String Lights along Back Wall (light up dramatically one-by-one!)
    this.cozyBulbMats = [];
    for (let b = 0; b < 5; b++) {
      const bMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        emissive: 0xffb703,
        emissiveIntensity: 0.0,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), bMat);
      bulb.position.set(0.55 + b * 0.62, 1.48 - Math.abs(b - 2) * 0.08, -2.28);
      this.cozyGroup.add(bulb);
      this.cozyBulbMats.push(bMat);
    }

    this.cozyHomeLight = new THREE.PointLight(0xffb703, 0.45, 16, 1.3);
    this.cozyHomeLight.position.set(1.75, 2.5, -0.3);
    this.cozyGroup.add(this.cozyHomeLight);

    // 4. Two Cute Couple Characters
    const makeCozyPerson = (shirtColor, isGirl = false) => {
      const g = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde0c8, roughness: 0.7 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.8 });
      const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 });
      const torso = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.44, 0.3, 3, 0.09), shirtMat);
      torso.position.y = 0.24;
      torso.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
      head.position.y = 0.62;
      head.castShadow = true;
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.255, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        hairMat
      );
      hair.position.set(0, 0.65, -0.02);
      g.add(torso, head, hair);
      if (isGirl) {
        const bob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), hairMat);
        bob.position.set(0, 0.56, -0.22);
        g.add(bob);
      }
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
      [-0.08, 0.08].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
        eye.position.set(ex, 0.63, 0.22);
        g.add(eye);
      });
      return g;
    };

    this.cozyBoy = makeCozyPerson(0x38bdf8, false);
    this.cozyGirl = makeCozyPerson(0xffd166, true);
    this.cozyGroup.add(this.cozyBoy, this.cozyGirl);

    // Floating Bedtime Heart
    this.cozyHeart = new THREE.Group();
    const chMat = new THREE.MeshStandardMaterial({
      color: 0xff5a5f,
      emissive: 0xff2e54,
      emissiveIntensity: 1.0,
      roughness: 0.3,
    });
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), chMat);
    hl.position.set(-0.08, 0.05, 0);
    const hr = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), chMat);
    hr.position.set(0.08, 0.05, 0);
    const hb = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.26, 12), chMat);
    hb.rotation.z = Math.PI;
    hb.position.set(0, -0.08, 0);
    this.cozyHeart.add(hl, hr, hb);
    this.cozyHeart.position.set(1.75, 1.75, -0.45);
    this.cozyHeart.visible = false;
    this.cozyGroup.add(this.cozyHeart);

    this.cozyFxLayer = new THREE.Group();
    this.cozyGroup.add(this.cozyFxLayer);
    this.cozyParticles = [];

    this.setCozySceneStage("alone", true);
    this.scene.add(this.cozyGroup);
  }

  spawnCozyBurst(localPos, colors, count = 16) {
    for (let i = 0; i < count; i++) {
      const col = colors[i % colors.length];
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.09, 0.09),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1 })
      );
      mesh.position.set(localPos.x, localPos.y, localPos.z);
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 1.6;
      this.cozyFxLayer.add(mesh);
      this.cozyParticles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 1.6 + Math.random() * 1.8,
        vz: Math.sin(ang) * spd,
        life: 0.9 + Math.random() * 0.4,
        maxLife: 1.3,
      });
    }
  }

  setCozyWarmthLevel(level) {
    // Dramatic lighting progression: 0 (dim quiet alone) -> 1 (come home) -> 2..4 (bright glowing golden home!)
    this.cozyWarmth = level;
    const intensities = [0.4, 2.6, 4.4, 6.2, 8.2];
    const shadeGlows = [0.15, 0.85, 1.35, 1.85, 2.4];
    const idx = Math.max(0, Math.min(4, level));
    if (this.cozyHomeLight) this.cozyHomeLight.intensity = intensities[idx];
    if (this.cozyLampShadeMat) this.cozyLampShadeMat.emissiveIntensity = shadeGlows[idx];

    if (this.cozyBulbMats) {
      // Light up fairy string lights progressively (0 -> 2 -> 3 -> 4 -> all 5 glowing golden!)
      const litCount = level === 0 ? 0 : Math.min(5, level + 1);
      this.cozyBulbMats.forEach((mat, i) => {
        const on = i < litCount;
        mat.color.setHex(on ? 0xfff3b0 : 0x64748b);
        mat.emissiveIntensity = on ? 1.8 + idx * 0.25 : 0.0;
      });
    }
  }

  playCozyOvertimeAnim(tryNum) {
    // Cute stressed overtime reaction at the Left Office Desk!
    if (this.cozyLaptopMat) {
      gsap.fromTo(
        this.cozyLaptopMat,
        { emissiveIntensity: 3.2 },
        { emissiveIntensity: 1.4, duration: 0.45 }
      );
    }
    if (tryNum < 3) {
      gsap.fromTo(this.cozyBoy.position, { y: 0.36 }, { y: 0.48, duration: 0.14, yoyo: true, repeat: 1 });
    } else {
      // Exhausted head droop at 0% battery!
      gsap.to(this.cozyBoy.rotation, { x: 0.32, duration: 0.35, ease: "power2.out" });
    }
    this.spawnCozyBurst({ x: -1.85, y: 1.35, z: -0.95 }, [0x38bdf8, 0x94a3b8, 0xffffff], 14);
  }

  setCozySceneStage(stageName, instant = false) {
    this.cozyStageName = stageName;

    if (stageName === "alone") {
      if (this.cozyOfficeLight) this.cozyOfficeLight.intensity = 4.6;
      if (this.cozyLaptopMat) this.cozyLaptopMat.emissiveIntensity = 1.6;
      if (this.cozyTvMat) this.cozyTvMat.emissiveIntensity = 0.05;
      if (this.cozyDish) this.cozyDish.visible = false;
      if (this.cozyHeart) this.cozyHeart.visible = false;
      this.setCozyWarmthLevel(0);

      this.moveAugCharPath(this.cozyBoy, [{ x: -1.85, y: 0.36, z: -0.35 }], { x: 0, y: Math.PI, z: 0 }, instant);
      this.moveAugCharPath(this.cozyGirl, [{ x: 2.05, y: 0.56, z: -0.38 }], { x: 0, y: 0, z: 0 }, instant);
    } else if (stageName === "come-home") {
      if (this.cozyOfficeLight) this.cozyOfficeLight.intensity = 0.05;
      if (this.cozyLaptopMat) this.cozyLaptopMat.emissiveIntensity = 0.02;
      this.setCozyWarmthLevel(1);

      this.moveAugCharPath(
        this.cozyBoy,
        [
          { x: -1.85, y: 0.2, z: 1.95, dur: 0.3 },
          { x: 0.72, y: 0.2, z: 1.95, dur: 0.35 },
          { x: 0.72, y: 0.2, z: -0.25, dur: 0.32 },
          { x: 1.42, y: 0.56, z: -0.38, dur: 0.3 },
        ],
        { x: 0, y: 0.18, z: 0 },
        instant
      );
      this.spawnCozyBurst({ x: 1.65, y: 1.45, z: -0.35 }, [0xffd166, 0xfff3b0, 0xfecdd3], 18);
    } else if (stageName === "cook") {
      this.moveAugCharPath(this.cozyBoy, [{ x: 2.15, y: 0.2, z: -1.25, dur: 0.42 }], { x: 0, y: 2.4, z: 0 }, instant);
      this.moveAugCharPath(this.cozyGirl, [{ x: 3.1, y: 0.2, z: -1.25, dur: 0.42 }], { x: 0, y: -2.4, z: 0 }, instant);
      if (this.cozyDish) {
        this.cozyDish.visible = true;
        gsap.fromTo(this.cozyDish.scale, { x: 0.1, y: 0.1, z: 0.1 }, { x: 1, y: 1, z: 1, duration: 0.5, ease: "back.out(2)" });
      }
      this.spawnCozyBurst({ x: 2.65, y: 1.2, z: -1.72 }, [0xffffff, 0xfde047, 0xf97316], 18);
    } else if (stageName === "drama") {
      this.moveAugCharPath(this.cozyBoy, [{ x: 1.48, y: 0.56, z: -0.38, dur: 0.45 }], { x: 0, y: 0.12, z: 0 }, instant);
      this.moveAugCharPath(this.cozyGirl, [{ x: 2.02, y: 0.56, z: -0.38, dur: 0.45 }], { x: 0, y: -0.12, z: 0 }, instant);
      if (this.cozyTvMat) {
        this.cozyTvMat.emissive.setHex(0x38bdf8);
        this.cozyTvMat.emissiveIntensity = 1.6;
      }
      this.spawnCozyBurst({ x: 1.75, y: 1.3, z: 0.6 }, [0x38bdf8, 0xf472b6, 0xffd166], 18);
    } else if (stageName === "goodnight") {
      this.moveAugCharPath(this.cozyBoy, [{ x: 1.54, y: 0.56, z: -0.38, dur: 0.45 }], { x: 0, y: 0.22, z: -0.06 }, instant);
      this.moveAugCharPath(this.cozyGirl, [{ x: 1.98, y: 0.56, z: -0.38, dur: 0.45 }], { x: 0, y: -0.22, z: 0.06 }, instant);
      if (this.cozyTvMat) this.cozyTvMat.emissiveIntensity = 0.2;
      if (this.cozyHeart) {
        this.cozyHeart.visible = true;
        gsap.fromTo(this.cozyHeart.scale, { x: 0.1, y: 0.1, z: 0.1 }, { x: 1, y: 1, z: 1, duration: 0.55, ease: "elastic.out(1, 0.5)" });
      }
      this.spawnCozyBurst({ x: 1.75, y: 1.65, z: -0.38 }, [0xff5a5f, 0xffd166, 0xfecdd3], 22);
    }
  }

  getCozyScreenPos(zone = "living") {
    const pos =
      zone === "office"
        ? new THREE.Vector3(102 - 2.0, 0.85, -6.8 + 1.35)
        : new THREE.Vector3(102 + 1.75, 1.55, -6.8 - 0.35);
    pos.project(this.camera);
    return {
      x: (pos.x * 0.5 + 0.5) * this.canvas.clientWidth,
      y: (-pos.y * 0.5 + 0.5) * this.canvas.clientHeight,
    };
  }

  flyToCozyIsland() {
    this.mode = "transition";
    this.setCozySceneStage("alone", true);
    gsap.to(this.camera.position, {
      x: 102 + 0.35,
      y: 5.15,
      z: -6.8 + 8.1,
      duration: 1.0,
      ease: "power3.inOut",
      onComplete: () => {
        this.mode = "cozy";
      },
    });
    gsap.to(this.lookAtTarget, {
      x: 102,
      y: 0.25,
      z: -6.8 + 0.65,
      duration: 1.0,
      ease: "power3.inOut",
    });
  }

  launchFireworks() {
    const colors = [0xffe66d, 0xff5a5f, 0x38bdf8, 0xa855f7, 0x4ade80];
    const burstCenters = [
      { x: -2.4, y: 4.4, z: -0.5 },
      { x: 2.4, y: 4.8, z: -0.8 },
      { x: 0, y: 5.5, z: -1.2 },
    ];
    burstCenters.forEach((center, bIdx) => {
      setTimeout(() => {
        for (let i = 0; i < 24; i++) {
          const mat = new THREE.MeshBasicMaterial({
            color: colors[(i + bIdx) % colors.length],
            transparent: true,
            opacity: 1,
          });
          const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), mat);
          p.position.set(center.x, center.y, center.z);
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.random() * Math.PI;
          const spd = 1.6 + Math.random() * 2.4;
          this.fireworkLayer.add(p);
          this.fireworkParticles.push({
            mesh: p,
            vx: Math.sin(phi) * Math.cos(theta) * spd,
            vy: Math.cos(phi) * spd + 1.2,
            vz: Math.sin(phi) * Math.sin(theta) * spd,
            life: 1.6 + Math.random() * 0.5,
            maxLife: 2.1,
          });
        }
      }, bIdx * 260);
    });
  }

  updateAtmosphere() {
    if (this.mode === "august") {
      // Smoothly transition from midnight ER blue -> warm pink-orange morning sunrise!
      TEMP_SKY.copy(SKY_NIGHT).lerp(SKY_DAWN, this.augustDawnProgress);
      TEMP_OCEAN.copy(OCEAN_NIGHT).lerp(OCEAN_DAWN, this.augustDawnProgress);
      this.sunLight.intensity = 0.75 + this.augustDawnProgress * 0.95;
      this.hemiLight.intensity = 0.65 + this.augustDawnProgress * 0.55;
      this.scene.background.copy(TEMP_SKY);
      this.scene.fog.color.copy(TEMP_SKY);
      this.oceanMat.color.copy(TEMP_OCEAN);
      return;
    }

    if (this.mode === "jeju" || (this.mode === "showcase" && this.showcaseTargetId === "jeju")) {
      // Crystal-clear bright Jeju Azure Blue Sky & Turquoise Jelly Ocean!
      TEMP_SKY.copy(SKY_JEJU);
      TEMP_OCEAN.copy(OCEAN_JEJU);
      this.sunLight.intensity = 1.75;
      this.hemiLight.intensity = 1.18;
      this.scene.background.copy(TEMP_SKY);
      this.scene.fog.color.copy(TEMP_SKY);
      this.oceanMat.color.copy(TEMP_OCEAN);
      return;
    }

    if (this.mode === "cozy" || (this.mode === "showcase" && this.showcaseTargetId === "cozy")) {
      TEMP_SKY.copy(SKY_COZY);
      TEMP_OCEAN.copy(OCEAN_COZY);
      // Keep ambient low at level 0 so the cold office light vs glowing golden living room lamp contrast is dramatic!
      const w = Math.min(4, this.cozyWarmth || 0);
      this.sunLight.intensity = 0.38 + w * 0.2;
      this.hemiLight.intensity = 0.36 + w * 0.14;
      this.scene.background.copy(TEMP_SKY);
      this.scene.fog.color.copy(TEMP_SKY);
      this.oceanMat.color.copy(TEMP_OCEAN);
      return;
    }

    // Highway sky progression: Day (0..46) -> Sunset (46..68) -> Night (August 66) -> Jeju Blue (84) -> Cozy Dusk (102) -> New Year Night (120)
    const x = this.truckX;
    if (x < 46) {
      const k = Math.max(0, Math.min(1, Math.max(0, x - 20) / 26));
      TEMP_SKY.copy(SKY_DAY).lerp(SKY_SUNSET, k);
      TEMP_OCEAN.copy(OCEAN_DAY).lerp(OCEAN_SUNSET, k);
      this.sunLight.intensity = 1.65 - k * 0.25;
      this.hemiLight.intensity = 1.1 - k * 0.15;
    } else if (x < 68) {
      const k = (x - 46) / 22;
      TEMP_SKY.copy(SKY_SUNSET).lerp(SKY_NIGHT, k);
      TEMP_OCEAN.copy(OCEAN_SUNSET).lerp(OCEAN_NIGHT, k);
      this.sunLight.intensity = 1.4 - k * 0.55;
      this.hemiLight.intensity = 0.95 - k * 0.28;
    } else if (x < 86) {
      const k = (x - 68) / 18;
      TEMP_SKY.copy(SKY_NIGHT).lerp(SKY_JEJU, k);
      TEMP_OCEAN.copy(OCEAN_NIGHT).lerp(OCEAN_JEJU, k);
      this.sunLight.intensity = 0.85 + k * 0.9;
      this.hemiLight.intensity = 0.67 + k * 0.5;
    } else if (x < 104) {
      const k = (x - 86) / 18;
      TEMP_SKY.copy(SKY_JEJU).lerp(SKY_COZY, k);
      TEMP_OCEAN.copy(OCEAN_JEJU).lerp(OCEAN_COZY, k);
      this.sunLight.intensity = 1.75 - k * 0.85;
      this.hemiLight.intensity = 1.17 - k * 0.42;
    } else {
      const k = Math.min(1, (x - 104) / 16);
      TEMP_SKY.copy(SKY_COZY).lerp(SKY_NIGHT, k);
      TEMP_OCEAN.copy(OCEAN_COZY).lerp(OCEAN_NIGHT, k);
      this.sunLight.intensity = 0.9 - k * 0.08;
      this.hemiLight.intensity = 0.75 - k * 0.08;
    }

    this.scene.background.copy(TEMP_SKY);
    this.scene.fog.color.copy(TEMP_SKY);
    this.oceanMat.color.copy(TEMP_OCEAN);
  }

  /* =========================================
     CAMERA FLY-IN & SHOWCASE ORBIT MODES
  ========================================= */
  flyToTitle(instant = false) {
    this.mode = "title";
    const dur = instant ? 0 : 1.0;
    // Frame the parked red convertible right in the sunlit heart of the screen (100% unobstructed!)
    gsap.to(this.camera.position, { x: 2.0, y: 5.4, z: 11.8, duration: dur, ease: "power3.inOut" });
    gsap.to(this.lookAtTarget, { x: 1.4, y: 1.05, z: -1.6, duration: dur, ease: "power3.inOut" });
  }

  /**
   * Continuous Physical Opening: zero teleporting!
   * Camera smoothly zooms from wide establishing shot down to the parked convertible,
   * while the car physically revs its suspension, rolls forward slightly with spinning wheels, and settles!
   */
  playOpeningCutscene(onComplete = null) {
    this.mode = "transition";
    this.showcaseTargetId = null;

    const tl = gsap.timeline({
      onComplete: () => {
        this.mode = "highway";
        if (onComplete) onComplete();
      },
    });

    // Smooth continuous camera push-in
    tl.to(this.camera.position, { x: 3.5, y: 6.2, z: 11.8, duration: 1.15, ease: "power2.inOut" }, 0);
    tl.to(this.lookAtTarget, { x: 2.5, y: 0.9, z: -2.4, duration: 1.15, ease: "power2.inOut" }, 0);

    // Physical ignition rev & gentle roll-forward (0 -> 1.0) with slight nose pitch
    tl.to(this.truckBody.rotation, { z: 0.045, duration: 0.22, ease: "power2.out" }, 0.25);
    const proxy = { x: this.truckX };
    tl.to(
      proxy,
      {
        x: 1.0,
        duration: 0.75,
        ease: "power2.inOut",
        onUpdate: () => {
          const dx = proxy.x - this.truckX;
          this.truckX = proxy.x;
          this.truck.position.x = proxy.x;
          this.wheels.forEach((w) => {
            w.rotation.z -= dx * 2.4;
          });
        },
      },
      0.3
    );
    // Gentle brake nose-dip and settle
    tl.to(this.truckBody.rotation, { z: -0.03, duration: 0.16, ease: "power2.inOut" }, 0.95);
    tl.to(this.truckBody.rotation, { z: 0, duration: 0.22, ease: "power2.out" }, 1.11);
  }

  flyToHighway(onComplete = null) {
    this.mode = "transition";
    this.showcaseTargetId = null;
    gsap.to(this.camera.position, {
      x: this.truckX + 2.5,
      y: 6.2,
      z: 11.8,
      duration: 0.9,
      ease: "power3.inOut",
      onComplete: () => {
        this.mode = "highway";
        if (onComplete) onComplete();
      },
    });
    gsap.to(this.lookAtTarget, {
      x: this.truckX + 1.5,
      y: 0.9,
      z: -2.4,
      duration: 0.9,
      ease: "power3.inOut",
    });
  }

  flyToNangangRoom() {
    this.mode = "transition";
    this.roomOrbitOffset = 0;
    const baseAngle = Math.atan2(8.0, 6.4);
    const radius = Math.hypot(6.4, 8.0) * 1.1;
    gsap.to(this.camera.position, {
      x: 12 + Math.cos(baseAngle) * radius,
      y: 6.9,
      z: -6.8 + Math.sin(baseAngle) * radius,
      duration: 1.0,
      ease: "power3.inOut",
      onComplete: () => {
        this.mode = "room";
      },
    });
    gsap.to(this.lookAtTarget, {
      x: 12 - 0.1,
      y: 0.12,
      z: -6.8 + 0.35,
      duration: 1.0,
      ease: "power3.inOut",
    });
  }

  flyToPmpDesk() {
    this.mode = "pmp";
    if (this.pmpGuideSprite) this.pmpGuideSprite.visible = false;
    gsap.to(this.camera.position, {
      x: 48,
      y: 4.9,
      z: -6.8 + 8.4,
      duration: 0.9,
      ease: "power3.inOut",
    });
    gsap.to(this.lookAtTarget, {
      x: 48,
      y: 1.8,
      z: -6.8,
      duration: 0.9,
      ease: "power3.inOut",
    });
  }

  /**
   * 3D Showcase Orbit Mode: frames the finished 3D island slightly left-of-center
   * so the Polaroid Keepsake Card sits cleanly on the right while camera gently orbits!
   */
  enterShowcase(targetId) {
    this.mode = "showcase";
    this.showcaseTargetId = targetId;
    const cx =
      targetId === "room"
        ? 12
        : targetId === "lego"
        ? 30
        : targetId === "pmp"
        ? 48
        : targetId === "august"
        ? 66
        : targetId === "jeju"
        ? 84
        : 102;
    const cz = -6.8;
    gsap.to(this.lookAtTarget, {
      x: cx + 1.8,
      y: 1.3,
      z: cz,
      duration: 0.9,
      ease: "power2.out",
    });
    gsap.to(this.camera.position, {
      y: 5.2,
      duration: 0.9,
      ease: "power2.out",
    });
  }

  flyToPortal() {
    this.mode = "finale";
    gsap.to(this.camera.position, {
      x: 120,
      y: 3.4,
      z: -5.8 + 7.6,
      duration: 1.0,
      ease: "power3.inOut",
    });
    gsap.to(this.lookAtTarget, {
      x: 120,
      y: 2.2,
      z: -5.8,
      duration: 1.0,
      ease: "power3.inOut",
    });
  }

  /* =========================================
     3D PMP 10-SECOND FOCUS CATCHER (LABELED & JUICY)
  ========================================= */
  makeTokenLabelSprite(text, isGood) {
    const c = document.createElement("canvas");
    c.width = 192;
    c.height = 64;
    const g = c.getContext("2d");

    // Pill background
    g.fillStyle = isGood ? "#0284c7" : "#e11d48";
    g.beginPath();
    g.roundRect(8, 10, 176, 44, 22);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = isGood ? "#7dd3fc" : "#fda4af";
    g.stroke();

    // Bold crisp text
    g.fillStyle = "#ffffff";
    g.font = "900 26px 'Noto Sans TC', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 96, 33);

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(1.55, 0.52, 1);
    return sprite;
  }

  getPmpPaddleScreenPos() {
    const worldPos = new THREE.Vector3();
    this.pmpPaddle.getWorldPosition(worldPos);
    worldPos.y += 0.65;
    worldPos.project(this.camera);
    return {
      x: (worldPos.x * 0.5 + 0.5) * this.canvas.clientWidth,
      y: (-worldPos.y * 0.5 + 0.5) * this.canvas.clientHeight,
    };
  }

  pulsePmpPaddle(isGood) {
    const mat = this.pmpTrayMat;
    const flashColor = isGood ? 0x00f0ff : 0xff2e54;
    mat.color.setHex(flashColor);
    mat.emissive.setHex(flashColor);
    gsap.fromTo(
      this.pmpPaddle.scale,
      { x: 1.22, y: 1.28, z: 1.15 },
      {
        x: 1,
        y: 1,
        z: 1,
        duration: 0.25,
        ease: "back.out(2)",
        onComplete: () => {
          mat.color.setHex(0x0ea5e9);
          mat.emissive.setHex(0x0284c7);
        },
      }
    );
  }

  startPmpGame({ onUpdate, onHit, onFinish }) {
    this.clearPmpOrbs();
    this.pmpActive = true;
    this.pmpPaddleX = 0;
    this.pmpTimeLeft = 15.0;
    this.pmpScore = 0;
    this.pmpSpawnTimer = 0;
    if (this.pmpGuideSprite) this.pmpGuideSprite.visible = true;
    this.onPmpUpdate = onUpdate;
    this.onPmpHit = onHit;
    this.onPmpFinish = onFinish;
  }

  stopPmpGame() {
    this.pmpActive = false;
    if (this.pmpGuideSprite) this.pmpGuideSprite.visible = false;
    this.clearPmpOrbs();
  }

  clearPmpOrbs() {
    this.pmpOrbs.forEach((o) => this.pmpOrbsLayer.remove(o.mesh));
    this.pmpOrbs = [];
  }

  getActiveLandmark() {
    for (const lm of LANDMARKS) {
      if (Math.abs(this.truckX - lm.x) < 1.15) return lm;
    }
    return null;
  }

  /**
   * Projects a point right above the couple in the convertible car to 2D viewport pixels
   * so the floating dialogue bubble tracks the car smoothly.
   */
  getCarScreenPos() {
    const pos = new THREE.Vector3(this.truck.position.x, 2.25, this.truck.position.z);
    pos.project(this.camera);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    return {
      x: (pos.x * 0.5 + 0.5) * w,
      y: (-pos.y * 0.5 + 0.5) * h,
    };
  }

  resetWorld() {
    this.stopPmpGame();
    this.stopJejuRace();
    this.truckX = 0;
    this.truck.position.x = 0;
    this.cleared = { room: false, lego: false, pmp: false, august: false, jeju: false, cozy: false };
    this.augustDawnProgress = 0;
    this.setAugustDawnProgress(0);
    this.setCozySceneStage("alone", true);
    this.resetLegoBuild();
    this.nangangRoom.clearFurniture();
    this.flyToTitle();
  }

  syncViewportSize() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || this.canvas.clientWidth || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || this.canvas.clientHeight || window.innerHeight));
    if (w === this._lastW && h === this._lastH) return;
    this._lastW = w;
    this._lastH = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  bindResize() {
    this._lastW = 0;
    this._lastH = 0;
    this.syncViewportSize();
    const onResize = () => this.syncViewportSize();
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", () => {
      setTimeout(onResize, 120);
      setTimeout(onResize, 360);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", onResize);
    }
    if (typeof ResizeObserver !== "undefined") {
      this._resizeObserver = new ResizeObserver(onResize);
      this._resizeObserver.observe(this.canvas);
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    this.syncViewportSize();
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.getElapsedTime();

    // Drift 3D Clouds & Ocean Wave Streaks
    this.clouds.forEach((c) => {
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > 68) c.group.position.x = -16;
    });
    this.waveStreaks.forEach((w) => {
      w.mesh.position.x += w.speed * dt;
      if (w.mesh.position.x > 75) w.mesh.position.x = -18;
    });

    this.nangangRoom.update(elapsed);
    this.updateAtmosphere();

    if (this.portalRingOuter) {
      this.portalRingOuter.rotation.z = elapsed * 0.45;
      this.portalRingInner.rotation.z = -elapsed * 0.8;
      this.portalRingInner.rotation.y = Math.sin(elapsed) * 0.4;
    }
    this.sparkles.forEach((s) => {
      s.mesh.position.y = s.baseY + Math.sin(elapsed * 2.2 + s.phase) * 0.35;
      s.mesh.rotation.y = elapsed * 2;
    });

    // Animate 3D New Year Fireworks particles
    if (this.fireworkParticles && this.fireworkParticles.length > 0) {
      this.fireworkParticles = this.fireworkParticles.filter((fp) => {
        fp.life -= dt;
        fp.vy -= 2.4 * dt;
        fp.mesh.position.x += fp.vx * dt;
        fp.mesh.position.y += fp.vy * dt;
        fp.mesh.position.z += fp.vz * dt;
        fp.mesh.rotation.x += dt * 4;
        fp.mesh.material.opacity = Math.max(0, fp.life / fp.maxLife);
        if (fp.life <= 0) {
          this.fireworkLayer.remove(fp.mesh);
          return false;
        }
        return true;
      });
    }

    // Live August Island Story Animations (ER Strobe, Floating Heart, Breath Ring, 3D Burst Particles)
    if (this.augErStrobeActive && this.augErStrobeLight) {
      const pulse = Math.sin(elapsed * 8.5);
      this.augErStrobeLight.color.setHex(pulse > 0 ? 0xff2e54 : 0x38bdf8);
      this.augErStrobeLight.intensity = 2.0 + Math.abs(pulse) * 2.2;
    }
    if (this.augHeart && this.augHeart.visible) {
      this.augHeart.position.y = 1.48 + Math.sin(elapsed * 3.2) * 0.1;
      this.augHeart.rotation.y = elapsed * 1.4;
    }
    if (this.augBreathActive && this.augBreathRing && this.augBreathRing.visible) {
      const cycle = (elapsed * 0.65) % 1;
      const s = 0.65 + cycle * 1.15;
      this.augBreathRing.scale.set(s, s, 1);
      this.augBreathRing.position.y = 1.05 + cycle * 0.65;
      this.augBreathRing.material.opacity = (1 - cycle) * 0.85;
    }
    if (this.augParticles && this.augParticles.length > 0) {
      this.augParticles = this.augParticles.filter((p) => {
        p.life -= dt;
        p.vy -= 4.5 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 5 * dt;
        p.mesh.rotation.y += 4 * dt;
        p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
        if (p.life <= 0) {
          this.augFxLayer.remove(p.mesh);
          return false;
        }
        return true;
      });
    }

    // Live Cozy Living Room Island Animations (Floating Heart + Burst Particles)
    if (this.cozyHeart && this.cozyHeart.visible) {
      this.cozyHeart.position.y = 1.75 + Math.sin(elapsed * 3.0) * 0.1;
      this.cozyHeart.rotation.y = elapsed * 1.4;
    }
    if (this.cozyParticles && this.cozyParticles.length > 0) {
      this.cozyParticles = this.cozyParticles.filter((p) => {
        p.life -= dt;
        p.vy -= 3.8 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 4 * dt;
        p.mesh.rotation.y += 4 * dt;
        p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
        if (p.life <= 0) {
          this.cozyFxLayer.remove(p.mesh);
          return false;
        }
        return true;
      });
    }

    // Live LEGO Island Turntable + Confetti Particles
    if (this.legoComplete && this.legoTurntable && (this.mode === "lego" || this.mode === "showcase")) {
      this.legoTurntable.rotation.y += dt * 0.55;
    }
    if (this.legoParticles && this.legoParticles.length > 0) {
      this.legoParticles = this.legoParticles.filter((p) => {
        p.life -= dt;
        p.vy -= 4.2 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 5 * dt;
        p.mesh.rotation.y += 4 * dt;
        p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
        if (p.life <= 0) {
          this.legoFxLayer.remove(p.mesh);
          return false;
        }
        return true;
      });
    }

    if (this.mode === "title") {
      // Lively idle scene: gentle camera drift + happy bobbing passengers & convertible idle bounce!
      this.camera.position.x = 2.0 + Math.sin(elapsed * 0.22) * 0.65;
      this.truckBody.position.y = Math.sin(elapsed * 5.2) * 0.032;
      this.passengers.position.y = Math.abs(Math.sin(elapsed * 5.2 - 0.4)) * 0.045;
      this.passengers.rotation.z = Math.sin(elapsed * 2.6) * 0.04;
    } else if (this.mode === "highway") {
      const speed = 9.5;
      let moving = 0;
      if (this.driveInput.left) moving -= 1;
      if (this.driveInput.right) moving += 1;

      if (moving !== 0) {
        let maxX = LANDMARKS[6].x;
        if (!this.cleared.room) maxX = LANDMARKS[0].x;
        else if (!this.cleared.lego) maxX = LANDMARKS[1].x;
        else if (!this.cleared.pmp) maxX = LANDMARKS[2].x;
        else if (!this.cleared.august) maxX = LANDMARKS[3].x;
        else if (!this.cleared.jeju) maxX = LANDMARKS[4].x;
        else if (!this.cleared.cozy) maxX = LANDMARKS[5].x;

        this.truckX = Math.max(-2, Math.min(maxX, this.truckX + moving * speed * dt));
        this.truck.position.x = this.truckX;
        this.truckBody.position.y = Math.abs(Math.sin(elapsed * 18)) * 0.05;
        this.passengers.position.y = Math.abs(Math.sin(elapsed * 18 - 0.5)) * 0.03;
        this.wheels.forEach((w) => {
          w.rotation.z -= moving * dt * 8;
        });
      } else {
        this.truckBody.position.y = Math.sin(elapsed * 3) * 0.016;
        this.passengers.position.y = Math.sin(elapsed * 3 - 0.5) * 0.012;
      }

      this.camera.position.x += (this.truckX + 2.5 - this.camera.position.x) * 0.09;
      this.lookAtTarget.x += (this.truckX + 1.5 - this.lookAtTarget.x) * 0.09;
    } else if (this.mode === "room") {
      const baseAngle = Math.atan2(8.0, 6.4) + this.roomOrbitOffset;
      const radius = Math.hypot(6.4, 8.0) * 1.1;
      const targetCamX = 12 + Math.cos(baseAngle) * radius;
      const targetCamZ = -6.8 + Math.sin(baseAngle) * radius;
      const smooth = 1 - Math.exp(-16 * dt);
      this.camera.position.x += (targetCamX - this.camera.position.x) * smooth;
      this.camera.position.z += (targetCamZ - this.camera.position.z) * smooth;
    } else if (this.mode === "showcase") {
      // Ultra-gentle cinematic breathing (zero motion sickness while reading!)
      const cx =
        this.showcaseTargetId === "room"
          ? 12
          : this.showcaseTargetId === "lego"
          ? 30
          : this.showcaseTargetId === "pmp"
          ? 48
          : this.showcaseTargetId === "august"
          ? 66
          : this.showcaseTargetId === "jeju"
          ? 84
          : 102;
      const cz = -6.8;
      const angle = 0.92 + Math.sin(elapsed * 0.14) * 0.055;
      const radius = 9.4;
      const targetCamX = cx + 1.2 + Math.cos(angle) * radius;
      const targetCamZ = cz + Math.sin(angle) * radius;
      this.camera.position.x += (targetCamX - this.camera.position.x) * 0.05;
      this.camera.position.z += (targetCamZ - this.camera.position.z) * 0.05;
    } else if (this.mode === "pmp" && this.pmpActive) {
      const pSpeed = 7.4;
      if (this.driveInput.left) {
        this.pmpPaddleX -= pSpeed * dt;
        if (this.pmpGuideSprite) this.pmpGuideSprite.visible = false;
      }
      if (this.driveInput.right) {
        this.pmpPaddleX += pSpeed * dt;
        if (this.pmpGuideSprite) this.pmpGuideSprite.visible = false;
      }
      this.pmpPaddleX = Math.max(-2.4, Math.min(2.4, this.pmpPaddleX));
      this.pmpPaddle.position.x += (this.pmpPaddleX - this.pmpPaddle.position.x) * 0.3;

      this.pmpTimeLeft = Math.max(0, this.pmpTimeLeft - dt);
      this.pmpSpawnTimer += dt;

      // Slightly gentler spawn at start, brisk pace after 3s
      const spawnInterval = this.pmpTimeLeft > 12 ? 0.56 : 0.42;
      if (this.pmpSpawnTimer >= spawnInterval) {
        this.pmpSpawnTimer = 0;
        const isGood = Math.random() < 0.65;
        const goodLabels = ["+ 咖啡", "+ 讀書會", "+ 刷題"];
        const badLabels = ["✕ 加班", "✕ 瞌睡"];
        const label = isGood
          ? goodLabels[Math.floor(Math.random() * goodLabels.length)]
          : badLabels[Math.floor(Math.random() * badLabels.length)];

        const tokenGroup = new THREE.Group();
        const shape = new THREE.Mesh(
          isGood ? new RoundedBoxGeometry(0.46, 0.46, 0.46, 2, 0.09) : new THREE.OctahedronGeometry(0.36),
          new THREE.MeshStandardMaterial({
            color: isGood ? 0x38bdf8 : 0xff2e54,
            emissive: isGood ? 0x0ea5e9 : 0xe11d48,
            emissiveIntensity: 0.95,
          })
        );
        tokenGroup.add(shape);

        const tag = this.makeTokenLabelSprite(label, isGood);
        tag.position.y = 0.56;
        tokenGroup.add(tag);

        tokenGroup.position.set(-2.3 + Math.random() * 4.6, 5.4, 1.45);
        this.pmpOrbsLayer.add(tokenGroup);
        this.pmpOrbs.push({ mesh: tokenGroup, shape, isGood, label, vy: 2.75 + Math.random() * 1.15 });
      }

      this.pmpOrbs = this.pmpOrbs.filter((orb) => {
        orb.mesh.position.y -= orb.vy * dt;
        orb.shape.rotation.x += dt * 3;
        orb.shape.rotation.y += dt * 2.5;

        const hit =
          Math.abs(orb.mesh.position.x - this.pmpPaddle.position.x) < 0.92 &&
          Math.abs(orb.mesh.position.y - 0.55) < 0.52;

        if (hit) {
          const delta = orb.isGood ? 20 : -15;
          this.pmpScore = Math.max(0, this.pmpScore + delta);
          this.pulsePmpPaddle(orb.isGood);
          if (this.onPmpHit) this.onPmpHit(orb.isGood, orb.label, delta);
          this.pmpOrbsLayer.remove(orb.mesh);
          return false;
        }
        if (orb.mesh.position.y < -0.5) {
          this.pmpOrbsLayer.remove(orb.mesh);
          return false;
        }
        return true;
      });

      if (this.onPmpUpdate) this.onPmpUpdate(this.pmpTimeLeft, this.pmpScore);

      if (this.pmpTimeLeft <= 0) {
        this.pmpActive = false;
        this.clearPmpOrbs();
        if (this.onPmpFinish) this.onPmpFinish(this.pmpScore);
      }
    } else if (this.mode === "jeju" && this.jejuActive) {
      // 9.81 JEJU COASTAL RACING LOOP (True Behind-the-Car 3D Chase View!)
      const steerSpeed = 6.8;
      let steerDir = 0;
      if (this.driveInput.left) steerDir -= 1;
      if (this.driveInput.right) steerDir += 1;

      this.jejuCarX = Math.max(-1.95, Math.min(1.95, this.jejuCarX + steerDir * steerSpeed * dt));
      this.jejuVan.position.x += (this.jejuCarX - this.jejuVan.position.x) * 0.22;
      // Realistic body roll & suspension bounce
      const targetRoll = -steerDir * 0.12;
      this.jejuVanBody.rotation.z += (targetRoll - this.jejuVanBody.rotation.z) * 0.2;
      this.jejuVanBody.position.y = Math.abs(Math.sin(elapsed * 22)) * 0.03;
      this.jejuWheels.forEach((w) => {
        w.rotation.x -= dt * 16;
      });

      // Turbo boost decay & smooth chase camera follow
      if (this.jejuBoostTimer > 0) {
        this.jejuBoostTimer -= dt;
        this.jejuSpeed = 25;
        if (this.jejuBoostTimer <= 0) {
          gsap.to(this.camera, {
            fov: 44,
            duration: 0.4,
            onUpdate: () => this.camera.updateProjectionMatrix(),
          });
        }
      } else {
        this.jejuSpeed += (16.5 - this.jejuSpeed) * 0.08;
      }

      this.camera.position.x += (84 + this.jejuVan.position.x * 0.42 - this.camera.position.x) * 0.14;
      this.lookAtTarget.x += (84 + this.jejuVan.position.x * 0.35 - this.lookAtTarget.x) * 0.14;

      // Scroll curbs, lane dashes, tangerine trees, & wind turbines toward camera!
      this.jejuScrollProps.forEach((obj) => {
        obj.position.z += this.jejuSpeed * dt;
        if (obj.position.z > 3.2) {
          obj.position.z -= this.jejuTrackLen;
        }
      });
      this.jejuTurbineBlades.forEach((hub) => {
        hub.rotation.z -= dt * 2.4;
      });

      // Countdown & 60fps Mario-Kart track spawning (Coins in lines of 3, Turbo Boost Pads, Cones — ZERO CanvasTexture!)
      this.jejuDist += this.jejuSpeed * dt;
      this.jejuTimeLeft = Math.max(0, this.jejuTimeLeft - dt);
      this.jejuSpawnTimer -= dt;
      if (this.jejuSpawnTimer <= 0 && this.jejuTimeLeft > 1.2) {
        this.jejuSpawnTimer = 0.72;
        const lanes = [-1.8, 0, 1.8];
        const laneX = lanes[Math.floor(Math.random() * lanes.length)];
        const r = Math.random();

        if (r < 0.24) {
          // Flat painted glowing Mario-Kart neon chevron boost strip on the asphalt!
          const pad = new THREE.Mesh(this.jejuGeoBoost, this.jejuMatBoost);
          pad.rotation.x = -Math.PI / 2;
          pad.position.set(laneX, 0.255, -36);
          this.jejuItemsLayer.add(pad);
          this.jejuItems.push({ mesh: pad, shape: pad, kind: "boost" });
        } else if (r < 0.72) {
          // Classic Mario-Kart 3-Coin Chain along one lane!
          for (let c = 0; c < 3; c++) {
            const coin = new THREE.Mesh(this.jejuGeoCoin, this.jejuMatCoin);
            coin.rotation.x = Math.PI / 2;
            coin.position.set(laneX, 0.72, -34 - c * 2.2);
            this.jejuItemsLayer.add(coin);
            this.jejuItems.push({ mesh: coin, shape: coin, kind: "coin" });
          }
        } else {
          // Crisp Orange/White Traffic Cone to weave around!
          const coneGroup = new THREE.Group();
          const cone = new THREE.Mesh(this.jejuGeoCone, this.jejuMatCone);
          cone.position.y = 0.39;
          const ring = new THREE.Mesh(this.jejuGeoConeRing, this.jejuMatConeRing);
          ring.position.y = 0.42;
          coneGroup.add(cone, ring);
          coneGroup.position.set(laneX, 0.24, -36);
          this.jejuItemsLayer.add(coneGroup);
          this.jejuItems.push({ mesh: coneGroup, shape: cone, kind: "bad" });
        }
      }

      // Update 3 Mario-Kart Rival Karts & Live Race Position (4th -> 1st!)
      let aheadCount = 0;
      this.jejuRivals.forEach((rival) => {
        rival.dist += rival.baseSpeed * dt;
        const relZ = this.jejuDist - rival.dist; // negative = rival is ahead of player
        if (rival.dist > this.jejuDist) {
          aheadCount += 1;
        } else if (!rival.passed) {
          rival.passed = true;
          if (this.onJejuHit) this.onJejuHit("overtake", "超車成功！");
        }

        if (relZ > -38 && relZ < 4.5) {
          rival.mesh.visible = true;
          rival.mesh.position.set(rival.laneX, 0.24, relZ + 0.4);
          // Bump rival if player clips them
          if (Math.abs(relZ) < 1.35 && Math.abs(rival.laneX - this.jejuVan.position.x) < 1.0) {
            this.jejuSpeed = Math.max(10.5, this.jejuSpeed - 4.5);
            rival.dist += 1.6;
            this.pulseJejuVan("bad");
            if (this.onJejuHit) this.onJejuHit("bad", "擦撞超車！", 0);
          }
        } else {
          rival.mesh.visible = false;
        }
      });
      this.jejuRank = 1 + aheadCount;

      // Move & collide racing items
      this.jejuItems = this.jejuItems.filter((item) => {
        item.mesh.position.z += this.jejuSpeed * dt;
        if (item.kind === "coin") item.mesh.rotation.z += dt * 4.5;

        const hit =
          Math.abs(item.mesh.position.z - this.jejuVan.position.z) < 1.35 &&
          Math.abs(item.mesh.position.x - this.jejuVan.position.x) < 1.05;

        if (hit) {
          if (item.kind === "coin") {
            this.jejuCoins += 1;
            this.jejuSpeed = Math.min(20, this.jejuSpeed + 0.45);
            this.pulseJejuVan("good");
            if (this.onJejuHit) this.onJejuHit("coin", "+1 金幣", 1);
          } else if (item.kind === "boost") {
            this.jejuCoins += 3;
            this.pulseJejuVan("boost");
            if (this.onJejuHit) this.onJejuHit("boost", "TURBO!", 3);
          } else {
            this.jejuSpeed = 9.5;
            this.pulseJejuVan("bad");
            if (this.onJejuHit) this.onJejuHit("bad", "減速！", 0);
          }
          this.jejuItemsLayer.remove(item.mesh);
          return false;
        }
        if (item.mesh.position.z > 4.2) {
          this.jejuItemsLayer.remove(item.mesh);
          return false;
        }
        return true;
      });

      if (this.onJejuUpdate) this.onJejuUpdate(this.jejuTimeLeft, this.jejuCoins, this.jejuRank);

      if (this.jejuTimeLeft <= 0) {
        this.jejuActive = false;
        this.clearJejuItems();
        this.jejuRivals.forEach((r) => {
          r.mesh.visible = false;
        });
        if (this.camera.fov !== 44) {
          gsap.to(this.camera, {
            fov: 44,
            duration: 0.35,
            onUpdate: () => this.camera.updateProjectionMatrix(),
          });
        }
        if (this.onJejuFinish) this.onJejuFinish(this.jejuRank, this.jejuCoins);
      }
    }

    this.camera.lookAt(this.lookAtTarget);
    this.renderer.render(this.scene, this.camera);
  }
}

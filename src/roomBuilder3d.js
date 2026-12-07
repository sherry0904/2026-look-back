import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import gsap from "gsap";

/**
 * Builds a bright, cozy, Switch-grade 3D Isometric Cutaway Nangang Apartment Island
 * using RoundedBoxGeometry and warm sunlit materials.
 */
export function createNangangRoomDiorama(centerX, centerZ) {
  const group = new THREE.Group();
  group.position.set(centerX, 0, centerZ);

  // Soft beveled floating island plinth (warm cream stone + sage grass rim)
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xe8dfd1,
    roughness: 0.78,
  });
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(7.6, 0.9, 6.6, 4, 0.16), plinthMat);
  plinth.position.y = -0.48;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  const grassMat = new THREE.MeshStandardMaterial({ color: 0x7fb069, roughness: 0.85 });
  const grassRim = new THREE.Mesh(new RoundedBoxGeometry(7.72, 0.16, 6.72, 3, 0.06), grassMat);
  grassRim.position.y = -0.02;
  grassRim.receiveShadow = true;
  group.add(grassRim);

  // Warm Honey Oak Hardwood Floor
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xdcb482,
    roughness: 0.58,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(new RoundedBoxGeometry(6.9, 0.18, 5.9, 2, 0.04), floorMat);
  floor.position.y = 0.12;
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle wooden plank grooves
  const plankMat = new THREE.MeshStandardMaterial({ color: 0xc29561, roughness: 0.75 });
  for (let i = -2; i <= 2; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(6.84, 0.015, 0.025), plankMat);
    line.position.set(0, 0.212, i * 1.12);
    group.add(line);
  }

  // Warm Cream Cutaway Walls + Wooden Baseboard Trim
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfaf6ef, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xb88b58, roughness: 0.65 });

  // Back wall segments around sunlit window
  const backWallLeft = new THREE.Mesh(new RoundedBoxGeometry(1.85, 3.3, 0.24, 2, 0.03), wallMat);
  backWallLeft.position.set(-2.52, 1.82, -2.85);
  backWallLeft.castShadow = true;
  backWallLeft.receiveShadow = true;
  group.add(backWallLeft);

  const backWallRight = new THREE.Mesh(new RoundedBoxGeometry(1.85, 3.3, 0.24, 2, 0.03), wallMat);
  backWallRight.position.set(2.52, 1.82, -2.85);
  backWallRight.castShadow = true;
  backWallRight.receiveShadow = true;
  group.add(backWallRight);

  const backWallBottom = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 0.24), wallMat);
  backWallBottom.position.set(0, 0.7, -2.85);
  backWallBottom.receiveShadow = true;
  group.add(backWallBottom);

  const backWallTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 0.24), wallMat);
  backWallTop.position.set(0, 3.2, -2.85);
  group.add(backWallTop);

  // Left Wall
  const leftWall = new THREE.Mesh(new RoundedBoxGeometry(0.24, 3.3, 5.95, 2, 0.03), wallMat);
  leftWall.position.set(-3.36, 1.82, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // Baseboards
  const baseBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 0.06), trimMat);
  baseBack.position.set(0, 0.28, -2.72);
  group.add(baseBack);

  const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 5.8), trimMat);
  baseLeft.position.set(-3.23, 0.28, 0);
  group.add(baseLeft);

  // Bright Sunlit Window with Wooden Frame & Sheer Curtains
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(3.12, 1.72),
    new THREE.MeshStandardMaterial({
      color: 0xa8e0ff,
      emissive: 0x7ec8e3,
      emissiveIntensity: 0.45,
      roughness: 0.15,
    })
  );
  winGlass.position.set(0, 2.08, -2.85);
  group.add(winGlass);

  const winFrameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const winMullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.74, 0.26), winFrameMat);
  winMullion.position.set(0, 2.08, -2.85);
  group.add(winMullion);

  const winSill = new THREE.Mesh(new RoundedBoxGeometry(3.36, 0.1, 0.36, 2, 0.02), trimMat);
  winSill.position.set(0, 1.22, -2.82);
  group.add(winSill);

  // Sheer pastel curtains flanking the window
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.9 });
  const curL = new THREE.Mesh(new RoundedBoxGeometry(0.45, 2.2, 0.14, 2, 0.05), curtainMat);
  curL.position.set(-1.45, 2.15, -2.68);
  curL.castShadow = true;
  group.add(curL);
  const curR = curL.clone();
  curR.position.x = 1.45;
  group.add(curR);

  // Minimalist Framed Poster on Left Wall
  const posterFrame = new THREE.Mesh(new RoundedBoxGeometry(0.08, 1.05, 0.85, 2, 0.02), trimMat);
  posterFrame.position.set(-3.22, 2.05, -0.5);
  group.add(posterFrame);

  const posterCanvas = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.88, 0.68),
    new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.7 })
  );
  posterCanvas.position.set(-3.21, 2.05, -0.5);
  group.add(posterCanvas);

  // Soft Woven Cream Rug
  const rug = new THREE.Mesh(
    new RoundedBoxGeometry(3.5, 0.04, 2.6, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xf2ebe0, roughness: 0.95 })
  );
  rug.position.set(-0.6, 0.22, 0.2);
  rug.receiveShadow = true;
  group.add(rug);

  // Cozy Sunlit Interior PointLight
  const roomWarmLight = new THREE.PointLight(0xffe5b4, 1.4, 16, 1.4);
  roomWarmLight.position.set(1.2, 3.0, -0.4);
  roomWarmLight.castShadow = true;
  group.add(roomWarmLight);

  // Dynamic layer for chosen 3D furniture & appliances
  const furnitureLayer = new THREE.Group();
  group.add(furnitureLayer);

  const placedMap = { sofa: null, table: null, appliance: null };
  let activeRobotVacuum = null;

  function clearFurniture() {
    Object.keys(placedMap).forEach((k) => {
      if (placedMap[k]) {
        furnitureLayer.remove(placedMap[k]);
        placedMap[k] = null;
      }
    });
    activeRobotVacuum = null;
    gsap.to(roomWarmLight, { intensity: 1.4, duration: 0.4 });
  }

  function placeFurniture(slot, variant) {
    if (placedMap[slot]) {
      furnitureLayer.remove(placedMap[slot]);
    }
    if (slot === "appliance") activeRobotVacuum = null;

    let meshGroup;
    if (slot === "sofa") {
      meshGroup = buildSofa3D(variant);
      meshGroup.position.set(-1.55, 0.22, -1.25);
    } else if (slot === "table") {
      meshGroup = buildDiningSet3D(variant);
      meshGroup.position.set(0.45, 0.22, 1.1);
    } else {
      const res = buildAppliance3D(variant);
      meshGroup = res.group;
      if (res.robotVacuum) activeRobotVacuum = res.robotVacuum;
      meshGroup.position.set(0, 0.22, 0);
      gsap.to(roomWarmLight, { intensity: 2.8, duration: 0.8, ease: "power2.out" });
    }

    const targetY = meshGroup.position.y;
    meshGroup.position.y = targetY + 4.2;
    meshGroup.scale.set(0.35, 0.35, 0.35);
    furnitureLayer.add(meshGroup);
    placedMap[slot] = meshGroup;

    gsap.to(meshGroup.position, {
      y: targetY,
      duration: 0.65,
      ease: "bounce.out",
    });
    gsap.to(meshGroup.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: 0.45,
      ease: "back.out(1.6)",
    });
  }

  // Called every frame by World3D to animate the Robot Vacuum if placed!
  function update(elapsed) {
    if (activeRobotVacuum) {
      const rx = -0.3 + Math.cos(elapsed * 0.9) * 1.15;
      const rz = 0.35 + Math.sin(elapsed * 1.3) * 0.65;
      activeRobotVacuum.position.x = rx;
      activeRobotVacuum.position.z = rz;
      activeRobotVacuum.rotation.y = elapsed * 2.0;
    }
  }

  return { group, placeFurniture, clearFurniture, update };
}

/* =========================================
   1. ROUNDED 3D SOFAS (100% TEXT-MATCHED)
========================================= */
function buildSofa3D(variant) {
  const g = new THREE.Group();
  const isCloudL = variant === "B";

  // Option A: Warm Milk-Tea Beige | Option B: Creamy Cloud White L-Shape
  const fabricMat = new THREE.MeshStandardMaterial({
    color: isCloudL ? 0xfaf7f2 : 0xd6bfa8,
    roughness: 0.92,
  });
  const pillow1Mat = new THREE.MeshStandardMaterial({
    color: isCloudL ? 0x84a59d : 0xf6bd60,
    roughness: 0.9,
  });
  const pillow2Mat = new THREE.MeshStandardMaterial({
    color: isCloudL ? 0xf28482 : 0xf5ebe0,
    roughness: 0.9,
  });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x6f4e37, roughness: 0.6 });

  const width = isCloudL ? 2.6 : 2.1;

  // Plump rounded base
  const base = new THREE.Mesh(new RoundedBoxGeometry(width, 0.44, 1.0, 4, 0.14), fabricMat);
  base.position.set(0, 0.36, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Plump rounded backrest
  const back = new THREE.Mesh(new RoundedBoxGeometry(width, 0.72, 0.32, 4, 0.12), fabricMat);
  back.position.set(0, 0.74, -0.36);
  back.castShadow = true;
  g.add(back);

  // Rounded armrests
  const armL = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.58, 1.0, 4, 0.11), fabricMat);
  armL.position.set(-width / 2 + 0.14, 0.5, 0);
  armL.castShadow = true;
  g.add(armL);

  const armR = armL.clone();
  armR.position.x = width / 2 - 0.14;
  g.add(armR);

  // Soft pillows
  const p1 = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.38, 0.18, 3, 0.08), pillow1Mat);
  p1.position.set(-0.5, 0.75, -0.14);
  p1.rotation.z = 0.16;
  p1.castShadow = true;
  g.add(p1);

  const p2 = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.38, 0.18, 3, 0.08), pillow2Mat);
  p2.position.set(0.48, 0.75, -0.14);
  p2.rotation.z = -0.14;
  p2.castShadow = true;
  g.add(p2);

  // Cloud L-Shape Chaise Extension + Knit Blanket
  if (isCloudL) {
    const chaise = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.44, 1.05, 4, 0.14), fabricMat);
    chaise.position.set(-width / 2 + 0.5, 0.36, 0.92);
    chaise.castShadow = true;
    chaise.receiveShadow = true;
    g.add(chaise);

    const blanket = new THREE.Mesh(
      new RoundedBoxGeometry(0.86, 0.08, 0.5, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xe9c46a, roughness: 0.95 })
    );
    blanket.position.set(-width / 2 + 0.5, 0.59, 1.05);
    g.add(blanket);
  }

  // Tapered oak legs
  [
    [-width / 2 + 0.18, -0.34],
    [width / 2 - 0.18, -0.34],
    [-width / 2 + 0.18, 0.34],
    [width / 2 - 0.18, 0.34],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.16, 8), legMat);
    leg.position.set(lx, 0.08, lz);
    g.add(leg);
  });

  return g;
}

/* =========================================
   2. DINING TABLE + MATCHING CHAIRS
========================================= */
function buildDiningSet3D(variant) {
  const g = new THREE.Group();
  const isWalnut = variant === "B";

  const topMat = new THREE.MeshStandardMaterial({
    color: isWalnut ? 0x9c6644 : 0xffffff,
    roughness: isWalnut ? 0.55 : 0.35,
  });
  const legMat = new THREE.MeshStandardMaterial({
    color: isWalnut ? 0x583101 : 0xd4a373,
    roughness: 0.6,
  });

  const w = isWalnut ? 2.0 : 1.55;
  const d = isWalnut ? 1.15 : 0.95;

  // Rounded tabletop
  const top = new THREE.Mesh(new RoundedBoxGeometry(w, 0.1, d, 3, 0.04), topMat);
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Table legs
  [
    [-w / 2 + 0.14, -d / 2 + 0.14],
    [w / 2 - 0.14, -d / 2 + 0.14],
    [-w / 2 + 0.14, d / 2 - 0.14],
    [w / 2 - 0.14, d / 2 - 0.14],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.76, 8), legMat);
    leg.position.set(lx, 0.38, lz);
    leg.castShadow = true;
    g.add(leg);
  });

  // 2 Matching Dining Chairs!
  const chairMat = new THREE.MeshStandardMaterial({
    color: isWalnut ? 0x7f4f24 : 0xe9c46a,
    roughness: 0.7,
  });
  [-0.5, 0.5].forEach((cx) => {
    const chair = new THREE.Group();
    chair.position.set(cx, 0, d / 2 + 0.22);

    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.07, 0.44, 2, 0.03), chairMat);
    seat.position.y = 0.45;
    seat.castShadow = true;
    chair.add(seat);

    const back = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.42, 0.07, 2, 0.03), chairMat);
    back.position.set(0, 0.68, 0.19);
    back.castShadow = true;
    chair.add(back);

    [
      [-0.17, -0.16],
      [0.17, -0.16],
      [-0.17, 0.16],
      [0.17, 0.16],
    ].forEach(([clx, clz]) => {
      const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.45, 6), legMat);
      cLeg.position.set(clx, 0.225, clz);
      chair.add(cLeg);
    });

    g.add(chair);
  });

  // Two cute ceramic mugs on the dining table
  const mug1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.06, 0.14, 10),
    new THREE.MeshStandardMaterial({ color: 0x4ea8de, roughness: 0.3 })
  );
  mug1.position.set(-0.26, 0.9, 0.06);
  g.add(mug1);

  const mug2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.06, 0.14, 10),
    new THREE.MeshStandardMaterial({ color: 0xf28482, roughness: 0.3 })
  );
  mug2.position.set(0.24, 0.9, -0.08);
  g.add(mug2);

  return g;
}

/* =========================================
   3. DREAM APPLIANCES: FRIDGE OR TV + ROBOT VACUUM
========================================= */
function buildAppliance3D(variant) {
  const g = new THREE.Group();
  let robotVacuum = null;

  if (variant === "A") {
    // Option A: Sleek Cream-Silver Double-Door Refrigerator (Right Back Corner)
    const fridge = new THREE.Group();
    fridge.position.set(2.35, 0, -1.95);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.32,
      metalness: 0.18,
    });
    const handleMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.75,
      roughness: 0.25,
    });

    const mainBody = new THREE.Mesh(new RoundedBoxGeometry(1.15, 2.25, 0.95, 4, 0.08), bodyMat);
    mainBody.position.y = 1.125;
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    fridge.add(mainBody);

    // Door seam lines (vertical + freezer horizontal)
    const seamMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1 });
    const seamH = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.025, 0.02), seamMat);
    seamH.position.set(0, 0.85, 0.48);
    fridge.add(seamH);

    const seamV = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.38, 0.02), seamMat);
    seamV.position.set(0, 1.56, 0.48);
    fridge.add(seamV);

    // Brushed metallic door handles
    [-0.1, 0.1].forEach((hx) => {
      const handle = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.45, 0.05, 2, 0.015), handleMat);
      handle.position.set(hx, 1.45, 0.51);
      fridge.add(handle);
    });

    // Cute colorful fridge magnets / sticky notes
    [
      { x: -0.32, y: 1.75, c: 0xffd166 },
      { x: 0.34, y: 1.62, c: 0xf28482 },
      { x: 0.28, y: 1.85, c: 0x4ea8de },
    ].forEach((m) => {
      const note = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.16, 0.015),
        new THREE.MeshStandardMaterial({ color: m.c, roughness: 0.8 })
      );
      note.position.set(m.x, m.y, 0.485);
      note.rotation.z = (Math.random() - 0.5) * 0.25;
      fridge.add(note);
    });

    g.add(fridge);
  } else {
    // Option B: Sleek TV Console (Right Back) + Animated Robot Vacuum on Floor!
    const tvUnit = new THREE.Group();
    tvUnit.position.set(2.1, 0, -2.15);

    const consoleMat = new THREE.MeshStandardMaterial({ color: 0xb07d52, roughness: 0.6 });
    const cabinet = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.55, 0.65, 3, 0.05), consoleMat);
    cabinet.position.y = 0.35;
    cabinet.castShadow = true;
    tvUnit.add(cabinet);

    // Wide Flat-Screen TV
    const bezel = new THREE.Mesh(
      new RoundedBoxGeometry(1.65, 0.96, 0.08, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 })
    );
    bezel.position.set(0, 1.22, -0.05);
    bezel.castShadow = true;
    tvUnit.add(bezel);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.52, 0.84),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.45,
        roughness: 0.2,
      })
    );
    screen.position.set(0, 1.22, 0);
    tvUnit.add(screen);

    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x334155 })
    );
    stand.position.set(0, 0.68, -0.05);
    tvUnit.add(stand);

    g.add(tvUnit);

    // Animated 3D Robot Vacuum (掃拖機器人!)
    robotVacuum = new THREE.Group();
    robotVacuum.position.set(0, 0.07, 0.2);

    const vacBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.34, 0.11, 24),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.1 })
    );
    vacBody.castShadow = true;
    robotVacuum.add(vacBody);

    const lidar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.06, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
    );
    lidar.position.y = 0.08;
    robotVacuum.add(lidar);

    const ledRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.015, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.5 })
    );
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = 0.06;
    robotVacuum.add(ledRing);

    g.add(robotVacuum);
  }

  return { group: g, robotVacuum };
}

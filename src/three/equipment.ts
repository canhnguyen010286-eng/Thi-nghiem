import * as THREE from 'three';
import {
  DynamicLCD,
  createBeakerTexture,
  createBookCoverTexture,
  createBookPagesTexture,
  createBookSpineTexture,
  createBrushedMetalTexture,
  createCaliperScaleTexture,
  createContactShadowTexture,
  createDynamometerScaleTexture,
  createFlaskTexture,
  createGraduatedCylinderTexture,
  createLabBenchTexture,
  createLabMatTexture,
  createRulerTexture,
  createScaleDisplayTexture,
  createThermometerScaleTexture,
  createWallTileTexture,
  createWoodTexturePair
} from './textures';
import { ApparatusId, LIQUID_MAP } from '../data/labCatalog';

export interface LabMaterialKit {
  glass: THREE.MeshPhysicalMaterial;
  glassDark: THREE.MeshPhysicalMaterial;
  glassFrosted: THREE.MeshPhysicalMaterial;
  stainless: THREE.MeshPhysicalMaterial;
  brass: THREE.MeshPhysicalMaterial;
  anodizedBlue: THREE.MeshStandardMaterial;
  castIron: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  siliconeBlue: THREE.MeshStandardMaterial;
  redEnamel: THREE.MeshStandardMaterial;
  contactShadowTex: THREE.CanvasTexture;
}

export function createMaterialKit(isSoftwareGl: boolean, anisotropy: number): LabMaterialKit {
  const brushedSteel = createBrushedMetalTexture('#d4dce5', anisotropy, 11);
  const brushedBrass = createBrushedMetalTexture('#d6ad52', anisotropy, 22);

  return {
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xeef8ff,
      metalness: 0.02,
      roughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.88,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.96,
      ior: 1.47,
      thickness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    glassDark: new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      metalness: 0.04,
      roughness: 0.1,
      transparent: true,
      opacity: 0.44,
      clearcoat: 0.9,
      depthWrite: false
    }),
    glassFrosted: new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.0,
      roughness: 0.52,
      transparent: true,
      opacity: 0.62
    }),
    stainless: new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      map: brushedSteel,
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.25,
      anisotropy: isSoftwareGl ? 0 : 0.7
    }),
    brass: new THREE.MeshPhysicalMaterial({
      color: 0xd4af37,
      map: brushedBrass,
      metalness: 0.9,
      roughness: 0.24,
      anisotropy: isSoftwareGl ? 0 : 0.55
    }),
    anodizedBlue: new THREE.MeshStandardMaterial({
      color: 0x0369a1,
      metalness: 0.62,
      roughness: 0.34
    }),
    castIron: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.48,
      roughness: 0.78
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.0,
      roughness: 0.92
    }),
    siliconeBlue: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.0,
      roughness: 0.58
    }),
    redEnamel: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.18,
      roughness: 0.32
    }),
    contactShadowTex: createContactShadowTexture()
  };
}

export function tagInteractive(obj: THREE.Object3D, apparatusId: ApparatusId) {
  obj.traverse((child) => {
    child.userData.apparatusId = apparatusId;
    if ((child as THREE.Mesh).isMesh) {
      child.layers.enable(1);
    }
  });
}

function addContactShadow(parent: THREE.Group, tex: THREE.CanvasTexture, rx: number, rz: number, y = 0.004) {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.52,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = y;
  parent.add(plane);
  return plane;
}

function createMeniscusGeometry(radius: number, height: number, radialSegs = 40): THREE.BufferGeometry {
  // Cylinder with concave dipped top cap for realistic liquid meniscus
  const geo = new THREE.CylinderGeometry(radius, radius, Math.max(0.01, height), radialSegs, 1, false);
  geo.translate(0, height / 2, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > height * 0.9) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const rNorm = Math.min(1, Math.hypot(x, z) / radius);
      // Slight concave rise at wall edges (capillary meniscus)
      pos.setY(i, y + rNorm * rNorm * 0.042 - 0.015);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export interface ScaleRig {
  group: THREE.Group;
  panGroup: THREE.Group;
  panTopY: number;
  windRing: THREE.Mesh;
  lcd: DynamicLCD;
  tareBtn: THREE.Mesh;
  unitBtn: THREE.Mesh;
  powerBtn: THREE.Mesh;
}

export function buildDigitalScale(kit: LabMaterialKit, anisotropy: number): ScaleRig {
  const group = new THREE.Group();
  group.name = 'digital_scale';

  addContactShadow(group, kit.contactShadowTex, 1.32, 1.48);

  // 4 rubber leveling feet
  const footGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.07, 16);
  [
    [-0.92, -0.95],
    [0.92, -0.95],
    [-0.92, 0.95],
    [0.92, 0.95]
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, kit.rubber);
    foot.position.set(fx, 0.035, fz);
    foot.castShadow = true;
    foot.receiveShadow = true;
    group.add(foot);
  });

  // Main beveled chassis (ExtrudeGeometry)
  const w = 2.08;
  const d = 2.38;
  const r = 0.18;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 + r, -d / 2);
  shape.lineTo(w / 2 - r, -d / 2);
  shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
  shape.lineTo(w / 2, d / 2 - r);
  shape.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
  shape.lineTo(-w / 2 + r, d / 2);
  shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
  shape.lineTo(-w / 2, -d / 2 + r);
  shape.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);

  const chassisGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 4
  });
  chassisGeo.rotateX(-Math.PI / 2);
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0xeff3f8,
    metalness: 0.08,
    roughness: 0.38
  });
  const chassis = new THREE.Mesh(chassisGeo, chassisMat);
  chassis.position.y = 0.08;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Dark accent rear collar stripe
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.35,
    roughness: 0.45
  });
  const rearTrim = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.055, 0.08), trimMat);
  rearTrim.position.set(0, 0.42, -1.08);
  group.add(rearTrim);

  // Raised angled front display console deck (protrudes cleanly in front of chassis so LCD is NEVER occluded)
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(0, 0.34, 1.18);
  consoleGroup.rotation.x = 0.58; // tilts normal upward and toward +Z camera
  group.add(consoleGroup);

  const consoleMesh = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.24, 0.66), trimMat);
  consoleMesh.castShadow = true;
  consoleMesh.receiveShadow = true;
  consoleGroup.add(consoleMesh);

  // Dark recessed LCD frame bezel
  const lcdBezel = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.025, 0.54),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.2 })
  );
  lcdBezel.position.set(-0.24, 0.122, 0.0);
  consoleGroup.add(lcdBezel);

  // Dynamic glowing LCD display (MeshBasicMaterial keeps numbers razor-sharp with zero specular washout)
  const lcd = createScaleDisplayTexture(anisotropy);
  const lcdMat = new THREE.MeshBasicMaterial({
    map: lcd.texture,
    toneMapped: false
  });
  const lcdMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.30, 0.48), lcdMat);
  lcdMesh.position.set(-0.24, 0.136, 0.0);
  lcdMesh.rotation.x = -Math.PI / 2;
  consoleGroup.add(lcdMesh);

  // Spirit bubble level (top-right lip next to pan, proudly above chassis top y=0.465)
  const levelRing = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 10, 24), kit.brass);
  levelRing.rotation.x = Math.PI / 2;
  levelRing.position.set(0.84, 0.48, 0.24);
  group.add(levelRing);
  const levelLiquid = new THREE.Mesh(
    new THREE.CircleGeometry(0.072, 20),
    new THREE.MeshBasicMaterial({ color: 0x84cc16 })
  );
  levelLiquid.rotation.x = -Math.PI / 2;
  levelLiquid.position.set(0.84, 0.478, 0.24);
  group.add(levelLiquid);
  const levelBubble = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xf7fee7 })
  );
  levelBubble.scale.y = 0.45;
  levelBubble.position.set(0.84, 0.484, 0.24);
  group.add(levelBubble);

  // Tactile buttons (Tare, Unit, Power) mounted proudly on the angled console panel
  const makeBtn = (x: number, color: number, actionName: string) => {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.082, 0.055, 22),
      new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.12 })
    );
    btn.position.set(x, 0.145, 0.0);
    btn.castShadow = true;
    btn.userData.scaleButton = actionName;
    btn.layers.enable(1);
    consoleGroup.add(btn);
    return btn;
  };
  const tareBtn = makeBtn(0.55, 0x0284c7, 'tare');
  const unitBtn = makeBtn(0.73, 0x64748b, 'unit');
  const powerBtn = makeBtn(0.90, 0xdc2626, 'power');

  // Glass wind-shield collar ring around pan
  const windRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.86, 0.19, 44, 1, true),
    kit.glassDark
  );
  windRing.position.set(0, 0.56, -0.2);
  windRing.renderOrder = 3;
  windRing.userData.explodeOffset = new THREE.Vector3(0, 0.45, 0);
  group.add(windRing);

  // Weighing pan group (animates depression under mass)
  const panGroup = new THREE.Group();
  panGroup.position.set(0, 0.46, -0.2);
  panGroup.userData.explodeOffset = new THREE.Vector3(0, 0.72, 0);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.1, 24), kit.castIron);
  stem.position.y = 0.04;
  panGroup.add(stem);

  // Lathe profiled brushed stainless pan
  const panPts = [
    new THREE.Vector2(0, 0.07),
    new THREE.Vector2(0.72, 0.07),
    new THREE.Vector2(0.77, 0.085),
    new THREE.Vector2(0.785, 0.135),
    new THREE.Vector2(0.755, 0.14),
    new THREE.Vector2(0.73, 0.105),
    new THREE.Vector2(0, 0.105)
  ];
  const panGeo = new THREE.LatheGeometry(panPts, 48);
  const pan = new THREE.Mesh(panGeo, kit.stainless);
  pan.castShadow = true;
  pan.receiveShadow = true;
  panGroup.add(pan);

  // Subtle concentric grip ring on pan surface
  const panCenterRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.34, 40),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.4 })
  );
  panCenterRing.rotation.x = -Math.PI / 2;
  panCenterRing.position.y = 0.108;
  panGroup.add(panCenterRing);

  group.add(panGroup);

  tagInteractive(group, 'scale');
  // Keep specific button callbacks intact
  tareBtn.userData.scaleButton = 'tare';
  unitBtn.userData.scaleButton = 'unit';
  powerBtn.userData.scaleButton = 'power';

  return {
    group,
    panGroup,
    panTopY: 0.46 + 0.105,
    windRing,
    lcd,
    tareBtn,
    unitBtn,
    powerBtn
  };
}

export interface CylinderRig {
  group: THREE.Group;
  liquidMesh: THREE.Mesh;
  liquidMat: THREE.MeshPhysicalMaterial;
  surfaceRing: THREE.Mesh;
  glassWall: THREE.Mesh;
  collar: THREE.Mesh;
  innerBottomY: number;
  maxLiquidHeight: number;
  maxVolumeMl: number;
  innerRadius: number;
  bubbles: THREE.Mesh[];
}

export function buildGraduatedCylinder(kit: LabMaterialKit, anisotropy: number): CylinderRig {
  const group = new THREE.Group();
  group.name = 'graduated_cylinder';

  addContactShadow(group, kit.contactShadowTex, 0.78, 0.78);

  // Flared hexagonal stability base
  const hexShape = new THREE.Shape();
  const hexR = 0.68;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * hexR;
    const y = Math.sin(a) * hexR;
    if (i === 0) hexShape.moveTo(x, y);
    else hexShape.lineTo(x, y);
  }
  hexShape.closePath();

  const baseGeo = new THREE.ExtrudeGeometry(hexShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.035,
    bevelSegments: 3
  });
  baseGeo.rotateX(-Math.PI / 2);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xe2eef8,
    metalness: 0.05,
    roughness: 0.25,
    transparent: true,
    opacity: 0.86
  });
  const hexBase = new THREE.Mesh(baseGeo, baseMat);
  hexBase.position.y = 0.03;
  hexBase.castShadow = true;
  hexBase.receiveShadow = true;
  group.add(hexBase);

  // Flared glass foot socket
  const footPts = [
    new THREE.Vector2(0.0, 0.16),
    new THREE.Vector2(0.46, 0.16),
    new THREE.Vector2(0.39, 0.3),
    new THREE.Vector2(0.38, 0.34),
    new THREE.Vector2(0.0, 0.34)
  ];
  const foot = new THREE.Mesh(new THREE.LatheGeometry(footPts, 36), kit.glassFrosted);
  foot.castShadow = true;
  group.add(foot);

  // Borosilicate cylinder body (Lathe with rolled rim lip)
  const innerRadius = 0.345;
  const wallPts = [
    new THREE.Vector2(0.0, 0.26),
    new THREE.Vector2(0.38, 0.26),
    new THREE.Vector2(0.38, 2.58),
    new THREE.Vector2(0.435, 2.66),
    new THREE.Vector2(0.405, 2.695),
    new THREE.Vector2(innerRadius, 2.62),
    new THREE.Vector2(innerRadius, 0.3),
    new THREE.Vector2(0.0, 0.3)
  ];
  const glassWall = new THREE.Mesh(new THREE.LatheGeometry(wallPts, 48), kit.glass);
  glassWall.renderOrder = 4;
  glassWall.castShadow = true;
  glassWall.userData.explodeOffset = new THREE.Vector3(0, 0.32, 0);
  group.add(glassWall);

  // Engraved crisp graduated markings overlay cylinder
  const scaleTex = createGraduatedCylinderTexture(anisotropy);
  const scaleMat = new THREE.MeshBasicMaterial({
    map: scaleTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });
  const scaleMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.386, 0.386, 2.18, 48, 1, true),
    scaleMat
  );
  scaleMesh.position.y = 1.41;
  // Face the markings toward +Z camera
  scaleMesh.rotation.y = -Math.PI / 2;
  scaleMesh.renderOrder = 5;
  scaleMesh.userData.explodeOffset = new THREE.Vector3(0, 0.32, 0);
  group.add(scaleMesh);

  // Silicone protective bumper collar near the rim
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.405, 0.048, 14, 36),
    kit.siliconeBlue
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 2.42;
  collar.castShadow = true;
  collar.userData.explodeOffset = new THREE.Vector3(0, 0.85, 0);
  group.add(collar);

  // Animated liquid volume with meniscus
  const liqDef = LIQUID_MAP.water;
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: liqDef.colorHex,
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: liqDef.opacity,
    clearcoat: 1.0,
    depthWrite: false
  });
  const innerBottomY = 0.31;
  const maxLiquidHeight = 2.02;
  const liquidMesh = new THREE.Mesh(createMeniscusGeometry(innerRadius - 0.012, 1.0, 36), liquidMat);
  liquidMesh.position.y = innerBottomY;
  liquidMesh.renderOrder = 2;
  group.add(liquidMesh);

  // Crisp meniscus highlight ring
  const surfaceRing = new THREE.Mesh(
    new THREE.RingGeometry(innerRadius - 0.036, innerRadius - 0.012, 36),
    new THREE.MeshBasicMaterial({
      color: liqDef.surfaceHex,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    })
  );
  surfaceRing.rotation.x = -Math.PI / 2;
  surfaceRing.position.y = innerBottomY + 1.015;
  surfaceRing.renderOrder = 3;
  group.add(surfaceRing);

  // Rising micro-bubbles pool
  const bubbleMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.72
  });
  const bubbles: THREE.Mesh[] = [];
  const bubbleGeo = new THREE.SphereGeometry(0.022, 8, 8);
  for (let i = 0; i < 16; i++) {
    const b = new THREE.Mesh(bubbleGeo, bubbleMat);
    b.visible = false;
    b.userData.speed = 0.55 + Math.random() * 0.75;
    b.userData.offset = Math.random() * Math.PI * 2;
    b.userData.rad = 0.04 + Math.random() * 0.22;
    group.add(b);
    bubbles.push(b);
  }

  tagInteractive(group, 'cylinder');

  return {
    group,
    liquidMesh,
    liquidMat,
    surfaceRing,
    glassWall,
    collar,
    innerBottomY,
    maxLiquidHeight,
    maxVolumeMl: 250,
    innerRadius,
    bubbles
  };
}

export interface OverflowRig {
  group: THREE.Group;
  canLiquid: THREE.Mesh;
  canLiquidMat: THREE.MeshPhysicalMaterial;
  catchLiquid: THREE.Mesh;
  catchLiquidMat: THREE.MeshPhysicalMaterial;
  streamMesh: THREE.Mesh;
  spoutMesh: THREE.Mesh;
  canInnerBottomY: number;
  canFullH: number;
  catchInnerBottomY: number;
  catchMaxH: number;
  canPosLocal: THREE.Vector3;
}

export function buildOverflowCan(kit: LabMaterialKit, anisotropy: number): OverflowRig {
  const group = new THREE.Group();
  group.name = 'overflow_can';

  // Main overflow can shifted left, catch beaker on right
  const canPosLocal = new THREE.Vector3(-0.32, 0, 0);
  const canGroup = new THREE.Group();
  canGroup.position.copy(canPosLocal);
  addContactShadow(canGroup, kit.contactShadowTex, 0.72, 0.72);

  // Brushed aluminum/steel bottom ring pedestal
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.09, 36), kit.castIron);
  foot.position.y = 0.045;
  foot.castShadow = true;
  foot.receiveShadow = true;
  canGroup.add(foot);

  // Translucent heavy glass overflow cylinder so students can see specimen inside!
  const pts = [
    new THREE.Vector2(0, 0.09),
    new THREE.Vector2(0.54, 0.09),
    new THREE.Vector2(0.54, 1.48),
    new THREE.Vector2(0.59, 1.54),
    new THREE.Vector2(0.555, 1.56),
    new THREE.Vector2(0.5, 1.48),
    new THREE.Vector2(0.5, 0.14),
    new THREE.Vector2(0, 0.14)
  ];
  const canWall = new THREE.Mesh(new THREE.LatheGeometry(pts, 44), kit.glass);
  canWall.renderOrder = 4;
  canWall.castShadow = true;
  canWall.userData.explodeOffset = new THREE.Vector3(0, 0.35, 0);
  canGroup.add(canWall);

  // Angled brass overflow spout (TubeGeometry)
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.49, 1.15, 0),
    new THREE.Vector3(0.76, 1.07, 0),
    new THREE.Vector3(1.04, 0.94, 0)
  ]);
  const spoutMesh = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 18, 0.055, 14, false), kit.brass);
  spoutMesh.castShadow = true;
  canGroup.add(spoutMesh);

  // Brass mounting grommet collar around spout base
  const grommet = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.022, 10, 20), kit.brass);
  grommet.position.set(0.525, 1.14, 0);
  grommet.rotation.y = Math.PI / 2;
  canGroup.add(grommet);

  // Can water level sits right up to the spout height
  const liqDef = LIQUID_MAP.water;
  const canLiquidMat = new THREE.MeshPhysicalMaterial({
    color: liqDef.colorHex,
    roughness: 0.08,
    transparent: true,
    opacity: liqDef.opacity,
    clearcoat: 1.0,
    depthWrite: false
  });
  const canInnerBottomY = 0.15;
  const canFullH = 0.98;
  const canLiquid = new THREE.Mesh(createMeniscusGeometry(0.485, canFullH, 36), canLiquidMat);
  canLiquid.position.y = canInnerBottomY;
  canLiquid.renderOrder = 2;
  canGroup.add(canLiquid);

  // Label decal on front
  const canLabelTex = createBeakerTexture('BÌNH TRÀN', 200, anisotropy, '#b45309');
  const canLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.546, 0.546, 1.12, 40, 1, true),
    new THREE.MeshBasicMaterial({ map: canLabelTex, transparent: true, depthWrite: false })
  );
  canLabel.position.y = 0.72;
  canLabel.rotation.y = -Math.PI / 2;
  canLabel.renderOrder = 5;
  canGroup.add(canLabel);

  group.add(canGroup);

  // Curved animated pouring stream from spout tip down into catch beaker
  const streamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(canPosLocal.x + 1.02, 0.93, 0),
    new THREE.Vector3(canPosLocal.x + 1.16, 0.78, 0),
    new THREE.Vector3(canPosLocal.x + 1.24, 0.34, 0)
  ]);
  const streamMesh = new THREE.Mesh(
    new THREE.TubeGeometry(streamCurve, 18, 0.032, 10, false),
    new THREE.MeshBasicMaterial({
      color: liqDef.surfaceHex,
      transparent: true,
      opacity: 0.82
    })
  );
  streamMesh.visible = false;
  group.add(streamMesh);

  // Catch beaker sitting under spout tip
  const catchGroup = new THREE.Group();
  catchGroup.position.set(0.92, 0, 0);
  addContactShadow(catchGroup, kit.contactShadowTex, 0.5, 0.5);

  const catchPts = [
    new THREE.Vector2(0, 0.01),
    new THREE.Vector2(0.36, 0.01),
    new THREE.Vector2(0.38, 0.05),
    new THREE.Vector2(0.38, 0.78),
    new THREE.Vector2(0.42, 0.83),
    new THREE.Vector2(0.39, 0.85),
    new THREE.Vector2(0.35, 0.78),
    new THREE.Vector2(0.35, 0.05),
    new THREE.Vector2(0, 0.05)
  ];
  const catchWall = new THREE.Mesh(new THREE.LatheGeometry(catchPts, 36), kit.glass);
  catchWall.renderOrder = 4;
  catchWall.castShadow = true;
  catchGroup.add(catchWall);

  const catchScaleTex = createBeakerTexture('CỐC HỨNG', 100, anisotropy, '#0369a1');
  const catchScale = new THREE.Mesh(
    new THREE.CylinderGeometry(0.386, 0.386, 0.72, 36, 1, true),
    new THREE.MeshBasicMaterial({ map: catchScaleTex, transparent: true, depthWrite: false })
  );
  catchScale.position.y = 0.42;
  catchScale.rotation.y = -Math.PI / 2;
  catchScale.renderOrder = 5;
  catchGroup.add(catchScale);

  const catchLiquidMat = new THREE.MeshPhysicalMaterial({
    color: liqDef.colorHex,
    roughness: 0.08,
    transparent: true,
    opacity: liqDef.opacity + 0.08,
    clearcoat: 1.0,
    depthWrite: false
  });
  const catchInnerBottomY = 0.06;
  const catchMaxH = 0.64;
  const catchLiquid = new THREE.Mesh(createMeniscusGeometry(0.338, 0.01, 30), catchLiquidMat);
  catchLiquid.position.y = catchInnerBottomY;
  catchLiquid.renderOrder = 2;
  catchLiquid.scale.y = 0.001;
  catchLiquid.visible = false;
  catchGroup.add(catchLiquid);

  group.add(catchGroup);

  tagInteractive(group, 'overflow');

  return {
    group,
    canLiquid,
    canLiquidMat,
    catchLiquid,
    catchLiquidMat,
    streamMesh,
    spoutMesh,
    canInnerBottomY,
    canFullH,
    catchInnerBottomY,
    catchMaxH,
    canPosLocal
  };
}

export interface DynamometerRig {
  group: THREE.Group;
  springGroup: THREE.Group;
  pointerGroup: THREE.Group;
  hookAnchorWorldLocal: THREE.Vector3;
  baseHookY: number;
  housingTube: THREE.Mesh;
}

export function buildSpringDynamometer(kit: LabMaterialKit, anisotropy: number): DynamometerRig {
  const group = new THREE.Group();
  group.name = 'spring_dynamometer';

  addContactShadow(group, kit.contactShadowTex, 0.96, 0.72);

  // Heavy cast-iron retort stand base (beveled)
  const baseGeo = new THREE.BoxGeometry(1.52, 0.12, 1.08);
  const base = new THREE.Mesh(baseGeo, kit.castIron);
  base.position.set(0, 0.06, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Rubber corner feet
  [
    [-0.64, -0.42],
    [0.64, -0.42],
    [-0.64, 0.42],
    [0.64, 0.42]
  ].forEach(([fx, fz]) => {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.03, 12), kit.rubber);
    f.position.set(fx, 0.015, fz);
    group.add(f);
  });

  // Stainless steel vertical rod
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 3.65, 20), kit.stainless);
  rod.position.set(-0.46, 1.9, -0.22);
  rod.castShadow = true;
  group.add(rod);

  // Brass mounting collar at rod base
  const rodCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 20), kit.brass);
  rodCollar.position.set(-0.46, 0.16, -0.22);
  group.add(rodCollar);

  // Bosshead clamp + horizontal support arm
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), kit.anodizedBlue);
  clamp.position.set(-0.46, 3.35, -0.22);
  clamp.castShadow = true;
  group.add(clamp);

  const thumbScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 12), kit.brass);
  thumbScrew.rotation.z = Math.PI / 2;
  thumbScrew.position.set(-0.62, 3.35, -0.22);
  group.add(thumbScrew);

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.46, 3.35, -0.22),
    new THREE.Vector3(0.16, 3.35, -0.05),
    new THREE.Vector3(0.22, 3.35, 0.08)
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.035, 12, false), kit.stainless);
  arm.castShadow = true;
  group.add(arm);

  // Hanging top ring of dynamometer
  const dynoGroup = new THREE.Group();
  dynoGroup.position.set(0.22, 2.52, 0.08);
  group.add(dynoGroup);

  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 10, 24), kit.brass);
  topRing.position.y = 0.78;
  dynoGroup.add(topRing);

  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.14, 28), kit.anodizedBlue);
  topCap.position.y = 0.64;
  topCap.castShadow = true;
  dynoGroup.add(topCap);

  // Scale backing plate inside clear barrel
  const scaleTex = createDynamometerScaleTexture(anisotropy);
  const scalePlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 1.38),
    new THREE.MeshStandardMaterial({ map: scaleTex, roughness: 0.42, metalness: 0.05 })
  );
  scalePlate.position.set(0, -0.08, -0.04);
  dynoGroup.add(scalePlate);

  // Transparent outer cylinder housing (slides forward in exploded mode!)
  const housingTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.205, 0.205, 1.48, 32, 1, true),
    kit.glassDark
  );
  housingTube.position.y = -0.08;
  housingTube.renderOrder = 4;
  housingTube.userData.explodeOffset = new THREE.Vector3(0, 0, 0.55);
  dynoGroup.add(housingTube);

  const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.1, 28), kit.anodizedBlue);
  botCap.position.y = -0.82;
  dynoGroup.add(botCap);

  // True 3D helical spring (scales along Y cleanly from top anchor!)
  const springGroup = new THREE.Group();
  springGroup.position.set(0, 0.56, 0.02); // fixed top anchor inside barrel
  const springPts: THREE.Vector3[] = [];
  const turns = 12;
  const totalSteps = 120;
  const restLen = 0.58;
  for (let i = 0; i <= totalSteps; i++) {
    const t = i / totalSteps;
    const ang = t * turns * Math.PI * 2;
    const x = Math.cos(ang) * 0.068;
    const z = Math.sin(ang) * 0.068;
    const y = -t * restLen;
    springPts.push(new THREE.Vector3(x, y, z));
  }
  const springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 140, 0.011, 8, false);
  const springMesh = new THREE.Mesh(springGeo, kit.stainless);
  springGroup.add(springMesh);
  dynoGroup.add(springGroup);

  // Moving red pointer collar + bottom rod + brass S-hook
  const pointerGroup = new THREE.Group();
  pointerGroup.position.set(0, 0.56 - restLen, 0.02);

  const pointerRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 10, 24), kit.redEnamel);
  pointerRing.rotation.x = Math.PI / 2;
  pointerGroup.add(pointerRing);

  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 8), kit.redEnamel);
  needle.rotation.z = -Math.PI / 2;
  needle.position.set(-0.08, 0, 0.11);
  pointerGroup.add(needle);

  const pullRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.88, 12), kit.stainless);
  pullRod.position.y = -0.44;
  pointerGroup.add(pullRod);

  // Brass S-hook at the bottom
  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.88, 0),
    new THREE.Vector3(0.08, -0.96, 0),
    new THREE.Vector3(0.07, -1.08, 0),
    new THREE.Vector3(-0.02, -1.12, 0),
    new THREE.Vector3(-0.08, -1.05, 0)
  ]);
  const hook = new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 18, 0.017, 8, false), kit.brass);
  pointerGroup.add(hook);

  dynoGroup.add(pointerGroup);

  const baseHookY = 2.52 + (0.56 - restLen) - 1.1; // ≈ 1.40

  tagInteractive(group, 'dynamometer');

  return {
    group,
    springGroup,
    pointerGroup,
    hookAnchorWorldLocal: new THREE.Vector3(0.22, baseHookY, 0.08),
    baseHookY,
    housingTube
  };
}

export interface CaliperRig {
  group: THREE.Group;
  slidingJaw: THREE.Group;
  baseJawX: number;
  specimenSpotLocal: THREE.Vector3;
}

export function buildCaliperAndRuler(kit: LabMaterialKit, anisotropy: number): CaliperRig {
  const group = new THREE.Group();
  group.name = 'caliper_and_ruler';

  // Beveled precision stainless ruler resting front-left
  const rulerTex = createRulerTexture(anisotropy);
  const rulerMat = new THREE.MeshStandardMaterial({
    map: rulerTex,
    metalness: 0.72,
    roughness: 0.28
  });
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.032, 0.44), [
    kit.stainless,
    kit.stainless,
    rulerMat,
    kit.stainless,
    kit.stainless,
    kit.stainless
  ]);
  ruler.position.set(-2.35, 0.018, 0.22);
  ruler.rotation.y = 0.14;
  ruler.castShadow = true;
  ruler.receiveShadow = true;
  group.add(ruler);

  // Vernier Caliper resting slightly elevated on two small rubber pads
  const calGroup = new THREE.Group();
  calGroup.position.set(0.35, 0.038, -0.18);
  group.add(calGroup);

  addContactShadow(calGroup, kit.contactShadowTex, 1.55, 0.56, -0.02);

  const calTex = createCaliperScaleTexture(anisotropy);
  const beamMat = new THREE.MeshStandardMaterial({
    map: calTex,
    metalness: 0.76,
    roughness: 0.24
  });

  // Main scale beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.052, 0.28), [
    kit.stainless,
    kit.stainless,
    beamMat,
    kit.stainless,
    kit.stainless,
    kit.stainless
  ]);
  beam.position.set(0, 0.026, 0);
  beam.castShadow = true;
  beam.receiveShadow = true;
  calGroup.add(beam);

  // Fixed outside jaw (extruded tapered shape)
  const jawShape = new THREE.Shape();
  jawShape.moveTo(0, 0);
  jawShape.lineTo(0.24, 0);
  jawShape.lineTo(0.24, 0.66);
  jawShape.lineTo(0.11, 0.66);
  jawShape.lineTo(0, 0.34);
  jawShape.closePath();

  const jawGeo = new THREE.ExtrudeGeometry(jawShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2
  });
  jawGeo.rotateX(-Math.PI / 2);

  const fixedJaw = new THREE.Mesh(jawGeo, kit.stainless);
  fixedJaw.position.set(-1.12, 0.002, 0.14);
  fixedJaw.castShadow = true;
  calGroup.add(fixedJaw);

  // Sliding Vernier carriage & jaw
  const slidingJaw = new THREE.Group();
  const baseJawX = -0.88; // right edge of fixed jaw inner face
  slidingJaw.position.set(baseJawX + 0.42, 0, 0);

  const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.088, 0.35), kit.stainless);
  carriage.position.set(0.29, 0.044, 0);
  carriage.castShadow = true;
  slidingJaw.add(carriage);

  const movJaw = new THREE.Mesh(jawGeo, kit.stainless);
  movJaw.scale.x = -1;
  movJaw.position.set(0.24, 0.002, 0.14);
  movJaw.castShadow = true;
  slidingJaw.add(movJaw);

  // Brass thumb roller & locking screw
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.045, 16), kit.brass);
  roller.position.set(0.46, 0.065, 0.18);
  slidingJaw.add(roller);

  const lockScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.09, 14), kit.brass);
  lockScrew.position.set(0.26, 0.11, -0.09);
  slidingJaw.add(lockScrew);

  // Depth rod protruding to the right
  const depthRod = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 0.04), kit.stainless);
  depthRod.position.set(1.38, 0.025, 0);
  slidingJaw.add(depthRod);

  calGroup.add(slidingJaw);

  tagInteractive(group, 'caliper');

  return {
    group,
    slidingJaw,
    baseJawX: -0.88,
    specimenSpotLocal: new THREE.Vector3(-0.34, 0.005, 0.42)
  };
}

export interface ThermometerRig {
  group: THREE.Group;
  columnMesh: THREE.Mesh;
  columnMaxH: number;
  columnBaseY: number;
}

export function buildThermometerAssembly(kit: LabMaterialKit, anisotropy: number): ThermometerRig {
  const group = new THREE.Group();
  group.name = 'thermometer';

  addContactShadow(group, kit.contactShadowTex, 0.45, 0.45);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 24), kit.brass);
  base.position.y = 0.04;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const standRod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.2, 14), kit.stainless);
  standRod.position.set(-0.18, 1.15, -0.08);
  standRod.castShadow = true;
  group.add(standRod);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.08), kit.anodizedBlue);
  arm.position.set(-0.04, 1.92, -0.04);
  group.add(arm);

  // Enamel scale backing
  const scaleTex = createThermometerScaleTexture(anisotropy);
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 1.85, 0.055),
    new THREE.MeshStandardMaterial({ map: scaleTex, roughness: 0.35 })
  );
  backing.position.set(0.08, 1.38, 0);
  backing.castShadow = true;
  group.add(backing);

  // Clear outer glass capillary housing
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.72, 16), kit.glass);
  tube.position.set(0.08, 1.36, 0.046);
  tube.renderOrder = 4;
  group.add(tube);

  // Glowing red alcohol reservoir bulb
  const alcoholMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0xbe123c,
    emissiveIntensity: 0.45,
    roughness: 0.16
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 20), alcoholMat);
  bulb.position.set(0.08, 0.56, 0.046);
  group.add(bulb);

  const columnMaxH = 1.48;
  const columnBaseY = 0.62;
  const columnGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.0, 12);
  columnGeo.translate(0, 0.5, 0);
  const columnMesh = new THREE.Mesh(columnGeo, alcoholMat);
  columnMesh.position.set(0.08, columnBaseY, 0.046);
  group.add(columnMesh);

  tagInteractive(group, 'thermometer');
  return { group, columnMesh, columnMaxH, columnBaseY };
}

export interface LampRig {
  group: THREE.Group;
  flameGroup: THREE.Group;
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  capMesh: THREE.Mesh;
  flameLight: THREE.PointLight;
}

export function buildSpiritLamp(kit: LabMaterialKit): LampRig {
  const group = new THREE.Group();
  group.name = 'spirit_lamp';

  addContactShadow(group, kit.contactShadowTex, 0.62, 0.62);

  // Faceted thick glass reservoir
  const lampPts = [
    new THREE.Vector2(0, 0.01),
    new THREE.Vector2(0.42, 0.01),
    new THREE.Vector2(0.5, 0.12),
    new THREE.Vector2(0.48, 0.36),
    new THREE.Vector2(0.24, 0.52),
    new THREE.Vector2(0.16, 0.58),
    new THREE.Vector2(0.16, 0.66),
    new THREE.Vector2(0, 0.66)
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(lampPts, 10), kit.glass);
  body.renderOrder = 4;
  body.castShadow = true;
  group.add(body);

  // Inner blue ethanol fuel
  const fuel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.39, 0.42, 0.28, 10),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.46,
      roughness: 0.1
    })
  );
  fuel.position.y = 0.2;
  fuel.renderOrder = 2;
  group.add(fuel);

  // Knurled brass wick collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.17, 0.14, 24), kit.brass);
  collar.position.y = 0.68;
  collar.castShadow = true;
  group.add(collar);

  // Braided cotton wick
  const wick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.044, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.96 })
  );
  wick.position.y = 0.78;
  group.add(wick);

  // Flame assembly (layered blue core + orange outer glow)
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, 0.84, 0);

  const outerGeo = new THREE.ConeGeometry(0.095, 0.38, 16);
  outerGeo.translate(0, 0.19, 0);
  const flameOuter = new THREE.Mesh(
    outerGeo,
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  flameGroup.add(flameOuter);

  const innerGeo = new THREE.ConeGeometry(0.052, 0.19, 14);
  innerGeo.translate(0, 0.095, 0);
  const flameInner = new THREE.Mesh(
    innerGeo,
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  flameGroup.add(flameInner);

  const flameLight = new THREE.PointLight(0xff8c2b, 1.8, 4.5, 1.8);
  flameLight.position.set(0, 0.2, 0);
  flameGroup.add(flameLight);

  group.add(flameGroup);

  // Removable glass snuffer cap sitting beside lamp when lit
  const capPts = [
    new THREE.Vector2(0.185, 0),
    new THREE.Vector2(0.175, 0.28),
    new THREE.Vector2(0.06, 0.36),
    new THREE.Vector2(0, 0.36)
  ];
  const capMesh = new THREE.Mesh(new THREE.LatheGeometry(capPts, 24), kit.glassDark);
  capMesh.position.set(0.76, 0.005, 0.15);
  capMesh.castShadow = true;
  group.add(capMesh);

  tagInteractive(group, 'lamp');
  return { group, flameGroup, flameOuter, flameInner, capMesh, flameLight };
}

export interface BeakerRig {
  group: THREE.Group;
  liquidMat: THREE.MeshPhysicalMaterial;
  steamParticles: THREE.Mesh[];
}

export function buildBeaker(kit: LabMaterialKit, anisotropy: number): BeakerRig {
  const group = new THREE.Group();
  group.name = 'beaker_250';
  addContactShadow(group, kit.contactShadowTex, 0.62, 0.62);

  const pts = [
    new THREE.Vector2(0, 0.01),
    new THREE.Vector2(0.49, 0.01),
    new THREE.Vector2(0.51, 0.08),
    new THREE.Vector2(0.51, 1.18),
    new THREE.Vector2(0.56, 1.25),
    new THREE.Vector2(0.525, 1.27),
    new THREE.Vector2(0.475, 1.18),
    new THREE.Vector2(0.475, 0.07),
    new THREE.Vector2(0, 0.07)
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 44), kit.glass);
  body.renderOrder = 4;
  body.castShadow = true;
  group.add(body);

  const tex = createBeakerTexture('PYREX', 250, anisotropy, '#0369a1');
  const decal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.516, 0.516, 1.04, 40, 1, true),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  decal.position.y = 0.62;
  decal.rotation.y = -Math.PI / 2;
  decal.renderOrder = 5;
  group.add(decal);

  const liqDef = LIQUID_MAP.water;
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: liqDef.colorHex,
    roughness: 0.08,
    transparent: true,
    opacity: liqDef.opacity,
    clearcoat: 1.0,
    depthWrite: false
  });
  const liq = new THREE.Mesh(createMeniscusGeometry(0.46, 0.72, 36), liquidMat);
  liq.position.y = 0.08;
  liq.renderOrder = 2;
  group.add(liq);

  // Subtle steam puffs for hot liquid (> 65 C)
  const steamParticles: THREE.Mesh[] = [];
  const puffGeo = new THREE.SphereGeometry(0.11, 8, 8);
  for (let i = 0; i < 8; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    const puff = new THREE.Mesh(puffGeo, mat);
    puff.position.set((Math.random() - 0.5) * 0.45, 0.9 + Math.random() * 0.9, (Math.random() - 0.5) * 0.45);
    puff.userData.phase = Math.random();
    group.add(puff);
    steamParticles.push(puff);
  }

  tagInteractive(group, 'beaker');
  return { group, liquidMat, steamParticles };
}

export function buildErlenmeyerFlask(kit: LabMaterialKit, anisotropy: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'erlenmeyer_flask';
  addContactShadow(group, kit.contactShadowTex, 0.64, 0.64);

  const pts = [
    new THREE.Vector2(0, 0.01),
    new THREE.Vector2(0.54, 0.01),
    new THREE.Vector2(0.59, 0.08),
    new THREE.Vector2(0.54, 0.24),
    new THREE.Vector2(0.22, 1.02),
    new THREE.Vector2(0.21, 1.38),
    new THREE.Vector2(0.255, 1.44),
    new THREE.Vector2(0.22, 1.47),
    new THREE.Vector2(0.18, 1.38),
    new THREE.Vector2(0.19, 1.0),
    new THREE.Vector2(0.5, 0.22),
    new THREE.Vector2(0.54, 0.09),
    new THREE.Vector2(0, 0.07)
  ];
  const glass = new THREE.Mesh(new THREE.LatheGeometry(pts, 44), kit.glass);
  glass.renderOrder = 4;
  glass.castShadow = true;
  group.add(glass);

  // Vivid CuSO4 blue reagent inside
  const liqPts = [
    new THREE.Vector2(0, 0.08),
    new THREE.Vector2(0.52, 0.08),
    new THREE.Vector2(0.51, 0.22),
    new THREE.Vector2(0.36, 0.6),
    new THREE.Vector2(0, 0.6)
  ];
  const liq = new THREE.Mesh(
    new THREE.LatheGeometry(liqPts, 36),
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.08,
      transparent: true,
      opacity: 0.64,
      clearcoat: 1.0,
      depthWrite: false
    })
  );
  liq.renderOrder = 2;
  group.add(liq);

  const decalTex = createFlaskTexture(anisotropy);
  const decal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.56, 0.85, 36, 1, true),
    new THREE.MeshBasicMaterial({ map: decalTex, transparent: true, depthWrite: false })
  );
  decal.position.y = 0.54;
  decal.rotation.y = -Math.PI / 2;
  decal.renderOrder = 5;
  group.add(decal);

  // Frosted glass stopper resting beside flask
  const stopper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.145, 0.22, 18),
    kit.glassFrosted
  );
  stopper.position.set(0.66, 0.11, 0.28);
  stopper.rotation.z = Math.PI * 0.48;
  group.add(stopper);

  tagInteractive(group, 'flask');
  return group;
}

export function buildTestTubeRackAndProps(kit: LabMaterialKit, anisotropy: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'rack_and_props';

  const oak = createWoodTexturePair('#b98b56', '#7c5328', anisotropy, 55);
  const oakMat = new THREE.MeshStandardMaterial({
    map: oak.map,
    roughnessMap: oak.roughnessMap,
    roughness: 0.68,
    metalness: 0.0
  });

  // Oak rack
  const rack = new THREE.Group();
  addContactShadow(rack, kit.contactShadowTex, 0.96, 0.45);
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.075, 0.52), oakMat);
  basePlate.position.y = 0.038;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  rack.add(basePlate);

  const midPlate = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.055, 0.52), oakMat);
  midPlate.position.y = 0.72;
  midPlate.castShadow = true;
  rack.add(midPlate);

  [-0.76, 0.76].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.48), oakMat);
    post.position.set(px, 0.4, 0);
    post.castShadow = true;
    rack.add(post);
    // Brass corner pin accents
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 10), kit.brass);
    pin.position.set(px, 0.76, 0.16);
    rack.add(pin);
  });

  // 4 indicator test tubes
  const colors = [0x0ea5e9, 0xec4899, 0x22c55e, 0xf59e0b];
  colors.forEach((col, i) => {
    const tx = -0.51 + i * 0.34;
    const tubePts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.095, 0.095),
      new THREE.Vector2(0.095, 1.32),
      new THREE.Vector2(0.118, 1.36),
      new THREE.Vector2(0.09, 1.37),
      new THREE.Vector2(0.078, 1.32),
      new THREE.Vector2(0.078, 0.1),
      new THREE.Vector2(0, 0.02)
    ];
    const tube = new THREE.Mesh(new THREE.LatheGeometry(tubePts, 24), kit.glass);
    tube.position.set(tx, 0.075, 0);
    tube.renderOrder = 4;
    tube.castShadow = true;
    rack.add(tube);

    const fillH = 0.46 + (i % 2) * 0.18;
    const liq = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.072, fillH, 6, 16),
      new THREE.MeshPhysicalMaterial({
        color: col,
        transparent: true,
        opacity: 0.74,
        roughness: 0.1
      })
    );
    liq.position.set(tx, 0.11 + fillH / 2, 0);
    liq.renderOrder = 2;
    rack.add(liq);

    // Rubber stopper on top of alternating tubes
    if (i === 1 || i === 3) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.078, 0.14, 16), kit.rubber);
      cap.position.set(tx, 1.44, 0);
      rack.add(cap);
    }
  });
  group.add(rack);

  // Distilled water Wash Bottle (Bình tia nước cất)
  const wash = new THREE.Group();
  wash.position.set(1.22, 0, 0.48);
  addContactShadow(wash, kit.contactShadowTex, 0.42, 0.42);
  const washBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 0.96, 28),
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.48,
      metalness: 0.02,
      transparent: true,
      opacity: 0.88
    })
  );
  washBody.position.y = 0.48;
  washBody.castShadow = true;
  wash.add(washBody);

  const washCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.16, 20), kit.redEnamel);
  washCap.position.y = 1.04;
  wash.add(washCap);

  const nozzleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.1, 0),
    new THREE.Vector3(0, 1.42, 0),
    new THREE.Vector3(-0.18, 1.54, 0.08),
    new THREE.Vector3(-0.42, 1.38, 0.18)
  ]);
  const nozzle = new THREE.Mesh(
    new THREE.TubeGeometry(nozzleCurve, 18, 0.02, 8, false),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
  );
  wash.add(nozzle);
  group.add(wash);

  tagInteractive(group, 'rack');
  return group;
}

export function buildLabEnvironment(kit: LabMaterialKit, anisotropy: number): THREE.Group {
  const env = new THREE.Group();
  env.name = 'lab_environment';

  // Chemical-resistant phenolic slate bench top (y = 0 top surface!)
  const benchTex = createLabBenchTexture(anisotropy);
  const benchMat = new THREE.MeshStandardMaterial({
    map: benchTex,
    roughness: 0.72,
    metalness: 0.08
  });
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.36, 8.2), benchMat);
  benchTop.position.set(0, -0.18, -0.2);
  benchTop.receiveShadow = true;
  benchTop.castShadow = true;
  env.add(benchTop);

  // Beveled warm oak front edge rail
  const oakPair = createWoodTexturePair('#b58752', '#704a22', anisotropy, 88);
  const oakMat = new THREE.MeshStandardMaterial({
    map: oakPair.map,
    roughnessMap: oakPair.roughnessMap,
    roughness: 0.62
  });
  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(16.54, 0.42, 0.18), oakMat);
  frontRail.position.set(0, -0.2, 3.94);
  frontRail.receiveShadow = true;
  env.add(frontRail);

  // Subtle dark slate bench under-cabinet
  const cabinet = new THREE.Mesh(
    new THREE.BoxGeometry(15.6, 3.6, 7.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.1 })
  );
  cabinet.position.set(0, -2.18, -0.2);
  env.add(cabinet);

  // Precision measurement silicone mat sitting flush (+0.008)
  const matTex = createLabMatTexture(anisotropy);
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.016, 4.9),
    new THREE.MeshStandardMaterial({
      map: matTex,
      roughness: 0.88,
      metalness: 0.04
    })
  );
  matMesh.position.set(0.05, 0.008, 0.35);
  matMesh.receiveShadow = true;
  env.add(matMesh);

  // Modern ceramic tiled studio backsplash wall behind the bench
  const tileTex = createWallTileTexture(anisotropy);
  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 10),
    new THREE.MeshStandardMaterial({
      map: tileTex,
      roughness: 0.64,
      metalness: 0.04
    })
  );
  backWall.position.set(0, 4.2, -4.1);
  backWall.receiveShadow = true;
  env.add(backWall);

  // Subtle stainless wall rail & shelf
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.12, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52, metalness: 0.35 })
  );
  shelf.position.set(0, 3.45, -3.55);
  shelf.castShadow = true;
  shelf.receiveShadow = true;
  env.add(shelf);

  // Decorative background reagent bottles on upper shelf for depth
  const bottleColors = [0x0284c7, 0x059669, 0xd97706, 0x7c3aed, 0x0891b2];
  bottleColors.forEach((col, i) => {
    const bx = -4.2 + i * 2.1;
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 3.51, -3.52);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.25, 0.72, 18),
      new THREE.MeshPhysicalMaterial({
        color: i === 2 ? 0x92400e : 0xe0f2fe,
        transparent: true,
        opacity: i === 2 ? 0.85 : 0.45,
        roughness: 0.12
      })
    );
    body.position.y = 0.36;
    bGroup.add(body);
    const liq = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.22, 0.42, 16),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.18, transparent: true, opacity: 0.78 })
    );
    liq.position.y = 0.23;
    bGroup.add(liq);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 16), kit.rubber);
    cap.position.y = 0.79;
    bGroup.add(cap);
    env.add(bGroup);
  });

  // Brass magnifying glass resting neatly on far-left corner for rich lab storytelling
  const magGroup = new THREE.Group();
  magGroup.position.set(-4.9, 0, -1.6);
  magGroup.rotation.y = 0.6;
  const magRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 12, 32), kit.brass);
  magRim.position.y = 0.04;
  magRim.rotation.x = Math.PI / 2;
  magRim.castShadow = true;
  magGroup.add(magRim);
  const magLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 24, 14),
    kit.glassDark
  );
  magLens.scale.y = 0.16;
  magLens.position.y = 0.04;
  magGroup.add(magLens);
  const magHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.68, 16), oakMat);
  magHandle.rotation.z = Math.PI / 2;
  magHandle.position.set(0.66, 0.045, 0);
  magHandle.castShadow = true;
  magGroup.add(magHandle);
  env.add(magGroup);

  return env;
}

export function buildScienceBook(kit: LabMaterialKit, anisotropy: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'science_book';

  const bookW = 1.46;
  const bookD = 1.98;
  const coverH = 0.036;
  const pagesH = 0.21;
  const totalH = coverH * 2 + pagesH;

  addContactShadow(group, kit.contactShadowTex, bookW * 0.64, bookD * 0.6, 0.004);

  const clothMat = new THREE.MeshStandardMaterial({
    color: 0x0f2c44,
    roughness: 0.78,
    metalness: 0.06
  });
  const coverTex = createBookCoverTexture(anisotropy);
  const topCoverMat = new THREE.MeshStandardMaterial({
    map: coverTex,
    roughness: 0.56,
    metalness: 0.14
  });
  const pagesTex = createBookPagesTexture(anisotropy);
  const pagesMat = new THREE.MeshStandardMaterial({
    map: pagesTex,
    roughness: 0.92,
    metalness: 0.0
  });
  const spineTex = createBookSpineTexture(anisotropy);
  const spineMat = new THREE.MeshStandardMaterial({
    map: spineTex,
    roughness: 0.62,
    metalness: 0.12
  });

  // Bottom hardcover board
  const botBoard = new THREE.Mesh(new THREE.BoxGeometry(bookW, coverH, bookD), clothMat);
  botBoard.position.y = coverH / 2;
  botBoard.castShadow = true;
  botBoard.receiveShadow = true;
  group.add(botBoard);

  // Recessed cream paper block (slightly inset from cover lips)
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(bookW - 0.08, pagesH, bookD - 0.09),
    [pagesMat, clothMat, pagesMat, pagesMat, pagesMat, pagesMat]
  );
  pages.position.set(0.015, coverH + pagesH / 2, 0);
  pages.castShadow = true;
  pages.receiveShadow = true;
  group.add(pages);

  // Top hardcover board with crisp embossed Vietnamese title
  const topBoard = new THREE.Mesh(
    new THREE.BoxGeometry(bookW, coverH, bookD),
    [clothMat, clothMat, topCoverMat, clothMat, clothMat, clothMat]
  );
  topBoard.position.y = coverH + pagesH + coverH / 2;
  topBoard.castShadow = true;
  topBoard.receiveShadow = true;
  group.add(topBoard);

  // Rounded hardcover spine along the left edge (-X)
  const spineGeo = new THREE.CylinderGeometry(totalH / 2, totalH / 2, bookD, 24, 1, false, Math.PI, Math.PI);
  spineGeo.rotateX(Math.PI / 2);
  // Rotate UV so spine text runs cleanly along book height
  const spine = new THREE.Mesh(spineGeo, clothMat);
  spine.position.set(-bookW / 2, totalH / 2, 0);
  spine.scale.x = 0.34;
  spine.castShadow = true;
  group.add(spine);

  // Crisp flat spine title decal facing left (-X)
  const spineStrip = new THREE.Mesh(new THREE.PlaneGeometry(bookD - 0.08, totalH * 0.84), spineMat);
  spineStrip.position.set(-bookW / 2 - totalH * 0.172, totalH / 2, 0);
  spineStrip.rotation.y = -Math.PI / 2;
  group.add(spineStrip);

  // Subtle brass corner protectors on the front-right cover corners
  const cornerGeo = new THREE.BoxGeometry(0.11, coverH + 0.006, 0.11);
  [
    [bookW / 2 - 0.045, bookD / 2 - 0.045],
    [bookW / 2 - 0.045, -bookD / 2 + 0.045]
  ].forEach(([cx, cz]) => {
    const corner = new THREE.Mesh(cornerGeo, kit.brass);
    corner.position.set(cx, coverH + pagesH + coverH / 2, cz);
    group.add(corner);
  });

  // Crimson silk bookmark ribbon peeking out from bottom page edge onto bench
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, coverH + 0.05, bookD / 2 - 0.08),
    new THREE.Vector3(0.22, coverH + 0.015, bookD / 2 + 0.16),
    new THREE.Vector3(0.32, 0.012, bookD / 2 + 0.36),
    new THREE.Vector3(0.26, 0.012, bookD / 2 + 0.52)
  ]);
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.72,
    metalness: 0.04
  });
  const ribbon = new THREE.Mesh(new THREE.TubeGeometry(ribbonCurve, 20, 0.024, 6, false), ribbonMat);
  ribbon.scale.y = 0.38;
  ribbon.castShadow = true;
  group.add(ribbon);

  tagInteractive(group, 'book');
  return group;
}


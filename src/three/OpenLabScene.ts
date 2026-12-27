import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  APPARATUS_MAP,
  ApparatusId,
  LIQUID_MAP,
  LiquidId,
  SPECIMEN_MAP,
  ScaleUnit,
  SpecimenId,
  StationId,
  computePhysics
} from '../data/labCatalog';
import { labAudio } from './audio';
import {
  BeakerRig,
  CylinderRig,
  DynamometerRig,
  LampRig,
  OverflowRig,
  ScaleRig,
  ThermometerRig,
  CaliperRig,
  buildBeaker,
  buildCaliperAndRuler,
  buildDigitalScale,
  buildErlenmeyerFlask,
  buildGraduatedCylinder,
  buildLabEnvironment,
  buildOverflowCan,
  buildScienceBook,
  buildSpiritLamp,
  buildSpringDynamometer,
  buildTestTubeRackAndProps,
  buildThermometerAssembly,
  createMaterialKit
} from './equipment';
import { SpecimenObject, buildAllSpecimens, buildSpecimenTray } from './specimens';

export interface LabSceneState {
  selectedSpecimen: SpecimenId;
  station: StationId;
  liquid: LiquidId;
  baseVolumeMl: number;
  temperatureC: number;
  windMps: number;
  lampOn: boolean;
  tareOffsetG: number;
  scaleUnit: ScaleUnit;
  scalePowered: boolean;
  exploded: boolean;
  focusedApparatus: ApparatusId;
}

export interface LabSceneCallbacks {
  onSelectSpecimen: (id: SpecimenId, isPlacement?: boolean) => void;
  onChangeStation: (station: StationId) => void;
  onFocusApparatus: (id: ApparatusId) => void;
  onScaleButton: (action: 'tare' | 'unit' | 'power') => void;
}

// Reusable module-scoped math helpers (zero GC inside animation loop)
const _tmpVec = new THREE.Vector3();
const _tmpTarget = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class OpenLabScene {
  private container: HTMLElement;
  private callbacks: LabSceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  private scaleRig: ScaleRig;
  private cylinderRig: CylinderRig;
  private overflowRig: OverflowRig;
  private dynoRig: DynamometerRig;
  private caliperRig: CaliperRig;
  private thermoRig: ThermometerRig;
  private lampRig: LampRig;
  private beakerRig: BeakerRig;
  private specimens: Record<SpecimenId, SpecimenObject>;
  private explodables: { obj: THREE.Object3D; basePos: THREE.Vector3; offset: THREE.Vector3 }[] = [];

  private state: LabSceneState;
  private activeCamGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;

  // Dynamic physics states
  private displayedMassG = 0;
  private physicalPanMassG = 0;
  private lastLcdSignature = '';
  private currentCylVolMl = 120;
  private currentCatchVolMl = 0;
  private overflowStreamTimer = 0;
  private bubbleBurstTimer = 0;
  private currentSpringStretch = 0;
  private currentCaliperGap = 0.42;
  private currentTempC = 25;
  private currentExplode = 0;
  private rippleAmp = 0;
  private prevStation: StationId = 'tray';
  private prevSpecimen: SpecimenId = 'copper';
  private latestMeasuredMassG = 224.0;
  private latestMeasuredVolMl = 25.0;
  private latestMeasuredWeightN = 2.2;
  private windGustPhase = 0;
  private trialCount = 0;
  private nextDriftAt = 3;
  private trialDriftG = 0;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();
  private lastHoverCheck = 0;
  private hoveredName: string | null = null;

  // Loop management
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private resizeObserver: ResizeObserver;

  // Drag & drop state
  private draggingSpecimen: SpecimenId | null = null;
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.1);
  private dragHitPos = new THREE.Vector3();
  private dropRingMesh: THREE.Mesh;

  // World positions for stations
  private readonly scalePos = new THREE.Vector3(-2.85, 0, 0.55);
  private readonly cylPos = new THREE.Vector3(-0.95, 0, -0.35);
  private readonly overflowPos = new THREE.Vector3(1.15, 0, -0.35);
  private readonly dynoPos = new THREE.Vector3(3.15, 0, -0.55);
  private readonly caliperPos = new THREE.Vector3(0.45, 0, 1.72);
  private readonly trayPos = new THREE.Vector3(-0.1, 0, 2.75);

  constructor(container: HTMLElement, initialState: LabSceneState, callbacks: LabSceneCallbacks) {
    this.container = container;
    this.state = { ...initialState };
    this.callbacks = callbacks;
    this.currentCylVolMl = initialState.baseVolumeMl;
    this.currentTempC = initialState.temperatureC;
    this.prevStation = initialState.station;
    this.prevSpecimen = initialState.selectedSpecimen;

    this.isSoftwareGl = detectSoftwareGl();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    // WebGL context safety
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    const maxAniso = this.isSoftwareGl ? 1 : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    // Scene & bright modern studio background
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdce5ef);
    this.scene.fog = new THREE.Fog(0xdce5ef, 18, 38);

    // Mandatory studio environment map for realistic PBR metal & glass reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    const startCam = APPARATUS_MAP.overview;
    this.camera.position.set(...startCam.cameraPos);

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minPolarAngle = 0.18;
    this.controls.minDistance = 2.1;
    this.controls.maxDistance = 16.5;
    this.controls.target.set(...startCam.cameraTarget);
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.activeCamGoal = null;
    });

    // Studio 3-point warm/cool lighting rig
    const hemi = new THREE.HemisphereLight(0xf1f7ff, 0x3b4450, 0.85);
    hemi.position.set(0, 12, 0);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.95);
    keyLight.position.set(6.5, 11, 7.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcbe2ff, 0.72);
    fillLight.position.set(-7, 5, 4);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.65);
    rimLight.position.set(0, 6.5, -8);
    this.scene.add(rimLight);

    // Build shared materials & all lab assemblies
    const kit = createMaterialKit(this.isSoftwareGl, maxAniso);

    this.scene.add(buildLabEnvironment(kit, maxAniso));

    this.scaleRig = buildDigitalScale(kit, maxAniso);
    this.scaleRig.group.position.copy(this.scalePos);
    this.scene.add(this.scaleRig.group);

    this.cylinderRig = buildGraduatedCylinder(kit, maxAniso);
    this.cylinderRig.group.position.copy(this.cylPos);
    this.scene.add(this.cylinderRig.group);

    this.overflowRig = buildOverflowCan(kit, maxAniso);
    this.overflowRig.group.position.copy(this.overflowPos);
    this.scene.add(this.overflowRig.group);

    this.dynoRig = buildSpringDynamometer(kit, maxAniso);
    this.dynoRig.group.position.copy(this.dynoPos);
    this.scene.add(this.dynoRig.group);

    this.caliperRig = buildCaliperAndRuler(kit, maxAniso);
    this.caliperRig.group.position.copy(this.caliperPos);
    this.scene.add(this.caliperRig.group);

    this.thermoRig = buildThermometerAssembly(kit, maxAniso);
    this.thermoRig.group.position.set(-2.05, 0, -1.35);
    this.scene.add(this.thermoRig.group);

    this.lampRig = buildSpiritLamp(kit);
    this.lampRig.group.position.set(0.15, 0, -1.8);
    this.scene.add(this.lampRig.group);

    this.beakerRig = buildBeaker(kit, maxAniso);
    this.beakerRig.group.position.set(-2.85, 0, -1.35);
    this.scene.add(this.beakerRig.group);

    const flask = buildErlenmeyerFlask(kit, maxAniso);
    flask.position.set(2.35, 0, -1.75);
    this.scene.add(flask);

    const rack = buildTestTubeRackAndProps(kit, maxAniso);
    rack.position.set(4.35, 0, -1.55);
    rack.rotation.y = -0.22;
    this.scene.add(rack);

    // Hardcover textbook "Khoa học Tự nhiên Nâng cao" placed neatly on front-right bench
    const book = buildScienceBook(kit, maxAniso);
    book.position.set(3.68, 0, 1.72);
    book.rotation.y = -0.26;
    this.scene.add(book);

    // Walnut velvet tray + 6 upgraded specimens
    const trayBuilt = buildSpecimenTray(kit, maxAniso);
    trayBuilt.group.position.copy(this.trayPos);
    this.scene.add(trayBuilt.group);

    this.specimens = buildAllSpecimens(kit, maxAniso, this.trayPos, trayBuilt.slots);
    Object.values(this.specimens).forEach((s) => this.scene.add(s.group));

    // Subtle glowing ring shown ONLY while manually dragging a specimen to indicate drop target
    const ringGeo = new THREE.RingGeometry(0.62, 0.76, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    this.dropRingMesh = new THREE.Mesh(ringGeo, ringMat);
    this.dropRingMesh.visible = false;
    this.dropRingMesh.position.y = 0.025;
    this.scene.add(this.dropRingMesh);

    // Register explodable sub-parts for inspection mode
    this.scene.traverse((obj) => {
      if (obj.userData.explodeOffset instanceof THREE.Vector3) {
        this.explodables.push({
          obj,
          basePos: obj.position.clone(),
          offset: obj.userData.explodeOffset.clone()
        });
      }
    });

    // Restrict raycaster to interactive layer 1
    this.raycaster.layers.set(1);

    // Bind pointer interaction
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointermove', this.onPointerMove);

    // Resize observer
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Apply initial liquid visual
    this.applyLiquidVisual(initialState.liquid);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.tick();
  }

  public updateState(next: LabSceneState) {
    const prevLiquid = this.state.liquid;
    const prevLamp = this.state.lampOn;
    const prevFocus = this.state.focusedApparatus;
    this.state = { ...next };

    if (prevLiquid !== next.liquid) {
      this.applyLiquidVisual(next.liquid);
    }

    if (prevLamp !== next.lampOn) {
      labAudio.playFlameToggle(next.lampOn);
    }

    // Trigger tactile sound & physics bursts when placing specimens
    if (this.prevStation !== next.station || this.prevSpecimen !== next.selectedSpecimen) {
      const spec = SPECIMEN_MAP[next.selectedSpecimen];
      if (next.station === 'scale') {
        labAudio.playMetalClink(spec.massG > 100);
      } else if (next.station === 'cylinder') {
        labAudio.playSplash();
        this.rippleAmp = 1.0;
        this.bubbleBurstTimer = 1.6;
      } else if (next.station === 'overflow') {
        labAudio.playSplash();
        this.overflowStreamTimer = 1.85;
        this.currentCatchVolMl = 0;
      } else if (next.station === 'dynamometer') {
        labAudio.playMetalClink(false);
      } else if (next.station === 'caliper') {
        labAudio.playClick();
      } else if (next.station === 'tray') {
        labAudio.playWoodTap();
      }

      if (next.station !== 'overflow') {
        this.overflowStreamTimer = 0;
      }

      if (next.station === 'scale' || next.station === 'dynamometer') {
        this.advanceMeasurementTrial(spec.massG);
      }

      this.prevStation = next.station;
      this.prevSpecimen = next.selectedSpecimen;
    }

    if (prevFocus !== next.focusedApparatus) {
      this.focusCameraOn(next.focusedApparatus);
    }
  }

  public advanceMeasurementTrial(massG?: number) {
    const specMass = massG ?? SPECIMEN_MAP[this.state.selectedSpecimen].massG;
    if (this.trialCount >= this.nextDriftAt) {
      // Just finished the shifted 3rd/4th trial -> reset cycle and pick next 3rd or 4th
      this.trialCount = 1;
      this.nextDriftAt = Math.random() < 0.5 ? 3 : 4;
      this.trialDriftG = 0;
      return;
    }

    this.trialCount += 1;
    if (this.trialCount === this.nextDriftAt) {
      // Realistic natural shift up or down (±0.5% to ±1.2%, clamped 0.2–2.8 g) on 3rd or 4th weighing
      const pct = 0.005 + Math.random() * 0.007;
      const mag = Math.max(0.2, Math.min(2.8, specMass * pct));
      const sign = Math.random() < 0.5 ? -1 : 1;
      this.trialDriftG = Number((sign * mag).toFixed(1));
    } else {
      this.trialDriftG = 0;
    }
  }

  public getLiveMeasurementSnapshot() {
    return {
      massG: Number(this.latestMeasuredMassG.toFixed(1)),
      volumeMl: Number(this.latestMeasuredVolMl.toFixed(1)),
      weightN: Number(this.latestMeasuredWeightN.toFixed(2)),
      driftG: Number(this.trialDriftG.toFixed(1))
    };
  }

  public focusCameraOn(apparatusId: ApparatusId) {
    const info = APPARATUS_MAP[apparatusId] || APPARATUS_MAP.overview;
    this.activeCamGoal = {
      pos: new THREE.Vector3(...info.cameraPos),
      target: new THREE.Vector3(...info.cameraTarget)
    };
  }

  private applyLiquidVisual(liquidId: LiquidId) {
    const def = LIQUID_MAP[liquidId];
    [
      this.cylinderRig.liquidMat,
      this.overflowRig.canLiquidMat,
      this.overflowRig.catchLiquidMat,
      this.beakerRig.liquidMat
    ].forEach((m) => {
      m.color.setHex(def.colorHex);
      m.opacity = def.opacity;
      m.needsUpdate = true;
    });
    (this.cylinderRig.surfaceRing.material as THREE.MeshBasicMaterial).color.setHex(def.surfaceHex);
    (this.overflowRig.streamMesh.material as THREE.MeshBasicMaterial).color.setHex(def.surfaceHex);
  }

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.set(e.clientX, e.clientY);
    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    if (hits.length > 0 && hits[0].object.userData.specimenId && !hits[0].object.userData.scaleButton) {
      const specId = hits[0].object.userData.specimenId as SpecimenId;
      this.draggingSpecimen = specId;
      this.controls.enabled = false;
      this.activeCamGoal = null;
      this.raycaster.ray.intersectPlane(this.dragPlane, this.dragHitPos);
      this.renderer.domElement.style.cursor = 'grabbing';
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.draggingSpecimen) {
      this.updatePointer(e);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      this.raycaster.ray.intersectPlane(this.dragPlane, this.dragHitPos);
      this.dragHitPos.x = THREE.MathUtils.clamp(this.dragHitPos.x, -4.8, 4.6);
      this.dragHitPos.z = THREE.MathUtils.clamp(this.dragHitPos.z, -1.6, 3.5);
      const drop = this.pickNearestDropStation(this.dragHitPos);
      const targetPos =
        drop === 'scale'
          ? this.scalePos
          : drop === 'cylinder'
          ? this.cylPos
          : drop === 'overflow'
          ? this.overflowPos
          : drop === 'dynamometer'
          ? this.dynoPos
          : drop === 'caliper'
          ? this.caliperPos
          : null;
      if (targetPos) {
        this.dropRingMesh.visible = true;
        this.dropRingMesh.position.set(targetPos.x, 0.028, targetPos.z);
        const pulse = 1 + Math.sin(this.elapsed * 8) * 0.04;
        this.dropRingMesh.scale.set(pulse, 1, pulse);
      } else {
        this.dropRingMesh.visible = false;
      }
      return;
    }

    const now = performance.now();
    if (now - this.lastHoverCheck < 65) return;
    this.lastHoverCheck = now;

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    if (hits.length > 0) {
      const obj = hits[0].object;
      const specId = obj.userData.specimenId as SpecimenId | undefined;
      const btn = obj.userData.scaleButton as string | undefined;
      const appId = obj.userData.apparatusId as ApparatusId | undefined;
      if (specId) {
        this.renderer.domElement.style.cursor = 'grab';
        this.hoveredName = specId;
        return;
      }
      if (btn || appId) {
        this.renderer.domElement.style.cursor = 'pointer';
        this.hoveredName = btn || appId || null;
        return;
      }
    }
    if (this.hoveredName !== null) {
      this.hoveredName = null;
      this.renderer.domElement.style.cursor = 'default';
    }
  };

  private pickNearestDropStation(pt: THREE.Vector3): StationId {
    const candidates: { id: StationId; pos: THREE.Vector3; radius: number }[] = [
      { id: 'scale', pos: this.scalePos, radius: 1.55 },
      { id: 'cylinder', pos: this.cylPos, radius: 1.0 },
      { id: 'overflow', pos: this.overflowPos, radius: 1.25 },
      { id: 'dynamometer', pos: this.dynoPos, radius: 1.15 },
      { id: 'caliper', pos: this.caliperPos, radius: 1.1 }
    ];
    let best: StationId = 'tray';
    let bestDist = Infinity;
    for (const c of candidates) {
      const d = Math.hypot(pt.x - c.pos.x, pt.z - c.pos.z);
      if (d < c.radius && d < bestDist) {
        bestDist = d;
        best = c.id;
      }
    }
    return best;
  }

  private onPointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);

    if (this.draggingSpecimen) {
      const specId = this.draggingSpecimen;
      this.draggingSpecimen = null;
      this.dropRingMesh.visible = false;
      this.controls.enabled = true;
      this.renderer.domElement.style.cursor = 'default';

      if (dist <= 6) {
        // Quick click selects the specimen to inspect its overview card.
        // Manual drag-and-drop is required to place it onto any apparatus!
        if (specId === this.state.selectedSpecimen && this.state.station !== 'tray') {
          labAudio.playWoodTap();
          this.callbacks.onChangeStation('tray');
        } else {
          labAudio.playWoodTap();
          this.callbacks.onSelectSpecimen(specId, false);
        }
      } else {
        // Real 3D drag-and-drop to nearest apparatus or back to tray
        this.updatePointer(e);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        this.raycaster.ray.intersectPlane(this.dragPlane, this.dragHitPos);
        const dropStation = this.pickNearestDropStation(this.dragHitPos);
        this.callbacks.onSelectSpecimen(specId, true);
        this.callbacks.onChangeStation(dropStation);
      }
      return;
    }

    if (dist > 6) return; // user was orbiting, not clicking

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    if (hits.length === 0) return;

    const hit = hits[0].object;
    if (hit.userData.scaleButton) {
      labAudio.playClick();
      this.callbacks.onScaleButton(hit.userData.scaleButton as 'tare' | 'unit' | 'power');
      return;
    }
    if (hit.userData.apparatusId) {
      labAudio.playClick();
      this.callbacks.onFocusApparatus(hit.userData.apparatusId as ApparatusId);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = () => {
    if (this.disposed) return;

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;
    this.updatePhysics(dt);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updatePhysics(dt: number) {
    const st = this.state;
    const spec = SPECIMEN_MAP[st.selectedSpecimen];
    const liq = LIQUID_MAP[st.liquid];
    const phys = computePhysics(spec, liq, st.baseVolumeMl, this.currentTempC, st.windMps);

    // Smooth multi-frequency wind gust wave representing natural airflow in the lab
    this.windGustPhase += dt * (1.2 + st.windMps * 0.9);
    const gust =
      st.windMps > 0
        ? Math.sin(this.windGustPhase * 1.9) * 0.55 +
          Math.sin(this.windGustPhase * 4.7 + 1.2) * 0.3 +
          Math.cos(this.windGustPhase * 9.1 + 0.5) * 0.15
        : 0;

    // 1. Smooth camera preset glide
    if (this.activeCamGoal) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.activeCamGoal.pos.x, 4.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.activeCamGoal.pos.y, 4.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.activeCamGoal.pos.z, 4.5, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.activeCamGoal.target.x, 4.5, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.activeCamGoal.target.y, 4.5, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.activeCamGoal.target.z, 4.5, dt);
      if (this.camera.position.distanceTo(this.activeCamGoal.pos) < 0.03) {
        this.activeCamGoal = null;
      }
    }

    // 2. Exploded inspection sub-part offset
    const targetExplode = st.exploded ? 1 : 0;
    this.currentExplode = THREE.MathUtils.damp(this.currentExplode, targetExplode, 5.5, dt);
    this.explodables.forEach((item) => {
      item.obj.position.copy(item.basePos).addScaledVector(item.offset, this.currentExplode);
    });

    // 3. Graduated cylinder liquid height + meniscus ripple (includes thermal expansion & wind wave)
    const cylTargetMl = st.station === 'cylinder' ? phys.finalVolumeMl : phys.expandedBaseMl;
    this.currentCylVolMl = THREE.MathUtils.damp(this.currentCylVolMl, cylTargetMl, 4.2, dt);
    const cylFrac = THREE.MathUtils.clamp(this.currentCylVolMl / this.cylinderRig.maxVolumeMl, 0.05, 1.0);
    const cylH = cylFrac * this.cylinderRig.maxLiquidHeight;
    this.rippleAmp = Math.max(0, this.rippleAmp - dt * 0.65);
    const windWave = st.windMps * 0.0025 * Math.sin(this.elapsed * 5.2);
    const wobble = Math.sin(this.elapsed * 9) * this.rippleAmp * 0.018 + windWave;
    this.cylinderRig.liquidMesh.scale.y = Math.max(0.05, cylH + wobble);
    this.cylinderRig.surfaceRing.position.y = this.cylinderRig.innerBottomY + cylH + wobble + 0.014;

    // 4. Micro-bubbles burst inside cylinder when plunging
    if (this.bubbleBurstTimer > 0) {
      this.bubbleBurstTimer -= dt;
      this.cylinderRig.bubbles.forEach((b, i) => {
        b.visible = true;
        const speed = b.userData.speed as number;
        const yOff = ((this.elapsed * speed + i * 0.14) % Math.max(0.3, cylH - 0.15));
        const rad = b.userData.rad as number;
        const ang = (b.userData.offset as number) + this.elapsed * 2.1;
        b.position.set(
          Math.cos(ang) * rad,
          this.cylinderRig.innerBottomY + 0.08 + yOff,
          Math.sin(ang) * rad
        );
      });
    } else {
      this.cylinderRig.bubbles.forEach((b) => {
        b.visible = false;
      });
    }

    // 5. Overflow can stream & catch beaker level
    const targetCatchMl = st.station === 'overflow' ? phys.displacedMl : 0;
    if (this.overflowStreamTimer > 0) {
      this.overflowStreamTimer -= dt;
      this.overflowRig.streamMesh.visible = true;
      const pulse = 0.85 + 0.2 * Math.sin(this.elapsed * 28);
      this.overflowRig.streamMesh.scale.set(1, pulse, 1);
      this.currentCatchVolMl = THREE.MathUtils.damp(this.currentCatchVolMl, targetCatchMl, 2.2, dt);
    } else {
      this.overflowRig.streamMesh.visible = false;
      this.currentCatchVolMl = THREE.MathUtils.damp(this.currentCatchVolMl, targetCatchMl, 3.8, dt);
    }
    const catchFrac = THREE.MathUtils.clamp(this.currentCatchVolMl / 100, 0, 1);
    if (catchFrac > 0.008) {
      this.overflowRig.catchLiquid.visible = true;
      this.overflowRig.catchLiquid.scale.y = Math.max(0.01, catchFrac * this.overflowRig.catchMaxH * 100);
    } else {
      this.overflowRig.catchLiquid.visible = false;
    }

    // 6. Scale weighing pan depression & dynamic LCD with air buoyancy + wind draft + 3rd/4th trial drift
    const sensorMicroNoise = 0.04 * Math.sin(this.elapsed * 3.1 + 0.7);
    const windDraftDeltaG = gust * phys.windNoiseAmpG;
    const targetMassG =
      st.station === 'scale' && st.scalePowered
        ? Math.max(0, phys.apparentMassG + this.trialDriftG + windDraftDeltaG + sensorMicroNoise)
        : 0;
    const targetPhysicalG = st.station === 'scale' ? phys.apparentMassG : 0;
    this.physicalPanMassG = THREE.MathUtils.damp(this.physicalPanMassG, targetPhysicalG, 6.0, dt);
    this.displayedMassG = THREE.MathUtils.damp(this.displayedMassG, targetMassG, 6.0, dt);
    const netMassG = st.scalePowered ? this.displayedMassG - st.tareOffsetG : 0;
    const depress = THREE.MathUtils.clamp(this.physicalPanMassG / 350, 0, 1) * 0.032;
    this.scaleRig.panGroup.position.y = 0.46 - depress + this.currentExplode * 0.72;

    // Cache realistic live snapshot for recording (including natural reading parallax ±0.2 mL, wind error & 3rd/4th shift)
    this.latestMeasuredMassG = Math.max(0.1, phys.apparentMassG + this.trialDriftG + windDraftDeltaG + sensorMicroNoise);
    const parallaxVolErr = Math.sin(this.windGustPhase * 0.8 + spec.massG) * (0.28 + st.windMps * 0.14);
    this.latestMeasuredVolMl = Math.max(0.5, phys.displacedMl + parallaxVolErr);
    this.latestMeasuredWeightN = Math.max(0.01, phys.weightN + (this.trialDriftG + windDraftDeltaG) * 0.00981);

    const isSettled = Math.abs(this.displayedMassG - targetMassG) < 0.25 && st.windMps < 0.9;
    const sig = `${netMassG.toFixed(1)}|${st.scaleUnit}|${st.tareOffsetG > 0.01}|${isSettled}|${st.scalePowered}`;
    if (sig !== this.lastLcdSignature) {
      this.lastLcdSignature = sig;
      this.scaleRig.lcd.update(netMassG, st.scaleUnit, Math.abs(st.tareOffsetG) > 0.01, isSettled, st.scalePowered);
    }

    // 7. Spring Dynamometer helical stretch (includes slight wind & 3rd/4th trial fluctuation)
    const targetForceN =
      st.station === 'dynamometer'
        ? Math.max(0, phys.weightN + (this.trialDriftG * 0.00981) + gust * st.windMps * 0.025)
        : 0;
    const targetStretch = THREE.MathUtils.clamp(targetForceN / 5.0, 0, 1.0);
    this.currentSpringStretch = THREE.MathUtils.damp(this.currentSpringStretch, targetStretch, 5.2, dt);
    const springScaleY = 1.0 + this.currentSpringStretch * 0.92;
    this.dynoRig.springGroup.scale.y = springScaleY;
    const stretchDist = 0.58 * (springScaleY - 1.0);
    this.dynoRig.pointerGroup.position.y = 0.56 - 0.58 - stretchDist;

    // 8. Vernier Caliper sliding jaw matches specimen width
    const targetGap = st.station === 'caliper' ? this.specimens[st.selectedSpecimen].width + 0.01 : 0.48;
    this.currentCaliperGap = THREE.MathUtils.damp(this.currentCaliperGap, targetGap, 5.0, dt);
    this.caliperRig.slidingJaw.position.x = this.caliperRig.baseJawX + this.currentCaliperGap;

    // 9. Thermometer alcohol column & spirit lamp flame
    const effectiveTemp = st.lampOn ? Math.max(st.temperatureC, Math.min(96, st.temperatureC + 28)) : st.temperatureC;
    this.currentTempC = THREE.MathUtils.damp(this.currentTempC, effectiveTemp, 2.2, dt);
    const tFrac = THREE.MathUtils.clamp((this.currentTempC - (-10)) / 120, 0.04, 1.0);
    this.thermoRig.columnMesh.scale.y = tFrac * this.thermoRig.columnMaxH;

    // Flame flicker bends realistically with ambient wind draft!
    if (st.lampOn) {
      this.lampRig.flameGroup.visible = true;
      const flick = 1 + (0.14 + st.windMps * 0.08) * Math.sin(this.elapsed * 22) + 0.08 * Math.cos(this.elapsed * 37);
      const sway = -(st.windMps * 0.17) + (0.07 + st.windMps * 0.05) * Math.sin(this.elapsed * 14);
      this.lampRig.flameOuter.scale.set(0.95 + 0.08 * flick, flick, 0.95 + 0.08 * flick);
      this.lampRig.flameOuter.rotation.z = sway;
      this.lampRig.flameInner.rotation.z = sway * 0.6;
      this.lampRig.flameInner.scale.set(1, 0.9 + 0.14 * flick, 1);
      this.lampRig.flameLight.intensity = 1.65 + 0.35 * flick;
      // Snuffer cap rests neatly beside lamp
      this.lampRig.capMesh.position.x = THREE.MathUtils.damp(this.lampRig.capMesh.position.x, 0.76, 6, dt);
      this.lampRig.capMesh.position.y = THREE.MathUtils.damp(this.lampRig.capMesh.position.y, 0.005, 6, dt);
      this.lampRig.capMesh.position.z = THREE.MathUtils.damp(this.lampRig.capMesh.position.z, 0.15, 6, dt);
    } else {
      this.lampRig.flameGroup.visible = false;
      this.lampRig.capMesh.position.x = THREE.MathUtils.damp(this.lampRig.capMesh.position.x, 0, 6, dt);
      this.lampRig.capMesh.position.y = THREE.MathUtils.damp(this.lampRig.capMesh.position.y, 0.635, 6, dt);
      this.lampRig.capMesh.position.z = THREE.MathUtils.damp(this.lampRig.capMesh.position.z, 0, 6, dt);
    }

    // 10. Hot beaker steam wisps when temp > 58°C
    const steamStrength = THREE.MathUtils.clamp((this.currentTempC - 58) / 38, 0, 1);
    this.beakerRig.steamParticles.forEach((p) => {
      const mat = p.material as THREE.MeshBasicMaterial;
      if (steamStrength > 0.02) {
        const phase = ((p.userData.phase as number) + this.elapsed * 0.42) % 1;
        p.position.y = 0.86 + phase * 1.15;
        p.scale.setScalar(0.75 + phase * 1.3);
        mat.opacity = steamStrength * 0.28 * Math.sin(phase * Math.PI);
      } else {
        mat.opacity = 0;
      }
    });

    // 11. Smoothly position all 6 specimens (active one moves to selected station, others rest on tray!)
    Object.values(this.specimens).forEach((obj) => {
      const isActive = obj.id === st.selectedSpecimen;
      _tmpTarget.copy(obj.trayHome);

      const isDragged = this.draggingSpecimen === obj.id;
      if (isDragged) {
        _tmpTarget.set(this.dragHitPos.x, 1.25, this.dragHitPos.z);
      } else if (isActive && st.station === 'scale') {
        _tmpTarget.set(
          this.scalePos.x,
          this.scalePos.y + this.scaleRig.panTopY - depress + this.currentExplode * 0.72,
          this.scalePos.z - 0.2
        );
      } else if (isActive && st.station === 'cylinder') {
        const surfaceY = this.cylPos.y + this.cylinderRig.innerBottomY + cylH;
        const yPos = phys.floats
          ? surfaceY - obj.height * phys.submergedFraction + Math.sin(this.elapsed * 3.2) * 0.015
          : this.cylPos.y + this.cylinderRig.innerBottomY + 0.01;
        _tmpTarget.set(this.cylPos.x, yPos, this.cylPos.z);
      } else if (isActive && st.station === 'overflow') {
        const surfaceY = this.overflowPos.y + this.overflowRig.canInnerBottomY + this.overflowRig.canFullH;
        const yPos = phys.floats
          ? surfaceY - obj.height * phys.submergedFraction + Math.sin(this.elapsed * 2.8) * 0.012
          : this.overflowPos.y + this.overflowRig.canInnerBottomY + 0.01;
        _tmpTarget.set(this.overflowPos.x + this.overflowRig.canPosLocal.x, yPos, this.overflowPos.z);
      } else if (isActive && st.station === 'dynamometer') {
        const hookY = this.dynoPos.y + this.dynoRig.baseHookY - stretchDist;
        _tmpTarget.set(this.dynoPos.x + 0.22, hookY - obj.height - 0.06, this.dynoPos.z + 0.08);
      } else if (isActive && st.station === 'caliper') {
        _tmpTarget.set(
          this.caliperPos.x + 0.35 + this.caliperRig.baseJawX + obj.width / 2 + 0.005,
          this.caliperPos.y + 0.038,
          this.caliperPos.z - 0.18 - 0.24
        );
      }

      obj.group.position.x = THREE.MathUtils.damp(obj.group.position.x, _tmpTarget.x, 5.2, dt);
      obj.group.position.y = THREE.MathUtils.damp(obj.group.position.y, _tmpTarget.y, 5.2, dt);
      obj.group.position.z = THREE.MathUtils.damp(obj.group.position.z, _tmpTarget.z, 5.2, dt);

      // Keep active specimen scaled down slightly ONLY if inside the narrow graduated cylinder
      const sTarget = isActive && st.station === 'cylinder' ? 0.84 : 1.0;
      const curS = obj.group.scale.x;
      const nextS = THREE.MathUtils.damp(curS, sTarget, 6.0, dt);
      _tmpVec.set(nextS, nextS, nextS);
      obj.group.scale.copy(_tmpVec);

      // Subtle wind-reactive sway when hanging on dynamometer
      const targetRotZ =
        isActive && st.station === 'dynamometer'
          ? -(st.windMps * 0.04) + Math.sin(this.elapsed * 2.1) * (0.028 + st.windMps * 0.032)
          : 0;
      obj.group.rotation.z = THREE.MathUtils.damp(obj.group.rotation.z, targetRotZ, 4.0, dt);
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointermove', this.onPointerMove);
    this.controls.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createBasketTexture,
  createCashewAppleGeometry,
  createCashewAppleTexture,
  createCashewKernelGeometry,
  createKernelTexture,
  createLeafGeometry,
  createPeelFlakeGeometry,
  createRawShellTexture,
  createSteamPuffTexture,
  createTerracottaTexture,
  createTestaSkinTexture,
} from './texturesAndGeometry';
import { OriginalPouch } from './originalPouch';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-5, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Smoothly interpolated studio background colors across the 8 connected beats (sFloat 0..7). */
const BEAT_BG_COLORS: THREE.Color[] = [
  new THREE.Color('#f4eedf'), // 0: Tree — morning orchard cream
  new THREE.Color('#efe2c9'), // 1: Harvest & Detach — golden harvest
  new THREE.Color('#efd9ba'), // 2: Sun Drying — terracotta sun
  new THREE.Color('#1f1914'), // 3: Steaming — warm bronze workshop
  new THREE.Color('#1a1816'), // 4: Shelling — dark craft teak
  new THREE.Color('#f4ede0'), // 5: Peeling — linen cream
  new THREE.Color('#faf7f1'), // 6: Grading — pure travertine cream
  new THREE.Color('#f0e6d2'), // 7: Quality Check & Pouch — plain warm cream, so the navy pouch stands out
];

/**
 * Horizontal X anchor for the 3D focal subject at each beat on desktop so it sits cleanly
 * opposite the alternating Left / Right editorial text with zero overlap:
 * Beat 0 (Text Left)  -> 3D Right (+1.35)
 * Beat 1 (Text Right) -> 3D Left  (-1.35)
 * Beat 2 (Text Left)  -> 3D Right (+1.25)
 * Beat 3 (Text Right) -> 3D Left  (-1.35)
 * Beat 4 (Text Left)  -> 3D Right (+1.35)
 * Beat 5 (Text Right) -> 3D Left  (-1.35)
 * Beat 6 (Text Bottom)-> 3D Wide Center (0)
 * Beat 7 (Text Left)  -> 3D Right (+1.45)
 */
const DESKTOP_STAGE_X = [1.35, -1.35, 1.62, -1.35, 1.55, -1.35, 0.0, 1.45];

function sampleCurve(values: number[], sFloat: number): number {
  const clamped = Math.max(0, Math.min(values.length - 1, sFloat));
  const i = Math.min(values.length - 2, Math.floor(clamped));
  const t = smoothstep(0, 1, clamped - i);
  return lerp(values[i], values[i + 1], t);
}

/**
 * Continuous Connected 3D Film Engine for Cashew School:
 * ONE continuous hero cashew travels smoothly from Beat 0 -> Beat 7 so every
 * stage physically hands off into the next as the user scrolls down:
 *   Tree branch -> plucks & falls into harvest basket -> apple twists off nut ->
 *   nut fans out into terracotta sun-drying rows -> dried nuts funnel into steam kettle ->
 *   steamed hero nut rises from steam -> shell halves crack open -> brown skin peels off ->
 *   ivory kernel multiplies into W180/W240/W320/Splits -> converges & pours into THE ORIGINAL pouch!
 */
export class PalasaCinemaEngine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;

  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private bgColor = new THREE.Color('#f4eedf');

  // Dynamic shared materials
  private rawShellMat: THREE.MeshStandardMaterial;
  private testaMat: THREE.MeshStandardMaterial;
  private peelFlakeMat: THREE.MeshStandardMaterial;
  private kernelMat: THREE.MeshPhysicalMaterial;

  // Beat 0: Tree branch + leaves + companion fruits
  private treeGroup = new THREE.Group();
  private treeCompanions: THREE.Group[] = [];
  private fallingLeaves: Array<{ mesh: THREE.Mesh; seed: number }> = [];

  // CONTINUOUS HERO CASHEW RIG (connects Tree -> Fall -> Basket -> Detach -> Drying -> Steam -> Shell -> Peel -> Grading!)
  private heroRig = new THREE.Group();
  private heroAppleGroup = new THREE.Group();
  private heroNutHolder = new THREE.Group();
  private heroShellLeft: THREE.Mesh;
  private heroShellRight: THREE.Mesh;
  private heroTestaMesh: THREE.Mesh;
  private heroKernelMesh: THREE.Mesh;
  private peelFlakes: Array<{
    mesh: THREE.Mesh;
    dir: THREE.Vector3;
    basePos: THREE.Vector3;
    baseRot: THREE.Euler;
    spin: THREE.Vector3;
  }> = [];

  // Beat 1: Harvest basket catching the falling fruit
  private basketGroup = new THREE.Group();

  // Beat 2 -> Beat 3: Terracotta courtyard + 31 companion drying nuts that fan out from hero & then funnel into steam kettle!
  private dryingFloorGroup = new THREE.Group();
  private dryingSwarmGroup = new THREE.Group();
  private dryingNuts: Array<{
    mesh: THREE.Mesh;
    rowPos: THREE.Vector3;
    kettlePos: THREE.Vector3;
    rotY: number;
    phase: number;
  }> = [];

  // Beat 3: Brushed stainless Palasa steam kettle + 18 volumetric rising steam puffs
  private steamGroup = new THREE.Group();
  private steamPuffs: Array<{
    sprite: THREE.Sprite;
    x: number;
    z: number;
    offset: number;
    speed: number;
    scale: number;
  }> = [];

  // Beat 6: 4 floating 3D grade clusters fanning smoothly out from hero kernel (NO gold floor rings!)
  private gradingGroup = new THREE.Group();
  private gradeClusters: THREE.Group[] = [];

  // Beat 7: THE ORIGINAL pouch opens, fills, closes and seals
  private pouch: OriginalPouch;
  private pouchGroupRoot = new THREE.Group();

  private isPortrait = false;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, width: number, height: number) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = null;

    this.camera = new THREE.PerspectiveCamera(36, Math.max(0.4, width / Math.max(1, height)), 0.1, 80);
    this.camera.position.set(0, 0.25, 9.6);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.65;

    this.hemiLight = new THREE.HemisphereLight('#fff8ec', '#4b3b2c', 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff2d6', 2.45);
    this.keyLight.position.set(5.5, 8.5, 6.2);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#f2d88a', 1.45);
    this.rimLight.position.set(-5.2, 3.2, -5.0);
    this.scene.add(this.rimLight);

    // Procedural organic textures & PBR materials
    const appleTex = createCashewAppleTexture();
    const rawShellTex = createRawShellTexture();
    const testaTex = createTestaSkinTexture();
    const kernelTex = createKernelTexture();

    const appleMat = new THREE.MeshPhysicalMaterial({
      map: appleTex,
      roughness: 0.28,
      metalness: 0.0,
      clearcoat: 0.42,
      clearcoatRoughness: 0.25,
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: '#5a5b32', roughness: 0.85 });

    this.rawShellMat = new THREE.MeshStandardMaterial({
      map: rawShellTex.map,
      bumpMap: rawShellTex.bumpMap,
      bumpScale: 0.045,
      color: new THREE.Color('#dfe4cf'),
      roughness: 0.78,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });

    this.testaMat = new THREE.MeshStandardMaterial({
      map: testaTex,
      roughness: 0.86,
      metalness: 0.02,
      transparent: true,
      opacity: 1,
      depthWrite: true,
    });

    this.peelFlakeMat = new THREE.MeshStandardMaterial({
      map: testaTex,
      roughness: 0.88,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1,
    });

    this.kernelMat = new THREE.MeshPhysicalMaterial({
      map: kernelTex.map,
      bumpMap: kernelTex.bumpMap,
      bumpScale: 0.018,
      roughness: 0.42,
      metalness: 0.03,
      clearcoat: 0.14,
      clearcoatRoughness: 0.45,
    });

    // Geometries
    const appleGeo = createCashewAppleGeometry();
    const kernelGeo = createCashewKernelGeometry({ scale: 1.0 });
    const splitLeftGeo = createCashewKernelGeometry({ scale: 0.92, splitSide: -1 });
    const splitRightGeo = createCashewKernelGeometry({ scale: 0.92, splitSide: 1 });
    const shellLeftGeo = createCashewKernelGeometry({ scale: 1.03, splitSide: -1, shellOffset: 0.065 });
    const shellRightGeo = createCashewKernelGeometry({ scale: 1.03, splitSide: 1, shellOffset: 0.065 });
    const wholeRawGeo = createCashewKernelGeometry({ scale: 0.98, shellOffset: 0.055 });
    const testaGeo = createCashewKernelGeometry({ scale: 1.038, shellOffset: 0.026 });
    const leafGeo = createLeafGeometry();

    // ── Build Beat 0: Tree Branch + Leaves + Companion Fruits ──
    this.buildTree(appleGeo, wholeRawGeo, leafGeo, appleMat, stemMat);

    // ── Build Continuous Hero Cashew Rig ──
    const hApple = new THREE.Mesh(appleGeo, appleMat);
    const hStem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.34, 10), stemMat);
    hStem.position.set(0, 1.12, 0);
    hStem.rotation.z = 0.12;
    this.heroAppleGroup.add(hApple, hStem);
    this.heroAppleGroup.position.set(0, 1.05, 0);
    this.heroRig.add(this.heroAppleGroup);

    this.heroShellLeft = new THREE.Mesh(shellLeftGeo, this.rawShellMat);
    this.heroShellRight = new THREE.Mesh(shellRightGeo, this.rawShellMat);
    this.heroTestaMesh = new THREE.Mesh(testaGeo, this.testaMat);
    this.heroKernelMesh = new THREE.Mesh(kernelGeo, this.kernelMat);

    this.heroNutHolder.position.set(0, -0.32, 0);
    this.heroNutHolder.rotation.z = -0.3;
    this.heroNutHolder.add(this.heroShellLeft, this.heroShellRight, this.heroTestaMesh, this.heroKernelMesh);

    const flakeGeo = createPeelFlakeGeometry();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const y = ((i % 5) - 2) * 0.24;
      const basePos = new THREE.Vector3(Math.cos(a) * 0.42 + 0.12, y, Math.sin(a) * 0.28);
      const mesh = new THREE.Mesh(flakeGeo, this.peelFlakeMat);
      mesh.position.copy(basePos);
      mesh.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.4);
      const dir = new THREE.Vector3(Math.cos(a) * 1.02, 0.3 + (i % 3) * 0.22, Math.sin(a) * 0.95);
      this.peelFlakes.push({
        mesh,
        dir,
        basePos: basePos.clone(),
        baseRot: mesh.rotation.clone(),
        spin: new THREE.Vector3(1.8 + (i % 3), 2.2 - (i % 2), 1.4),
      });
      this.heroNutHolder.add(mesh);
    }

    this.heroRig.add(this.heroNutHolder);
    this.scene.add(this.heroRig);

    // ── Build Beat 1: Harvest Bamboo Basket ──
    this.buildBasket(appleGeo, wholeRawGeo, appleMat);

    // ── Build Beat 2 -> Beat 3: Drying Terracotta Courtyard + 32 Companion Raw Nuts ──
    this.buildDrying(wholeRawGeo);

    // ── Build Beat 3: Brushed Stainless Steam Kettle + 18 Rising Steam Puffs ──
    this.buildSteaming();

    // ── Build Beat 6: Grading — 4 Floating Clusters (NO floor rings!) ──
    this.buildGrading(kernelGeo, splitLeftGeo, splitRightGeo);

    // ── Build Beat 7: THE ORIGINAL pouch ──
    const packedMat = this.kernelMat.clone();
    packedMat.color.set('#ffdfa6'); // same warm tone as the cashews in the pack window
    this.pouch = new OriginalPouch(kernelGeo, packedMat);
    this.pouchGroupRoot.add(this.pouch.group);
    this.scene.add(this.pouchGroupRoot);

    this.resize(width, height);
  }

  private buildTree(
    appleGeo: THREE.BufferGeometry,
    wholeRawGeo: THREE.BufferGeometry,
    leafGeo: THREE.BufferGeometry,
    appleMat: THREE.Material,
    stemMat: THREE.Material,
  ) {
    const branchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.6, 2.35, -0.7),
      new THREE.Vector3(-1.4, 2.02, -0.3),
      new THREE.Vector3(1.35, 1.9, -0.1),
      new THREE.Vector3(4.2, 2.15, -0.4),
      new THREE.Vector3(7.0, 2.55, -0.8),
    ]);
    const branch = new THREE.Mesh(
      new THREE.TubeGeometry(branchCurve, 36, 0.15, 12, false),
      new THREE.MeshStandardMaterial({ color: '#5c432d', roughness: 0.92 }),
    );
    this.treeGroup.add(branch);

    const leafMatA = new THREE.MeshStandardMaterial({ color: '#345e2d', roughness: 0.45, side: THREE.DoubleSide });
    const leafMatB = new THREE.MeshStandardMaterial({ color: '#467438', roughness: 0.48, side: THREE.DoubleSide });

    [
      [-2.2, 2.1, -0.4],
      [-0.7, 2.0, -0.25],
      [0.6, 1.92, -0.18],
      [1.8, 1.94, -0.16],
      [3.1, 2.08, -0.28],
      [4.4, 2.25, -0.45],
    ].forEach(([lx, ly, lz], idx) => {
      for (let k = 0; k < 5; k++) {
        const leaf = new THREE.Mesh(leafGeo, (idx + k) % 2 === 0 ? leafMatA : leafMatB);
        leaf.position.set(lx, ly, lz);
        const fan = (k - 2) * 0.5;
        leaf.rotation.set(0.35 + (k % 2) * 0.25, fan, fan * 0.8 + (idx % 2 === 0 ? 0.35 : -0.35));
        leaf.scale.setScalar(0.72 + (k % 3) * 0.14);
        this.treeGroup.add(leaf);
      }
    });

    [
      { x: -1.1, y: 1.34, z: -0.35, s: 0.52, r: 0.14 },
      { x: 0.05, y: 1.28, z: -0.22, s: 0.56, r: -0.1 },
      { x: 2.7, y: 1.32, z: -0.25, s: 0.56, r: 0.12 },
      { x: 3.85, y: 1.5, z: -0.45, s: 0.48, r: -0.16 },
    ].forEach((sp) => {
      const f = new THREE.Group();
      const a = new THREE.Mesh(appleGeo, appleMat);
      const n = new THREE.Mesh(wholeRawGeo, this.rawShellMat);
      n.position.set(0, -1.24, 0);
      n.scale.setScalar(0.72);
      n.rotation.z = -0.35;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.42, 8), stemMat);
      st.position.set(0, 1.12, 0);
      f.add(a, n, st);
      f.position.set(sp.x, sp.y, sp.z);
      f.scale.setScalar(sp.s);
      f.rotation.z = sp.r;
      this.treeCompanions.push(f);
      this.treeGroup.add(f);
    });

    for (let i = 0; i < 5; i++) {
      const l = new THREE.Mesh(leafGeo, leafMatB);
      l.scale.setScalar(0.42);
      this.fallingLeaves.push({ mesh: l, seed: i });
      this.treeGroup.add(l);
    }

    this.scene.add(this.treeGroup);
  }

  private buildBasket(
    appleGeo: THREE.BufferGeometry,
    wholeRawGeo: THREE.BufferGeometry,
    appleMat: THREE.Material,
  ) {
    const basketTex = createBasketTexture();
    const basketMat = new THREE.MeshStandardMaterial({
      map: basketTex,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });

    const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.48, 1.2, 36, 1, true), basketMat);
    const rimGeo = new THREE.TorusGeometry(2.15, 0.08, 12, 42);
    rimGeo.rotateX(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, new THREE.MeshStandardMaterial({ color: '#b48752', roughness: 0.78 }));
    rim.position.y = 0.6;
    const base = new THREE.Mesh(new THREE.CircleGeometry(1.48, 32), basketMat);
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.59;
    this.basketGroup.add(wall, rim, base);

    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group();
      const a = new THREE.Mesh(appleGeo, appleMat);
      const n = new THREE.Mesh(wholeRawGeo, this.rawShellMat);
      n.position.set(0, -1.24, 0);
      n.scale.setScalar(0.7);
      n.rotation.z = -0.35;
      g.add(a, n);

      const angle = (i / 7) * Math.PI * 2 + 0.3;
      const r = i === 0 ? 0.14 : 0.96;
      g.position.set(Math.cos(angle) * r, 0.14 + (i % 2) * 0.1, Math.sin(angle) * r * 0.75);
      g.rotation.set(0.85 + (i % 3) * 0.25, angle, 0.5 + i * 0.4);
      g.scale.setScalar(0.38);
      this.basketGroup.add(g);
    }

    this.scene.add(this.basketGroup);
  }

  private buildDrying(wholeRawGeo: THREE.BufferGeometry) {
    const terraTex = createTerracottaTexture();
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 7.6),
      new THREE.MeshStandardMaterial({ map: terraTex, roughness: 0.88, metalness: 0.02 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.0, 0);
    this.dryingFloorGroup.add(floor);
    this.scene.add(this.dryingFloorGroup);

    // 32 raw nuts that fan smoothly OUT from the hero nut onto the terracotta drying rows,
    // and then pour cleanly DOWN INTO the stainless steam kettle in Beat 3!
    let idx = 0;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 8; col++) {
        const m = new THREE.Mesh(wholeRawGeo, this.rawShellMat);
        const tx = (col - 3.5) * 0.56 + ((row % 2) - 0.5) * 0.14;
        const tz = (row - 1.5) * 0.86;
        const kAngle = idx * 2.39996;
        const kRad = Math.sqrt(idx / 32) * 1.65;
        m.scale.setScalar(0.39);
        m.rotation.set(Math.PI / 2, (idx * 1.37) % (Math.PI * 2), 0.06);
        this.dryingNuts.push({
          mesh: m,
          rowPos: new THREE.Vector3(tx, -0.7, tz),
          kettlePos: new THREE.Vector3(Math.cos(kAngle) * kRad, -0.15 + (1 - kRad / 2) * 0.26, Math.sin(kAngle) * kRad),
          rotY: m.rotation.y,
          phase: idx / 32,
        });
        this.dryingSwarmGroup.add(m);
        idx++;
      }
    }
    this.scene.add(this.dryingSwarmGroup);
  }

  private buildSteaming() {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c8cdd1'),
      roughness: 0.28,
      metalness: 0.88,
    });
    const darkInsideMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2c2824'),
      roughness: 0.65,
      metalness: 0.4,
      side: THREE.BackSide,
    });

    const drumOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.02, 1.85, 48, 1, true), steelMat);
    const drumInner = new THREE.Mesh(new THREE.CylinderGeometry(2.08, 1.95, 1.8, 48, 1, true), darkInsideMat);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.075, 14, 52), steelMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.92;
    const bed = new THREE.Mesh(
      new THREE.CircleGeometry(2.04, 40),
      new THREE.MeshStandardMaterial({ color: '#45372a', roughness: 0.9 }),
    );
    bed.rotation.x = -Math.PI / 2;
    bed.position.y = 0.36;
    this.steamGroup.add(drumOuter, drumInner, rim, bed);

    const steamTex = createSteamPuffTexture();
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.SpriteMaterial({
        map: steamTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      const a = (i / 18) * Math.PI * 2;
      const rad = 0.3 + (i % 4) * 0.36;
      this.steamPuffs.push({
        sprite: sp,
        x: Math.cos(a) * rad,
        z: Math.sin(a) * rad * 0.72,
        offset: i / 18,
        speed: 0.22 + (i % 3) * 0.06,
        scale: 1.38 + (i % 4) * 0.42,
      });
      this.steamGroup.add(sp);
    }

    this.scene.add(this.steamGroup);
  }

  private buildGrading(
    kernelGeo: THREE.BufferGeometry,
    splitLeftGeo: THREE.BufferGeometry,
    splitRightGeo: THREE.BufferGeometry,
  ) {
    // 4 clean floating 3D grade clusters — NO gold floor rings!
    const clusterDefs = [
      { scale: 1.06, count: 3, splits: false }, // W180 Jumbo
      { scale: 0.84, count: 4, splits: false }, // W240 Medium
      { scale: 0.67, count: 5, splits: false }, // W320 Regular
      { scale: 0.74, count: 6, splits: true }, // Splits Halves
    ];

    clusterDefs.forEach((def) => {
      const cg = new THREE.Group();
      for (let i = 0; i < def.count; i++) {
        const geo = def.splits ? (i % 2 === 0 ? splitLeftGeo : splitRightGeo) : kernelGeo;
        const mesh = new THREE.Mesh(geo, this.kernelMat);
        const a = (i / def.count) * Math.PI * 2;
        const rad = def.count <= 3 ? 0.42 : 0.5;
        mesh.position.set(Math.cos(a) * rad, ((i % 3) - 1) * 0.3, Math.sin(a) * rad);
        mesh.rotation.set(0.35 + i * 0.4, a + 0.6, -0.3 + i * 0.25);
        mesh.scale.setScalar(def.scale * 0.66);
        cg.add(mesh);
      }
      this.gradeClusters.push(cg);
      this.gradingGroup.add(cg);
    });
    this.scene.add(this.gradingGroup);
  }

  public resize(width: number, height: number) {
    if (this.disposed) return;
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    const aspect = w / h;
    this.isPortrait = w < 900 || aspect < 0.92;
    this.camera.aspect = aspect;
    this.camera.fov = this.isPortrait ? 46 : 36;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
  }

  /**
   * Drives the entire unbroken 8-beat connected 3D journey for continuous
   * vertical scroll progress p in [0, 1] (sFloat = p * 7 in [0, 7]).
   * packT in [0, 1] then plays the packing: pouch opens, fills, closes, seals.
   */
  public update(p: number, packT: number, timeSec: number): string {
    if (this.disposed) return '#f0e6d2';
    const progress = clamp01(p);
    const sFloat = progress * 7; // 0..7 continuous beat coordinate
    const idxA = Math.min(6, Math.floor(sFloat));
    const idxB = idxA + 1;
    const frac = sFloat - idxA;

    // 1. Smooth background studio color grading (holds rich pure tone around each beat anchor!)
    const bgBlend = smoothstep(0.28, 0.86, frac);
    this.bgColor.copy(BEAT_BG_COLORS[idxA]).lerp(BEAT_BG_COLORS[idxB], bgBlend);

    // 2. Smooth focal X anchor (alternates Right / Left on desktop opposite the text; 0 on portrait mobile!)
    const focalX = this.isPortrait ? 0 : sampleCurve(DESKTOP_STAGE_X, sFloat);
    const portraitZ = this.isPortrait ? 2.6 : 0;
    const portraitYShift = this.isPortrait ? -0.55 : 0;

    // Camera gently elevates on Drying (Beat 2) & zooms in for Shelling/Peeling macro (Beats 4-5)
    const dryWeight = Math.exp(-Math.pow((sFloat - 2) / 0.58, 2));
    const macroWeight =
      Math.exp(-Math.pow((sFloat - 4) / 0.56, 2)) + Math.exp(-Math.pow((sFloat - 5) / 0.56, 2));
    const gradeWeight = Math.exp(-Math.pow((sFloat - 6) / 0.55, 2));

    const camZ = 9.5 + portraitZ - macroWeight * 2.2 + gradeWeight * 1.1;
    const camY = 0.25 + portraitYShift + dryWeight * 1.85;

    this.camera.position.set(Math.sin(timeSec * 0.35) * 0.06, camY, camZ);
    this.camera.lookAt(0, portraitYShift * 0.55, 0);

    // Studio lighting adapts seamlessly between bright sunlit cream and moody dark craft/navy
    const darkWeight =
      smoothstep(2.45, 2.95, sFloat) * (1 - smoothstep(4.45, 4.95, sFloat));
    this.hemiLight.intensity = lerp(1.05, 0.52, clamp01(darkWeight));
    this.keyLight.intensity = lerp(2.35, 2.75, clamp01(darkWeight));
    this.rimLight.intensity = lerp(1.15, 2.35, clamp01(darkWeight));

    // Shell material naturally cures: fresh olive-grey -> sun-dried warm brown -> dark steamed shell
    const dryShade = smoothstep(1.8, 2.45, sFloat);
    const steamShade = smoothstep(2.75, 3.55, sFloat);
    this.rawShellMat.color
      .set('#dfe4cf')
      .lerp(new THREE.Color('#9c7752'), dryShade)
      .lerp(new THREE.Color('#4a3425'), steamShade);

    // ── BEAT 0: Tree Branch glides upward as you scroll past 0.35 -> 1.1 ──
    const treeExit = smoothstep(0.35, 1.15, sFloat);
    this.treeGroup.visible = treeExit < 0.99;
    if (this.treeGroup.visible) {
      this.treeGroup.position.set(this.isPortrait ? -1.35 : 0, treeExit * 5.6, 0);
      this.treeGroup.rotation.z = Math.sin(timeSec * 0.9) * 0.012;
      this.treeCompanions.forEach((f, idx) => {
        f.rotation.z = Math.sin(timeSec * 1.35 + idx * 1.1) * 0.07;
      });
      const leafDrop = smoothstep(0.12, 1.05, sFloat);
      this.fallingLeaves.forEach(({ mesh, seed }) => {
        mesh.visible = leafDrop > 0.02 && leafDrop < 0.96;
        mesh.position.set(
          (this.isPortrait ? 0 : 1.1) - 1.2 + seed * 0.72 + Math.sin(leafDrop * 6.5 + seed) * 0.45,
          2.0 - leafDrop * 5.2 - seed * 0.16,
          0.32 + (seed % 2) * 0.25,
        );
        mesh.rotation.set(leafDrop * 4 + seed, leafDrop * 5, leafDrop * 3);
      });
    }

    // ── BEAT 1: Harvest Bamboo Basket catches the falling hero fruit! (0.45 -> 1.95) ──
    const basketIn = smoothstep(0.45, 0.95, sFloat);
    const basketOut = 1 - smoothstep(1.45, 1.95, sFloat);
    const basketVis = basketIn * basketOut;
    this.basketGroup.visible = basketVis > 0.01;
    if (this.basketGroup.visible) {
      const bx = this.isPortrait ? 0 : DESKTOP_STAGE_X[1];
      const basketRestY = this.isPortrait ? -0.15 : -1.35;
      this.basketGroup.position.set(
        lerp(this.isPortrait ? 0 : DESKTOP_STAGE_X[0], bx, smoothstep(0.4, 1.0, sFloat)),
        lerp(-4.8, basketRestY, basketIn) - (1 - basketOut) * 4.4,
        -0.4,
      );
      this.basketGroup.rotation.y = timeSec * 0.15 + sFloat * 0.7;
    }

    // ── CONTINUOUS HERO CASHEW RIG (Plucks -> Falls into basket -> Detaches -> Feeds Drying -> Rises from Steam -> Cracks -> Peels -> Feeds Grading!) ──
    const heroPluckFall = smoothstep(0.08, 0.88, sFloat); // Drops from branch straight into basket
    const heroLiftOut = smoothstep(0.88, 1.28, sFloat); // Lifts gracefully out of basket for twisting
    const appleDetach = smoothstep(1.08, 1.62, sFloat); // Apple twists 120° and lifts cleanly off!
    const heroDropToDry = smoothstep(1.62, 2.02, sFloat); // Raw nut lowers down onto terracotta yard
    const heroOutForSwarm = 1 - smoothstep(1.92, 2.15, sFloat); // Blends seamlessly into the 32 drying/steaming nuts
    const heroRiseFromSteam = smoothstep(3.38, 3.95, sFloat); // Rises dramatically out of the steaming kettle!
    const heroToGrade = 1 - smoothstep(5.65, 5.95, sFloat); // Hands off seamlessly into the 4 grading clusters!

    const heroVis = sFloat < 3.0 ? heroOutForSwarm : heroRiseFromSteam * heroToGrade;
    this.heroRig.visible = heroVis > 0.01;

    if (this.heroRig.visible) {
      let hy: number;
      let hScale: number;
      if (sFloat < 3.0) {
        // Tree (+0.85) -> drops into basket -> lifts for twist -> lowers onto drying tiles
        const mobileLift = this.isPortrait ? 0.72 : 0;
        const yFall = lerp(0.85, -0.82 + mobileLift, heroPluckFall * heroPluckFall);
        const yLift = lerp(yFall, 0.45 + mobileLift, heroLiftOut);
        hy = lerp(yLift, -0.7 + (this.isPortrait ? 0.45 : 0), heroDropToDry);
        hScale = lerp(0.82, this.isPortrait ? 0.86 : 0.96, heroLiftOut) * lerp(1.0, 0.44, heroDropToDry);
      } else {
        // Rises out of steam kettle (-1.3) straight up to macro center (+0.25 on desktop, +0.95 on mobile)
        const targetY = this.isPortrait ? 0.95 : 0.25;
        hy = lerp(-1.35, targetY, heroRiseFromSteam);
        hScale = lerp(0.5, this.isPortrait ? 1.1 : 1.4, heroRiseFromSteam) * (0.45 + 0.55 * heroToGrade);
      }

      this.heroRig.position.set(focalX, hy, 0.45);
      this.heroRig.scale.setScalar(Math.max(0.001, hScale));
      this.heroRig.rotation.set(
        Math.sin(timeSec * 0.8) * 0.06,
        sFloat * 1.15 + timeSec * 0.34,
        Math.sin(heroPluckFall * Math.PI) * 0.24,
      );

      // Apple stays attached during fall, twists 120° and lifts cleanly off in Beat 1!
      const showApple = sFloat < 1.9 && appleDetach < 0.98;
      this.heroAppleGroup.visible = showApple;
      if (showApple) {
        this.heroAppleGroup.position.set(appleDetach * 0.55, 1.05 + appleDetach * 3.8, appleDetach * 0.3);
        this.heroAppleGroup.rotation.set(appleDetach * 0.4, appleDetach * 2.5, -appleDetach * 0.45);
        this.heroAppleGroup.scale.setScalar(Math.max(0.001, 1 - appleDetach * 0.4));
      }

      // Beat 4 (Shelling): Two dark steamed shell halves crack apart & drift away!
      const crackT = smoothstep(3.85, 4.55, sFloat);
      const shellsVis = crackT < 0.98;
      this.heroShellLeft.visible = shellsVis;
      this.heroShellRight.visible = shellsVis;
      if (shellsVis) {
        this.heroShellLeft.position.set(-crackT * 0.52, crackT * 0.18, -crackT * 2.3);
        this.heroShellLeft.rotation.set(-crackT * 0.55, -crackT * 1.15, crackT * 0.32);
        this.heroShellRight.position.set(crackT * 0.52, -crackT * 0.14, crackT * 2.3);
        this.heroShellRight.rotation.set(crackT * 0.5, crackT * 1.15, -crackT * 0.3);
      }

      // Beat 5 (Peeling): Keep kernel 100% wrapped in solid brown testa skin during Shelling & start of Peeling;
      // ONLY AFTER the brown skin flakes off (4.92 -> 5.34) does the pure ivory-white cashew appear cleanly inside Beat 6!
      const flakeStart = smoothstep(4.65, 5.28, sFloat);
      const skinReveal = smoothstep(4.92, 5.34, sFloat);
      const skinAlpha = clamp01(1 - skinReveal);
      this.heroTestaMesh.visible = sFloat > 3.5 && skinAlpha > 0.02;
      this.testaMat.opacity = skinAlpha;
      this.testaMat.transparent = skinAlpha < 0.99;
      this.testaMat.depthWrite = skinAlpha >= 0.99;

      const flakesShow = smoothstep(4.6, 4.78, sFloat) * (1 - smoothstep(5.26, 5.45, sFloat));
      this.peelFlakeMat.opacity = flakesShow;
      this.peelFlakes.forEach((pf) => {
        pf.mesh.visible = flakesShow > 0.02;
        if (pf.mesh.visible) {
          pf.mesh.position.copy(pf.basePos).addScaledVector(pf.dir, flakeStart * 1.15);
          pf.mesh.rotation.set(
            pf.baseRot.x + pf.spin.x * flakeStart,
            pf.baseRot.y + pf.spin.y * flakeStart,
            pf.baseRot.z + pf.spin.z * flakeStart,
          );
        }
      });

      // Keep the ivory kernel hidden until the brown skin actually starts peeling off!
      this.heroKernelMesh.visible = sFloat > 4.9;
    }

    // ── BEAT 2 -> BEAT 3: Terracotta Drying Floor + 32 Connected Raw Nuts Funneling Into Steam Kettle! ──
    const floorIn = smoothstep(1.55, 2.02, sFloat);
    const floorOut = 1 - smoothstep(2.42, 2.85, sFloat);
    const floorVis = floorIn * floorOut;
    this.dryingFloorGroup.visible = floorVis > 0.01;
    if (this.dryingFloorGroup.visible) {
      this.dryingFloorGroup.position.set(
        this.isPortrait ? 0 : DESKTOP_STAGE_X[2],
        lerp(-3.8, 0, floorIn) - (1 - floorOut) * 3.8,
        0,
      );
    }

    // Swarm of 32 raw nuts: fans OUT from hero nut onto drying rows (1.75->2.15),
    // then funnels seamlessly INTO the steaming kettle (2.45->3.05), and sinks away with kettle (3.35->3.85)!
    const swarmIn = smoothstep(1.72, 2.1, sFloat);
    const swarmToKettle = smoothstep(2.42, 3.05, sFloat);
    const swarmOut = 1 - smoothstep(3.38, 3.85, sFloat);
    const swarmVis = swarmIn * swarmOut;
    this.dryingSwarmGroup.visible = swarmVis > 0.01;
    if (this.dryingSwarmGroup.visible) {
      const swarmX = lerp(
        this.isPortrait ? 0 : DESKTOP_STAGE_X[2],
        this.isPortrait ? 0 : DESKTOP_STAGE_X[3],
        swarmToKettle,
      );
      this.dryingSwarmGroup.position.set(swarmX, -(1 - swarmOut) * 4.0, -0.15);
      this.dryingNuts.forEach((n) => {
        const fan = clamp01((swarmIn - n.phase * 0.28) / 0.72);
        const pour = clamp01((swarmToKettle - n.phase * 0.25) / 0.75);
        // Smooth arc upward slightly as nuts tumble from courtyard into the steam kettle!
        const x = lerp(n.rowPos.x * fan, n.kettlePos.x, pour);
        const y = lerp(n.rowPos.y, n.kettlePos.y, pour) + Math.sin(pour * Math.PI) * 1.15;
        const z = lerp(n.rowPos.z * fan, n.kettlePos.z, pour);
        n.mesh.position.set(x, y, z);
        n.mesh.rotation.y = n.rotY + fan * 0.5 + pour * 2.2;
        n.mesh.scale.setScalar(0.39 * (0.25 + 0.75 * fan));
      });
    }

    // ── BEAT 3: Brushed Stainless Steam Kettle + Volumetric Rising Steam Puffs ──
    const steamIn = smoothstep(2.45, 2.98, sFloat);
    const steamOut = 1 - smoothstep(3.38, 3.85, sFloat);
    const steamVis = steamIn * steamOut;
    this.steamGroup.visible = steamVis > 0.01;
    if (this.steamGroup.visible) {
      this.steamGroup.position.set(
        this.isPortrait ? 0 : DESKTOP_STAGE_X[3],
        lerp(-4.6, -0.75, steamIn) - (1 - steamOut) * 4.2,
        -0.2,
      );
      this.steamGroup.rotation.y = timeSec * 0.14;
      this.steamPuffs.forEach((pf) => {
        const cycle = (timeSec * pf.speed + pf.offset) % 1;
        pf.sprite.position.set(
          pf.x + Math.sin(cycle * Math.PI * 2 + pf.offset * 6) * 0.3,
          0.9 + cycle * 2.9,
          pf.z,
        );
        const s = pf.scale * (0.65 + cycle * 1.05);
        pf.sprite.scale.set(s, s, 1);
        pf.sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.46 * steamVis;
      });
    }

    // ── BEAT 6: 4 Floating 3D Grade Clusters fanning smoothly OUT from the peeled hero kernel & then converging UPWARD into the pouch waterfall! ──
    const gradeIn = smoothstep(5.55, 6.02, sFloat);
    const gradeToPour = smoothstep(6.32, 6.82, sFloat);
    const gradeVis = gradeIn * (1 - gradeToPour);
    this.gradingGroup.visible = gradeVis > 0.01;
    if (this.gradingGroup.visible) {
      const originX = this.isPortrait ? 0 : DESKTOP_STAGE_X[5];
      const destX = this.isPortrait ? 0 : DESKTOP_STAGE_X[7];
      const desktopXs = [-3.6, -1.2, 1.2, 3.6];
      this.gradeClusters.forEach((cg, idx) => {
        const targetX = this.isPortrait ? (idx % 2 === 0 ? -1.42 : 1.42) : desktopXs[idx];
        const targetY = this.isPortrait ? (idx < 2 ? 2.15 : 0.88) : 0.65;
        const xSpread = lerp(originX, targetX, gradeIn);
        const xFinal = lerp(xSpread, destX, gradeToPour);
        const ySpread = lerp(this.isPortrait ? 0.85 : 0.25, targetY, gradeIn);
        const yFinal = lerp(ySpread, 3.2, gradeToPour); // rises cleanly up into the pouch waterfall!
        cg.position.set(xFinal, yFinal + Math.sin(timeSec * 1.2 + idx) * 0.08, 0);
        cg.scale.setScalar(Math.max(0.001, (this.isPortrait ? 0.66 : 0.98) * gradeIn * (1 - gradeToPour * 0.55)));
        cg.rotation.y = timeSec * 0.48 + idx * 0.85;
      });
    }

    // ── BEAT 7: THE ORIGINAL pouch rises closed and empty, then packT opens, fills, closes and seals it ──
    const pouchIn = smoothstep(6.4, 6.95, sFloat);
    this.pouchGroupRoot.visible = pouchIn > 0.01;
    if (this.pouchGroupRoot.visible) {
      const restY = this.isPortrait ? 0.62 : -0.4;
      const scale = this.isPortrait ? 0.84 : 1.1;
      this.pouchGroupRoot.position.set(this.isPortrait ? 0 : DESKTOP_STAGE_X[7], lerp(-5.4, restY, pouchIn), 0);
      this.pouchGroupRoot.scale.setScalar(scale);
      this.pouch.update(packT, ((this.isPortrait ? 4.3 : 3.8) - restY) / scale);
    }

    this.renderer.render(this.scene, this.camera);
    return `#${this.bgColor.getHexString()}`;
  }

  public dispose() {
    this.disposed = true;
    this.envRT.dispose();
    this.pouch.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose());
      }
    });
    this.renderer.dispose();
  }
}

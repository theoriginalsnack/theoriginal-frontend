import * as THREE from 'three';

/**
 * THE ORIGINAL pouch for the last chapter: it opens, real 3D cashews drop in, its window fills, it closes and seals.
 * The pictures are the real pack photo opened in 12 steps (public/school/pouch-open-grid.webp, 6 x 4 cells):
 * rows 1-2 are the inside and back wall, rows 3-4 the front wall. Cashews are drawn between the two.
 */
const FRAMES = 12;
const COLS = 6;
const ROWS = 4;
const CELL_W = 490;
const CELL_H = 746;
const UNIT = 3 / 676; // pouch is 3 units tall
const LIFT = 29 * UNIT; // centres the pouch, not its picture cell
const PLANE_W = CELL_W * UNIT;
const PLANE_H = CELL_H * UNIT;

/** Height of the open front edge, in the pouch's own units. */
const MOUTH_Y = (CELL_H / 2 - 134) * UNIT + LIFT;
const CASHEWS = 30;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};

const VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

// The pack photo is shown exactly as it is: no lights or tone mapping that could wash it out.
const BACK = `
  uniform sampler2D atlas;
  uniform vec2 cell;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(atlas, (cell + vUv) / vec2(${COLS}.0, ${ROWS}.0));
    if (c.a < 0.35) discard;
    gl_FragColor = vec4(c.rgb, c.a);
  }`;

const FRONT = `
  uniform sampler2D atlas;
  uniform sampler2D emptyWindow;
  uniform vec2 cell;
  uniform float fill;
  uniform float seal;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(atlas, (cell + vUv) / vec2(${COLS}.0, ${ROWS}.0));
    // Window: empty above a bumpy line of cashews that rises as they land
    vec4 e = texture2D(emptyWindow, vUv);
    float level = mix(0.14, 0.41, fill) + 0.007 * sin(vUv.x * 62.0) + 0.004 * sin(vUv.x * 131.0 + 1.0);
    c.rgb = mix(c.rgb, e.rgb, e.a * smoothstep(level - 0.002, level + 0.002, vUv.y));
    // Seal: a gold line runs along the zip, then fades
    float line = smoothstep(0.006, 0.001, abs(vUv.y - 0.797));
    float drawn = step(0.06, vUv.x) * step(vUv.x, 0.94) * smoothstep(0.0, 0.05, seal * 1.5 - vUv.x);
    c.rgb = mix(c.rgb, vec3(0.97, 0.86, 0.55), line * drawn * (1.0 - smoothstep(0.75, 1.0, seal)));
    gl_FragColor = c;
  }`;

export class OriginalPouch {
  readonly group = new THREE.Group();
  private textures: THREE.Texture[] = [];
  private back: THREE.ShaderMaterial;
  private front: THREE.ShaderMaterial;
  private backMesh: THREE.Mesh;
  private cashews: Array<{ mesh: THREE.Mesh; startX: number; endX: number; spin: THREE.Vector3 }> = [];

  constructor(cashewGeo: THREE.BufferGeometry, cashewMat: THREE.Material) {
    const loader = new THREE.TextureLoader();
    const load = (url: string) => {
      const t = loader.load(url);
      t.anisotropy = 4;
      this.textures.push(t);
      return t;
    };
    const atlas = load('/school/pouch-open-grid.webp');

    this.back = new THREE.ShaderMaterial({
      uniforms: { atlas: { value: atlas }, cell: { value: new THREE.Vector2(0, 3) } },
      vertexShader: VERTEX,
      fragmentShader: BACK,
      alphaToCoverage: true,
      depthTest: false,
      depthWrite: false,
    });
    this.front = new THREE.ShaderMaterial({
      uniforms: {
        atlas: { value: atlas },
        emptyWindow: { value: load('/school/pouch-window-empty.webp') },
        cell: { value: new THREE.Vector2(0, 1) },
        fill: { value: 0 },
        seal: { value: 0 },
      },
      vertexShader: VERTEX,
      fragmentShader: FRONT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    const plane = new THREE.PlaneGeometry(PLANE_W, PLANE_H);
    this.backMesh = new THREE.Mesh(plane, this.back);
    const frontMesh = new THREE.Mesh(plane, this.front);
    this.backMesh.position.y = LIFT;
    frontMesh.position.y = LIFT;
    // Draw order: back wall, cashews, front wall
    this.backMesh.renderOrder = -1;
    frontMesh.renderOrder = 5;
    this.group.add(this.backMesh, frontMesh, this.makeShadow());

    for (let i = 0; i < CASHEWS; i++) {
      const mesh = new THREE.Mesh(cashewGeo, cashewMat);
      mesh.scale.setScalar(0.25 + (i % 4) * 0.015);
      mesh.visible = false;
      this.cashews.push({
        mesh,
        startX: (((i * 73) % 100) / 100 - 0.5) * 1.7,
        endX: (((i * 37) % 100) / 100 - 0.5) * 0.95,
        spin: new THREE.Vector3(2.4 + (i % 3) * 0.8, 1.8 + (i % 2), (i % 2 ? 1 : -1) * (1.6 + (i % 4) * 0.5)),
      });
      this.group.add(mesh);
    }
  }

  /** Soft shadow on the ground, so the pouch stands instead of floating. */
  private makeShadow() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    if (g) {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, 'rgba(45,30,10,0.42)');
      r.addColorStop(0.5, 'rgba(45,30,10,0.16)');
      r.addColorStop(1, 'rgba(45,30,10,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    }
    const map = new THREE.CanvasTexture(c);
    this.textures.push(map);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 0.42),
      new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }),
    );
    mesh.position.y = -1.46;
    mesh.renderOrder = 1;
    return mesh;
  }

  /** t in [0, 1]: opens, fills, closes, seals. topY is where cashews enter, just above the screen, in pouch units. */
  update(t: number, topY: number) {
    const open = clamp01(t / 0.14) * (1 - clamp01((t - 0.74) / 0.12));
    const frame = Math.round(open * (FRAMES - 1));
    const col = frame % COLS;
    const row = Math.floor(frame / COLS);
    (this.back.uniforms.cell.value as THREE.Vector2).set(col, ROWS - 1 - row);
    (this.front.uniforms.cell.value as THREE.Vector2).set(col, ROWS - 3 - row);
    this.backMesh.visible = frame > 0;

    let landed = 0;
    let knock = 0;
    const endY = MOUTH_Y - 0.62;
    this.cashews.forEach(({ mesh, startX, endX, spin }, i) => {
      const u = (t - 0.09 - (i / CASHEWS) * 0.49) / 0.13;
      landed += ease((u - 0.9) / 0.35) / CASHEWS;
      knock += Math.sin(clamp01((u - 0.95) / 0.35) * Math.PI) * 0.006;
      mesh.visible = u > 0 && u < 1;
      if (!mesh.visible) return;
      mesh.position.set(startX + (endX - startX) * u, topY + (endY - topY) * u * u, 0);
      mesh.rotation.set(i + spin.x * u, i * 2 + spin.y * u, i * 0.7 + spin.z * u);
    });
    this.front.uniforms.fill.value = landed;

    this.front.uniforms.seal.value = clamp01((t - 0.86) / 0.13);
    const press = Math.sin(clamp01((t - 0.82) / 0.1) * Math.PI) * 0.02; // small press as it shuts
    this.group.scale.set(1 + press, 1 - press - knock, 1);
  }

  dispose() {
    this.textures.forEach((t) => t.dispose());
  }
}

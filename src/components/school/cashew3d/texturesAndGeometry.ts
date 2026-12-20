import * as THREE from 'three';

/** Deterministic hash PRNG so procedural organic textures never flicker across renders. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

/** Ripe Palasa cashew apple skin: warm sunlit yellow-gold ripening into rich crimson with organic freckles. */
export function createCashewAppleTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(101);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#c88c22');
  grad.addColorStop(0.22, '#e8a125');
  grad.addColorStop(0.48, '#e35c24');
  grad.addColorStop(0.78, '#c92e21');
  grad.addColorStop(1.0, '#a6221b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic vertical sun-streaks
  for (let i = 0; i < 42; i++) {
    const x = rand() * 512;
    const w = 8 + rand() * 24;
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    const warm = rand() > 0.45 ? 'rgba(255, 224, 130, 0.14)' : 'rgba(130, 18, 12, 0.12)';
    g.addColorStop(0, 'transparent');
    g.addColorStop(0.5, warm);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, w, 512);
  }

  // Fine botanical pores & freckles
  for (let i = 0; i < 600; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 0.8 + rand() * 2.1;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 236, 170, 0.22)' : 'rgba(92, 22, 10, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Raw cashew shell texture (olive-grey fresh shell that tints warm brown during drying/steaming). */
export function createRawShellTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [canvas, ctx] = makeCanvas(512, 512);
  const [bCanvas, bCtx] = makeCanvas(512, 512);
  const rand = mulberry32(202);

  ctx.fillStyle = '#8b8f74';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  // Mottled earthy patches
  for (let i = 0; i < 240; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rad = 12 + rand() * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    const shade = rand();
    if (shade < 0.35) {
      g.addColorStop(0, 'rgba(96, 84, 62, 0.26)');
    } else if (shade < 0.7) {
      g.addColorStop(0, 'rgba(130, 138, 106, 0.22)');
    } else {
      g.addColorStop(0, 'rgba(66, 56, 42, 0.24)');
    }
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fibrous shell striations + micro pitting
  for (let i = 0; i < 900; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 8 + rand() * 26;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(54, 46, 36, 0.16)' : 'rgba(176, 178, 148, 0.14)';
    ctx.lineWidth = 1 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * 0.4, y + len);
    ctx.stroke();

    const bv = Math.floor(95 + rand() * 75);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + len * 0.4, y + len);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/** Thin reddish-brown papery testa skin wrapping the shelled kernel (Skinny stage). */
export function createTestaSkinTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(303);

  ctx.fillStyle = '#8b4e30';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 10 + rand() * 38;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(168, 102, 62, 0.28)' : 'rgba(84, 38, 20, 0.25)');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Papery wrinkles
  for (let i = 0; i < 420; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(218, 165, 118, 0.22)' : 'rgba(62, 26, 12, 0.24)';
    ctx.lineWidth = 0.8 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (rand() - 0.5) * 32, y + 14, x + (rand() - 0.5) * 24, y + 28);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Creamy ivory Palasa whole cashew kernel texture with delicate warm golden roast blush. */
export function createKernelTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [canvas, ctx] = makeCanvas(512, 512);
  const [bCanvas, bCtx] = makeCanvas(512, 512);
  const rand = mulberry32(404);

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#f7ebd1');
  grad.addColorStop(0.5, '#f0dcaf');
  grad.addColorStop(1, '#e6cb93');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  // Subtle warm toasted clouds
  for (let i = 0; i < 160; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 18 + rand() * 55;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.45 ? 'rgba(212, 174, 108, 0.16)' : 'rgba(255, 248, 232, 0.18)');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Soft organic cashew grain
  for (let i = 0; i < 650; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const bv = Math.floor(118 + rand() * 24);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 3, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/** Sun-baked terracotta courtyard tile texture for Stage 03 Sun Drying. */
export function createTerracottaTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(505);

  ctx.fillStyle = '#c98862';
  ctx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const step = 512 / tiles;
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const shade = Math.floor((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${202 + shade}, ${135 + Math.floor(shade * 0.7)}, ${96 + Math.floor(shade * 0.6)})`;
      ctx.fillRect(tx * step + 3, ty * step + 3, step - 6, step - 6);
    }
  }

  // Grout joints
  ctx.strokeStyle = 'rgba(116, 72, 48, 0.45)';
  ctx.lineWidth = 4;
  for (let i = 0; i <= tiles; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(512, i * step);
    ctx.stroke();
  }

  // Dusty sunlit stone speckles
  for (let i = 0; i < 1200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(248, 224, 196, 0.14)' : 'rgba(92, 52, 32, 0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 3.5);
  return tex;
}

/** Woven bamboo basket texture for Stage 02 Harvest. */
export function createBasketTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9c7144';
  ctx.fillRect(0, 0, 256, 256);

  const cell = 32;
  for (let y = 0; y < 256; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      const even = ((x / cell + y / cell) & 1) === 0;
      const g = even
        ? ctx.createLinearGradient(x, y, x + cell, y)
        : ctx.createLinearGradient(x, y, x, y + cell);
      g.addColorStop(0, '#78522d');
      g.addColorStop(0.5, '#c59963');
      g.addColorStop(1, '#78522d');
      ctx.fillStyle = g;
      ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 2.2);
  return tex;
}

/** Soft volumetric smoke puff sprite for Stage 04 Steaming. */
export function createSteamPuffTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  g.addColorStop(0.0, 'rgba(252, 248, 240, 0.72)');
  g.addColorStop(0.45, 'rgba(248, 240, 224, 0.32)');
  g.addColorStop(0.78, 'rgba(240, 226, 200, 0.08)');
  g.addColorStop(1.0, 'rgba(240, 226, 200, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an anatomically faithful 3D Palasa cashew kidney/comma mesh:
 * plump curved head tapering cleanly into the hooked tail with natural ventral crease.
 * Passing splitSide = -1 | 1 produces a real flat-faced cashew split half.
 */
export function createCashewKernelGeometry(options?: {
  scale?: number;
  splitSide?: -1 | 1;
  shellOffset?: number;
}): THREE.BufferGeometry {
  const scale = options?.scale ?? 1;
  const splitSide = options?.splitSide;
  const shellOffset = options?.shellOffset ?? 0;

  // Classic Palasa cashew C-curve spine in XY plane
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.56, 0),
    new THREE.Vector3(0.18, 0.62, 0),
    new THREE.Vector3(0.56, 0.24, 0),
    new THREE.Vector3(0.50, -0.28, 0),
    new THREE.Vector3(0.06, -0.58, 0),
    new THREE.Vector3(-0.34, -0.40, 0),
  ]);

  const uSteps = 44;
  const vSteps = 26;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSteps; i++) {
    const u = i / uSteps;
    const p = spine.getPoint(u);
    const tangent = spine.getTangent(u).normalize();
    // 2D normal pointing outward in XY plane (since curve lies in XY)
    const nXY = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
    const bZ = new THREE.Vector3(0, 0, 1);

    // Smooth capsule end-caps + thicker cashew head at u ~ 0.18 tapering gently to tail
    const capProfile = Math.pow(Math.sin(Math.PI * u), 0.42);
    const headBulge = 1.0 + 0.34 * Math.exp(-Math.pow((u - 0.18) / 0.26, 2));
    const tailTaper = 1.0 - 0.22 * u;
    const baseR = (0.31 * headBulge * tailTaper + shellOffset) * capProfile * scale;

    for (let j = 0; j <= vSteps; j++) {
      const v = j / vSteps;
      let theta = v * Math.PI * 2;
      if (splitSide === 1) {
        // Positive Z half: angle from -PI/2 to +PI/2 where cos(theta) >= 0 -> map sin(theta) to Z >= 0
        theta = v * Math.PI; // sin(theta) in [0, 1]
      } else if (splitSide === -1) {
        theta = Math.PI + v * Math.PI; // sin(theta) in [-1, 0]
      }

      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Slightly wider along XY normal and gently flattened along Z like a real cashew
      // Subtle ventral groove along inner notch (cosT < 0)
      const groove = cosT < -0.2 ? 1.0 - 0.12 * Math.pow(-cosT - 0.2, 1.5) : 1.0;
      const rx = baseR * 1.08 * groove;
      const rz = baseR * 0.78;

      const px = (p.x * scale) + nXY.x * (cosT * rx);
      const py = (p.y * scale) + nXY.y * (cosT * rx);
      const pz = bZ.z * (sinT * rz);

      positions.push(px, py, pz);
      uvs.push(u * 2.0, v);
    }
  }

  const rowLen = vSteps + 1;
  for (let i = 0; i < uSteps; i++) {
    for (let j = 0; j < vSteps; j++) {
      const a = i * rowLen + j;
      const b = (i + 1) * rowLen + j;
      const c = (i + 1) * rowLen + (j + 1);
      const d = i * rowLen + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  // Cap the flat inner split face when splitSide is requested
  if (splitSide) {
    const centerBase = positions.length / 3;
    for (let i = 0; i <= uSteps; i++) {
      const u = i / uSteps;
      const p = spine.getPoint(u);
      positions.push(p.x * scale, p.y * scale, 0);
      uvs.push(u, 0.5);
    }
    for (let i = 0; i < uSteps; i++) {
      const topA = i * rowLen;
      const topB = (i + 1) * rowLen;
      const botA = i * rowLen + vSteps;
      const botB = (i + 1) * rowLen + vSteps;
      const midA = centerBase + i;
      const midB = centerBase + i + 1;
      if (splitSide === 1) {
        indices.push(topA, topB, midA, topB, midB, midA);
        indices.push(midA, midB, botA, midB, botB, botA);
      } else {
        indices.push(topA, midA, topB, topB, midA, midB);
        indices.push(midA, botA, midB, midB, botA, botB);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Realistic pear-bell shaped cashew apple with organic 6-lobe vertical fluting. */
export function createCashewAppleGeometry(): THREE.BufferGeometry {
  const profile: THREE.Vector2[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = bottom cushion, 1 = top stem neck
    const y = (t - 0.5) * 2.05;
    let r: number;
    if (t < 0.08) {
      r = Math.sin((t / 0.08) * (Math.PI / 2)) * 0.54;
    } else if (t < 0.45) {
      // Plump lower bell
      const k = (t - 0.08) / 0.37;
      r = 0.54 + Math.sin(k * Math.PI * 0.75) * 0.24;
    } else if (t < 0.92) {
      // Graceful taper toward top stem
      const k = (t - 0.45) / 0.47;
      r = 0.72 * (1 - k * 0.42) + Math.sin(k * Math.PI) * 0.06;
    } else {
      const k = (t - 0.92) / 0.08;
      r = Math.max(0.01, 0.42 * Math.cos(k * Math.PI * 0.5));
    }
    profile.push(new THREE.Vector2(r, y));
  }

  const geo = new THREE.LatheGeometry(profile, 40);
  // Add gentle 6-lobe organic cashew-apple fluting
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const rad = Math.hypot(x, z);
    const flute = 1 + 0.042 * Math.sin(angle * 6 + y * 0.6) * Math.max(0, 1 - Math.abs(y));
    pos.setX(i, Math.cos(angle) * rad * flute);
    pos.setZ(i, Math.sin(angle) * rad * flute);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Realistic curved oval Palasa cashew tree leaf mesh. */
export function createLeafGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.45, 0.25, 0.58, 0.95, 0.32, 1.48);
  shape.bezierCurveTo(0.14, 1.72, -0.14, 1.72, -0.32, 1.48);
  shape.bezierCurveTo(-0.58, 0.95, -0.45, 0.25, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Gentle midrib V-cup + slight downward arch
    const z = Math.abs(x) * 0.16 - y * y * 0.08;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Organic tapered papery skin curl that peels off the kernel in Stage 06. */
export function createPeelFlakeGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.34);
  shape.bezierCurveTo(0.16, -0.22, 0.20, 0.04, 0.12, 0.24);
  shape.bezierCurveTo(0.05, 0.36, -0.06, 0.34, -0.13, 0.20);
  shape.bezierCurveTo(-0.21, 0.02, -0.14, -0.24, 0, -0.34);

  const geo = new THREE.ShapeGeometry(shape, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Natural papery curl outward along length & width
    const z = -0.35 * (x * x * 4.2 + y * y * 1.9) + Math.sin(y * 6.5) * 0.035;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

import * as THREE from 'three';
import { PowerupType } from './types';

export interface ProceduralTextureSet {
  asphaltAlbedo: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  sidewalkAlbedo: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  sidewalkRoughness: THREE.CanvasTexture;
  crosswalkRoadAlbedo: THREE.CanvasTexture;
  brickFacadeAlbedo: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  brickWindowEmissive: THREE.CanvasTexture;
  concreteFacadeAlbedo: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  concreteWindowEmissive: THREE.CanvasTexture;
  pastelFacadeAlbedo: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  manholeAlbedo: THREE.CanvasTexture;
  lightPoolTexture: THREE.CanvasTexture;
  powerupIcons: Record<PowerupType, THREE.CanvasTexture>;
  huggyFurAlbedo: THREE.CanvasTexture;
  kissyFurAlbedo: THREE.CanvasTexture;
  furBump: THREE.CanvasTexture;
  yellowMittenAlbedo: THREE.CanvasTexture;
  chicaBibTexture: THREE.CanvasTexture;
  boxyPanelTexture: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  kidFaceTexture: THREE.CanvasTexture;
  signTextures: THREE.CanvasTexture[];
  dispose: () => void;
}

function clampAniso(maxAnisotropy: number): number {
  return Math.max(1, Math.min(maxAnisotropy || 1, 16));
}

function configureColorTexture(
  tex: THREE.CanvasTexture,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = repeatX,
): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = clampAniso(maxAnisotropy);
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(
  tex: THREE.CanvasTexture,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = repeatX,
): THREE.CanvasTexture {
  tex.anisotropy = clampAniso(maxAnisotropy);
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Deterministic hash for crisp realistic surface noise without Math.random() flicker.
 */
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Realistic 512x512 PBR Urban Asphalt (Albedo + Micro-Aggregate Bump + Specular Roughness Variation)
 */
function createRealisticAsphaltSet(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const aCan = document.createElement('canvas');
  const bCan = document.createElement('canvas');
  const rCan = document.createElement('canvas');
  aCan.width = bCan.width = rCan.width = size;
  aCan.height = bCan.height = rCan.height = size;

  const actx = aCan.getContext('2d')!;
  const bctx = bCan.getContext('2d')!;
  const rctx = rCan.getContext('2d')!;

  actx.fillStyle = '#2b3038';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#d4d4d4';
  rctx.fillRect(0, 0, size, size);

  // Subtle tonal asphalt patches (weathered aggregate depth)
  for (let i = 0; i < 36; i++) {
    const px = hash2(i, 1.3) * size;
    const py = hash2(i, 4.7) * size;
    const rad = 28 + hash2(i, 8.1) * 64;
    const g = actx.createRadialGradient(px, py, 2, px, py, rad);
    const shade = i % 2 === 0 ? 'rgba(56,62,72,0.22)' : 'rgba(22,26,32,0.24)';
    g.addColorStop(0, shade);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    actx.fillStyle = g;
    actx.fillRect(px - rad, py - rad, rad * 2, rad * 2);

    const rg = rctx.createRadialGradient(px, py, 4, px, py, rad);
    rg.addColorStop(0, i % 3 === 0 ? 'rgba(150,150,150,0.42)' : 'rgba(235,235,235,0.32)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    rctx.fillStyle = rg;
    rctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }

  // Dense multi-scale stone aggregate pebbles
  for (let i = 0; i < 9500; i++) {
    const x = Math.floor(hash2(i, 11.7) * size);
    const y = Math.floor(hash2(i, 23.1) * size);
    const sz = i % 7 === 0 ? 3 : i % 3 === 0 ? 2 : 1;
    const bright = Math.floor(32 + hash2(i, 5.9) * 38);
    actx.fillStyle = `rgb(${bright},${bright + 3},${bright + 7})`;
    actx.fillRect(x, y, sz, sz);

    const bv = Math.floor(90 + hash2(i, 9.3) * 140);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, sz, sz);
  }

  // Subtle paved bitumen expansion seams
  actx.strokeStyle = 'rgba(15,18,24,0.42)';
  actx.lineWidth = 2;
  bctx.strokeStyle = 'rgb(40,40,40)';
  bctx.lineWidth = 2;
  for (const sy of [128, 384]) {
    actx.beginPath();
    bctx.beginPath();
    for (let x = 0; x <= size; x += 32) {
      const jy = sy + Math.sin(x * 0.04 + sy) * 2.2;
      if (x === 0) {
        actx.moveTo(x, jy);
        bctx.moveTo(x, jy);
      } else {
        actx.lineTo(x, jy);
        bctx.lineTo(x, jy);
      }
    }
    actx.stroke();
    bctx.stroke();
  }

  return {
    albedo: configureColorTexture(new THREE.CanvasTexture(aCan), maxAnisotropy, 9, 9),
    bump: configureDataTexture(new THREE.CanvasTexture(bCan), maxAnisotropy, 9, 9),
    roughness: configureDataTexture(new THREE.CanvasTexture(rCan), maxAnisotropy, 9, 9),
  };
}

/**
 * Realistic 512x512 Brushed Urban Concrete Sidewalk Pavers (Albedo + Bump + Roughness)
 */
function createRealisticSidewalkSet(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const aCan = document.createElement('canvas');
  const bCan = document.createElement('canvas');
  const rCan = document.createElement('canvas');
  aCan.width = bCan.width = rCan.width = size;
  aCan.height = bCan.height = rCan.height = size;

  const actx = aCan.getContext('2d')!;
  const bctx = bCan.getContext('2d')!;
  const rctx = rCan.getContext('2d')!;

  actx.fillStyle = '#9aa1aa';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#d8d8d8';
  rctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const step = size / tiles;

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const h = hash2(tx * 7 + 3, ty * 13 + 5);
      const base = Math.floor(146 + (h - 0.5) * 18);
      actx.fillStyle = `rgb(${base + 2},${base + 3},${base + 5})`;
      actx.fillRect(tx * step + 3, ty * step + 3, step - 6, step - 6);

      // Subtle bevel edge highlight along top/left of each concrete slab
      actx.fillStyle = 'rgba(230,236,242,0.22)';
      actx.fillRect(tx * step + 3, ty * step + 3, step - 6, 3);
      actx.fillRect(tx * step + 3, ty * step + 3, 3, step - 6);

      // Slight roughness shift per slab
      const rv = Math.floor(195 + h * 45);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(tx * step + 3, ty * step + 3, step - 6, step - 6);
    }
  }

  // Realistic brushed concrete aggregate grain
  for (let i = 0; i < 6400; i++) {
    const x = Math.floor(hash2(i, 31.1) * size);
    const y = Math.floor(hash2(i, 41.9) * size);
    const v = Math.floor(125 + hash2(i, 17.3) * 58);
    actx.fillStyle = `rgba(${v},${v + 2},${v + 4},0.35)`;
    actx.fillRect(x, y, 2, 2);

    const bv = Math.floor(110 + hash2(i, 19.7) * 70);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2, 2);
  }

  // Deep crisp concrete expansion joints
  actx.strokeStyle = '#646b75';
  actx.lineWidth = 4;
  bctx.strokeStyle = '#242424';
  bctx.lineWidth = 5;
  for (let i = 0; i <= tiles; i++) {
    const p = i * step;
    actx.beginPath();
    actx.moveTo(p, 0);
    actx.lineTo(p, size);
    actx.stroke();
    actx.beginPath();
    actx.moveTo(0, p);
    actx.lineTo(size, p);
    actx.stroke();

    bctx.beginPath();
    bctx.moveTo(p, 0);
    bctx.lineTo(p, size);
    bctx.stroke();
    bctx.beginPath();
    bctx.moveTo(0, p);
    bctx.lineTo(size, p);
    bctx.stroke();
  }

  return {
    albedo: configureColorTexture(new THREE.CanvasTexture(aCan), maxAnisotropy, 6, 6),
    bump: configureDataTexture(new THREE.CanvasTexture(bCan), maxAnisotropy, 6, 6),
    roughness: configureDataTexture(new THREE.CanvasTexture(rCan), maxAnisotropy, 6, 6),
  };
}

/**
 * Realistic 512x512 2-Lane Urban Avenue Tarmac with Tire Track Wear, Yellow Double Lines & Gutter Shading
 */
function createRealisticRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#272c34';
  ctx.fillRect(0, 0, size, size);

  // Darker tire-track wear bands down both driving lanes
  for (const laneX of [135, 377]) {
    for (const wheelOff of [-36, 36]) {
      const grad = ctx.createLinearGradient(laneX + wheelOff - 24, 0, laneX + wheelOff + 24, 0);
      grad.addColorStop(0, 'rgba(14,17,22,0)');
      grad.addColorStop(0.5, 'rgba(14,17,22,0.28)');
      grad.addColorStop(1, 'rgba(14,17,22,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(laneX + wheelOff - 24, 0, 48, size);
    }
  }

  // Asphalt mineral aggregate grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.floor(hash2(i, 7.3) * size);
    const y = Math.floor(hash2(i, 15.1) * size);
    const v = Math.floor(28 + hash2(i, 3.7) * 34);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Gutter curb shadow along road edges
  const leftEdge = ctx.createLinearGradient(0, 0, 26, 0);
  leftEdge.addColorStop(0, 'rgba(10,12,16,0.52)');
  leftEdge.addColorStop(1, 'rgba(10,12,16,0)');
  ctx.fillStyle = leftEdge;
  ctx.fillRect(0, 0, 26, size);

  const rightEdge = ctx.createLinearGradient(size - 26, 0, size, 0);
  rightEdge.addColorStop(0, 'rgba(10,12,16,0)');
  rightEdge.addColorStop(1, 'rgba(10,12,16,0.52)');
  ctx.fillStyle = rightEdge;
  ctx.fillRect(size - 26, 0, 26, size);

  // Realistic slightly worn thermoplastic double yellow centerline
  ctx.fillStyle = '#e5b82e';
  ctx.fillRect(size / 2 - 13, 0, 9, size);
  ctx.fillRect(size / 2 + 4, 0, 9, size);

  // White shoulder lane markings
  ctx.fillStyle = '#d7dee6';
  ctx.fillRect(18, 0, 8, size);
  ctx.fillRect(size - 26, 0, 8, size);

  // Micro asphalt speckles over paint so markings sit organically in tarmac
  ctx.fillStyle = 'rgba(35,40,48,0.34)';
  for (let i = 0; i < 320; i++) {
    const y = Math.floor(hash2(i, 61.3) * size);
    const x = size / 2 - 14 + Math.floor(hash2(i, 67.1) * 28);
    ctx.fillRect(x, y, 2, 2);
  }

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, 1, 8);
}

/**
 * Realistic 512x512 Urban Architectural Facades (Red Brick, Architectural Concrete, Warm Stucco)
 * with Matching Mortar/Seam Bump Maps & Realistic Warm-Lit Window Emissive Masks
 */
function createRealisticBuildingTextures(maxAnisotropy: number): {
  brickAlbedo: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  brickEmissive: THREE.CanvasTexture;
  concreteAlbedo: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  concreteEmissive: THREE.CanvasTexture;
  pastelAlbedo: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;

  const makeFacade = (
    kind: 'brick' | 'concrete' | 'stucco',
    cols: number,
    rows: number,
  ) => {
    const aCan = document.createElement('canvas');
    const bCan = document.createElement('canvas');
    const eCan = document.createElement('canvas');
    aCan.width = bCan.width = eCan.width = w;
    aCan.height = bCan.height = eCan.height = h;
    const actx = aCan.getContext('2d')!;
    const bctx = bCan.getContext('2d')!;
    const ectx = eCan.getContext('2d')!;

    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, w, h);

    if (kind === 'brick') {
      // Mortar base
      actx.fillStyle = '#736c66';
      actx.fillRect(0, 0, w, h);
      bctx.fillStyle = '#383838';
      bctx.fillRect(0, 0, w, h);

      const bh = 16;
      const bw = 36;
      for (let r = 0; r < h / bh; r++) {
        const off = (r % 2) * (bw / 2);
        for (let c = -1; c < w / bw + 1; c++) {
          const rnd = hash2(c * 13 + 2, r * 19 + 7);
          const rr = Math.floor(132 + rnd * 38);
          const gg = Math.floor(62 + rnd * 22);
          const bb = Math.floor(48 + rnd * 18);
          actx.fillStyle = `rgb(${rr},${gg},${bb})`;
          actx.fillRect(c * bw + off + 2, r * bh + 2, bw - 3, bh - 3);

          const bv = Math.floor(165 + rnd * 55);
          bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
          bctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 3, bh - 3);
        }
      }
    } else if (kind === 'concrete') {
      actx.fillStyle = '#7d8590';
      actx.fillRect(0, 0, w, h);
      bctx.fillStyle = '#9a9a9a';
      bctx.fillRect(0, 0, w, h);

      // Architectural precast concrete panels + subtle rain streaks
      const panelH = h / rows;
      for (let r = 0; r < rows; r++) {
        const shade = Math.floor(118 + hash2(r, 4.1) * 20);
        actx.fillStyle = `rgb(${shade},${shade + 4},${shade + 9})`;
        actx.fillRect(0, r * panelH + 3, w, panelH - 5);

        actx.fillStyle = 'rgba(42,48,58,0.45)';
        actx.fillRect(0, r * panelH, w, 4);
        bctx.fillStyle = '#303030';
        bctx.fillRect(0, r * panelH, w, 4);
      }

      for (let i = 0; i < 3200; i++) {
        const x = Math.floor(hash2(i, 91.1) * w);
        const y = Math.floor(hash2(i, 37.3) * h);
        const v = Math.floor(105 + hash2(i, 12.7) * 45);
        actx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.28)`;
        actx.fillRect(x, y, 2, 2);
      }
    } else {
      // Warm sandstone/teal urban plaster masonry
      actx.fillStyle = '#4c6d82';
      actx.fillRect(0, 0, w, h);
      bctx.fillStyle = '#929292';
      bctx.fillRect(0, 0, w, h);
      const panelH = h / rows;
      for (let r = 0; r < rows; r++) {
        actx.fillStyle = 'rgba(255,255,255,0.12)';
        actx.fillRect(0, r * panelH, w, 5);
        actx.fillStyle = 'rgba(20,30,42,0.22)';
        actx.fillRect(0, r * panelH + 5, w, 3);
      }
      for (let i = 0; i < 2400; i++) {
        const x = Math.floor(hash2(i, 14.3) * w);
        const y = Math.floor(hash2(i, 29.7) * h);
        actx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
        actx.fillRect(x, y, 2, 2);
      }
    }

    // Realistic Recessed Multi-Pane Architectural Windows with Sills, Ledges & Reflections
    const cellW = w / cols;
    const cellH = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = Math.floor(c * cellW + 24);
        const wy = Math.floor(r * cellH + 18);
        const ww = Math.floor(cellW - 48);
        const wh = Math.floor(cellH - 36);

        // Deep lintel & stone sill
        actx.fillStyle = '#333a45';
        actx.fillRect(wx - 5, wy - 6, ww + 10, wh + 10);
        actx.fillStyle = '#b9c0c9';
        actx.fillRect(wx - 7, wy + wh + 3, ww + 14, 7);
        actx.fillStyle = 'rgba(15,20,28,0.45)';
        actx.fillRect(wx - 7, wy + wh + 10, ww + 14, 5);

        bctx.fillStyle = '#202020';
        bctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
        bctx.fillStyle = '#e5e5e5';
        bctx.fillRect(wx - 7, wy + wh + 3, ww + 14, 7);

        // Realistic dark reflective architectural glass gradient
        const g = actx.createLinearGradient(wx, wy, wx + ww, wy + wh);
        g.addColorStop(0, '#365570');
        g.addColorStop(0.45, '#1e3347');
        g.addColorStop(1, '#12202e');
        actx.fillStyle = g;
        actx.fillRect(wx, wy, ww, wh);

        // Subtle interior curtain/blind silhouette
        actx.fillStyle = 'rgba(195,212,230,0.12)';
        actx.fillRect(wx + 2, wy + 2, ww - 4, wh * 0.35);

        // Diagonal crisp sky specular reflection
        actx.fillStyle = 'rgba(190,225,255,0.22)';
        actx.beginPath();
        actx.moveTo(wx + 2, wy + 2);
        actx.lineTo(wx + ww * 0.62, wy + 2);
        actx.lineTo(wx + 2, wy + wh * 0.58);
        actx.closePath();
        actx.fill();

        // Window mullion bars (cross-pane detail)
        actx.fillStyle = '#2b323d';
        actx.fillRect(wx + Math.floor(ww / 2) - 2, wy, 4, wh);
        actx.fillRect(wx, wy + Math.floor(wh * 0.52), ww, 4);

        // Warm realistic interior glow mask for Twilight/Night Horror levels
        const lit = (r * 7 + c * 11 + (kind === 'brick' ? 1 : 0)) % 5 !== 0;
        if (lit) {
          const eg = ectx.createLinearGradient(wx, wy, wx, wy + wh);
          const warmA = (r + c) % 3 === 0 ? '#ffd27a' : '#ffbd59';
          const warmB = (r + c) % 3 === 0 ? '#d98c36' : '#c97828';
          eg.addColorStop(0, warmA);
          eg.addColorStop(1, warmB);
          ectx.fillStyle = eg;
          ectx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
          // Mullion silhouettes over glow
          ectx.fillStyle = '#000000';
          ectx.fillRect(wx + Math.floor(ww / 2) - 2, wy, 4, wh);
          ectx.fillRect(wx, wy + Math.floor(wh * 0.52), ww, 4);
        }
      }
    }

    return {
      albedo: configureColorTexture(new THREE.CanvasTexture(aCan), maxAnisotropy, 1, 1),
      bump: configureDataTexture(new THREE.CanvasTexture(bCan), maxAnisotropy, 1, 1),
      emissive: configureColorTexture(new THREE.CanvasTexture(eCan), maxAnisotropy, 1, 1),
    };
  };

  const brick = makeFacade('brick', 3, 4);
  const concrete = makeFacade('concrete', 4, 5);
  const stucco = makeFacade('stucco', 3, 4);

  return {
    brickAlbedo: brick.albedo,
    brickBump: brick.bump,
    brickEmissive: brick.emissive,
    concreteAlbedo: concrete.albedo,
    concreteBump: concrete.bump,
    concreteEmissive: concrete.emissive,
    pastelAlbedo: stucco.albedo,
  };
}

/**
 * Realistic Organic Tree Bark Texture
 */
function createBarkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e3828';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 420; i++) {
    const x = Math.floor(hash2(i, 3.1) * size);
    const y = Math.floor(hash2(i, 8.7) * size);
    const h = 24 + Math.floor(hash2(i, 12.1) * 48);
    ctx.fillStyle = i % 3 === 0 ? '#362418' : i % 2 === 0 ? '#634834' : '#453022';
    ctx.fillRect(x, y, 3, h);
  }
  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, 2, 2);
}

/**
 * Cast-Iron Urban Manhole Cover Texture
 */
function createManholeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = '#333942';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1f242b';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#4c5460';
  ctx.lineWidth = 5;
  for (const r of [84, 54, 24]) {
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 26, 128 + Math.sin(a) * 26);
    ctx.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
    ctx.stroke();
  }
  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy);
}

/**
 * Soft Radial Warm Streetlamp Light Pool Texture (replaces hard circular discs!)
 */
function createLightPoolTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
  grad.addColorStop(0, 'rgba(255, 212, 138, 0.72)');
  grad.addColorStop(0.45, 'rgba(255, 184, 92, 0.28)');
  grad.addColorStop(0.8, 'rgba(255, 158, 66, 0.08)');
  grad.addColorStop(1, 'rgba(255, 158, 66, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crisp 256x256 Procedural Powerup Icon Badge Textures for Floating 3D World Sprites!
 * Makes every street powerup instantly recognizable from across the street with zero text.
 */
function createPowerupIconTextures(maxAnisotropy: number): Record<PowerupType, THREE.CanvasTexture> {
  const buildBadge = (
    bgHex: string,
    rimHex: string,
    drawSymbol: (ctx: CanvasRenderingContext2D) => void,
  ): THREE.CanvasTexture => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);

    // Outer glow halo
    const glow = ctx.createRadialGradient(128, 128, 84, 128, 128, 126);
    glow.addColorStop(0, rimHex);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    // Solid circular badge background
    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.arc(128, 128, 96, 0, Math.PI * 2);
    ctx.fill();

    // High-contrast outer & inner rims
    ctx.strokeStyle = rimHex;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(128, 128, 94, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 84, 0, Math.PI * 2);
    ctx.stroke();

    drawSymbol(ctx);

    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy);
  };

  // 1. SUPER MUSCLES — Bold Flexed Superhero Bicep
  const muscles = buildBadge('#2d1608', '#ff9e44', (ctx) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Power spark bursts
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(76, 62);
    ctx.lineTo(88, 82);
    ctx.moveTo(180, 62);
    ctx.lineTo(168, 82);
    ctx.moveTo(128, 46);
    ctx.lineTo(128, 70);
    ctx.stroke();

    // Flexed arm silhouette
    ctx.fillStyle = '#fb923c';
    ctx.strokeStyle = '#fff7ed';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(64, 174);
    ctx.bezierCurveTo(64, 132, 78, 98, 106, 92);
    ctx.bezierCurveTo(120, 90, 128, 102, 128, 118);
    ctx.bezierCurveTo(142, 96, 176, 94, 192, 118);
    ctx.bezierCurveTo(206, 140, 194, 182, 154, 188);
    ctx.lineTo(86, 188);
    ctx.quadraticCurveTo(64, 188, 64, 174);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Clenched fist
    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.arc(98, 96, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // 2. SUPER FLIGHT — Soaring Wings + Upward Jet Arrow
  const flight = buildBadge('#082624', '#4ee2c0', (ctx) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.fillStyle = '#5eead4';
    ctx.strokeStyle = '#f0fdfa';
    ctx.lineWidth = 8;

    // Left Wing
    ctx.beginPath();
    ctx.moveTo(118, 142);
    ctx.lineTo(52, 82);
    ctx.quadraticCurveTo(46, 108, 68, 124);
    ctx.lineTo(54, 140);
    ctx.quadraticCurveTo(68, 160, 102, 156);
    ctx.lineTo(116, 168);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right Wing
    ctx.beginPath();
    ctx.moveTo(138, 142);
    ctx.lineTo(204, 82);
    ctx.quadraticCurveTo(210, 108, 188, 124);
    ctx.lineTo(202, 140);
    ctx.quadraticCurveTo(188, 160, 154, 156);
    ctx.lineTo(140, 168);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Upward Rocket Arrow
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(128, 56);
    ctx.lineTo(154, 110);
    ctx.lineTo(138, 110);
    ctx.lineTo(138, 178);
    ctx.lineTo(118, 178);
    ctx.lineTo(118, 110);
    ctx.lineTo(102, 110);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // 3. PLASMA LIGHTSABER — Glowing Diagonal Energy Blade & Hilt
  const lightsaber = buildBadge('#071c33', '#38bdf8', (ctx) => {
    ctx.lineCap = 'round';
    // Outer glow
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.moveTo(104, 152);
    ctx.lineTo(192, 64);
    ctx.stroke();

    // Blade body
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(104, 152);
    ctx.lineTo(192, 64);
    ctx.stroke();

    // White-hot core
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(104, 152);
    ctx.lineTo(192, 64);
    ctx.stroke();

    // Hilt
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(64, 192);
    ctx.lineTo(102, 154);
    ctx.stroke();

    // Emitter guard
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(86, 138);
    ctx.lineTo(118, 170);
    ctx.stroke();
  });

  // 4. EYE LASERS — Hero Eyes Shooting Twin Red Heat-Vision Beams
  const eyelaser = buildBadge('#2d0915', '#ff4d6d', (ctx) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Mask silhouette
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(52, 102);
    ctx.quadraticCurveTo(84, 78, 114, 96);
    ctx.lineTo(142, 96);
    ctx.quadraticCurveTo(172, 78, 204, 102);
    ctx.lineTo(192, 136);
    ctx.quadraticCurveTo(164, 146, 142, 130);
    ctx.lineTo(114, 130);
    ctx.quadraticCurveTo(92, 146, 64, 136);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(90, 112, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(166, 112, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Twin laser beams
    ctx.strokeStyle = 'rgba(255, 77, 109, 0.72)';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(90, 114);
    ctx.lineTo(60, 202);
    ctx.moveTo(166, 114);
    ctx.lineTo(196, 202);
    ctx.stroke();

    ctx.strokeStyle = '#fff1f2';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(90, 114);
    ctx.lineTo(60, 202);
    ctx.moveTo(166, 114);
    ctx.lineTo(196, 202);
    ctx.stroke();
  });

  // 5. RARE ROBOT EXOSKELETON — Armored Gold & Cyan Mech Helmet + Cannons
  const exoskeleton = buildBadge('#261b05', '#ffc857', (ctx) => {
    ctx.lineJoin = 'round';
    // Shoulder cannons
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 7;
    ctx.fillRect(48, 116, 30, 64);
    ctx.strokeRect(48, 116, 30, 64);
    ctx.fillRect(178, 116, 30, 64);
    ctx.strokeRect(178, 116, 30, 64);

    // Armored Mech Helmet
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(86, 76);
    ctx.lineTo(106, 54);
    ctx.lineTo(150, 54);
    ctx.lineTo(170, 76);
    ctx.lineTo(170, 156);
    ctx.lineTo(148, 192);
    ctx.lineTo(108, 192);
    ctx.lineTo(86, 156);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Cyan Visor
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(94, 102);
    ctx.lineTo(162, 102);
    ctx.lineTo(154, 132);
    ctx.lineTo(102, 132);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Arc Reactor Chin Core
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(128, 164, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  return { muscles, flight, lightsaber, eyelaser, exoskeleton };
}

/**
 * Shaggy Plush Fur Textures for Huggy Wuggy & Kissy Missy + Boxy Boo Jack-in-the-Box Panel
 */
function createToyMonsterTextures(maxAnisotropy: number): {
  huggyFur: THREE.CanvasTexture;
  kissyFur: THREE.CanvasTexture;
  furBump: THREE.CanvasTexture;
  yellowMitten: THREE.CanvasTexture;
  boxyPanel: THREE.CanvasTexture;
} {
  const size = 256;

  const makeFur = (baseHex: string, midHex: string, hiHex: string, darkHex: string) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 3600; i++) {
      const x = (i * 73 + ((i * 19) % 37)) % size;
      const y = (i * 137 + ((i * 29) % 53)) % size;
      const len = 10 + (i % 12);
      const tilt = ((i % 7) - 3) * 1.1;
      ctx.strokeStyle = i % 5 === 0 ? hiHex : i % 3 === 0 ? darkHex : midHex;
      ctx.lineWidth = i % 4 === 0 ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + tilt, y + len);
      ctx.stroke();
    }
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, 2, 2);
  };

  const huggyFur = makeFur('#0f4a92', '#1961b5', '#3b8ce6', '#072854');
  const kissyFur = makeFur('#a95d8c', '#c774a6', '#e8a2cc', '#783b60');

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const bctx = bCan.getContext('2d')!;
  bctx.fillStyle = '#606060';
  bctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 3400; i++) {
    const x = (i * 73 + ((i * 19) % 37)) % size;
    const y = (i * 137 + ((i * 29) % 53)) % size;
    const v = 140 + (i % 100);
    bctx.strokeStyle = `rgb(${v},${v},${v})`;
    bctx.lineWidth = 1.4;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + ((i % 5) - 2), y + 11);
    bctx.stroke();
  }
  const furBump = configureDataTexture(new THREE.CanvasTexture(bCan), maxAnisotropy, 2, 2);

  // Stitched yellow mittens & feet
  const mCan = document.createElement('canvas');
  mCan.width = 256;
  mCan.height = 256;
  const mctx = mCan.getContext('2d')!;
  mctx.fillStyle = '#d9a406';
  mctx.fillRect(0, 0, 256, 256);
  mctx.strokeStyle = 'rgba(113, 63, 18, 0.55)';
  mctx.lineWidth = 3;
  mctx.setLineDash([7, 5]);
  for (const sx of [64, 128, 192]) {
    mctx.beginPath();
    mctx.moveTo(sx, 20);
    mctx.lineTo(sx, 236);
    mctx.stroke();
  }
  const yellowMitten = configureColorTexture(new THREE.CanvasTexture(mCan), maxAnisotropy);

  // Boxy Boo Jack-in-the-Box wooden painted panel with subtle wear
  const boxCan = document.createElement('canvas');
  boxCan.width = 256;
  boxCan.height = 256;
  const xctx = boxCan.getContext('2d')!;
  xctx.fillStyle = '#1e50b8';
  xctx.fillRect(0, 0, 256, 256);
  xctx.strokeStyle = '#eab308';
  xctx.lineWidth = 18;
  xctx.strokeRect(12, 12, 232, 232);
  xctx.fillStyle = '#eab308';
  xctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 70 : 32;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = 128 + Math.cos(a) * r;
    const py = 128 + Math.sin(a) * r;
    if (i === 0) xctx.moveTo(px, py);
    else xctx.lineTo(px, py);
  }
  xctx.closePath();
  xctx.fill();
  const boxyPanel = configureColorTexture(new THREE.CanvasTexture(boxCan), maxAnisotropy);

  return { huggyFur, kissyFur, furBump, yellowMitten, boxyPanel };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(6, 9, 16, 0.72)');
  grad.addColorStop(0.55, 'rgba(6, 9, 16, 0.34)');
  grad.addColorStop(1, 'rgba(6, 9, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createKidFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d9a785';
  ctx.fillRect(0, 0, size, size);

  const cheekL = ctx.createRadialGradient(168, 290, 8, 168, 290, 52);
  cheekL.addColorStop(0, 'rgba(215, 118, 108, 0.28)');
  cheekL.addColorStop(1, 'rgba(215, 118, 108, 0)');
  ctx.fillStyle = cheekL;
  ctx.fillRect(100, 220, 140, 140);

  const cheekR = ctx.createRadialGradient(344, 290, 8, 344, 290, 52);
  cheekR.addColorStop(0, 'rgba(215, 118, 108, 0.28)');
  cheekR.addColorStop(1, 'rgba(215, 118, 108, 0)');
  ctx.fillStyle = cheekR;
  ctx.fillRect(272, 220, 140, 140);

  ctx.strokeStyle = '#211713';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(148, 198);
  ctx.quadraticCurveTo(188, 184, 224, 197);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(288, 197);
  ctx.quadraticCurveTo(324, 184, 364, 198);
  ctx.stroke();

  const drawEye = (cx: number, cy: number) => {
    ctx.fillStyle = '#f8f2ed';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 29, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#261712';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, 24, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0c0706';
    ctx.beginPath();
    ctx.arc(cx, cy + 1, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 9, cy - 8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 8, cy + 7, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1b110d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 2, 35, 29, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  };

  drawEye(188, 244);
  drawEye(324, 244);

  ctx.fillStyle = 'rgba(165, 108, 78, 0.42)';
  ctx.beginPath();
  ctx.ellipse(256, 286, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#9e4347';
  ctx.beginPath();
  ctx.moveTo(208, 332);
  ctx.quadraticCurveTo(256, 372, 304, 332);
  ctx.quadraticCurveTo(256, 342, 208, 332);
  ctx.fill();

  ctx.fillStyle = '#fcf6f2';
  ctx.beginPath();
  ctx.moveTo(216, 334);
  ctx.quadraticCurveTo(256, 350, 296, 334);
  ctx.quadraticCurveTo(256, 340, 216, 334);
  ctx.fill();

  ctx.strokeStyle = '#85383c';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(206, 331);
  ctx.quadraticCurveTo(256, 374, 306, 331);
  ctx.stroke();

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

function createStreetSignTexture(
  label: string,
  sub: string,
  primary: string,
  bg: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = primary;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 108);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 52);

  ctx.fillStyle = primary;
  ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(sub, 128, 90);

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

function createChicaBibTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  const confetti = ['#ec4899', '#38bdf8', '#22c55e', '#f59e0b', '#a855f7'];
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = confetti[i % confetti.length];
    const cx = ((i * 59 + 19) % (w - 20)) + 10;
    const cy = ((i * 83 + 17) % (h - 20)) + 10;
    if (cy > 72 && cy < 185 && cx > 34 && cx < 222) continue;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx + 6, cy + 5);
    ctx.lineTo(cx - 5, cy + 4);
    ctx.closePath();
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 42px "Outfit", sans-serif';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#6b21a8';
  ctx.fillStyle = '#facc15';
  ctx.strokeText("LET'S", 128, 104);
  ctx.fillText("LET'S", 128, 104);
  ctx.strokeText('EAT!!!', 128, 156);
  ctx.fillText('EAT!!!', 128, 156);

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

export function createProceduralTextureSet(maxAnisotropy: number): ProceduralTextureSet {
  const asphalt = createRealisticAsphaltSet(maxAnisotropy);
  const sidewalk = createRealisticSidewalkSet(maxAnisotropy);
  const crosswalkRoadAlbedo = createRealisticRoadTexture(maxAnisotropy);
  const bldgs = createRealisticBuildingTextures(maxAnisotropy);
  const barkAlbedo = createBarkTexture(maxAnisotropy);
  const manholeAlbedo = createManholeTexture(maxAnisotropy);
  const lightPoolTexture = createLightPoolTexture();
  const powerupIcons = createPowerupIconTextures(maxAnisotropy);
  const toys = createToyMonsterTextures(maxAnisotropy);
  const chicaBibTexture = createChicaBibTexture(maxAnisotropy);
  const contactShadow = createContactShadowTexture();
  const kidFaceTexture = createKidFaceTexture(maxAnisotropy);

  const signTextures = [
    createStreetSignTexture('PLAYTIME TOYS', 'TOY BLOCK', '#ec4899', '#1c1226', maxAnisotropy),
    createStreetSignTexture("FREDDY'S PIZZA", 'MAIN AVENUE', '#facc15', '#171d2e', maxAnisotropy),
    createStreetSignTexture('CITYBLOX PARK', 'EAST PLAZA', '#4ee2c0', '#0e2226', maxAnisotropy),
    createStreetSignTexture('ARCADE ALLEY', 'SOUTH BLOCK', '#a78bfa', '#19142e', maxAnisotropy),
  ];

  return {
    asphaltAlbedo: asphalt.albedo,
    asphaltBump: asphalt.bump,
    asphaltRoughness: asphalt.roughness,
    sidewalkAlbedo: sidewalk.albedo,
    sidewalkBump: sidewalk.bump,
    sidewalkRoughness: sidewalk.roughness,
    crosswalkRoadAlbedo,
    brickFacadeAlbedo: bldgs.brickAlbedo,
    brickBump: bldgs.brickBump,
    brickWindowEmissive: bldgs.brickEmissive,
    concreteFacadeAlbedo: bldgs.concreteAlbedo,
    concreteBump: bldgs.concreteBump,
    concreteWindowEmissive: bldgs.concreteEmissive,
    pastelFacadeAlbedo: bldgs.pastelAlbedo,
    barkAlbedo,
    manholeAlbedo,
    lightPoolTexture,
    powerupIcons,
    huggyFurAlbedo: toys.huggyFur,
    kissyFurAlbedo: toys.kissyFur,
    furBump: toys.furBump,
    yellowMittenAlbedo: toys.yellowMitten,
    chicaBibTexture,
    boxyPanelTexture: toys.boxyPanel,
    contactShadow,
    kidFaceTexture,
    signTextures,
    dispose: () => {
      asphalt.albedo.dispose();
      asphalt.bump.dispose();
      asphalt.roughness.dispose();
      sidewalk.albedo.dispose();
      sidewalk.bump.dispose();
      sidewalk.roughness.dispose();
      crosswalkRoadAlbedo.dispose();
      bldgs.brickAlbedo.dispose();
      bldgs.brickBump.dispose();
      bldgs.brickEmissive.dispose();
      bldgs.concreteAlbedo.dispose();
      bldgs.concreteBump.dispose();
      bldgs.concreteEmissive.dispose();
      bldgs.pastelAlbedo.dispose();
      barkAlbedo.dispose();
      manholeAlbedo.dispose();
      lightPoolTexture.dispose();
      Object.values(powerupIcons).forEach((t) => t.dispose());
      toys.huggyFur.dispose();
      toys.kissyFur.dispose();
      toys.furBump.dispose();
      toys.yellowMitten.dispose();
      toys.boxyPanel.dispose();
      chicaBibTexture.dispose();
      contactShadow.dispose();
      kidFaceTexture.dispose();
      signTextures.forEach((t) => t.dispose());
    },
  };
}

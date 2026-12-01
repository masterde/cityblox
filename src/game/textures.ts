import * as THREE from 'three';
import { PowerupType } from './types';

export interface ProceduralTextureSet {
  // Playtime Co. Toy Factory PBR Textures
  factoryConcreteAlbedo: THREE.CanvasTexture;
  factoryConcreteBump: THREE.CanvasTexture;
  factoryConcreteRoughness: THREE.CanvasTexture;
  factoryLobbyTileAlbedo: THREE.CanvasTexture;
  factoryWallAlbedo: THREE.CanvasTexture;
  factoryWallBump: THREE.CanvasTexture;
  conveyorBeltAlbedo: THREE.CanvasTexture;
  toyCrateAlbedo: THREE.CanvasTexture;

  // Freddy Fazbear's Family Diner PBR Textures
  dinerCheckeredAlbedo: THREE.CanvasTexture;
  dinerCheckeredBump: THREE.CanvasTexture;
  dinerCheckeredRoughness: THREE.CanvasTexture;
  dinerWallAlbedo: THREE.CanvasTexture;
  dinerWallBump: THREE.CanvasTexture;
  dinerCurtainAlbedo: THREE.CanvasTexture;
  pirateCurtainAlbedo: THREE.CanvasTexture;
  stageWoodAlbedo: THREE.CanvasTexture;
  arcadeScreenAlbedo: THREE.CanvasTexture;
  securityMonitorAlbedo: THREE.CanvasTexture;

  // Shared Lighting, Signage & Character Textures
  lightPoolTexture: THREE.CanvasTexture;
  powerupIcons: Record<PowerupType, THREE.CanvasTexture>;
  huggyFurAlbedo: THREE.CanvasTexture;
  kissyFurAlbedo: THREE.CanvasTexture;
  springtrapFurAlbedo: THREE.CanvasTexture;
  furBump: THREE.CanvasTexture;
  yellowMittenAlbedo: THREE.CanvasTexture;
  chicaBibTexture: THREE.CanvasTexture;
  boxyPanelTexture: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  kidFaceTexture: THREE.CanvasTexture;
  factorySigns: Record<'playtime' | 'gamestation' | 'makeafriend' | 'lab1006', THREE.CanvasTexture>;
  dinerSigns: Record<'freddys' | 'piratecove' | 'arcade' | 'saferoom', THREE.CanvasTexture>;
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

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * 1. PLAYTIME CO. TOY FACTORY — Weathered Industrial Concrete Floor (512px PBR Albedo + Bump + Roughness)
 */
function createFactoryConcreteSet(maxAnisotropy: number) {
  const size = 512;
  const aCan = document.createElement('canvas');
  const bCan = document.createElement('canvas');
  const rCan = document.createElement('canvas');
  aCan.width = bCan.width = rCan.width = size;
  aCan.height = bCan.height = rCan.height = size;
  const actx = aCan.getContext('2d')!;
  const bctx = bCan.getContext('2d')!;
  const rctx = rCan.getContext('2d')!;

  actx.fillStyle = '#4c5460';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#b8b8b8';
  rctx.fillRect(0, 0, size, size);

  // Subtle concrete slab tonal variation & industrial oil/scuff patches
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const shade = Math.floor(72 + hash2(tx * 7, ty * 13) * 14);
      actx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
      actx.fillRect(tx * 256 + 3, ty * 256 + 3, 250, 250);
    }
  }
  for (let i = 0; i < 42; i++) {
    const px = hash2(i, 2.3) * size;
    const py = hash2(i, 9.7) * size;
    const rad = 24 + hash2(i, 4.1) * 58;
    const g = actx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(30,35,44,0.28)' : 'rgba(110,118,130,0.2)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    actx.fillStyle = g;
    actx.fillRect(px - rad, py - rad, rad * 2, rad * 2);

    const rg = rctx.createRadialGradient(px, py, 4, px, py, rad);
    rg.addColorStop(0, i % 3 === 0 ? 'rgba(105,105,105,0.5)' : 'rgba(220,220,220,0.35)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    rctx.fillStyle = rg;
    rctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }

  for (let i = 0; i < 7500; i++) {
    const x = Math.floor(hash2(i, 19.3) * size);
    const y = Math.floor(hash2(i, 29.1) * size);
    const v = Math.floor(54 + hash2(i, 5.1) * 44);
    actx.fillStyle = `rgba(${v},${v + 3},${v + 7},0.45)`;
    actx.fillRect(x, y, 2, 2);
    const bv = Math.floor(96 + hash2(i, 8.3) * 110);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2, 2);
  }

  // Deep concrete slab seams
  actx.strokeStyle = '#252a33';
  actx.lineWidth = 4;
  bctx.strokeStyle = '#222222';
  bctx.lineWidth = 5;
  for (const p of [0, 256, 512]) {
    actx.beginPath();
    actx.moveTo(p, 0);
    actx.lineTo(p, size);
    actx.moveTo(0, p);
    actx.lineTo(size, p);
    actx.stroke();
    bctx.beginPath();
    bctx.moveTo(p, 0);
    bctx.lineTo(p, size);
    bctx.moveTo(0, p);
    bctx.lineTo(size, p);
    bctx.stroke();
  }

  return {
    albedo: configureColorTexture(new THREE.CanvasTexture(aCan), maxAnisotropy, 10, 10),
    bump: configureDataTexture(new THREE.CanvasTexture(bCan), maxAnisotropy, 10, 10),
    roughness: configureDataTexture(new THREE.CanvasTexture(rCan), maxAnisotropy, 10, 10),
  };
}

/**
 * 2. PLAYTIME CO. — Colorful Lobby Tiles (Iconic Playtime Co. Primary-Color Checkered Vinyl)
 */
function createFactoryLobbyTile(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const step = 64;
  const colors = ['#d6dde6', '#2563eb', '#e11d48', '#eab308', '#16a34a'];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const isAccent = (x + y) % 4 === 0;
      ctx.fillStyle = isAccent ? colors[1 + ((x * 3 + y) % 4)] : (x + y) % 2 === 0 ? '#cdd5df' : '#aeb8c6';
      ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
      ctx.strokeStyle = 'rgba(20,28,40,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * step, y * step, step, step);
    }
  }
  // Subtle worn scuffing so it feels realistic and lived-in
  for (let i = 0; i < 2400; i++) {
    const x = Math.floor(hash2(i, 3.1) * size);
    const y = Math.floor(hash2(i, 7.9) * size);
    ctx.fillStyle = 'rgba(20,24,32,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }
  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, 3, 3);
}

/**
 * 3. PLAYTIME CO. — Industrial Factory Wall Panels + Hazard Stripe Baseboard
 */
function createFactoryWallSet(maxAnisotropy: number) {
  const size = 512;
  const aCan = document.createElement('canvas');
  const bCan = document.createElement('canvas');
  aCan.width = bCan.width = size;
  aCan.height = bCan.height = size;
  const actx = aCan.getContext('2d')!;
  const bctx = bCan.getContext('2d')!;

  actx.fillStyle = '#3c495c';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, size, size);

  // Corrugated steel wall ribs
  for (let x = 0; x < size; x += 32) {
    actx.fillStyle = 'rgba(255,255,255,0.06)';
    actx.fillRect(x, 0, 12, size - 96);
    actx.fillStyle = 'rgba(10,14,22,0.22)';
    actx.fillRect(x + 12, 0, 6, size - 96);

    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(x, 0, 12, size - 96);
    bctx.fillStyle = '#404040';
    bctx.fillRect(x + 12, 0, 6, size - 96);
  }

  // Painted Playtime Co. teal & yellow wall stripes
  actx.fillStyle = '#0ea5e9';
  actx.fillRect(0, 175, size, 26);
  actx.fillStyle = '#ec4899';
  actx.fillRect(0, 206, size, 16);

  // Concrete dado base + yellow/black industrial hazard stripe along floor edge
  actx.fillStyle = '#2d3440';
  actx.fillRect(0, size - 96, size, 96);
  actx.fillStyle = '#eab308';
  actx.fillRect(0, size - 96, size, 28);
  actx.fillStyle = '#14171f';
  for (let sx = -64; sx < size + 64; sx += 44) {
    actx.beginPath();
    actx.moveTo(sx, size - 96);
    actx.lineTo(sx + 22, size - 96);
    actx.lineTo(sx + 6, size - 68);
    actx.lineTo(sx - 16, size - 68);
    actx.closePath();
    actx.fill();
  }

  return {
    albedo: configureColorTexture(new THREE.CanvasTexture(aCan), maxAnisotropy, 6, 1),
    bump: configureDataTexture(new THREE.CanvasTexture(bCan), maxAnisotropy, 6, 1),
  };
}

/**
 * 4. PLAYTIME CO. — Conveyor Belt & Wooden Toy Shipping Crate Textures
 */
function createConveyorAndCrateTextures(maxAnisotropy: number) {
  const c1 = document.createElement('canvas');
  c1.width = 256;
  c1.height = 256;
  const ctx1 = c1.getContext('2d')!;
  ctx1.fillStyle = '#1e222b';
  ctx1.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx1.fillStyle = '#333b49';
    ctx1.fillRect(10, y + 6, 236, 12);
    ctx1.fillStyle = '#eab308';
    ctx1.fillRect(4, y, 8, 28);
    ctx1.fillRect(244, y, 8, 28);
  }

  const c2 = document.createElement('canvas');
  c2.width = 256;
  c2.height = 256;
  const ctx2 = c2.getContext('2d')!;
  ctx2.fillStyle = '#9a6b3d';
  ctx2.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 42) {
    ctx2.strokeStyle = '#5c3b1e';
    ctx2.lineWidth = 4;
    ctx2.beginPath();
    ctx2.moveTo(0, y);
    ctx2.lineTo(256, y);
    ctx2.stroke();
  }
  ctx2.strokeStyle = '#6f4824';
  ctx2.lineWidth = 22;
  ctx2.strokeRect(11, 11, 234, 234);
  ctx2.fillStyle = '#1e3a8a';
  ctx2.fillRect(48, 92, 160, 72);
  ctx2.fillStyle = '#facc15';
  ctx2.font = '800 22px "Outfit", sans-serif';
  ctx2.textAlign = 'center';
  ctx2.textBaseline = 'middle';
  ctx2.fillText('PLAYTIME CO.', 128, 128);

  return {
    conveyor: configureColorTexture(new THREE.CanvasTexture(c1), maxAnisotropy, 1, 5),
    crate: configureColorTexture(new THREE.CanvasTexture(c2), maxAnisotropy),
  };
}

/**
 * 5. FREDDY FAZBEAR'S FAMILY DINER — Iconic Black & White Checkered Pizzeria Floor (512px PBR!)
 */
function createDinerCheckeredSet(maxAnisotropy: number) {
  const size = 512;
  const aCan = document.createElement('canvas');
  const bCan = document.createElement('canvas');
  const rCan = document.createElement('canvas');
  aCan.width = bCan.width = rCan.width = size;
  aCan.height = bCan.height = rCan.height = size;
  const actx = aCan.getContext('2d')!;
  const bctx = bCan.getContext('2d')!;
  const rctx = rCan.getContext('2d')!;

  const tiles = 8;
  const step = size / tiles;
  actx.fillStyle = '#1b1d24';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#282828';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#909090';
  rctx.fillRect(0, 0, size, size);

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const isWhite = (tx + ty) % 2 === 0;
      const jitter = (hash2(tx * 5, ty * 11) - 0.5) * 14;
      if (isWhite) {
        const v = Math.floor(214 + jitter);
        actx.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
      } else {
        const v = Math.floor(28 + jitter * 0.5);
        actx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      }
      actx.fillRect(tx * step + 2, ty * step + 2, step - 4, step - 4);

      bctx.fillStyle = '#d4d4d4';
      bctx.fillRect(tx * step + 2, ty * step + 2, step - 4, step - 4);

      // Glossy linoleum tile reflections with slightly worn matte scuffs
      const rv = Math.floor((isWhite ? 92 : 76) + hash2(tx * 3, ty * 7) * 38);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(tx * step + 2, ty * step + 2, step - 4, step - 4);
    }
  }

  // Realistic diner floor scuffing & subtle grime
  for (let i = 0; i < 3600; i++) {
    const x = Math.floor(hash2(i, 13.7) * size);
    const y = Math.floor(hash2(i, 41.3) * size);
    actx.fillStyle = i % 2 === 0 ? 'rgba(18,16,22,0.12)' : 'rgba(255,244,220,0.06)';
    actx.fillRect(x, y, 2, 2);
  }

  return {
    albedo: configureColorTexture(new THREE.CanvasTexture(aCan), maxAnisotropy, 11, 11),
    bump: configureDataTexture(new THREE.CanvasTexture(bCan), maxAnisotropy, 11, 11),
    roughness: configureDataTexture(new THREE.CanvasTexture(rCan), maxAnisotropy, 11, 11),
  };
}

/**
 * 6. FREDDY FAZBEAR'S FAMILY DINER — Iconic Pizzeria Wallpaper (Red/White/Black Checkered Mid-Stripe + Dark Wainscoting)
 */
function createDinerWallSet(maxAnisotropy: number) {
  const size = 512;
  const aCan = document.createElement('canvas');
  const bCan = document.createElement('canvas');
  aCan.width = bCan.width = size;
  aCan.height = bCan.height = size;
  const actx = aCan.getContext('2d')!;
  const bctx = bCan.getContext('2d')!;

  // Upper dim charcoal-grey pizzeria plaster wall
  actx.fillStyle = '#383846';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, size, size);

  // Subtle vertical painted stripes above trim
  for (let x = 0; x < size; x += 32) {
    actx.fillStyle = 'rgba(255,255,255,0.03)';
    actx.fillRect(x, 0, 16, 260);
  }

  // Iconic Freddy's Red + Black/White Checkered Wall Trim Band!
  actx.fillStyle = '#991b1b';
  actx.fillRect(0, 256, size, 16);
  const sq = 24;
  for (let row = 0; row < 2; row++) {
    for (let x = 0; x < size; x += sq) {
      actx.fillStyle = ((x / sq + row) % 2 === 0) ? '#e5e7eb' : '#111318';
      actx.fillRect(x, 272 + row * sq, sq, sq);
    }
  }
  actx.fillStyle = '#991b1b';
  actx.fillRect(0, 320, size, 16);

  // Lower dark wood wainscoting panels
  actx.fillStyle = '#2a1d17';
  actx.fillRect(0, 336, size, 176);
  bctx.fillStyle = '#606060';
  bctx.fillRect(0, 336, size, 176);
  for (let x = 16; x < size; x += 128) {
    actx.strokeStyle = '#473024';
    actx.lineWidth = 6;
    actx.strokeRect(x, 356, 96, 132);
    bctx.strokeStyle = '#c8c8c8';
    bctx.lineWidth = 6;
    bctx.strokeRect(x, 356, 96, 132);
  }

  return {
    albedo: configureColorTexture(new THREE.CanvasTexture(aCan), maxAnisotropy, 6, 1),
    bump: configureDataTexture(new THREE.CanvasTexture(bCan), maxAnisotropy, 6, 1),
  };
}

/**
 * 7. FREDDY'S — Velvet Stage Curtain, Pirate Cove Starry Curtain, Stage Wood, Arcade & CCTV Monitors
 */
function createDinerPropsTextures(maxAnisotropy: number) {
  // Deep crimson pleated velvet stage curtain
  const c1 = document.createElement('canvas');
  c1.width = 256;
  c1.height = 256;
  const ctx1 = c1.getContext('2d')!;
  for (let x = 0; x < 256; x += 32) {
    const g = ctx1.createLinearGradient(x, 0, x + 32, 0);
    g.addColorStop(0, '#4c0913');
    g.addColorStop(0.45, '#9f1239');
    g.addColorStop(1, '#3b0710');
    ctx1.fillStyle = g;
    ctx1.fillRect(x, 0, 32, 256);
  }

  // Purple starry Pirate Cove curtain
  const c2 = document.createElement('canvas');
  c2.width = 256;
  c2.height = 256;
  const ctx2 = c2.getContext('2d')!;
  for (let x = 0; x < 256; x += 32) {
    const g = ctx2.createLinearGradient(x, 0, x + 32, 0);
    g.addColorStop(0, '#241046');
    g.addColorStop(0.5, '#581c87');
    g.addColorStop(1, '#1d0b38');
    ctx2.fillStyle = g;
    ctx2.fillRect(x, 0, 32, 256);
  }
  ctx2.fillStyle = '#fde047';
  for (let i = 0; i < 28; i++) {
    const sx = (i * 47 + 19) % 240 + 8;
    const sy = (i * 73 + 23) % 240 + 8;
    ctx2.beginPath();
    ctx2.arc(sx, sy, i % 3 === 0 ? 4.5 : 2.5, 0, Math.PI * 2);
    ctx2.fill();
  }

  // Polished warm Show Stage hardwood planks
  const c3 = document.createElement('canvas');
  c3.width = 256;
  c3.height = 256;
  const ctx3 = c3.getContext('2d')!;
  ctx3.fillStyle = '#5c3820';
  ctx3.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx3.fillStyle = y % 64 === 0 ? '#6b4226' : '#54321c';
    ctx3.fillRect(0, y + 2, 256, 28);
  }

  // Retro glowing Arcade cabinet screen
  const c4 = document.createElement('canvas');
  c4.width = 128;
  c4.height = 128;
  const ctx4 = c4.getContext('2d')!;
  ctx4.fillStyle = '#070b1a';
  ctx4.fillRect(0, 0, 128, 128);
  ctx4.strokeStyle = '#38bdf8';
  ctx4.lineWidth = 4;
  ctx4.strokeRect(8, 8, 112, 112);
  ctx4.fillStyle = '#facc15';
  ctx4.fillRect(24, 30, 18, 18);
  ctx4.fillStyle = '#ec4899';
  ctx4.fillRect(82, 42, 18, 18);
  ctx4.fillStyle = '#4ee2c0';
  ctx4.fillRect(46, 86, 36, 10);

  // Security Office glowing green CCTV monitor screen
  const c5 = document.createElement('canvas');
  c5.width = 128;
  c5.height = 128;
  const ctx5 = c5.getContext('2d')!;
  ctx5.fillStyle = '#091a12';
  ctx5.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 6) {
    ctx5.fillStyle = 'rgba(74, 222, 128, 0.16)';
    ctx5.fillRect(0, y, 128, 2);
  }
  ctx5.fillStyle = '#4ade80';
  ctx5.font = '700 18px monospace';
  ctx5.fillText('CAM 01', 20, 34);
  ctx5.fillStyle = '#ef4444';
  ctx5.beginPath();
  ctx5.arc(102, 28, 6, 0, Math.PI * 2);
  ctx5.fill();

  return {
    curtain: configureColorTexture(new THREE.CanvasTexture(c1), maxAnisotropy, 2, 1),
    pirateCurtain: configureColorTexture(new THREE.CanvasTexture(c2), maxAnisotropy, 2, 1),
    stageWood: configureColorTexture(new THREE.CanvasTexture(c3), maxAnisotropy, 3, 2),
    arcadeScreen: configureColorTexture(new THREE.CanvasTexture(c4), maxAnisotropy),
    securityMonitor: configureColorTexture(new THREE.CanvasTexture(c5), maxAnisotropy),
  };
}

function createLightPoolTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
  grad.addColorStop(0, 'rgba(255, 224, 166, 0.72)');
  grad.addColorStop(0.48, 'rgba(255, 196, 120, 0.28)');
  grad.addColorStop(0.82, 'rgba(255, 168, 86, 0.08)');
  grad.addColorStop(1, 'rgba(255, 168, 86, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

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

    const glow = ctx.createRadialGradient(128, 128, 84, 128, 128, 126);
    glow.addColorStop(0, rimHex);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.arc(128, 128, 96, 0, Math.PI * 2);
    ctx.fill();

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

  const muscles = buildBadge('#2d1608', '#ff9e44', (ctx) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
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

    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.arc(98, 96, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  const flight = buildBadge('#082624', '#4ee2c0', (ctx) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.fillStyle = '#5eead4';
    ctx.strokeStyle = '#f0fdfa';
    ctx.lineWidth = 8;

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

  const lightsaber = buildBadge('#071c33', '#38bdf8', (ctx) => {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.moveTo(104, 152);
    ctx.lineTo(192, 64);
    ctx.stroke();

    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(104, 152);
    ctx.lineTo(192, 64);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(104, 152);
    ctx.lineTo(192, 64);
    ctx.stroke();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(64, 192);
    ctx.lineTo(102, 154);
    ctx.stroke();

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(86, 138);
    ctx.lineTo(118, 170);
    ctx.stroke();
  });

  const eyelaser = buildBadge('#2d0915', '#ff4d6d', (ctx) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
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

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(90, 112, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(166, 112, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();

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

  const exoskeleton = buildBadge('#261b05', '#ffc857', (ctx) => {
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 7;
    ctx.fillRect(48, 116, 30, 64);
    ctx.strokeRect(48, 116, 30, 64);
    ctx.fillRect(178, 116, 30, 64);
    ctx.strokeRect(178, 116, 30, 64);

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

    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(128, 164, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  return { muscles, flight, lightsaber, eyelaser, exoskeleton };
}

function createToyMonsterTextures(maxAnisotropy: number) {
  const size = 256;
  const makeFur = (baseHex: string, midHex: string, hiHex: string, darkHex: string, patches = false) => {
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

    // Weathered decayed patches for Springtrap's aged springlock suit
    if (patches) {
      for (let i = 0; i < 18; i++) {
        const px = hash2(i, 7.1) * size;
        const py = hash2(i, 19.3) * size;
        const rad = 12 + hash2(i, 4.9) * 24;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(26, 28, 16, 0.55)' : 'rgba(60, 44, 24, 0.36)';
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, 2, 2);
  };

  const huggyFur = makeFur('#0f4a92', '#1961b5', '#3b8ce6', '#072854');
  const kissyFur = makeFur('#a95d8c', '#c774a6', '#e8a2cc', '#783b60');
  const springtrapFur = makeFur('#606834', '#727a3d', '#8c9452', '#3a401d', true);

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

  return { huggyFur, kissyFur, springtrapFur, furBump, yellowMitten, boxyPanel };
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

function createWallSignTexture(
  label: string,
  sub: string,
  primary: string,
  bg: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = primary;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 168);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 42px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 78);

  ctx.fillStyle = primary;
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(sub, 256, 136);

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
  const fConc = createFactoryConcreteSet(maxAnisotropy);
  const factoryLobbyTileAlbedo = createFactoryLobbyTile(maxAnisotropy);
  const fWall = createFactoryWallSet(maxAnisotropy);
  const fProps = createConveyorAndCrateTextures(maxAnisotropy);

  const dFloor = createDinerCheckeredSet(maxAnisotropy);
  const dWall = createDinerWallSet(maxAnisotropy);
  const dProps = createDinerPropsTextures(maxAnisotropy);

  const lightPoolTexture = createLightPoolTexture();
  const powerupIcons = createPowerupIconTextures(maxAnisotropy);
  const toys = createToyMonsterTextures(maxAnisotropy);
  const chicaBibTexture = createChicaBibTexture(maxAnisotropy);
  const contactShadow = createContactShadowTexture();
  const kidFaceTexture = createKidFaceTexture(maxAnisotropy);

  const factorySigns = {
    playtime: createWallSignTexture('PLAYTIME CO.', 'TOY FACTORY · RECEPTION', '#ec4899', '#14172b', maxAnisotropy),
    gamestation: createWallSignTexture('GAME STATION', 'PLAYCARE SECTOR', '#38bdf8', '#111c30', maxAnisotropy),
    makeafriend: createWallSignTexture('MAKE-A-FRIEND', 'ASSEMBLY CONVEYOR', '#facc15', '#21190c', maxAnisotropy),
    lab1006: createWallSignTexture('LAB 1006', 'RESTRICTED · THE PROTOTYPE', '#ef4444', '#240b0e', maxAnisotropy),
  };

  const dinerSigns = {
    freddys: createWallSignTexture("FREDDY FAZBEAR'S", 'FAMILY DINER · SHOW STAGE', '#facc15', '#261116', maxAnisotropy),
    piratecove: createWallSignTexture('PIRATE COVE', 'SORRY! OUT OF ORDER', '#a855f7', '#1a0e2e', maxAnisotropy),
    arcade: createWallSignTexture('FAZBEAR ARCADE', 'PRIZE CORNER & GAMES', '#38bdf8', '#0d192b', maxAnisotropy),
    saferoom: createWallSignTexture('SAFE ROOM', 'EMPLOYEES ONLY · SPRINGLOCK', '#84cc16', '#171c0c', maxAnisotropy),
  };

  return {
    factoryConcreteAlbedo: fConc.albedo,
    factoryConcreteBump: fConc.bump,
    factoryConcreteRoughness: fConc.roughness,
    factoryLobbyTileAlbedo,
    factoryWallAlbedo: fWall.albedo,
    factoryWallBump: fWall.bump,
    conveyorBeltAlbedo: fProps.conveyor,
    toyCrateAlbedo: fProps.crate,
    dinerCheckeredAlbedo: dFloor.albedo,
    dinerCheckeredBump: dFloor.bump,
    dinerCheckeredRoughness: dFloor.roughness,
    dinerWallAlbedo: dWall.albedo,
    dinerWallBump: dWall.bump,
    dinerCurtainAlbedo: dProps.curtain,
    pirateCurtainAlbedo: dProps.pirateCurtain,
    stageWoodAlbedo: dProps.stageWood,
    arcadeScreenAlbedo: dProps.arcadeScreen,
    securityMonitorAlbedo: dProps.securityMonitor,
    lightPoolTexture,
    powerupIcons,
    huggyFurAlbedo: toys.huggyFur,
    kissyFurAlbedo: toys.kissyFur,
    springtrapFurAlbedo: toys.springtrapFur,
    furBump: toys.furBump,
    yellowMittenAlbedo: toys.yellowMitten,
    chicaBibTexture,
    boxyPanelTexture: toys.boxyPanel,
    contactShadow,
    kidFaceTexture,
    factorySigns,
    dinerSigns,
    dispose: () => {
      fConc.albedo.dispose();
      fConc.bump.dispose();
      fConc.roughness.dispose();
      factoryLobbyTileAlbedo.dispose();
      fWall.albedo.dispose();
      fWall.bump.dispose();
      fProps.conveyor.dispose();
      fProps.crate.dispose();
      dFloor.albedo.dispose();
      dFloor.bump.dispose();
      dFloor.roughness.dispose();
      dWall.albedo.dispose();
      dWall.bump.dispose();
      dProps.curtain.dispose();
      dProps.pirateCurtain.dispose();
      dProps.stageWood.dispose();
      dProps.arcadeScreen.dispose();
      dProps.securityMonitor.dispose();
      lightPoolTexture.dispose();
      Object.values(powerupIcons).forEach((t) => t.dispose());
      toys.huggyFur.dispose();
      toys.kissyFur.dispose();
      toys.springtrapFur.dispose();
      toys.furBump.dispose();
      toys.yellowMitten.dispose();
      toys.boxyPanel.dispose();
      chicaBibTexture.dispose();
      contactShadow.dispose();
      kidFaceTexture.dispose();
      Object.values(factorySigns).forEach((t) => t.dispose());
      Object.values(dinerSigns).forEach((t) => t.dispose());
    },
  };
}

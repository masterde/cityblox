/** Acts 4 and 5: the Midnight Carnival and Cityblox Downtown. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { AgedKit } from './agedKit';

type Obstacle = { x: number; z: number; r: number };

export interface LevelSet {
  group: THREE.Group;
  /** Wet ground; the realistic look turns it into a mirror. */
  floor: THREE.Mesh;
  obstacles: Obstacle[];
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

const GROUND = 80;

function pointLight(parent: THREE.Object3D, color: number, power: number, reach: number, x: number, y: number, z: number): void {
  const light = new THREE.PointLight(color, power, reach, 2);
  light.position.set(x, y, z);
  parent.add(light);
}

/** Puddles are smooth, dry patches are rough. */
function wetGround(kit: AgedKit, draw: (c: CanvasRenderingContext2D, s: number) => void): THREE.MeshPhysicalMaterial {
  const S = 2048;
  const puddles = Array.from({ length: 80 }, () => [kit.rand(0, S), kit.rand(0, S), kit.rand(30, 170), kit.rand(20, 90), kit.rand(0, 3)]);
  const map = kit.canvas(S, S, (c) => {
    draw(c, S);
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = kit.rand() > 0.5 ? 'rgba(190,190,200,0.10)' : 'rgba(0,0,0,0.22)';
      c.fillRect(kit.rand(0, S), kit.rand(0, S), kit.rand(1, 3), kit.rand(1, 3));
    }
    c.filter = 'blur(14px)';
    c.fillStyle = 'rgba(4,6,12,0.32)';
    for (const [x, y, rx, ry, a] of puddles) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, a, 0, 7);
      c.fill();
    }
  });
  const roughnessMap = kit.canvas(1024, 1024, (c) => {
    c.scale(0.5, 0.5);
    c.fillStyle = 'rgb(0,150,0)';
    c.fillRect(0, 0, S, S);
    c.filter = 'blur(10px)';
    c.fillStyle = 'rgb(0,38,0)';
    for (const [x, y, rx, ry, a] of puddles) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, a, 0, 7);
      c.fill();
    }
  }, false);
  return kit.material({ map, roughnessMap, metalness: 0.05 }, 'clean');
}

function addGround(kit: AgedKit, group: THREE.Group, material: THREE.Material): THREE.Mesh {
  const floor = kit.add(group, new THREE.PlaneGeometry(GROUND, GROUND), material, 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  return floor;
}

function neonSign(kit: AgedKit, parent: THREE.Object3D, text: string, color: string, w: number, h: number, x: number, y: number, z: number, turn = 0): void {
  const map = kit.canvas(1024, Math.round((1024 * h) / w), (c) => {
    const { height } = c.canvas;
    c.fillStyle = '#000';
    c.fillRect(0, 0, 1024, height);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.font = `900 ${height * 0.62}px "Arial Rounded MT Bold", Arial, sans-serif`;
    for (const [line, style] of [[16, `${color}44`], [9, color], [3, '#fff4e0']] as const) {
      c.lineWidth = line;
      c.strokeStyle = style;
      c.strokeText(text, 512, height / 2, 960);
    }
  });
  const sign = new THREE.Group();
  sign.position.set(x, y, z);
  sign.rotation.y = turn;
  kit.add(sign, new RoundedBoxGeometry(w + 0.4, h + 0.3, 0.25, 2, 0.05), kit.material({ color: 0x14121a, roughness: 0.5, metalness: 0.6 }));
  const glow = kit.own(new THREE.MeshBasicMaterial({ map, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  glow.color.setScalar(2.4);
  kit.add(sign, new THREE.PlaneGeometry(w, h), glow, 0, 0, 0.15).castShadow = false;
  parent.add(sign);
}

function stripes(kit: AgedKit, a: string, b: string, count: number): THREE.CanvasTexture {
  return kit.canvas(512, 256, (c) => {
    for (let i = 0; i < count * 2; i++) {
      c.fillStyle = i % 2 ? a : b;
      c.fillRect((i * 256) / count, 0, 256 / count + 1, 256);
    }
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, 'rgba(20,10,4,0)');
    g.addColorStop(1, 'rgba(20,10,4,0.55)');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
  });
}

export function createCarnival(): LevelSet {
  const kit = new AgedKit(1313);
  const group = new THREE.Group();
  const obstacles: Obstacle[] = [];

  const floor = addGround(kit, group, wetGround(kit, (c, s) => {
    c.fillStyle = '#2b2a2e';
    c.fillRect(0, 0, s, s);
    // A boardwalk crosses the grounds both ways
    const plank = (x: number, y: number, w: number, h: number) => {
      const v = kit.rand(-12, 12);
      c.fillStyle = `rgb(${92 + v},${66 + v},${44 + v})`;
      c.fillRect(x, y, w - 2, h - 2);
    };
    const mid = s / 2;
    for (let i = 0; i < s; i += 18) {
      plank(mid - 110, i, 220, 18);
      if (Math.abs(i - mid) > 110) {
        plank(i, mid - 330, 18, 170);
        plank(i, mid + 200, 18, 170);
      }
    }
  }));

  const wood = kit.material({ map: kit.canvas(512, 256, (c) => kit.drawWood(c, 512, 256, '#6d4527', '#1d0e05')), roughness: 0.6 });
  const steel = kit.material({ color: 0x5c6068, metalness: 1, roughness: 0.4 });
  const gold = kit.material({ color: 0xb98a35, metalness: 1, roughness: 0.32 });
  const redCanvas = kit.material({ map: stripes(kit, '#8f1f1b', '#cbb88e', 8), roughness: 0.85, side: THREE.DoubleSide }, 'cloth');
  const blueCanvas = kit.material({ map: stripes(kit, '#1f4470', '#cbb88e', 8), roughness: 0.85, side: THREE.DoubleSide }, 'cloth');
  const bulbMat = kit.material({ color: 0xffdca8, emissive: 0xffa040, emissiveIntensity: 5, roughness: 0.3 }, 'clean');

  // --- Strings of bulbs between poles ---
  const poles: [number, number][] = [[-7, 17], [11, 16.5], [-10, 4.5], [10, 4.5], [-8, -12], [8, -12]];
  const poleGeo = kit.own(new THREE.CylinderGeometry(0.09, 0.13, 6.2, 14));
  for (const [x, z] of poles) {
    kit.add(group, poleGeo, steel, x, 3.1, z);
    obstacles.push({ x, z, r: 0.4 });
  }
  const spots: THREE.Vector3[] = [];
  const string = (a: [number, number], b: [number, number]) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.95);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      spots.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, 6 - Math.sin(t * Math.PI) * 1.1, a[1] + (b[1] - a[1]) * t));
    }
  };
  for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]]) string(poles[a], poles[b]);
  const bulbs = new THREE.InstancedMesh(kit.own(new THREE.SphereGeometry(0.095, 12, 8)), bulbMat, spots.length);
  spots.forEach((p, i) => bulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p)));
  group.add(bulbs);
  pointLight(group, 0xffb060, 70, 20, 0, 5.4, 15);
  pointLight(group, 0xffb060, 70, 20, 0, 5.4, -5);

  // --- Stalls: counter, posts and a striped awning ---
  const stall = (x: number, z: number, turn: number, awning: THREE.Material, sign: string, color: string) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    kit.add(g, new RoundedBoxGeometry(4.6, 1.15, 1.1, 3, 0.05), wood, 0, 0.58, 0.6);
    kit.add(g, new RoundedBoxGeometry(4.6, 3, 0.16, 2, 0.04), wood, 0, 1.5, -1.1);
    for (const sx of [-2.2, 2.2]) kit.add(g, new THREE.CylinderGeometry(0.06, 0.06, 3.1, 12), gold, sx, 1.55, 1.1);
    const roof = kit.add(g, new THREE.PlaneGeometry(5.1, 2.9), awning, 0, 3.15, 0.15);
    roof.rotation.x = -Math.PI / 2 + 0.28;
    neonSign(kit, g, sign, color, 3.4, 0.75, 0, 3.75, 0.7);
    // Prizes on the counter
    for (let i = 0; i < 5; i++) {
      const prize = kit.material({ color: [0xa5342c, 0x2d5f8f, 0xc08a24, 0x3f7a55, 0x7d4470][i], roughness: 0.4, clearcoat: 0.5 });
      kit.add(g, new THREE.SphereGeometry(kit.rand(0.17, 0.26), 20, 14), prize, -1.7 + i * 0.85, 1.36, 0.6);
    }
    group.add(g);
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    for (const d of [-1.7, 0, 1.7]) obstacles.push({ x: x + d * cos, z: z - d * sin, r: 1.25 });
  };
  stall(-32, 15, Math.PI / 2, redCanvas, 'RING TOSS', '#ff4a2c');
  stall(-32, 1, Math.PI / 2, blueCanvas, 'POPCORN', '#ffb020');
  stall(-13, 22, 0.35, redCanvas, 'TICKETS', '#38e0c0');
  stall(-32, -12, Math.PI / 2, blueCanvas, 'WIN BIG', '#ff50a0');

  // --- Carousel ---
  const carousel = new THREE.Group();
  carousel.position.set(23, 0, -19);
  kit.add(carousel, new THREE.CylinderGeometry(5, 5.2, 0.4, 56), wood, 0, 0.2, 0);
  kit.add(carousel, new THREE.CylinderGeometry(0.9, 0.9, 4.4, 32), gold, 0, 2.5, 0);
  kit.add(carousel, new THREE.ConeGeometry(5.6, 1.9, 48, 1, true), redCanvas, 0, 5.5, 0);
  kit.add(carousel, new THREE.TorusGeometry(5.5, 0.14, 12, 64), gold, 0, 4.6, 0).rotation.x = Math.PI / 2;
  const horses: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const horse = new THREE.Group();
    horse.position.set(Math.cos(a) * 3.7, 1.7, Math.sin(a) * 3.7);
    horse.rotation.y = -a;
    const coat = kit.material({ color: [0xc9b997, 0x5a3a26, 0x2f2a2a, 0x9b8564][i % 4], roughness: 0.35, clearcoat: 0.7 });
    kit.add(horse, new THREE.CapsuleGeometry(0.3, 0.75, 10, 18), coat).rotation.x = Math.PI / 2;
    kit.add(horse, new THREE.CapsuleGeometry(0.16, 0.5, 8, 14), coat, 0, 0.42, 0.62).rotation.x = 0.55;
    kit.add(horse, new THREE.CapsuleGeometry(0.13, 0.26, 8, 14), coat, 0, 0.72, 0.9).rotation.x = 1.25;
    for (const [lx, lz, tilt] of [[-0.15, 0.45, -0.7], [0.15, 0.45, -0.3], [-0.15, -0.45, 0.6], [0.15, -0.45, 0.3]]) {
      kit.add(horse, new THREE.CapsuleGeometry(0.075, 0.5, 6, 10), coat, lx, -0.45, lz).rotation.x = tilt;
    }
    kit.add(horse, new RoundedBoxGeometry(0.5, 0.12, 0.45, 2, 0.05), redCanvas, 0, 0.3, 0);
    kit.add(horse, new THREE.CylinderGeometry(0.035, 0.035, 4, 10), gold, 0, 0.9, 0);
    kit.add(carousel, new THREE.SphereGeometry(0.13, 12, 10), bulbMat, Math.cos(a + 0.39) * 5.5, 4.45, Math.sin(a + 0.39) * 5.5);
    carousel.add(horse);
    horses.push(horse);
  }
  group.add(carousel);
  pointLight(group, 0xffa050, 60, 14, 23, 3.6, -19);
  obstacles.push({ x: 23, z: -19, r: 5.4 });

  // --- Ferris wheel behind the fence ---
  const wheel = new THREE.Group();
  wheel.position.set(-13, 9.5, -40.5);
  for (const z of [-0.8, 0.8]) kit.add(wheel, new THREE.TorusGeometry(8.5, 0.14, 10, 72), steel, 0, 0, z);
  const rimBulbs = new THREE.InstancedMesh(kit.own(new THREE.SphereGeometry(0.17, 10, 8)), bulbMat, 48);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    rimBulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(Math.cos(a) * 8.5, Math.sin(a) * 8.5, 1.05));
  }
  wheel.add(rimBulbs);
  const cabins: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    kit.add(wheel, new THREE.CylinderGeometry(0.06, 0.06, 17, 8), steel).rotation.z = a / 2;
    cabins.push(kit.add(wheel, new RoundedBoxGeometry(1.5, 1.3, 1.5, 3, 0.2), i % 2 ? redCanvas : blueCanvas, Math.cos(a) * 8.5, Math.sin(a) * 8.5, 0));
  }
  group.add(wheel);

  // --- Big top arch over the ringmaster's arena, and the fence ---
  for (const side of [-1, 1]) {
    kit.add(group, new THREE.CylinderGeometry(0.4, 0.5, 5.4, 28), redCanvas, side * 5.4, 2.7, -20.5);
    kit.add(group, new THREE.SphereGeometry(0.5, 24, 16), gold, side * 5.4, 5.6, -20.5);
    obstacles.push({ x: side * 5.4, z: -20.5, r: 0.7 });
    const drape = kit.add(group, new THREE.ConeGeometry(4.4, 6, 32, 1, true), side < 0 ? redCanvas : blueCanvas, side * 11, 6.6, -38.5);
    drape.castShadow = false;
    kit.add(group, new THREE.CylinderGeometry(4.2, 4.2, 3.8, 32, 1, true), side < 0 ? redCanvas : blueCanvas, side * 11, 1.9, -38.5);
  }
  neonSign(kit, group, 'BIG TOP', '#ff3a5c', 8, 1.5, 0, 6, -20.5);
  pointLight(group, 0xff4a60, 60, 18, 0, 5, -26);
  const picket = new THREE.InstancedMesh(kit.own(new RoundedBoxGeometry(0.9, 1.9, 0.12, 2, 0.04)), wood, 140);
  for (let i = 0; i < 70; i++) {
    picket.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-34.5 + i, 0.95, -34.6));
    picket.setMatrixAt(70 + i, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-34.6, 0.95, -34.5 + i));
  }
  picket.castShadow = picket.receiveShadow = true;
  group.add(picket);

  // --- Crates, balloons and a strength tester ---
  for (const [x, z, s] of [[13, 21, 1.3], [14.4, 22.2, 1], [29, 14, 1.4], [30.5, 12.6, 1.1], [-20, -29, 1.4], [15, -30, 1.2]]) {
    kit.add(group, new RoundedBoxGeometry(s, s, s, 3, 0.06), wood, x, s / 2, z).rotation.y = x;
    obstacles.push({ x, z, r: s * 0.7 });
  }
  const balloonMats = [0xb52a24, 0x2a62a0, 0xd09a2a, 0x3c8a5c].map((color) =>
    kit.material({ color, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }, 'clean'),
  );
  const balloons: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) {
    const cluster = i < 7 ? [13.2, 21.4] : [-10.4, 22.8];
    const b = kit.add(group, new THREE.SphereGeometry(0.36, 24, 18), balloonMats[i % 4], cluster[0] + kit.rand(-0.8, 0.8), kit.rand(3, 4.4), cluster[1] + kit.rand(-0.8, 0.8));
    b.scale.y = 1.18;
    balloons.push(b);
  }
  kit.add(group, new RoundedBoxGeometry(0.8, 6, 0.3, 3, 0.08), redCanvas, 12.5, 3, -6);
  kit.add(group, new THREE.SphereGeometry(0.42, 24, 16), gold, 12.5, 6.2, -6);
  kit.add(group, new THREE.CylinderGeometry(0.8, 1, 0.5, 28), wood, 12.5, 0.25, -5.4);
  obstacles.push({ x: 12.5, z: -5.7, r: 1.1 });

  return {
    group,
    floor,
    obstacles,
    update: (dt, elapsed) => {
      carousel.rotation.y += dt * 0.35;
      horses.forEach((h, i) => (h.position.y = 1.7 + Math.sin(elapsed * 1.8 + i * 1.6) * 0.28));
      wheel.rotation.z += dt * 0.08;
      cabins.forEach((c) => (c.rotation.z = -wheel.rotation.z));
      balloons.forEach((b, i) => (b.rotation.z = Math.sin(elapsed * 0.9 + i) * 0.12));
    },
    dispose: () => {
      [bulbs, rimBulbs, picket].forEach((m) => m.dispose());
      kit.dispose();
    },
  };
}

export function createDowntown(): LevelSet {
  const kit = new AgedKit(5150);
  const group = new THREE.Group();
  const obstacles: Obstacle[] = [];

  const floor = addGround(kit, group, wetGround(kit, (c, s) => {
    c.fillStyle = '#26282d';
    c.fillRect(0, 0, s, s);
    const u = s / GROUND; // one metre
    const at = (v: number) => (v + GROUND / 2) * u;
    // Pavements frame a crossroads
    c.fillStyle = '#5b5a58';
    for (const [x, z, w, h] of [[-40, -40, 29, 29], [11, -40, 29, 29], [-40, 17, 29, 23], [11, 17, 29, 23]]) c.fillRect(at(x), at(z), w * u, h * u);
    c.strokeStyle = 'rgba(20,20,22,0.6)';
    c.lineWidth = 2;
    for (let v = -40; v < 40; v += 2) {
      for (const [a, b] of [[-40, -11], [11, 40]]) {
        c.strokeRect(at(a), at(v), (b - a) * u, 0);
        if (v < -11 || v > 17) c.strokeRect(at(-40), at(v), 29 * u, 2 * u);
      }
    }
    c.fillStyle = '#b8932f';
    for (let v = -40; v < 40; v += 4) {
      c.fillRect(at(-0.12), at(v), 0.24 * u, 2.2 * u);
      c.fillRect(at(v), at(2.9), 2.2 * u, 0.24 * u);
    }
    c.fillStyle = '#b9b6ab';
    for (let v = -9; v < 9; v += 1.6) {
      c.fillRect(at(v), at(-10.5), 0.85 * u, 3 * u);
      c.fillRect(at(v), at(13.5), 0.85 * u, 3 * u);
    }
  }));

  const steel = kit.material({ color: 0x3c4048, metalness: 0.9, roughness: 0.45 });
  const chrome = kit.material({ color: 0xb8bcc4, metalness: 1, roughness: 0.16 });
  const glass = kit.material({ color: 0x0a0f16, roughness: 0.06, metalness: 0.3, clearcoat: 1 }, 'clean');
  const rubber = kit.material({ color: 0x101012, roughness: 0.85 });
  const lampMat = kit.material({ color: 0xffe6c0, emissive: 0xffb868, emissiveIntensity: 6 }, 'clean');

  // --- Buildings along the north and west, the sides the camera looks towards ---
  const facade = (wall: string, lit: number): THREE.MeshPhysicalMaterial => {
    const windows = Array.from({ length: 48 }, () => (kit.rand() < lit ? kit.rand(0.35, 1) : 0));
    const each = (c: CanvasRenderingContext2D, paint: (glow: number, x: number, y: number) => void) =>
      windows.forEach((glow, i) => paint(glow, 22 + (i % 6) * 82, 18 + Math.floor(i / 6) * 62));
    const map = kit.canvas(512, 512, (c) => {
      c.fillStyle = wall;
      c.fillRect(0, 0, 512, 512);
      c.fillStyle = 'rgba(0,0,0,0.22)';
      for (let y = 0; y < 512; y += 8) {
        c.fillRect(0, y, 512, 1);
        for (let x = (y / 8) % 2 ? 0 : 9; x < 512; x += 18) c.fillRect(x, y, 1, 8);
      }
      each(c, (_, x, y) => {
        c.fillStyle = '#77706a';
        c.fillRect(x - 4, y - 4, 58, 50);
        c.fillStyle = '#0b0f16';
        c.fillRect(x, y, 50, 42);
      });
    });
    const emissiveMap = kit.canvas(512, 512, (c) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, 512, 512);
      each(c, (glow, x, y) => {
        if (!glow) return;
        c.globalAlpha = glow;
        c.fillStyle = kit.rand() > 0.3 ? '#ffb45e' : '#8fc4ff';
        c.fillRect(x, y, 50, 42);
        c.globalAlpha = 1;
        c.fillStyle = '#000';
        c.fillRect(x + 23, y, 3, 42);
      });
    });
    return kit.material({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.3, roughness: 0.8 });
  };
  const brick = [facade('#4b2c25', 0.45), facade('#3a3f48', 0.35), facade('#54483a', 0.5)];
  const trim = kit.material({ color: 0x4a4540, roughness: 0.7 });
  for (let i = 0; i < 6; i++) {
    const h = 12 + ((i * 7) % 5) * 2.2;
    const along = -31 + i * 12.4;
    for (const west of [false, true]) {
      const mat = brick[(i + (west ? 1 : 0)) % 3];
      const x = west ? -41 : along;
      const z = west ? along : -41;
      kit.add(group, new THREE.BoxGeometry(12, h, 12), mat, x, h / 2, z).castShadow = false;
      kit.add(group, new RoundedBoxGeometry(12.3, 0.5, 12.3, 2, 0.08), trim, x, h, z).castShadow = false;
      // Shopfront: dark glass under a coloured awning
      const shop = new THREE.Group();
      shop.position.set(west ? -34.9 : along, 0, west ? along : -34.9);
      if (west) shop.rotation.y = Math.PI / 2;
      kit.add(shop, new RoundedBoxGeometry(9.4, 2.7, 0.2, 2, 0.05), glass, 0, 1.5, 0);
      const cover = kit.add(shop, new RoundedBoxGeometry(10, 0.12, 1.6, 2, 0.05), kit.material({ color: [0x7d2320, 0x1f4a42, 0x23406e][i % 3], roughness: 0.8 }, 'cloth'), 0, 3.05, 0.6);
      cover.rotation.x = 0.3;
      group.add(shop);
    }
  }
  neonSign(kit, group, 'CITYBLOX', '#38c8ff', 9, 1.7, 0, 5.2, -34.6);
  neonSign(kit, group, 'ARCADE', '#ff4a8c', 5.4, 1.3, -34.6, 4.6, 12, Math.PI / 2);
  neonSign(kit, group, 'DINER', '#ffb020', 4.8, 1.3, -34.6, 4.6, -12, Math.PI / 2);
  neonSign(kit, group, 'OPEN 24H', '#48e08c', 5.4, 1.2, 22, 4.6, -34.6);
  pointLight(group, 0x38b0ff, 90, 20, 0, 5, -30);
  pointLight(group, 0xff4a8c, 60, 16, -30, 4.5, 12);

  // --- Parked cars ---
  const car = (x: number, z: number, turn: number, color: number, taxi = false) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    const paint = kit.material({ color, metalness: 0.45, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 });
    kit.add(g, new RoundedBoxGeometry(1.95, 0.62, 4.5, 5, 0.22), paint, 0, 0.72, 0);
    kit.add(g, new RoundedBoxGeometry(1.66, 0.66, 2.35, 5, 0.26), glass, 0, 1.24, -0.15);
    kit.add(g, new RoundedBoxGeometry(1.5, 0.1, 1.7, 3, 0.05), paint, 0, 1.57, -0.15);
    for (const end of [-1, 1]) {
      kit.add(g, new RoundedBoxGeometry(1.9, 0.16, 0.16, 2, 0.06), chrome, 0, 0.5, end * 2.24);
      for (const side of [-1, 1]) {
        const wheel = kit.add(g, new THREE.CylinderGeometry(0.37, 0.37, 0.24, 28), rubber, side * 0.9, 0.37, end * 1.42);
        wheel.rotation.z = Math.PI / 2;
        const hub = kit.add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.26, 20), chrome, side * 0.9, 0.37, end * 1.42);
        hub.rotation.z = Math.PI / 2;
        const lamp = end > 0 ? lampMat : tailMat;
        kit.add(g, new RoundedBoxGeometry(0.42, 0.17, 0.08, 2, 0.03), lamp, side * 0.66, 0.78, end * 2.23).castShadow = false;
      }
    }
    if (taxi) kit.add(g, new RoundedBoxGeometry(0.7, 0.24, 0.26, 3, 0.06), lampMat, 0, 1.74, -0.15);
    group.add(g);
    for (const d of [-1.35, 0, 1.35]) obstacles.push({ x: x + Math.sin(turn) * d, z: z + Math.cos(turn) * d, r: 1.15 });
  };
  const tailMat = kit.material({ color: 0x5a0a08, emissive: 0xff2010, emissiveIntensity: 2.4 }, 'clean');
  car(9.2, 21, 0.06, 0xc9921c, true);
  car(-9.4, 23, Math.PI, 0x23364f);
  car(9.4, -6.4, 0.1, 0x7a1c1a);
  car(28, 14, Math.PI / 2, 0x3b4a3c);
  car(-9.2, -14, 0, 0xc9921c, true);
  car(-27, 17.5, Math.PI / 2 + 0.1, 0x6c6e74);

  // --- Street lamps, traffic lights, hydrants and rubbish ---
  const lampPost = (x: number, z: number, lean: number) => {
    kit.add(group, new THREE.CylinderGeometry(0.09, 0.15, 6.4, 16), steel, x, 3.2, z);
    kit.add(group, new RoundedBoxGeometry(1.9, 0.12, 0.2, 2, 0.05), steel, x + lean * 0.85, 6.35, z);
    kit.add(group, new RoundedBoxGeometry(0.8, 0.1, 0.32, 2, 0.04), lampMat, x + lean * 1.5, 6.24, z).castShadow = false;
    obstacles.push({ x, z, r: 0.45 });
  };
  lampPost(-11.4, 17.6, 1);
  lampPost(11.4, 17.6, -1);
  lampPost(-11.4, -11.4, 1);
  lampPost(11.4, -11.4, -1);
  pointLight(group, 0xffb868, 110, 22, -7, 6, 14);
  pointLight(group, 0xffb868, 110, 22, 7, 6, -9);
  const signalRed = kit.material({ color: 0x3a0806, emissive: 0xff2a18, emissiveIntensity: 5 }, 'clean');
  for (const [x, z] of [[-12.6, -12.4], [12.6, 18.8]]) {
    kit.add(group, new THREE.CylinderGeometry(0.08, 0.1, 4, 14), steel, x, 2, z);
    kit.add(group, new RoundedBoxGeometry(0.45, 1.25, 0.4, 3, 0.08), rubber, x, 4.2, z);
    kit.add(group, new THREE.SphereGeometry(0.14, 18, 12), signalRed, x, 4.58, z + 0.2);
    obstacles.push({ x, z, r: 0.4 });
  }
  const hydrant = kit.material({ color: 0x9a231c, roughness: 0.42, clearcoat: 0.4 });
  for (const [x, z] of [[13.5, 5.5], [-13, 21]]) {
    kit.add(group, new THREE.CylinderGeometry(0.2, 0.25, 0.75, 22), hydrant, x, 0.38, z);
    kit.add(group, new THREE.SphereGeometry(0.21, 22, 14), hydrant, x, 0.78, z);
    kit.add(group, new THREE.CylinderGeometry(0.09, 0.09, 0.62, 14), hydrant, x, 0.52, z).rotation.z = Math.PI / 2;
    obstacles.push({ x, z, r: 0.4 });
  }
  const bag = kit.material({ color: 0x0c0c10, roughness: 0.28, clearcoat: 0.5 }, 'clean');
  for (const [x, z] of [[-32, -27], [-31, -28.4], [30, -31], [31.2, -30], [14.5, 21.5]]) {
    const b = kit.add(group, new THREE.IcosahedronGeometry(0.7, 3), bag, x, 0.5, z);
    b.scale.set(1, 0.85, 1.05);
    obstacles.push({ x, z, r: 0.75 });
  }

  // --- The Prototype's stolen power core ---
  const coreMat = kit.material({ color: 0x3a0a08, emissive: 0xff3418, emissiveIntensity: 4 }, 'clean');
  for (const side of [-1, 1]) {
    kit.add(group, new THREE.CylinderGeometry(0.75, 0.95, 0.6, 32), steel, side * 9, 0.3, -31);
    kit.add(group, new THREE.CylinderGeometry(0.42, 0.42, 3.2, 32), coreMat, side * 9, 2.1, -31).castShadow = false;
    for (const y of [1, 2, 3]) kit.add(group, new THREE.TorusGeometry(0.62, 0.09, 12, 32), chrome, side * 9, y, -31).rotation.x = Math.PI / 2;
    obstacles.push({ x: side * 9, z: -31, r: 1.1 });
  }
  pointLight(group, 0xff3a20, 60, 16, 0, 3, -32);

  // --- Rain: one sheet of streaks, stacked twice so the loop has no seam ---
  const RAIN_HEIGHT = 16;
  const streaks: number[] = [];
  for (let i = 0; i < 1500; i++) {
    const x = kit.rand(-34, 34);
    const y = kit.rand(0, RAIN_HEIGHT);
    const z = kit.rand(-34, 34);
    for (const lift of [0, RAIN_HEIGHT]) streaks.push(x, y + lift, z, x + 0.05, y + lift + 0.6, z);
  }
  const rainGeo = kit.own(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(streaks, 3));
  const rain = new THREE.LineSegments(
    rainGeo,
    kit.own(new THREE.LineBasicMaterial({ color: 0x9db8dc, transparent: true, opacity: 0.2, depthWrite: false })),
  );
  group.add(rain);

  return {
    group,
    floor,
    obstacles,
    update: (dt, elapsed) => {
      rain.position.y = -((elapsed * 17) % RAIN_HEIGHT);
      coreMat.emissiveIntensity = 3.6 + Math.sin(elapsed * 2.4) * 1.2;
    },
    dispose: () => kit.dispose(),
  };
}

/**
 * PROTOTYPE — the Reception Lobby as a derelict toy-company foyer. Same layout and collision
 * as the comic set, with aged materials, a mirrored floor and practical lights.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { AgedKit } from './agedKit';
import { createLobbyUpdate, LobbySet, Obstacle } from './lobbySet';

const WALL_HEIGHT = 3.5;

export interface RealisticLobby extends LobbySet {
  floor: THREE.Mesh;
}

export function createRealisticLobby(): RealisticLobby {
  const kit = new AgedKit(97);
  const root = new THREE.Group();
  const group = new THREE.Group();
  root.add(group);
  const obstacles: Obstacle[] = [];

  // --- Waxed vinyl floor ---
  const N = 4;
  const S = 2048;
  const cell = S / N;
  const scuffs = Array.from({ length: 70 }, () => [kit.rand(0, S), kit.rand(0, S), kit.rand(-140, 140), kit.rand(-60, 60), kit.rand(1, 5)]);
  const drawScuffs = (c: CanvasRenderingContext2D, style: string) => {
    c.strokeStyle = style;
    c.lineCap = 'round';
    for (const [x, y, dx, dy, w] of scuffs) {
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + dx * 0.4, y + dy, x + dx, y + dy);
      c.stroke();
    }
  };
  const seams = (c: CanvasRenderingContext2D, style: string, w: number) => {
    c.strokeStyle = style;
    c.lineWidth = w;
    for (let i = 0; i <= N; i++) {
      c.beginPath();
      c.moveTo(i * cell, 0);
      c.lineTo(i * cell, S);
      c.moveTo(0, i * cell);
      c.lineTo(S, i * cell);
      c.stroke();
    }
  };
  const floorMap = kit.canvas(S, S, (c) => {
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dark = (x + y) % 2;
        const v = kit.rand(-7, 7);
        c.fillStyle = dark ? `rgb(${62 + v},${28 + v},${26 + v})` : `rgb(${158 + v},${146 + v},${120 + v})`;
        c.fillRect(x * cell, y * cell, cell, cell);
        for (let i = 0; i < 1500; i++) {
          c.fillStyle = kit.rand() > 0.5 ? `rgba(230,215,190,${dark ? 0.12 : 0.2})` : 'rgba(25,14,8,0.2)';
          c.fillRect(x * cell + kit.rand(0, cell), y * cell + kit.rand(0, cell), kit.rand(1, 7), kit.rand(1, 3));
        }
      }
    }
    drawScuffs(c, 'rgba(15,9,6,0.3)');
    seams(c, 'rgba(18,11,7,0.9)', 5);
  });
  const floorRough = kit.canvas(1024, 1024, (c) => {
    c.scale(0.5, 0.5);
    c.fillStyle = 'rgb(0,84,0)';
    c.fillRect(0, 0, S, S);
    drawScuffs(c, 'rgb(0,150,0)');
    seams(c, 'rgb(0,230,0)', 9);
  }, false);
  const floorBump = kit.canvas(1024, 1024, (c) => {
    c.scale(0.5, 0.5);
    c.fillStyle = '#c0c0c0';
    c.fillRect(0, 0, S, S);
    seams(c, '#303030', 8);
  }, false);
  for (const t of [floorMap, floorRough, floorBump]) t.repeat.set(23 / 6, 24.4 / 6);
  const floorMat = kit.material({ map: floorMap, roughnessMap: floorRough, bumpMap: floorBump, bumpScale: 1.5 });
  const floor = kit.add(root, new THREE.PlaneGeometry(23, 24.4), floorMat, -0.1, 0.032, 14.8);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;

  // --- Shared materials ---
  const plasterMap = kit.canvas(1024, 512, (c) => {
    c.fillStyle = '#5f6f63';
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = kit.rand() > 0.5 ? 'rgba(180,185,160,0.05)' : 'rgba(20,20,12,0.07)';
      c.beginPath();
      c.ellipse(kit.rand(0, 1024), kit.rand(0, 512), kit.rand(10, 90), kit.rand(10, 50), kit.rand(0, 3), 0, 7);
      c.fill();
    }
    // Water stains running down from the ceiling
    for (let i = 0; i < 22; i++) {
      const x = kit.rand(0, 1024);
      const w = kit.rand(6, 46);
      const g = c.createLinearGradient(0, 0, 0, kit.rand(160, 500));
      g.addColorStop(0, 'rgba(48,30,12,0.5)');
      g.addColorStop(1, 'rgba(48,30,12,0)');
      c.fillStyle = g;
      c.fillRect(x, 0, w, 512);
    }
    // Patches where the paint has come away
    for (let i = 0; i < 26; i++) {
      const x = kit.rand(0, 1024);
      const y = kit.rand(20, 480);
      c.fillStyle = '#a3957c';
      c.strokeStyle = 'rgba(20,20,14,0.7)';
      c.lineWidth = 2;
      c.beginPath();
      const r = kit.rand(6, 36);
      for (let a = 0; a < 12; a++) c.lineTo(x + Math.cos(a / 1.91) * r * kit.rand(0.5, 1.2), y + Math.sin(a / 1.91) * r * kit.rand(0.4, 1));
      c.closePath();
      c.fill();
      c.stroke();
    }
  });
  const plaster = kit.material({ map: plasterMap, roughness: 0.88 });
  const woodMap = kit.canvas(1024, 256, (c) => {
    kit.drawWood(c, 1024, 256, '#4b2a17', '#160a04');
    c.fillStyle = 'rgba(8,4,2,0.9)';
    for (let x = 0; x < 1024; x += 128) c.fillRect(x, 0, 4, 256);
  });
  const panelling = kit.material({ map: woodMap, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.35 });
  const trimWood = kit.material({ color: 0x3a1f10, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const brass = kit.material({ color: 0xa27532, metalness: 1, roughness: 0.38 });
  const bulbGlass = kit.material({ color: 0xffd9a0, emissive: 0xff9c40, emissiveIntensity: 7, roughness: 0.2 }, 'clean');
  const deadBulb = kit.material({ color: 0x6d5a40, roughness: 0.12, clearcoat: 1 }, 'clean');

  // --- Walls ---
  const addWall = (length: number, x: number, z: number, alongZ: boolean): THREE.Group => {
    const wall = new THREE.Group();
    wall.position.set(x, 0, z);
    if (alongZ) wall.rotation.y = Math.PI / 2;
    kit.add(wall, new THREE.BoxGeometry(length, WALL_HEIGHT, 0.4), plaster, 0, WALL_HEIGHT / 2, 0);
    kit.add(wall, new THREE.BoxGeometry(length, 1.1, 0.52), panelling, 0, 0.55, 0);
    kit.add(wall, new RoundedBoxGeometry(length, 0.1, 0.66, 2, 0.03), trimWood, 0, 1.13, 0);
    kit.add(wall, new RoundedBoxGeometry(length, 0.2, 0.62, 2, 0.03), trimWood, 0, 0.1, 0);
    kit.add(wall, new RoundedBoxGeometry(length + 0.1, 0.18, 0.66, 2, 0.04), trimWood, 0, WALL_HEIGHT, 0);
    const bulb = kit.own(new THREE.SphereGeometry(0.07, 16, 12));
    const cap = kit.own(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12));
    for (let d = -length / 2 + 0.6; d < length / 2; d += 1.05) {
      const b = kit.add(wall, bulb, kit.rand() > 0.3 ? bulbGlass : deadBulb, d, WALL_HEIGHT - 0.34, 0.34);
      b.castShadow = false;
      kit.add(wall, cap, brass, d, WALL_HEIGHT - 0.24, 0.34).castShadow = false;
    }
    group.add(wall);
    for (let d = -length / 2 + 0.5; d <= length / 2; d += 1.2) {
      obstacles.push(alongZ ? { x, z: z + d, r: 0.7 } : { x: x + d, z, r: 0.7 });
    }
    return wall;
  };
  const westOfDoor = addWall(8.3, -7.65, 2.4, false);
  const eastOfDoor = addWall(8.3, 7.65, 2.4, false);
  addWall(5.6, -11.8, 5.2, true);
  addWall(10, -11.8, 22.4, true);

  // --- Framed posters ---
  const addPoster = (wall: THREE.Group, x: number, title: string, foot: string, bg: string, ink: string) => {
    const art = kit.canvas(384, 512, (c) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, 384, 512);
      c.fillStyle = ink;
      c.beginPath();
      c.arc(192, 236, 104, 0, 7);
      c.fill();
      c.fillStyle = bg;
      for (const ex of [152, 232]) {
        c.beginPath();
        c.arc(ex, 210, 17, 0, 7);
        c.fill();
      }
      c.lineWidth = 11;
      c.strokeStyle = bg;
      c.beginPath();
      c.arc(192, 238, 62, 0.25, Math.PI - 0.25);
      c.stroke();
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.font = '900 58px Georgia, serif';
      c.fillText(title, 192, 86);
      c.font = 'italic 27px Georgia, serif';
      c.fillText(foot, 192, 420);
      for (let i = 0; i < 130; i++) {
        c.fillStyle = 'rgba(60,36,14,0.09)';
        c.beginPath();
        c.arc(kit.rand(0, 384), kit.rand(0, 512), kit.rand(4, 50), 0, 7);
        c.fill();
      }
    });
    kit.add(wall, new RoundedBoxGeometry(1.24, 1.6, 0.07, 2, 0.02), trimWood, x, 2.15, 0.23);
    kit.add(wall, new THREE.PlaneGeometry(1.06, 1.42), kit.material({ map: art, roughness: 0.75, clearcoat: 0.5, clearcoatRoughness: 0.08 }), x, 2.15, 0.27);
  };
  addPoster(westOfDoor, 2.6, 'SMILE!', 'every toy is a friend', '#c9b27c', '#7c1f1a');
  addPoster(eastOfDoor, -2.2, 'PLAY', 'we never close', '#b8a883', '#1f3d4d');
  addPoster(eastOfDoor, 1.2, 'SAFE?', 'ask a grown-up', '#a8794a', '#2a1a12');

  // --- Doorway posts and neon sign ---
  const postPaint = kit.agedPaint(512, (c, s) => {
    for (let i = -2; i < 8; i++) {
      c.fillStyle = i % 2 ? '#c5b48e' : '#8a1f1a';
      c.beginPath();
      c.moveTo(0, i * s * 0.25);
      c.lineTo(s, (i - 1) * s * 0.25);
      c.lineTo(s, i * s * 0.25);
      c.lineTo(0, (i + 1) * s * 0.25);
      c.fill();
    }
  });
  const postMat = kit.material({ ...postPaint, bumpScale: 2 });
  for (const side of [-1, 1]) {
    kit.add(group, new THREE.CylinderGeometry(0.36, 0.36, 3.7, 32), postMat, side * 3.55, 1.95, 2.4);
    kit.add(group, new THREE.CylinderGeometry(0.46, 0.52, 0.3, 32), trimWood, side * 3.55, 0.15, 2.4);
    kit.add(group, new THREE.SphereGeometry(0.4, 28, 20), brass, side * 3.55, 3.95, 2.4);
  }
  kit.add(group, new RoundedBoxGeometry(7.4, 1.35, 0.34, 3, 0.06), kit.material({ color: 0x1c1512, roughness: 0.5, metalness: 0.6 }), 0, 4.5, 2.4);
  const neonMap = kit.canvas(1024, 180, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 1024, 180);
    c.font = '900 124px "Arial Rounded MT Bold", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    for (const [w, style] of [[17, '#3a0604'], [10, '#ff3a1c'], [4, '#ffe0c0']] as const) {
      c.lineWidth = w;
      c.strokeStyle = style;
      [...'PLAYTIME'].forEach((letter, i) => i !== 5 && c.strokeText(letter, 100 + i * 118, 96));
    }
    // One letter has burnt out
    c.lineWidth = 7;
    c.strokeStyle = '#1d1512';
    c.strokeText('I', 100 + 5 * 118, 96);
  });
  const neon = kit.own(new THREE.MeshBasicMaterial({ map: neonMap, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  neon.color.setScalar(3.2);
  kit.add(group, new THREE.PlaneGeometry(6.9, 1.21), neon, 0, 4.5, 2.6).castShadow = false;
  const neonLight = new THREE.PointLight(0xff4a28, 26, 13, 2);
  neonLight.position.set(0, 3.9, 4);
  group.add(neonLight);

  // --- Wooden letter blocks ---
  const addBlock = (letter: string, ink: string, size: number, x: number, y: number, z: number, turn: number) => {
    const maps = kit.agedPaint(512, (c, s) => {
      kit.drawWood(c, s, s, '#a98352', '#4a2c12');
      c.strokeStyle = ink;
      c.lineWidth = 34;
      c.strokeRect(46, 46, s - 92, s - 92);
      c.fillStyle = ink;
      c.font = '900 300px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(letter, s / 2, s / 2 + 18);
    }, '#8a6538', 0.9);
    const block = kit.add(group, new RoundedBoxGeometry(size, size, size, 4, size * 0.055), kit.material({ ...maps, bumpScale: 2 }), x, y + size / 2, z);
    block.rotation.y = turn;
    if (y === 0) obstacles.push({ x, z, r: size * 0.62 });
  };
  addBlock('B', '#8a1f1a', 1.7, -9.6, 0, 4.6, 0.3);
  addBlock('O', '#21466f', 1.5, -7.6, 0, 4.4, -0.15);
  addBlock('X', '#3d6147', 1.3, -8.6, 1.7, 4.5, 0.5);
  addBlock('?', '#7b3550', 1.6, 7.4, 0, 4.4, -0.35);
  addBlock('!', '#a86a16', 0.9, 6.2, 0, 24.6, 0.6);

  // --- Stacking-ring toy ---
  const ringToy = new THREE.Group();
  ringToy.position.set(10.2, 0, 4.8);
  const plastic = (color: number) => kit.material({ color, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.22 });
  kit.add(ringToy, new THREE.CylinderGeometry(1.2, 1.32, 0.28, 48), plastic(0xb7a47d), 0, 0.14, 0);
  [0x9a2420, 0xb9821f, 0x3b6b4f, 0x274f80, 0x7d3a5c].forEach((color, i) => {
    const ring = kit.add(ringToy, new THREE.TorusGeometry(0.88 - i * 0.13, 0.24, 24, 64), plastic(color), kit.rand(-0.03, 0.03), 0.52 + i * 0.44, 0);
    ring.rotation.set(Math.PI / 2 + kit.rand(-0.05, 0.05), kit.rand(-0.05, 0.05), 0);
  });
  kit.add(ringToy, new THREE.SphereGeometry(0.32, 32, 24), plastic(0x9a2420), 0, 2.85, 0);
  group.add(ringToy);
  obstacles.push({ x: 10.2, z: 4.8, r: 1.4 });

  // --- Shelf of forgotten plush toys ---
  const shelf = new THREE.Group();
  shelf.position.set(-11, 0, 22.4);
  shelf.rotation.y = Math.PI / 2;
  for (const y of [0.35, 1.5, 2.65]) kit.add(shelf, new RoundedBoxGeometry(8.4, 0.1, 0.95, 2, 0.02), panelling, 0, y, 0);
  for (const x of [-4.2, 0, 4.2]) kit.add(shelf, new RoundedBoxGeometry(0.12, 2.8, 0.95, 2, 0.02), trimWood, x, 1.4, 0);
  const plush = [0x6d4a30, 0x7e6a4c, 0x59413a, 0x5a6358, 0x7a4446].map((color) =>
    kit.material({ color, roughness: 0.96, sheen: 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xb59a78) }, 'plush'),
  );
  const muzzle = kit.material({ color: 0xa08a66, roughness: 0.96 }, 'plush');
  const button = kit.material({ color: 0x070505, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02 }, 'clean');
  const ball = kit.own(new THREE.SphereGeometry(1, 28, 20));
  const part = (parent: THREE.Object3D, mat: THREE.Material, p: [number, number, number], s: [number, number, number]) =>
    kit.add(parent, ball, mat, ...p).scale.set(...s);
  [0.4, 1.55].forEach((y, row) => {
    for (let i = 0; i < 6; i++) {
      if (row === 1 && i === 2) continue; // an empty place on the shelf
      const toy = new THREE.Group();
      toy.position.set(-3.5 + i * 1.4 + (i > 2 ? 0.1 : -0.1), y, 0.02);
      toy.rotation.set(0, kit.rand(-0.5, 0.5), kit.rand(-0.16, 0.16));
      const fur = plush[(i + row * 2) % plush.length];
      part(toy, fur, [0, 0.26, 0], [0.25, 0.28, 0.22]);
      part(toy, fur, [0, 0.65, 0.03], [0.22, 0.2, 0.2]);
      part(toy, muzzle, [0, 0.6, 0.2], [0.1, 0.075, 0.07]);
      part(toy, button, [0, 0.63, 0.265], [0.028, 0.02, 0.02]);
      for (const side of [-1, 1]) {
        part(toy, fur, [side * 0.17, 0.82, 0.01], [0.08, 0.08, 0.045]);
        part(toy, button, [side * 0.085, 0.69, 0.205], [0.026, 0.026, 0.02]);
        part(toy, fur, [side * 0.25, 0.34, 0.08], [0.08, 0.17, 0.08]);
        part(toy, fur, [side * 0.14, 0.09, 0.2], [0.09, 0.09, 0.17]);
      }
      shelf.add(toy);
    }
  });
  group.add(shelf);
  for (let z = 18.8; z <= 26.4; z += 1.2) obstacles.push({ x: -10.9, z, r: 0.75 });

  // --- Rubber ball ---
  const ballMaps = kit.agedPaint(512, (c, s) => {
    ['#8a1f1a', '#b9a981', '#21466f', '#b9a981'].forEach((color, i) => {
      c.fillStyle = color;
      c.fillRect((i * s) / 4, 0, s / 4, s);
    });
  }, '#5b4a3a', 0.5);
  const rubberBall = kit.add(group, new THREE.SphereGeometry(0.55, 48, 32), kit.material({ ...ballMaps, clearcoat: 0.3, clearcoatRoughness: 0.4 }), 8.7, 0.55, 20.4);
  rubberBall.rotation.set(0.5, 0.4, 0.8);
  obstacles.push({ x: 8.7, z: 20.4, r: 0.6 });

  // --- Reception desk: panelled front, brass rail, bell and a dead television ---
  const desk = new THREE.Group();
  desk.position.set(0, 0, 21.5);
  root.add(desk);
  kit.add(desk, new RoundedBoxGeometry(6.96, 1.28, 1.96, 3, 0.05), panelling, 0, 0.66, 0);
  kit.add(desk, new RoundedBoxGeometry(7.36, 0.14, 2.26, 3, 0.05), trimWood, 0, 1.46, 0);
  for (const z of [-1.02, 1.02]) {
    const rail = kit.add(desk, new THREE.CylinderGeometry(0.04, 0.04, 6.8, 16), brass, 0, 0.24, z);
    rail.rotation.z = Math.PI / 2;
  }
  kit.add(desk, new THREE.SphereGeometry(0.15, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), brass, 0.9, 1.55, 0.6);
  kit.add(desk, new THREE.CylinderGeometry(0.17, 0.18, 0.04, 28), trimWood, 0.9, 1.55, 0.6);
  const tv = new THREE.Group();
  tv.position.set(-1.9, 1.53, 0);
  tv.rotation.y = 0.75;
  kit.add(tv, new RoundedBoxGeometry(1.15, 0.9, 0.85, 4, 0.08), kit.material({ color: 0x2c2119, roughness: 0.45, clearcoat: 0.4 }), 0, 0.45, 0);
  const staticMap = kit.canvas(256, 192, (c) => {
    for (let y = 0; y < 192; y += 2) {
      for (let x = 0; x < 256; x += 2) {
        const v = kit.rand(20, y % 6 ? 170 : 70);
        c.fillStyle = `rgb(${v * 0.75},${v * 0.95},${v})`;
        c.fillRect(x, y, 2, 2);
      }
    }
  });
  const screen = kit.add(
    tv,
    new RoundedBoxGeometry(0.76, 0.6, 0.1, 4, 0.045),
    kit.material({ color: 0x050607, emissive: 0xffffff, emissiveMap: staticMap, emissiveIntensity: 1.1, roughness: 0.1, clearcoat: 1 }, 'clean'),
    -0.12, 0.47, 0.4,
  );
  screen.castShadow = false;
  for (const y of [0.62, 0.4]) {
    kit.add(tv, new THREE.CylinderGeometry(0.055, 0.055, 0.06, 18), brass, 0.42, y, 0.44).rotation.x = Math.PI / 2;
  }
  desk.add(tv);
  const tvLight = new THREE.PointLight(0x9fd0ff, 5, 5, 2);
  tvLight.position.set(-1.4, 2.1, 1.1);
  desk.add(tvLight);

  // --- Scattered papers ---
  const paper = kit.material({ color: 0xb5a88a, roughness: 0.9, side: THREE.DoubleSide });
  for (let i = 0; i < 16; i++) {
    const geo = new THREE.PlaneGeometry(0.36, 0.48, 5, 5);
    const p = geo.attributes.position;
    const curl = kit.rand(0.1, 0.5);
    for (let v = 0; v < p.count; v++) p.setZ(v, Math.pow(Math.abs(p.getX(v) + p.getY(v)), 2) * curl);
    geo.computeVertexNormals();
    const sheet = kit.add(group, geo, paper, kit.rand(-10, 10), 0.045, kit.rand(5, 25));
    sheet.rotation.set(-Math.PI / 2, 0, kit.rand(0, 6));
  }

  const settle = createLobbyUpdate(root, group, obstacles);
  let time = 0;
  return {
    group: root,
    floor,
    update: (dt, inFactory, fightAhead, live) => {
      settle(dt, inFactory, fightAhead, live);
      time += dt;
      // A tired transformer: mostly steady, with the odd dip (never a full flash)
      const dip = Math.sin(time * 1.3) * Math.sin(time * 3.1) > 0.8 ? 0.6 : 1;
      neon.color.setScalar(3.2 * dip);
      neonLight.intensity = 26 * dip;
      staticMap.offset.set(Math.floor(time * 12) * 0.37, Math.floor(time * 12) * 0.61);
    },
    dispose: () => kit.dispose(),
  };
}

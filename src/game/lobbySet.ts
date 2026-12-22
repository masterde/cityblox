/**
 * PROTOTYPE — set dressing for the first room (Reception Lobby). The walls stand while
 * Boxy Boo is undefeated, then sink so they never hide the player in later rooms.
 */
import * as THREE from 'three';

export type Obstacle = { x: number; z: number; r: number };

export interface LobbySet {
  group: THREE.Group;
  /** The floor stays for all of Act 1; walls, props and their collision only until the lobby fight is won. */
  update: (dt: number, inFactory: boolean, fightAhead: boolean, liveObstacles: Obstacle[]) => void;
  dispose: () => void;
}

const WALL_HEIGHT = 3.3;
const SUNK_Y = -7;

export function createLobbySet(): LobbySet {
  const root = new THREE.Group();
  const group = new THREE.Group(); // everything that sinks after the fight
  root.add(group);
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const obstacles: Obstacle[] = [];

  const paint = (color: number, emissive = 0): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0 });
    if (emissive) {
      m.emissive.setHex(color);
      m.emissiveIntensity = emissive;
    }
    mats.push(m);
    return m;
  };
  const add = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
  ): THREE.Mesh => {
    geos.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const canvasTexture = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d')!);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    texs.push(tex);
    return tex;
  };

  const red = paint(0xe5383b);
  const yellow = paint(0xffc22e);
  const blue = paint(0x2f6fed);
  const teal = paint(0x18a999);
  const pink = paint(0xf0569a);
  const cream = paint(0xf3e3c3);
  const wallUpper = paint(0x3d3670);
  const wallLower = paint(0x7a2440);
  const shelfWood = paint(0x7a4a2b);
  const bulbs = [paint(0xffb52e, 4), paint(0xff4d6d, 4), paint(0x4ee2ff, 4)];
  const eyes = paint(0xffe066, 5);

  // --- Quiet floor tiles, so the fighters are the brightest thing on them ---
  const tileTexture = canvasTexture(1024, 1024, (c) => {
    const n = 8;
    const cell = 1024 / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        c.fillStyle = (x + y) % 2 ? '#8d7a9c' : '#6a5a86';
        c.fillRect(x * cell, y * cell, cell, cell);
        c.strokeStyle = '#33284d';
        c.lineWidth = 5;
        c.strokeRect(x * cell, y * cell, cell, cell);
      }
    }
    // Printed toy-star medallion in the middle of the room
    c.translate(512, 512);
    c.beginPath();
    c.arc(0, 0, 250, 0, Math.PI * 2);
    c.fillStyle = '#5b2a55';
    c.fill();
    c.lineWidth = 16;
    c.strokeStyle = '#d99a3a';
    c.stroke();
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 88 : 205;
      c.lineTo(Math.sin((i * Math.PI) / 5) * r, -Math.cos((i * Math.PI) / 5) * r);
    }
    c.fillStyle = '#d99a3a';
    c.fill();
  });
  const tiles = paint(0x857d9c);
  tiles.map = tileTexture;
  const floor = add(root, new THREE.PlaneGeometry(23, 24.4), tiles, -0.1, 0.03, 14.8);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;

  // --- Two walls facing the camera, with gaps where the cable leaves the room ---
  const addWall = (length: number, x: number, z: number, alongZ: boolean): void => {
    const wall = new THREE.Group();
    wall.position.set(x, 0, z);
    if (alongZ) wall.rotation.y = Math.PI / 2;
    add(wall, new THREE.BoxGeometry(length, WALL_HEIGHT, 0.5), wallUpper, 0, WALL_HEIGHT / 2, 0);
    add(wall, new THREE.BoxGeometry(length, 1.15, 0.64), wallLower, 0, 0.575, 0);
    add(wall, new THREE.BoxGeometry(length, 0.14, 0.76), yellow, 0, 1.2, 0);
    add(wall, new THREE.BoxGeometry(length + 0.1, 0.2, 0.8), cream, 0, WALL_HEIGHT, 0);
    for (let i = 0, d = -length / 2 + 0.6; d < length / 2; d += 1.15, i++) {
      const bulb = add(wall, new THREE.SphereGeometry(0.11, 12, 10), bulbs[i % 3], d, WALL_HEIGHT - 0.36, 0.36);
      bulb.castShadow = false;
    }
    group.add(wall);
    for (let d = -length / 2 + 0.5; d <= length / 2; d += 1.2) {
      obstacles.push(alongZ ? { x, z: z + d, r: 0.7 } : { x: x + d, z, r: 0.7 });
    }
  };
  addWall(8.3, -7.65, 2.4, false);
  addWall(8.3, 7.65, 2.4, false);
  addWall(5.6, -11.8, 5.2, true);
  addWall(10, -11.8, 22.4, true);

  // --- Doorway arch and neon sign ---
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      add(group, new THREE.BoxGeometry(0.9, 0.95, 0.9), i % 2 ? cream : red, side * 3.6, 0.475 + i * 0.95, 2.4);
    }
  }
  add(group, new THREE.BoxGeometry(8.4, 1.5, 0.5), paint(0x161029), 0, 4.55, 2.4);
  const signTexture = canvasTexture(1024, 160, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 1024, 160);
    c.font = '900 118px "Arial Black", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const colors = ['#ff4d5e', '#ffc22e', '#4ee2ff', '#ff6fb5'];
    [...'PLAYTIME'].forEach((letter, i) => {
      c.fillStyle = colors[i % colors.length];
      c.fillText(letter, 92 + i * 120, 86);
    });
  });
  const neon = new THREE.MeshBasicMaterial({ map: signTexture });
  neon.color.setScalar(2.1);
  mats.push(neon);
  add(group, new THREE.PlaneGeometry(7.9, 1.23), neon, 0, 4.55, 2.67).castShadow = false;

  // --- Giant alphabet blocks ---
  const addBlock = (letter: string, hex: string, size: number, x: number, y: number, z: number, turn: number) => {
    const map = canvasTexture(256, 256, (c) => {
      c.fillStyle = '#f3e3c3';
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = hex;
      c.lineWidth = 30;
      c.strokeRect(15, 15, 226, 226);
      c.fillStyle = hex;
      c.font = '900 165px "Arial Black", Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(letter, 128, 138);
    });
    const mat = paint(0xffffff);
    mat.map = map;
    const block = add(group, new THREE.BoxGeometry(size, size, size), mat, x, y + size / 2, z);
    block.rotation.y = turn;
    if (y === 0) obstacles.push({ x, z, r: size * 0.62 });
  };
  addBlock('B', '#e5383b', 1.7, -9.6, 0, 4.6, 0.3);
  addBlock('O', '#2f6fed', 1.5, -7.6, 0, 4.4, -0.15);
  addBlock('X', '#18a999', 1.3, -8.6, 1.7, 4.5, 0.5);
  addBlock('?', '#f0569a', 1.6, 7.4, 0, 4.4, -0.35);
  addBlock('!', '#ffb000', 0.9, 6.2, 0, 24.6, 0.6);

  // --- Stacking-ring toy ---
  const ringToy = new THREE.Group();
  ringToy.position.set(10.2, 0, 4.8);
  add(ringToy, new THREE.CylinderGeometry(1.25, 1.35, 0.3, 28), cream, 0, 0.15, 0);
  [red, yellow, teal, blue, pink].forEach((mat, i) => {
    const ring = add(ringToy, new THREE.TorusGeometry(0.88 - i * 0.13, 0.25, 14, 30), mat, 0, 0.55 + i * 0.44, 0);
    ring.rotation.x = Math.PI / 2;
  });
  add(ringToy, new THREE.SphereGeometry(0.34, 18, 14), red, 0, 2.85, 0);
  group.add(ringToy);
  obstacles.push({ x: 10.2, z: 4.8, r: 1.4 });

  // --- Shelf of plush toys whose eyes glow in the dark ---
  const shelf = new THREE.Group();
  shelf.position.set(-11, 0, 22.4);
  shelf.rotation.y = Math.PI / 2;
  for (const y of [0.35, 1.5, 2.65]) add(shelf, new THREE.BoxGeometry(8.4, 0.14, 0.95), shelfWood, 0, y, 0);
  for (const x of [-4.2, 0, 4.2]) add(shelf, new THREE.BoxGeometry(0.16, 2.8, 0.95), shelfWood, x, 1.4, 0);
  const plush = [pink, teal, yellow, blue, red];
  [0.42, 1.57].forEach((y, row) => {
    for (let i = 0; i < 6; i++) {
      const toy = new THREE.Group();
      toy.position.set(-3.5 + i * 1.4 + (i > 2 ? 0.1 : -0.1), y, 0.05);
      toy.rotation.y = Math.sin(i * 7.3 + row * 3) * 0.35;
      const mat = plush[(i + row * 2) % plush.length];
      add(toy, new THREE.SphereGeometry(0.27, 16, 12), mat, 0, 0.24, 0);
      add(toy, new THREE.SphereGeometry(0.24, 16, 12), mat, 0, 0.62, 0.03);
      for (const side of [-1, 1]) {
        add(toy, new THREE.SphereGeometry(0.095, 10, 8), mat, side * 0.18, 0.82, 0);
        add(toy, new THREE.SphereGeometry(0.036, 8, 6), eyes, side * 0.085, 0.66, 0.25).castShadow = false;
      }
      shelf.add(toy);
    }
  });
  group.add(shelf);
  for (let z = 18.8; z <= 26.4; z += 1.2) obstacles.push({ x: -10.9, z, r: 0.75 });

  // --- Loose toys ---
  add(group, new THREE.SphereGeometry(0.55, 24, 18), red, 8.7, 0.55, 20.4);
  add(group, new THREE.TorusGeometry(0.555, 0.07, 8, 28), cream, 8.7, 0.55, 20.4).rotation.set(0.5, 0.4, 0);
  obstacles.push({ x: 8.7, z: 20.4, r: 0.6 });

  return {
    group: root,
    update: createLobbyUpdate(root, group, obstacles),
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

/** Shared by both lobby sets: sinks the props and frees their collision once the fight is won. */
export function createLobbyUpdate(root: THREE.Object3D, props: THREE.Object3D, obstacles: Obstacle[]): LobbySet['update'] {
  const mine = new Set(obstacles);
  return (dt, inFactory, fightAhead, liveObstacles) => {
    root.visible = inFactory;
    const standing = inFactory && fightAhead;
    props.position.y = THREE.MathUtils.damp(props.position.y, standing ? 0 : SUNK_Y, standing ? 30 : 2.2, dt);
    props.visible = props.position.y > SUNK_Y + 0.2;
    const present = liveObstacles.includes(obstacles[0]);
    if (standing && !present) liveObstacles.push(...obstacles);
    if (!standing && present) {
      const others = liveObstacles.filter((o) => !mine.has(o));
      liveObstacles.length = 0;
      liveObstacles.push(...others);
    }
  };
}

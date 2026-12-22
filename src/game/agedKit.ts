/** PROTOTYPE — hand-drawn aged textures plus a small builder that tracks everything it creates. */
import * as THREE from 'three';
import { Surface } from './realisticLook';

type Ctx = CanvasRenderingContext2D;
export type AgedMaps = { map: THREE.Texture; roughnessMap: THREE.Texture; bumpMap: THREE.Texture };

export class AgedKit {
  private readonly owned: { dispose: () => void }[] = [];
  private seed: number;

  constructor(seed = 7) {
    this.seed = seed;
  }

  /** Repeatable random number, so the room looks the same on every visit. */
  rand(min = 0, max = 1): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return min + ((this.seed - 1) / 2147483646) * (max - min);
  }

  own<T extends { dispose: () => void }>(thing: T): T {
    this.owned.push(thing);
    return thing;
  }

  material(params: THREE.MeshPhysicalMaterialParameters, surface: Surface = 'worn'): THREE.MeshPhysicalMaterial {
    const mat = this.own(new THREE.MeshPhysicalMaterial(params));
    mat.userData.surface = surface;
    return mat;
  }

  add(
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material | THREE.Material[],
    x = 0,
    y = 0,
    z = 0,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.own(geo), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  canvas(w: number, h: number, draw: (c: Ctx) => void, color = true): THREE.CanvasTexture {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    draw(el.getContext('2d')!);
    const tex = this.own(new THREE.CanvasTexture(el));
    if (color) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  /** An irregular flake shape. */
  private flake(c: Ctx, x: number, y: number, r: number): void {
    c.beginPath();
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const d = r * this.rand(0.45, 1.1);
      c.lineTo(x + Math.cos(a) * d * 1.2, y + Math.sin(a) * d);
    }
    c.closePath();
    c.fill();
  }

  /**
   * Paint over a base material: chips cluster at the edges, scratches cross the middle.
   * Chips are also rougher and sit lower than the paint.
   */
  agedPaint(size: number, paint: (c: Ctx, size: number) => void, under = '#6b4a30', chips = 1): AgedMaps {
    const flakes: [number, number, number][] = [];
    for (let i = 0; i < 90 * chips; i++) {
      const along = this.rand(0, size);
      const depth = Math.pow(this.rand(), 3) * size * 0.2;
      const side = Math.floor(this.rand(0, 4));
      const x = side < 2 ? along : side === 2 ? depth : size - depth;
      const y = side === 0 ? depth : side === 1 ? size - depth : along;
      flakes.push([x, y, this.rand(1.5, 11) * (size / 512)]);
    }
    for (let i = 0; i < 26 * chips; i++) flakes.push([this.rand(0, size), this.rand(0, size), this.rand(1, 5) * (size / 512)]);
    const scratches = Array.from({ length: 34 }, () => {
      const x = this.rand(0, size);
      const y = this.rand(0, size);
      return [x, y, x + this.rand(-90, 90), y + this.rand(-40, 40), this.rand(0.5, 1.6)];
    });
    const scratch = (c: Ctx, style: string) => {
      c.strokeStyle = style;
      for (const [x1, y1, x2, y2, w] of scratches) {
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
        c.stroke();
      }
    };
    const map = this.canvas(size, size, (c) => {
      paint(c, size);
      // Dirt gathers toward the edges
      const g = c.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size * 0.74);
      g.addColorStop(0, 'rgba(30,18,8,0)');
      g.addColorStop(1, 'rgba(30,18,8,0.55)');
      c.fillStyle = g;
      c.fillRect(0, 0, size, size);
      scratch(c, 'rgba(235,220,200,0.22)');
      c.fillStyle = 'rgba(20,12,6,0.55)';
      for (const [x, y, r] of flakes) this.flake(c, x, y + 1.5, r * 1.16);
      c.fillStyle = under;
      for (const [x, y, r] of flakes) this.flake(c, x, y, r);
    });
    const roughnessMap = this.canvas(size, size, (c) => {
      c.fillStyle = 'rgb(0,96,0)';
      c.fillRect(0, 0, size, size);
      scratch(c, 'rgb(0,170,0)');
      c.fillStyle = 'rgb(0,225,0)';
      for (const [x, y, r] of flakes) this.flake(c, x, y, r);
    }, false);
    const bumpMap = this.canvas(size, size, (c) => {
      c.fillStyle = '#c8c8c8';
      c.fillRect(0, 0, size, size);
      scratch(c, '#8c8c8c');
      c.fillStyle = '#3c3c3c';
      for (const [x, y, r] of flakes) this.flake(c, x, y, r);
    }, false);
    return { map, roughnessMap, bumpMap };
  }

  drawWood(c: Ctx, w: number, h: number, base: string, dark: string): void {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = dark;
    for (let i = 0; i < h / 3; i++) {
      const y = this.rand(0, h);
      const wobble = this.rand(2, 9);
      c.globalAlpha = this.rand(0.05, 0.3);
      c.lineWidth = this.rand(0.5, 2.6);
      c.beginPath();
      for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x * 0.012 + y) * wobble);
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  dispose(): void {
    this.owned.forEach((o) => o.dispose());
  }
}

/** A coiled wire running down from the origin. */
export function springGeometry(length: number, radius: number, wire: number, turns: number): THREE.TubeGeometry {
  const points: THREE.Vector3[] = [];
  const steps = turns * 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(a) * radius, -t * length, Math.sin(a) * radius));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), steps * 2, wire, 8);
}

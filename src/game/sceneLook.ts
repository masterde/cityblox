/** PROTOTYPE — which rendering the game uses: `?look=comic`, `?look=classic`, or realistic by default. */
import type * as THREE from 'three';

export type LookMode = 'realistic' | 'comic' | 'classic';

export function getLookMode(): LookMode {
  const look = new URLSearchParams(window.location.search).get('look');
  return look === 'comic' || look === 'classic' ? look : 'realistic';
}

export interface SceneLook {
  /** Prepares the lit materials under `root`. Safe to call again on the same objects. */
  apply(root: THREE.Object3D): void;
  /** Makes an unlit effect brighter than white so it glows. */
  glow(material: THREE.Material, strength: number): void;
  /** A short lens reaction to a big hit; strength 0..1. */
  hit(strength: number): void;
  setSize(width: number, height: number): void;
  render(dt: number, elapsed: number, focusDistance: number): void;
  dispose(): void;
}

export function replaceOnce(source: string, find: string, replacement: string): string {
  if (!source.includes(find)) throw new Error(`Scene look: shader no longer contains "${find}"`);
  return source.replace(find, () => replacement);
}

/** Shared by both looks: scales an unlit material's output past 1.0. */
export function patchGlow(material: THREE.Material, strength: number): void {
  material.depthWrite = false;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = replaceOnce(
      shader.fragmentShader,
      '#include <opaque_fragment>',
      `outgoingLight *= ${strength.toFixed(2)};\n#include <opaque_fragment>`,
    );
  };
  material.customProgramCacheKey = () => `glow-${strength}`;
  material.needsUpdate = true;
}

/**
 * PROTOTYPE — realistic look. Aged surfaces, soft shadows, a mirrored waxed floor, contact
 * shading, shallow focus and film grading.
 *
 * Mirror image of the room -> scene (HDR) -> contact shading -> lens blur -> glow -> tone map -> grade.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { patchGlow, replaceOnce, SceneLook } from './sceneLook';

const MAX_PIXEL_RATIO = 1.5;

const FULLSCREEN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  }`;

const LensShader = {
  name: 'RealisticLens',
  uniforms: {
    tDiffuse: { value: null },
    tScene: { value: null },
    tAo: { value: null },
    tDepth: { value: null },
    uNear: { value: 1 },
    uFar: { value: 200 },
    uFocus: { value: 24 },
    uTexel: { value: new THREE.Vector2() },
    uMaxBlur: { value: 9 },
  },
  vertexShader: FULLSCREEN_VERTEX,
  fragmentShader: /* glsl */ `
    uniform sampler2D tScene, tAo, tDepth;
    uniform float uNear, uFar, uFocus, uMaxBlur;
    uniform vec2 uTexel;
    varying vec2 vUv;
    float viewDepth( vec2 uv ) {
      float d = texture2D( tDepth, uv ).x;
      return uNear * uFar / ( uFar - d * ( uFar - uNear ) );
    }
    float blurAt( float depth ) {
      return clamp( ( abs( depth - uFocus ) - 5.0 ) / 20.0, 0.0, 1.0 );
    }
    vec3 shaded( vec2 uv ) {
      vec3 c = texture2D( tScene, uv ).rgb;
      float ao = texture2D( tAo, uv ).r;
      float lit = smoothstep( 0.8, 2.0, max( c.r, max( c.g, c.b ) ) );
      return min( c * mix( ao, 1.0, lit ), vec3( 24.0 ) );
    }
    void main() {
      float depth = viewDepth( vUv );
      float blur = blurAt( depth );
      vec3 sum = shaded( vUv );
      float total = 1.0;
      if ( blur > 0.02 ) {
        for ( int i = 1; i < 26; i++ ) {
          float r = sqrt( float( i ) / 25.0 );
          float a = float( i ) * 2.39996;
          vec2 uv = vUv + vec2( cos( a ), sin( a ) ) * r * blur * uMaxBlur * uTexel;
          // A sharp foreground must not smear into the blurred background
          float d = viewDepth( uv );
          float w = d > depth - 0.6 ? 1.0 : blurAt( d );
          sum += shaded( uv ) * w;
          total += w;
        }
      }
      gl_FragColor = vec4( sum / total, 1.0 );
    }`,
};

const FilmShader = {
  name: 'RealisticFilm',
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uPunch: { value: 0 },
  },
  vertexShader: FULLSCREEN_VERTEX,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uPunch;
    varying vec2 vUv;
    float hash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
    void main() {
      vec2 p = vUv - 0.5;
      vec2 split = p * dot( p, p ) * ( 0.004 + uPunch * 0.03 );
      vec3 c = vec3( texture2D( tDiffuse, vUv + split ).r, texture2D( tDiffuse, vUv ).g, texture2D( tDiffuse, vUv - split ).b );
      c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.6 );
      float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
      c = max( mix( vec3( l ), c, 1.12 ), 0.0 );
      c *= mix( vec3( 0.95, 1.0, 1.06 ), vec3( 1.04, 1.0, 0.95 ), smoothstep( 0.05, 0.6, l ) );
      c *= 1.0 - 0.45 * smoothstep( 0.35, 0.85, length( p ) );
      c += ( hash( gl_FragCoord.xy + fract( uTime ) * 61.0 ) - 0.5 ) * 0.028 * ( 1.0 - 0.6 * l );
      gl_FragColor = vec4( c, 1.0 );
    }`,
};

const NOISE = /* glsl */ `
  varying vec3 vRealObject;
  varying vec3 vRealWorld;
  float realHash( vec3 p ) {
    p = fract( p * 0.3183099 + 0.1 );
    p *= 17.0;
    return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) );
  }
  float realNoise( vec3 x ) {
    vec3 i = floor( x ), f = fract( x );
    f = f * f * ( 3.0 - 2.0 * f );
    return mix(
      mix( mix( realHash( i ), realHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( realHash( i + vec3( 0, 1, 0 ) ), realHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
      mix( mix( realHash( i + vec3( 0, 0, 1 ) ), realHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( realHash( i + vec3( 0, 1, 1 ) ), realHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
  }
  vec3 realBump( vec3 n, float h ) {
    vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition );
    vec3 r1 = cross( sy, n ), r2 = cross( n, sx );
    float det = dot( sx, r1 );
    return normalize( abs( det ) * n - sign( det ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 ) );
  }`;

/** How a surface is aged. Set on `material.userData.surface`; anything unset counts as 'worn'. */
export type Surface = 'worn' | 'clean' | 'cloth' | 'plush';

const SURFACE_CODE: Record<Surface, { surface: string; bump: string }> = {
  worn: {
    surface: /* glsl */ `
      float grime = realNoise( vRealObject * 3.1 ) * 0.6 + realNoise( vRealObject * 11.0 ) * 0.4;
      float smudge = realNoise( vRealObject * vec3( 26.0, 7.0, 26.0 ) );
      float tint = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
      diffuseColor.rgb = mix( vec3( tint ), diffuseColor.rgb, 0.86 ) * mix( 0.66, 1.06, grime );
      diffuseColor.rgb *= mix( 0.5, 1.0, smoothstep( -0.05, 0.55, vRealWorld.y + grime * 0.3 ) );
      roughnessFactor = clamp( roughnessFactor + ( grime - 0.5 ) * 0.3 + ( smudge - 0.5 ) * 0.16, 0.06, 1.0 );`,
    bump: 'normal = realBump( normal, realNoise( vRealObject * 21.0 ) * 0.0035 );',
  },
  clean: { surface: '', bump: '' },
  cloth: {
    surface: 'roughnessFactor = max( roughnessFactor, 0.62 );',
    bump: /* glsl */ `
      vec3 weave = sin( vRealObject * 260.0 );
      normal = realBump( normal, ( weave.x * weave.y + weave.z ) * 0.0007 + realNoise( vRealObject * 9.0 ) * 0.012 );`,
  },
  plush: {
    surface: /* glsl */ `
      float pile = realNoise( vRealObject * 46.0 );
      diffuseColor.rgb *= mix( 0.55, 1.12, pile ) * mix( 0.75, 1.0, realNoise( vRealObject * 4.0 ) );
      roughnessFactor = 0.96;`,
    bump: 'normal = realBump( normal, realNoise( vRealObject * 46.0 ) * 0.014 );',
  },
};

/** Softer, cleaner penumbra than the built-in five samples. */
function buildSoftShadowChunk(): string {
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  const taps = /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample[\s\S]*?\) \* 0\.2;/;
  if (!taps.test(chunk)) throw new Error('Realistic look: shadow sampling code not found');
  return chunk.replace(
    taps,
    `shadow = 0.0;
     for ( int i = 0; i < 14; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 14, phi ) * radius, shadowCoord.z ) );
     shadow /= 14.0;`,
  );
}

/** A dim room with one warm ceiling panel and tall cool windows, for believable highlights. */
function createRoomEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const room = new THREE.Scene();
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mats: THREE.Material[] = [];
  const panel = (color: number, strength: number, s: [number, number, number], p: [number, number, number]) => {
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    mat.color.multiplyScalar(strength);
    mats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(...s);
    mesh.position.set(...p);
    room.add(mesh);
  };
  panel(0x2a2624, 0.5, [20, 9, 20], [0, 3, 0]);
  panel(0x4a3a2c, 0.35, [19, 0.1, 19], [0, -1.4, 0]);
  panel(0xffd2a0, 16, [3.4, 0.1, 1.5], [-1.5, 7.2, 1]);
  panel(0xffd2a0, 9, [1.2, 0.1, 5], [5, 7.2, -2]);
  for (const z of [-5, -1.5, 2]) panel(0x9cc3ff, 6, [0.1, 4.2, 1.7], [-9.6, 3.4, z]);
  panel(0xff8a6a, 2.2, [4, 0.8, 0.1], [2, 3, -9.6]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.02);
  pmrem.dispose();
  geo.dispose();
  mats.forEach((m) => m.dispose());
  return target;
}

export class RealisticLook implements SceneLook {
  readonly environment: THREE.Texture;
  private readonly environmentTarget: THREE.WebGLRenderTarget;
  private readonly sceneTarget: THREE.WebGLRenderTarget;
  private readonly mirrorTarget: THREE.WebGLRenderTarget;
  private readonly mirrorCamera = new THREE.PerspectiveCamera();
  private readonly mirrored: THREE.Object3D[] = [];
  private readonly mirrorUniforms = {
    uMirror: { value: null as THREE.Texture | null },
    uMirrorMatrix: { value: new THREE.Matrix4() },
  };
  private readonly gtao: GTAOPass;
  private readonly composer: EffectComposer;
  private readonly lens = new ShaderPass(LensShader);
  private readonly film = new ShaderPass(FilmShader);
  private readonly softShadowChunk = buildSoftShadowChunk();
  private readonly patched = new WeakSet<THREE.Material>();
  private punch = 0;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly scene: THREE.Scene,
    private readonly camera: THREE.PerspectiveCamera,
  ) {
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    this.environmentTarget = createRoomEnvironment(renderer);
    this.environment = this.environmentTarget.texture;

    this.sceneTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: 4,
      depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
    });
    this.mirrorTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.mirrorUniforms.uMirror.value = this.mirrorTarget.texture;

    this.gtao = new GTAOPass(scene, camera, 1, 1);
    this.gtao.setGBuffer(this.sceneTarget.depthTexture!);
    this.gtao.updateGtaoMaterial({ radius: 0.75, distanceExponent: 1.4, thickness: 1.2, scale: 1.35, samples: 12 });
    this.gtao.updatePdMaterial({ radius: 6, samples: 12, rings: 2 });
    this.gtao.output = GTAOPass.OUTPUT.Off; // only its occlusion map is used

    this.composer = new EffectComposer(renderer);
    // ShaderPass clones its uniforms, which would copy these textures
    this.lens.uniforms.tScene.value = this.sceneTarget.texture;
    this.lens.uniforms.tDepth.value = this.sceneTarget.depthTexture;
    this.lens.uniforms.tAo.value = this.gtao.gtaoMap;
    this.composer.addPass(this.lens);
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.2, 0.75, 1.0));
    this.composer.addPass(new OutputPass());
    this.composer.addPass(this.film);
  }

  apply(root: THREE.Object3D): void {
    root.traverse((object) => {
      const { material } = object as THREE.Mesh;
      if (!material) return;
      for (const m of Array.isArray(material) ? material : [material]) this.patch(m, false);
    });
  }

  /** Makes a flat floor at y = 0 mirror the room. Call before `apply` reaches it. */
  addMirrorFloor(mesh: THREE.Mesh): void {
    this.mirrored.push(mesh);
    this.patch(mesh.material as THREE.Material, true);
  }

  private patch(material: THREE.Material, mirror: boolean): void {
    if (!(material instanceof THREE.MeshStandardMaterial) || this.patched.has(material)) return;
    this.patched.add(material);
    const surface = (material.userData.surface as Surface | undefined) ?? 'worn';
    const code = SURFACE_CODE[surface];
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = replaceOnce(
        shader.vertexShader,
        '#include <common>',
        '#include <common>\nvarying vec3 vRealObject;\nvarying vec3 vRealWorld;',
      );
      shader.vertexShader = replaceOnce(
        shader.vertexShader,
        '#include <project_vertex>',
        `#include <project_vertex>
         vRealObject = position;
         vRealWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;`,
      );
      let f = shader.fragmentShader;
      f = replaceOnce(f, '#include <common>', `#include <common>\n${NOISE}`);
      f = replaceOnce(f, '#include <shadowmap_pars_fragment>', this.softShadowChunk);
      if (mirror) {
        Object.assign(shader.uniforms, this.mirrorUniforms);
        f = replaceOnce(f, '#include <common>', '#include <common>\nuniform sampler2D uMirror;\nuniform mat4 uMirrorMatrix;');
        f = replaceOnce(
          f,
          '#include <roughnessmap_fragment>',
          /* glsl */ `#include <roughnessmap_fragment>
          float worn = realNoise( vRealWorld * 0.55 ) * 0.55 + realNoise( vRealWorld * 2.3 ) * 0.3 + realNoise( vRealWorld * 8.0 ) * 0.15;
          diffuseColor.rgb *= mix( 0.62, 1.08, worn );
          roughnessFactor = clamp( roughnessFactor + ( 0.5 - worn ) * 0.5, 0.08, 1.0 );`,
        );
        f = replaceOnce(
          f,
          '#include <opaque_fragment>',
          /* glsl */ `
          vec4 mirrorPos = uMirrorMatrix * vec4( vRealWorld, 1.0 );
          vec2 mirrorUv = mirrorPos.xy / mirrorPos.w + ( normal.xy - normalize( vNormal ).xy ) * 0.06;
          float mirrorLod = 0.6 + roughnessFactor * 5.5;
          float spread = 0.0015 + roughnessFactor * 0.009;
          vec3 mirrorColor = textureLod( uMirror, mirrorUv, mirrorLod ).rgb * 0.4;
          for ( int i = 0; i < 6; i ++ ) {
            float a = float( i ) * 1.0472 + 0.4;
            mirrorColor += textureLod( uMirror, mirrorUv + vec2( cos( a ), sin( a ) * 1.7 ) * spread, mirrorLod ).rgb * 0.1;
          }
          float facing = saturate( dot( normal, geometryViewDir ) );
          float gloss = 1.0 - smoothstep( 0.15, 0.85, roughnessFactor );
          outgoingLight += mirrorColor * ( 0.1 + 0.9 * pow( 1.0 - facing, 4.0 ) ) * gloss * 1.6;
          #include <opaque_fragment>`,
        );
      } else if (code.surface) {
        f = replaceOnce(f, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${code.surface}`);
        f = replaceOnce(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${code.bump}`);
      }
      shader.fragmentShader = f;
    };
    material.customProgramCacheKey = () => `real-${mirror ? 'mirror' : surface}`;
    material.needsUpdate = true;
  }

  glow(material: THREE.Material, strength: number): void {
    patchGlow(material, strength);
  }

  hit(strength: number): void {
    this.punch = Math.max(this.punch, strength);
  }

  setSize(width: number, height: number): void {
    const ratio = Math.min(this.renderer.getPixelRatio(), MAX_PIXEL_RATIO);
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    this.sceneTarget.setSize(w, h);
    this.mirrorTarget.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    this.gtao.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(width, height);
    this.lens.uniforms.uTexel.value.set(1 / w, 1 / h);
    this.lens.uniforms.uMaxBlur.value = h * 0.0085;
  }

  /** Renders the room as seen from below the floor. */
  private renderMirror(): void {
    const { camera, mirrorCamera } = this;
    camera.updateMatrixWorld();
    const eye = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
    const ahead = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld);
    const up = new THREE.Vector3(0, 1, 0).transformDirection(camera.matrixWorld);
    mirrorCamera.position.set(eye.x, -eye.y, eye.z);
    // Mirroring flips handedness, so the image comes out flipped left to right; the matrix below accounts for it
    mirrorCamera.up.set(-up.x, up.y, -up.z).negate();
    mirrorCamera.lookAt(eye.x + ahead.x, -(eye.y + ahead.y), eye.z + ahead.z);
    mirrorCamera.updateMatrixWorld();
    mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);

    this.mirrorUniforms.uMirrorMatrix.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(mirrorCamera.projectionMatrix)
      .multiply(mirrorCamera.matrixWorldInverse);

    // Tilt the near plane onto the floor so nothing below it is drawn (Lengyel's oblique clipping)
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.02).applyMatrix4(mirrorCamera.matrixWorldInverse);
    const clip = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = mirrorCamera.projectionMatrix.elements;
    const q = new THREE.Vector4(
      (Math.sign(clip.x) + e[8]) / e[0],
      (Math.sign(clip.y) + e[9]) / e[5],
      -1,
      (1 + e[10]) / e[14],
    );
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x;
    e[6] = clip.y;
    e[10] = clip.z + 1;
    e[14] = clip.w;
    mirrorCamera.projectionMatrixInverse.copy(mirrorCamera.projectionMatrix).invert();

    const shown = this.mirrored.map((m) => m.visible);
    this.mirrored.forEach((m) => (m.visible = false));
    this.renderer.setRenderTarget(this.mirrorTarget);
    this.renderer.render(this.scene, mirrorCamera);
    this.mirrored.forEach((m, i) => (m.visible = shown[i]));
  }

  render(dt: number, elapsed: number, focusDistance: number): void {
    const { renderer } = this;
    this.punch = Math.max(0, this.punch - dt * 4.5);
    this.film.uniforms.uPunch.value = this.punch;
    this.film.uniforms.uTime.value = elapsed;
    this.lens.uniforms.uNear.value = this.camera.near;
    this.lens.uniforms.uFar.value = this.camera.far;
    this.lens.uniforms.uFocus.value = focusDistance;

    this.renderMirror();
    // The mirror pass already drew this frame's shadow maps
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.sceneTarget);
    renderer.render(this.scene, this.camera);
    renderer.shadowMap.autoUpdate = true;
    this.gtao.render(renderer, this.sceneTarget, this.sceneTarget, dt, false);
    renderer.setRenderTarget(null);
    this.composer.render(dt);
  }

  dispose(): void {
    this.environmentTarget.dispose();
    this.sceneTarget.dispose();
    this.mirrorTarget.dispose();
    this.gtao.dispose();
    this.composer.passes.forEach((pass) => pass.dispose());
    this.composer.dispose();
  }
}

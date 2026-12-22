/**
 * PROTOTYPE — inked comic look. Open the game with `?look=comic`.
 *
 * Scene (banded light + rim) -> ink lines from depth -> glow -> tone map -> edge smoothing -> grade.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { patchGlow, replaceOnce, SceneLook } from './sceneLook';

const FULLSCREEN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  }`;

/** Draws ink where the depth buffer bends (creases) or jumps (silhouettes). */
class InkPass extends Pass {
  private readonly material = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      tDepth: { value: null },
      uTexel: { value: new THREE.Vector2() },
      uRange: { value: 1 },
      uWorldPerPixel: { value: 0.01 },
      uPixelRatio: { value: 1 },
      uInk: { value: new THREE.Color(0x07040f) },
    },
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse, tDepth;
      uniform vec2 uTexel;
      uniform float uRange, uWorldPerPixel, uPixelRatio;
      uniform vec3 uInk;
      varying vec2 vUv;
      float viewDepth( vec2 px ) { return texture2D( tDepth, vUv + px * uTexel ).x * uRange; }
      // Orthographic depth is linear, so the second difference is zero on every flat surface.
      float bend( float r, float centre ) {
        float h = abs( viewDepth( vec2( r, 0.0 ) ) + viewDepth( vec2( -r, 0.0 ) ) - 2.0 * centre );
        float v = abs( viewDepth( vec2( 0.0, r ) ) + viewDepth( vec2( 0.0, -r ) ) - 2.0 * centre );
        return max( h, v );
      }
      void main() {
        vec4 scene = texture2D( tDiffuse, vUv );
        float centre = viewDepth( vec2( 0.0 ) );
        float fine = max( 1.0, 0.6 * uPixelRatio ), bold = max( 1.0, 1.35 * uPixelRatio );
        float crease = smoothstep( 0.9, 1.8, bend( fine, centre ) / ( uWorldPerPixel * fine ) );
        float outline = smoothstep( 0.14, 0.3, bend( bold, centre ) );
        gl_FragColor = vec4( mix( scene.rgb, uInk, max( crease * 0.7, outline ) ), scene.a );
      }`,
    depthTest: false,
    depthWrite: false,
  });
  private readonly quad = new FullScreenQuad(this.material);

  constructor(private readonly camera: THREE.OrthographicCamera) {
    super();
  }

  override setSize(width: number, height: number): void {
    this.material.uniforms.uTexel.value.set(1 / width, 1 / height);
  }

  override render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget,
  ): void {
    const u = this.material.uniforms;
    u.tDiffuse.value = readBuffer.texture;
    u.tDepth.value = readBuffer.depthTexture;
    u.uRange.value = this.camera.far - this.camera.near;
    u.uWorldPerPixel.value = (this.camera.top - this.camera.bottom) * u.uTexel.value.y;
    u.uPixelRatio.value = renderer.getPixelRatio();
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  override dispose(): void {
    this.material.dispose();
    this.quad.dispose();
  }
}

const GradeShader = {
  name: 'ComicGrade',
  uniforms: {
    tDiffuse: { value: null },
    uPixelRatio: { value: 1 },
    uTime: { value: 0 },
    uPunch: { value: 0 },
    uAspect: { value: 1 },
  },
  vertexShader: FULLSCREEN_VERTEX,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uPixelRatio, uTime, uPunch, uAspect;
    varying vec2 vUv;
    float luma( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }
    float hash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
    void main() {
      vec2 fromCentre = vUv - 0.5;
      // Big hits split the colours outwards for a moment.
      vec2 split = fromCentre * uPunch * 0.012;
      vec3 c = vec3( texture2D( tDiffuse, vUv + split ).r, texture2D( tDiffuse, vUv ).g, texture2D( tDiffuse, vUv - split ).b );

      c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.35 );
      c = max( mix( vec3( luma( c ) ), c, 1.16 ), 0.0 );
      float l = luma( c );
      c += vec3( 0.014, 0.004, 0.04 ) * ( 1.0 - smoothstep( 0.0, 0.3, l ) );

      // Printed dots live only in the half-shade.
      vec2 grid = mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * gl_FragCoord.xy / ( 5.0 * uPixelRatio );
      float dots = 1.0 - smoothstep( 0.26, 0.40, length( fract( grid ) - 0.5 ) );
      float halfShade = smoothstep( 0.05, 0.12, l ) * ( 1.0 - smoothstep( 0.2, 0.36, l ) );
      c *= 1.0 - 0.13 * dots * halfShade;

      float edge = length( fromCentre * vec2( mix( 1.0, uAspect, 0.35 ), 1.0 ) );
      c *= 1.0 - 0.6 * smoothstep( 0.32, 0.85, edge );
      c += ( hash( gl_FragCoord.xy + fract( uTime ) * 61.0 ) - 0.5 ) * 0.022;
      gl_FragColor = vec4( c, 1.0 );
    }`,
};

const RE_DIRECT = 'void RE_Direct_Physical(';
const SMOOTH_DIFFUSE = 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );';
const BANDED_DIFFUSE = /* glsl */ `
  float facing = dot( geometryNormal, directLight.direction );
  float dotNL = 0.5 * smoothstep( 0.19, 0.23, facing ) + 0.5 * smoothstep( 0.5, 0.54, facing );`;

function buildBandedLightChunk(): string {
  const chunk = THREE.ShaderChunk.lights_physical_pars_fragment;
  const start = chunk.indexOf(RE_DIRECT);
  if (start < 0) throw new Error('Comic look: RE_Direct_Physical not found');
  return chunk.slice(0, start) + replaceOnce(chunk.slice(start), SMOOTH_DIFFUSE, BANDED_DIFFUSE);
}

export class ComicLook implements SceneLook {
  readonly rimColor = new THREE.Color(0x58c8ff);
  private readonly composer: EffectComposer;
  private readonly grade: ShaderPass;
  private readonly bandedLightChunk = buildBandedLightChunk();
  private readonly patched = new WeakSet<THREE.Material>();
  private readonly uniforms = {
    uComicRim: { value: this.rimColor },
    uComicRimStrength: { value: 0.85 },
  };
  private punch = 0;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.OrthographicCamera,
  ) {
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
    });
    this.composer = new EffectComposer(renderer, target);
    this.composer.addPass(new RenderPass(scene, camera));
    this.composer.addPass(new InkPass(camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.55, 1.0));
    this.composer.addPass(new OutputPass());
    this.composer.addPass(new FXAAPass());
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);
  }

  /** Switches lit materials to banded light and adds the rim. Safe to call again on the same objects. */
  apply(root: THREE.Object3D): void {
    root.traverse((object) => {
      const { material } = object as THREE.Mesh;
      if (!material) return;
      for (const m of Array.isArray(material) ? material : [material]) this.patch(m);
    });
  }

  private patch(material: THREE.Material): void {
    if (!(material instanceof THREE.MeshStandardMaterial) || this.patched.has(material)) return;
    this.patched.add(material);
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      let fragment = replaceOnce(
        shader.fragmentShader,
        '#include <lights_physical_pars_fragment>',
        `${this.bandedLightChunk}\nuniform vec3 uComicRim;\nuniform float uComicRimStrength;`,
      );
      // Emissive levels were set for a renderer without glow
      fragment = replaceOnce(
        fragment,
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 0.55;',
      );
      fragment = replaceOnce(
        fragment,
        '#include <opaque_fragment>',
        /* glsl */ `
        float comicEdge = smoothstep( 0.64, 0.72, 1.0 - saturate( dot( normal, geometryViewDir ) ) );
        outgoingLight += uComicRim * uComicRimStrength * comicEdge * smoothstep( 0.05, 0.3, normal.x );
        #include <opaque_fragment>`,
      );
      shader.fragmentShader = fragment;
    };
    material.customProgramCacheKey = () => 'comic';
    material.needsUpdate = true;
  }

  /** Makes an unlit effect brighter than white so it glows, and keeps ink off it. */
  glow(material: THREE.Material, strength: number): void {
    patchGlow(material, strength);
  }

  /** A short colour split; strength 0..1. */
  hit(strength: number): void {
    this.punch = Math.max(this.punch, strength);
  }

  setSize(width: number, height: number): void {
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(width, height);
    this.grade.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
    this.grade.uniforms.uAspect.value = width / height;
  }

  render(dt: number, elapsed: number): void {
    this.punch = Math.max(0, this.punch - dt * 4.5);
    this.grade.uniforms.uPunch.value = this.punch;
    this.grade.uniforms.uTime.value = elapsed;
    this.composer.render(dt);
  }

  dispose(): void {
    this.composer.passes.forEach((pass) => pass.dispose());
    this.composer.dispose();
  }
}

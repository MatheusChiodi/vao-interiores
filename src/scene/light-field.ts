import {
  BackSide, BoxGeometry, Color, CubeCamera, EquirectangularReflectionMapping, HalfFloatType, LinearFilter,
  Mesh, NoBlending, OrthographicCamera, PlaneGeometry, PMREMGenerator, SRGBColorSpace, Scene, ShaderMaterial,
  Texture, TextureLoader, Vector3, WebGLCubeRenderTarget, WebGLRenderTarget, type WebGLRenderer,
} from 'three';
import ranges from './light-ranges.json';
import type { Day } from './day';

/**
 * Light is linear, so the indirect light of any hour is a weighted sum of a few
 * path traced layers: white sky, five sun positions and the lamps. Each layer
 * has a lightmap for the room and a panorama for the reflections. Both sums run
 * on the GPU, only when the hour changes.
 */
const LAYERS = ['sky', 's0', 's1', 's2', 's3', 's4', 'lamp'] as const;
const COUNT = LAYERS.length;

const sum = (sample: (i: number) => string) =>
  Array.from({ length: COUNT }, (_, i) => `color += weight[${i}] * ${sample(i)};`).join('\n');

export class LightField {
  readonly lightMap: WebGLRenderTarget;
  environment!: WebGLCubeRenderTarget;
  private readonly weights = Array.from({ length: COUNT }, () => new Vector3());
  private readonly flatScene = new Scene();
  private readonly flatCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly cubeMesh: Mesh<BoxGeometry, ShaderMaterial>;
  private readonly cubeCamera: CubeCamera;
  private readonly layers: WebGLCubeRenderTarget[] = [];
  private readonly previous = new Float32Array(COUNT * 3);

  static async load(renderer: WebGLRenderer, size: number) {
    const loader = new TextureLoader();
    const suffix = size < 1024 ? '-p' : '';
    const [maps, panoramas] = await Promise.all([
      Promise.all(LAYERS.map((name) => loader.loadAsync(`/light/lm-${name}${suffix}.webp`))),
      Promise.all(LAYERS.map((name) => loader.loadAsync(`/light/env-${name}.webp`))),
    ]);
    return new LightField(renderer, size, maps, panoramas);
  }

  private constructor(private renderer: WebGLRenderer, size: number, maps: Texture[], panoramas: Texture[]) {
    this.lightMap = new WebGLRenderTarget(size, size, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter });
    this.lightMap.texture.channel = 1;
    maps.forEach((map) => {
      map.flipY = false;
      map.generateMipmaps = false;
      map.minFilter = LinearFilter;
      map.needsUpdate = true;
    });
    const flat = new ShaderMaterial({
      uniforms: { maps: { value: maps }, weight: { value: this.weights }, range: { value: LAYERS.map((name) => ranges.lm[name]) } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D maps[${COUNT}];
        uniform vec3 weight[${COUNT}];
        uniform float range[${COUNT}];
        vec3 decode(vec3 v) { return v * v * v; }
        void main() {
          vec3 color = vec3(0.0);
          ${sum((i) => `range[${i}] * decode(texture2D(maps[${i}], vUv).rgb)`)}
          color = mix(vec3(dot(color, vec3(0.2126, 0.7152, 0.0722))), color, 0.72);
          gl_FragColor = vec4(color * ${Math.PI.toFixed(6)}, 1.0);
        }`,
      depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false,
    });
    this.flatScene.add(new Mesh(new PlaneGeometry(2, 2), flat));
    (this.flatScene.children[0] as Mesh).frustumCulled = false;

    // Each panorama is prefiltered once. Prefiltering is linear too, so the results can be summed.
    const generator = new PMREMGenerator(renderer);
    const source = panoramas[0].image as HTMLImageElement;
    const expand = this.panoramaTarget(source.width, source.height);
    LAYERS.forEach((name, i) => {
      expand.draw(panoramas[i], ranges.env[name]);
      this.layers.push(generator.fromEquirectangular(expand.target.texture));
      panoramas[i].dispose();
    });
    this.environment = generator.fromEquirectangular(expand.target.texture);
    generator.dispose();
    expand.target.dispose();

    const cube = new ShaderMaterial({
      uniforms: { maps: { value: this.layers.map((layer) => layer.texture) }, weight: { value: this.weights }, lod: { value: 0 } },
      vertexShader: `varying vec3 vDirection; void main() { vDirection = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec3 vDirection;
        uniform samplerCube maps[${COUNT}];
        uniform vec3 weight[${COUNT}];
        uniform float lod;
        void main() {
          vec3 direction = vec3(CUBE_FLIP * vDirection.x, vDirection.yz);
          vec3 color = vec3(0.0);
          ${sum((i) => `textureLod(maps[${i}], direction, lod).rgb`)}
          gl_FragColor = vec4(color, 1.0);
        }`,
      defines: { CUBE_FLIP: '1.0' },
      side: BackSide, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false,
    });
    this.cubeMesh = new Mesh(new BoxGeometry(5, 5, 5), cube);
    this.cubeCamera = new CubeCamera(1, 10, this.environment);
  }

  private panoramaTarget(width: number, height: number) {
    const target = new WebGLRenderTarget(width, height, { type: HalfFloatType, depthBuffer: false });
    target.texture.mapping = EquirectangularReflectionMapping;
    const material = new ShaderMaterial({
      uniforms: { map: { value: null as Texture | null }, range: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'varying vec2 vUv; uniform sampler2D map; uniform float range; void main() { vec3 v = texture2D(map, vUv).rgb; gl_FragColor = vec4(v * v * v * range, 1.0); }',
      depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false,
    });
    const scene = new Scene();
    const quad = new Mesh(new PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    scene.add(quad);
    return {
      target,
      draw: (map: Texture, range: number) => {
        material.uniforms.map.value = map;
        material.uniforms.range.value = range;
        this.renderer.setRenderTarget(target);
        this.renderer.render(scene, this.flatCamera);
        this.renderer.setRenderTarget(null);
      },
    };
  }

  /** Returns true when the light actually changed. */
  update(day: Day, bounce: Color, presence: number) {
    const set = (i: number, color: { r: number; g: number; b: number }, scale: number) =>
      this.weights[i].set(color.r * bounce.r, color.g * bounce.g, color.b * bounce.b).multiplyScalar(scale);
    set(0, day.sky, 0.92 + 0.08 * presence);
    day.weights.forEach((weight, i) => set(i + 1, day.sun, weight * presence));
    // Balanced towards tungsten, as a camera would at night.
    set(6, { r: 0.8, g: 1.06, b: 1.6 }, day.lamps);

    let change = 0;
    let total = 1e-4;
    this.weights.forEach((weight, i) => {
      [weight.x, weight.y, weight.z].forEach((value, k) => {
        change += Math.abs(value - this.previous[i * 3 + k]);
        total += value;
      });
    });
    if (change / total < 0.002) return false;
    this.weights.forEach((weight, i) => weight.toArray(this.previous, i * 3));

    const { renderer, environment, cubeMesh, cubeCamera } = this;
    renderer.setRenderTarget(this.lightMap);
    renderer.render(this.flatScene, this.flatCamera);
    renderer.setRenderTarget(null);
    environment.texture.mipmaps.forEach((_, lod) => {
      cubeMesh.material.uniforms.lod.value = lod;
      cubeCamera.activeMipmapLevel = lod;
      const size = environment.width >> lod;
      environment.viewport.set(0, 0, size, size);
      cubeCamera.update(renderer, cubeMesh as unknown as Scene);
    });
    environment.viewport.set(0, 0, environment.width, environment.height);
    return true;
  }

  dispose() {
    this.lightMap.dispose();
    this.environment.dispose();
    this.layers.forEach((layer) => layer.dispose());
  }
}

export const colorTexture = (texture: Texture) => {
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

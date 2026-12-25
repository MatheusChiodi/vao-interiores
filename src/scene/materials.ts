import {
  Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, ShaderChunk, SRGBColorSpace, Vector3,
  type Texture, type WebGLProgramParametersWithUniforms,
} from 'three';

/** Room box and the point where the panoramas were captured, for parallax-correct reflections. */
const ROOM_MIN = new Vector3(-3.05, 0, -2.6);
const ROOM_MAX = new Vector3(3, 2.9, 4.6);
const PROBE = new Vector3(0.1, 1.25, 0.45);

let patched = false;

/**
 * Two global changes to the shadow filter: a wider disk with more taps, for the
 * soft edge the sun has indoors, and darkness outside the shadow frustum. The
 * frustum is fitted to the window, so whatever it does not see gets no sun.
 */
export const patchShadows = (taps: number) => {
  if (patched) return;
  patched = true;
  const chunk = ShaderChunk.shadowmap_pars_fragment;
  const start = chunk.indexOf('shadow = (', chunk.indexOf('5 samples using Vogel'));
  const endMark = ') * 0.2;';
  const end = chunk.indexOf(endMark, start) + endMark.length;
  if (start < 0 || end < endMark.length) return;
  const loop = `
    shadow = 0.0;
    for ( int i = 0; i < ${taps}; i ++ ) {
      shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, ${taps}, phi ) * radius, shadowCoord.z ) );
    }
    shadow /= ${taps}.0;`;
  const head = chunk.slice(0, start);
  const flag = head.lastIndexOf('float shadow = 1.0;');
  ShaderChunk.shadowmap_pars_fragment =
    head.slice(0, flag) + 'float shadow = 0.0;' + head.slice(flag + 'float shadow = 1.0;'.length) + loop + chunk.slice(end);
};

const boxProjection = (shader: WebGLProgramParametersWithUniforms) => {
  shader.uniforms.roomMin = { value: ROOM_MIN };
  shader.uniforms.roomMax = { value: ROOM_MAX };
  shader.uniforms.probe = { value: PROBE };
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vRoomPosition;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvRoomPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <envmap_physical_pars_fragment>',
    `varying vec3 vRoomPosition;
     uniform vec3 roomMin; uniform vec3 roomMax; uniform vec3 probe;
     vec3 insideRoom(vec3 direction) {
       vec3 first = (roomMax - vRoomPosition) / direction;
       vec3 second = (roomMin - vRoomPosition) / direction;
       vec3 far = max(first, second);
       return normalize(vRoomPosition + direction * min(min(far.x, far.y), far.z) - probe);
     }
     ${ShaderChunk.envmap_physical_pars_fragment.replace(
       'vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec',
       'reflectVec = insideRoom(reflectVec);\nvec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec'
     )}`
  );
};

/** Lamp light is already in the baked maps, so the live spot only touches the furniture. */
export const lightsWithoutLamp = ShaderChunk.lights_fragment_begin.replace(
  '#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )',
  '#if 0'
);

/** Room surfaces: indirect and lamp light come from the baked maps, the sun is live. */
const bakedLighting = (shader: WebGLProgramParametersWithUniforms) => {
  boxProjection(shader);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <lights_fragment_begin>', lightsWithoutLamp)
    .replace(
      '#include <lights_fragment_maps>',
      ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')
    );
};

export const tile = (texture: Texture, repeat: number, color = false, anisotropy = 8) => {
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.setScalar(repeat);
  texture.anisotropy = anisotropy;
  if (color) texture.colorSpace = SRGBColorSpace;
  return texture;
};

export interface Maps {
  floorDiff: Texture; floorNor: Texture; floorArm: Texture;
  wallDiff: Texture; wallNor: Texture;
  linenDiff: Texture; linenNor: Texture;
  boucleDiff: Texture; boucleNor: Texture;
  sofaAo: Texture;
}

export const createMaterials = (maps: Maps, lightMap: Texture, anisotropy: number) => {
  tile(maps.floorDiff, 0.25, true, anisotropy);
  tile(maps.floorNor, 0.25, false, anisotropy);
  tile(maps.floorArm, 0.25, false, anisotropy);
  tile(maps.wallDiff, 1 / 2.4, true);
  tile(maps.wallNor, 1 / 2.4);
  tile(maps.linenDiff, 3.2, true);
  tile(maps.linenNor, 3.2);
  tile(maps.boucleDiff, 2.6, true, anisotropy);
  tile(maps.boucleNor, 2.6, false, anisotropy);
  maps.sofaAo.flipY = false;
  maps.sofaAo.channel = 1;

  const floor = new MeshStandardMaterial({
    map: maps.floorDiff, normalMap: maps.floorNor, roughnessMap: maps.floorArm, roughness: 1, lightMap,
  });
  floor.normalScale.setScalar(0.38);
  floor.onBeforeCompile = bakedLighting;

  const wall = new MeshStandardMaterial({ map: maps.wallDiff, normalMap: maps.wallNor, roughness: 0.94, lightMap });
  wall.normalScale.setScalar(0.55);
  wall.onBeforeCompile = bakedLighting;

  const ceiling = new MeshStandardMaterial({ roughness: 0.97, lightMap });
  ceiling.onBeforeCompile = bakedLighting;

  const fabric = (color: string, ao = false) => {
    const material = new MeshPhysicalMaterial({
      color, map: maps.linenDiff, normalMap: maps.linenNor, roughness: 0.95, sheen: 0.35, sheenRoughness: 0.6,
      sheenColor: new Color('#fff4e2'),
      aoMap: ao ? maps.sofaAo : null, aoMapIntensity: 0.95,
    });
    material.normalScale.setScalar(0.9);
    return material;
  };

  const wood = new MeshStandardMaterial({ map: maps.floorDiff, color: '#c9b397', roughness: 0.48 });
  const frame = new MeshStandardMaterial({ map: maps.floorDiff, color: '#a69078', roughness: 0.5 });
  const metal = new MeshStandardMaterial({ color: '#1f1c19', metalness: 0.9, roughness: 0.42 });

  /** Sheer linen glows when the sun or the sky is behind it. */
  const curtainGlow = { value: new Color() };
  const curtain = new MeshStandardMaterial({ map: maps.linenDiff, normalMap: maps.linenNor, roughness: 0.95, side: DoubleSide });
  curtain.onBeforeCompile = (shader) => {
    shader.uniforms.glow = curtainGlow;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 glow;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float facing = abs((inverse(mat3(viewMatrix)) * normal).x);
         totalEmissiveRadiance += diffuseColor.rgb * glow * (0.25 + 0.75 * facing * facing);`
      );
  };

  /** Linen shade: brightest at the height of the bulb. */
  const shadeGlow = { value: new Color() };
  const shade = new MeshStandardMaterial({ map: maps.linenDiff, normalMap: maps.linenNor, color: '#fbf3e2', roughness: 0.95, side: DoubleSide });
  shade.onBeforeCompile = (shader) => {
    shader.uniforms.glow = shadeGlow;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vHeight;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeight = position.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vHeight; uniform vec3 glow; uniform float bulbHeight;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float d = (vHeight - bulbHeight) / 0.13;
         totalEmissiveRadiance += diffuseColor.rgb * glow * (0.3 + 0.7 * exp(-d * d));`
      );
    shader.uniforms.bulbHeight = bulbHeight;
  };
  const bulbHeight = { value: 1.42 };
  const bulb = new MeshStandardMaterial({ color: '#fff3dd', roughness: 0.4 });

  /** Rug: flat weave lit like the floor, unrolled in the vertex shader. */
  const unroll = { value: 1 };
  const rugUv = { value: new Vector3() };
  const rug = new MeshStandardMaterial({
    map: maps.boucleDiff, normalMap: maps.boucleNor, roughness: 1, side: DoubleSide,
  });
  rug.normalScale.setScalar(1.3);

  return {
    floor, wall, ceiling, wood, frame, metal, curtain, shade, bulb, rug,
    sofa: fabric('#e0d5c0', true), armchair: fabric('#75845f'), pillowA: fabric('#8a7355'), pillowB: fabric('#6f7d5a'),
    curtainGlow, shadeGlow, bulbHeight, unroll, rugUv,
  };
};

export type Materials = ReturnType<typeof createMaterials>;

/** Vertex code that winds the part of the rug past `unroll` into a spiral. */
export const unrollVertex = /* glsl */ `
  uniform float unroll;
  void rollUp(inout vec3 p, inout vec3 n) {
    const float WIDTH = 3.2;
    const float THICK = 0.017;
    float laid = unroll * WIDTH;
    float along = p.x + WIDTH * 0.5 - laid;
    if (along <= 0.0) return;
    float left = WIDTH - laid;
    float outer = sqrt(left * THICK / 3.14159265 + 0.0014);
    float radius = sqrt(max(outer * outer - along * THICK / 3.14159265, 0.0009));
    float angle = (outer - radius) * 6.2831853 / THICK;
    float r = radius - p.y;
    p.x = laid - WIDTH * 0.5 + r * sin(angle);
    p.y = outer - r * cos(angle);
    n = vec3(n.x * cos(angle) - n.y * sin(angle), n.x * sin(angle) + n.y * cos(angle), n.z);
  }`;

export const patchUnroll = (shader: WebGLProgramParametersWithUniforms, unroll: { value: number }) => {
  shader.uniforms.unroll = unroll;
  shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${unrollVertex}`);
  shader.vertexShader = shader.vertexShader.includes('#include <beginnormal_vertex>') && shader.vertexShader.includes('#include <defaultnormal_vertex>')
    ? shader.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 rolled = position; rollUp(rolled, objectNormal);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 unusedNormal = vec3(0.0, 1.0, 0.0); rollUp(transformed, unusedNormal);')
    : shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 unusedNormal = vec3(0.0, 1.0, 0.0); rollUp(transformed, unusedNormal);');
};

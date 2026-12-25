import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  BoxGeometry, BufferAttribute, Color, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  MultiplyBlending, NoColorSpace, Object3D, PerspectiveCamera, PlaneGeometry, RGBADepthPacking, SpotLight, SRGBColorSpace, TextureLoader, Vector3,
  type BufferGeometry, type Texture,
} from 'three';
import layout from './layout.json';
import floorUv from './floor-uv.json';
import { quality } from '../lib/device';
import { getPalette, subscribePalette } from '../lib/palette';
import { Day } from './day';
import type { LightField } from './light-field';
import { createMaterials, lightsWithoutLamp, patchUnroll, type Maps, type Materials } from './materials';
import { paletteTints, type Tints } from './palettes';
import type { Frame, Story } from './story';

const high = quality === 'high';
const RAD = Math.PI / 180;
const textures = {
  floorDiff: 'floor_diff', floorNor: 'floor_nor', floorArm: 'floor_arm', wallDiff: 'wall_diff', wallNor: 'wall_nor',
  linenDiff: 'linen_diff', linenNor: 'linen_nor', boucleDiff: 'boucle_diff', boucleNor: 'boucle_nor', sofaAo: 'sofa_ao',
  art: 'art', outsideDay: 'fora_dia', outsideNight: 'fora_noite',
} as const;
const contact = ['sofa', 'armchair', 'table', 'side', 'plant', 'lamp'] as const;
const contactSize = { sofa: 3.2, armchair: 1.8, table: 2, side: 1, plant: 1.3, lamp: 0.8 };
const urls = [
  ...Object.values(textures).map((name) => `/textures/${name}.webp`),
  ...contact.map((name) => `/textures/ao_${name}.webp`),
];
const model = (name: string) => `/models/${name}.glb`;
const models = [
  'sala', 'livros', 'modern_arm_chair_01', 'modern_coffee_table_01', 'side_table_tall_01', 'modern_ceiling_lamp_01',
  'potted_plant_01', 'ceramic_vase_01', 'hanging_picture_frame_01',
].map(model);

type Place = [number, number, number, number];
const places = layout as unknown as Record<string, Place>;

/** Lowered with care, touches the floor with one side first, then rests. */
interface Piece {
  object: Object3D;
  group: keyof Frame['arrive'];
  /** Slice of the group's progress this piece uses. */
  from: number;
  to: number;
  height: number;
  tilt: [number, number];
  rest: Vector3;
  turn: number;
  shadow?: Mesh<PlaneGeometry, MeshBasicMaterial>;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const settle = (piece: Piece, progress: number) => {
  const p = clamp01((progress - piece.from) / (piece.to - piece.from));
  piece.object.visible = p > 0;
  const carry = clamp01(p / 0.8);
  const land = clamp01((p - 0.8) / 0.2);
  const lowered = 1 - (1 - carry) ** 2.4;
  const held = Math.min(0.045, piece.height * 0.12);
  const y = (piece.height - held) * (1 - lowered) + held * (1 - land * land);
  const lean = (1 - land * land) * (0.35 + 0.65 * (1 - lowered));
  piece.object.position.set(piece.rest.x, piece.rest.y + y, piece.rest.z);
  piece.object.rotation.set(piece.tilt[0] * lean, piece.turn + (1 - lowered) * 0.16, piece.tilt[1] * lean);
  if (piece.shadow) {
    const strength = Math.exp(-y * 5) * clamp01(p * 3);
    piece.shadow.material.opacity = strength;
    piece.shadow.visible = strength > 0.01;
  }
};

const useAssets = () => {
  const loaded = useLoader(TextureLoader, urls);
  const gltf = useGLTF(models, false, true);
  return { loaded, gltf };
};

const occluder = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });

const build = (loaded: Texture[], scenes: Group[], light: LightField, anisotropy: number) => {
  const names = Object.keys(textures);
  const maps = Object.fromEntries(names.map((name, i) => [name, loaded[i]])) as unknown as Maps &
    Record<'art' | 'outsideDay' | 'outsideNight', Texture>;
  const materials = createMaterials(maps, light.lightMap.texture, anisotropy);
  const root = new Group();
  const pieces: Piece[] = [];
  const [sala, books, armchair, table, side, pendant, plant, vase, picture] = scenes.map((scene) => scene.clone(true));

  const byName: Record<string, Materials[keyof Materials] | undefined> = {
    floor: materials.floor, wall: materials.wall, ceil: materials.ceiling, wood: materials.wood, frame: materials.frame,
    metal: materials.metal, sheer: materials.curtain, shade: materials.shade, bulb: materials.bulb, rug: materials.rug, fabric: materials.sofa,
  };
  const part: Record<string, Object3D> = {};
  ['shell', 'frame', 'curtain', 'rail', 'sofa', 'pillow0', 'pillow1', 'lamp', 'rug'].forEach((name) => {
    part[name] = sala.getObjectByName(name)!;
  });
  sala.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    node.material = byName[(node.material as MeshStandardMaterial).name] ?? node.material;
    node.castShadow = node.receiveShadow = true;
  });
  // Meshopt stores positions as integers plus a node transform. Bake it back to metres,
  // so the nodes are free to move and the shaders can rely on real units.
  sala.updateMatrixWorld(true);
  sala.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const geometry = (node.geometry as BufferGeometry).clone();
    (['position', 'normal'] as const).forEach((name) => {
      const source = geometry.attributes[name];
      const values = new Float32Array(source.count * 3);
      for (let i = 0; i < source.count; i++) {
        values[i * 3] = source.getX(i);
        values[i * 3 + 1] = source.getY(i);
        values[i * 3 + 2] = source.getZ(i);
      }
      geometry.setAttribute(name, new BufferAttribute(values, 3));
    });
    geometry.applyMatrix4(node.matrixWorld);
    node.geometry = geometry;
  });
  sala.traverse((node) => {
    node.position.set(0, 0, 0);
    node.quaternion.identity();
    node.scale.setScalar(1);
    node.matrixWorldNeedsUpdate = true;
  });
  const paint = (object: Object3D, material: MeshStandardMaterial) =>
    object.traverse((node) => {
      if (node instanceof Mesh) node.material = material;
    });
  paint(part.pillow0, materials.pillowA);
  paint(part.pillow1, materials.pillowB);

  // The room itself. Its walls are single sided, so solid blocks outside cast the shadows.
  part.shell.traverse((node) => (node.castShadow = false));
  root.add(part.shell, part.frame, part.curtain, part.rail);
  const block = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
    const mesh = new Mesh(new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), occluder);
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    mesh.castShadow = true;
    root.add(mesh);
  };
  block(-3.32, -3.02, -1, 0.31, -4, 6);
  block(-3.32, -3.02, 2.53, 4.5, -4, 6);
  block(-3.32, 3.2, 2.93, 3.1, -4, 6);
  block(-3.32, -3.02, 0.31, 2.53, -4, -1.51);
  block(-3.32, -3.02, 0.31, 2.53, 1.31, 6);

  const anchor = (content: Object3D, options: { scale?: number; flip?: boolean; lean?: [number, number, number] } = {}) => {
    const holder = new Group();
    const inner = new Group();
    if (options.flip) inner.rotation.y = Math.PI;
    if (options.lean) inner.rotation.set(...options.lean);
    if (options.scale) inner.scale.setScalar(options.scale);
    inner.add(content);
    holder.add(inner);
    holder.traverse((node) => {
      node.castShadow = node.receiveShadow = true;
    });
    root.add(holder);
    return holder;
  };
  const add = (name: string, holder: Object3D, group: Piece['group'], slice: [number, number], height: number, tilt: [number, number]) => {
    const [x, y, z, turn] = places[name];
    const piece: Piece = { object: holder, group, from: slice[0], to: slice[1], height, tilt, rest: new Vector3(x, y, z), turn: turn * RAD };
    pieces.push(piece);
    const index = contact.indexOf(name as (typeof contact)[number]);
    if (index >= 0) {
      const map = loaded[names.length + index];
      map.colorSpace = NoColorSpace;
      const size = contactSize[contact[index]];
      const material = new MeshBasicMaterial({
        map, transparent: true, blending: MultiplyBlending, premultipliedAlpha: true, depthWrite: false, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      // Multiply blending with opacity: fade towards white, not towards black.
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'gl_FragColor = vec4(mix(vec3(1.0), diffuseColor.rgb, opacity), 1.0);'
        ).replace('#include <premultiplied_alpha_fragment>', '');
      };
      const shadow = new Mesh(new PlaneGeometry(size, size), material);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(x, name === 'table' || name === 'armchair' ? 0.0165 : 0.003, z);
      shadow.renderOrder = 2;
      piece.shadow = shadow;
      root.add(shadow);
    }
    return piece;
  };

  // Rug: lit by the same map as the floor, looked up by position.
  const rug = part.rug as Mesh;
  const [p0, p1, p2] = [floorUv[0], floorUv[1], floorUv[2]] as number[][];
  const det = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]);
  const slope = (k: number) => {
    const d1 = p1[k] - p0[k];
    const d2 = p2[k] - p0[k];
    const gx = (d1 * (p2[1] - p0[1]) - d2 * (p1[1] - p0[1])) / det;
    const gz = (d2 * (p1[0] - p0[0]) - d1 * (p2[0] - p0[0])) / det;
    return new Vector3(gx, gz, p0[k] - gx * p0[0] - gz * p0[1]);
  };
  const mapU = { value: slope(2) };
  const mapV = { value: slope(3) };
  const roomLight = { value: light.lightMap.texture };
  materials.rug.onBeforeCompile = (shader) => {
    patchUnroll(shader, materials.unroll);
    Object.assign(shader.uniforms, { mapU, mapV, roomLight });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRug; varying vec2 vWeave;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRug = (modelMatrix * vec4(transformed, 1.0)).xz; vWeave = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRug; varying vec2 vWeave; uniform vec3 mapU; uniform vec3 mapV; uniform sampler2D roomLight;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         // Woven border: two darker bands that run a hand away from the edge.
         vec2 edge = vec2(1.6, 1.15) - abs(vWeave);
         float band = smoothstep(0.10, 0.104, min(edge.x, edge.y)) * (1.0 - smoothstep(0.135, 0.139, min(edge.x, edge.y)));
         band += 0.7 * smoothstep(0.155, 0.158, min(edge.x, edge.y)) * (1.0 - smoothstep(0.166, 0.169, min(edge.x, edge.y)));
         diffuseColor.rgb *= mix(vec3(1.0), vec3(0.47, 0.49, 0.38), band * 0.85);`
      )
      .replace('#include <lights_fragment_begin>', lightsWithoutLamp)
      .replace(
        '#include <lights_fragment_maps>',
        'irradiance += texture2D(roomLight, vec2(dot(mapU, vec3(vRug, 1.0)), dot(mapV, vec3(vRug, 1.0)))).rgb;'
      );
  };
  const rugDepth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  rugDepth.onBeforeCompile = (shader) => patchUnroll(shader, materials.unroll);
  rug.customDepthMaterial = rugDepth;
  rug.frustumCulled = false;
  const rugPlace = places.rug;
  rug.position.set(rugPlace[0], rugPlace[1], rugPlace[2]);
  root.add(rug);

  add('sofa', anchor(part.sofa), 'sofa', [0, 0.74], 2.7, [0.02, 0.035]);
  add('pillow0', anchor(part.pillow0, { lean: [(90 - 22) * RAD, 0, 8 * RAD] }), 'sofa', [0.66, 0.9], 1.3, [0.3, 0.4]);
  add('pillow1', anchor(part.pillow1, { lean: [(90 - 24) * RAD, 0, -10 * RAD] }), 'sofa', [0.76, 1], 1.3, [0.3, -0.4]);

  armchair.traverse((node) => {
    if (node instanceof Mesh && (node.material as MeshStandardMaterial).name.includes('pillow')) {
      // Keep the scanned folds, replace the leather with cloth.
      const scanned = node.material as MeshStandardMaterial;
      materials.armchair.normalMap = scanned.normalMap;
      materials.armchair.normalScale.setScalar(0.8);
      materials.armchair.aoMap = null;
      materials.armchair.map = maps.linenDiff.clone();
      materials.armchair.map.repeat.setScalar(7);
      node.material = materials.armchair;
    }
  });
  add('armchair', anchor(armchair, { flip: true }), 'poltrona', [0, 1], 2.5, [-0.05, 0.04]);
  add('table', anchor(table), 'mesa', [0, 0.95], 1.9, [0.03, 0.05]);
  add('side', anchor(side, { scale: 0.8 }), 'mesa', [0.1, 1], 2.4, [0, 0.05]);
  [...books.children].sort((a, b) => a.name.localeCompare(b.name)).forEach((book, i) => {
    // The scanned covers are all the same dark brown: dye each one.
    const dye = [[3.4, 3.0, 2.4], [1.5, 2.6, 1.7], [5.2, 4.8, 4.2], [2.6, 1.7, 1.1]][i % 4];
    book.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const source = node.material as MeshStandardMaterial;
      if (!source.name.includes('cover')) return;
      const cover = source.clone();
      cover.color.setRGB(dye[0], dye[1], dye[2]);
      node.material = cover;
    });
    add('books', anchor(book), 'livros', [i * 0.13, 0.42 + i * 0.14], 0.75, [0.12, i % 2 ? 0.16 : -0.16]);
  });
  add('vase', anchor(vase, { scale: 0.62 }), 'livros', [0.5, 1], 0.8, [0.05, 0.08]);
  add('plant', anchor(plant), 'livros', [0.1, 0.9], 2.4, [0.04, 0.03]);

  picture.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const material = node.material as MeshStandardMaterial;
    if (material.name.includes('artwork')) {
      maps.art.flipY = false;
      maps.art.colorSpace = SRGBColorSpace;
      const box = node.geometry;
      box.computeBoundingBox();
      const { min, max } = box.boundingBox!;
      const position = box.attributes.position;
      const uv = box.attributes.uv.clone();
      for (let i = 0; i < position.count; i++) {
        uv.setXY(i, 1 - (position.getX(i) - min.x) / (max.x - min.x), 1 - (position.getY(i) - min.y) / (max.y - min.y));
      }
      const own = box.clone();
      own.setAttribute('uv', uv);
      node.geometry = own;
      node.material = new MeshPhysicalMaterial({ map: maps.art, roughness: 0.72, normalMap: maps.linenNor, clearcoat: 0.12, clearcoatRoughness: 0.5 });
    } else if (material.name.includes('glass')) {
      node.visible = false;
    }
  });
  const frame = add('frame', anchor(picture, { scale: 1.3, flip: true }), 'quadro', [0, 0.95], 1.9, [0, 0.07]);
  frame.object.traverse((node) => (node.castShadow = true));

  const lamp = add('lamp', anchor(part.lamp), 'noite', [0, 0.62], 2, [0.03, 0.03]);
  const globe: MeshPhysicalMaterial[] = [];
  pendant.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const source = node.material as MeshStandardMaterial;
    if (source.name.includes('glass') || source.name.includes('globe')) {
      const material = (source as MeshStandardMaterial).clone() as MeshPhysicalMaterial;
      node.material = material;
      material.emissive = new Color(0, 0, 0);
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n float facing = saturate(dot(normal, normalize(vViewPosition)));\n totalEmissiveRadiance *= 0.22 + 0.78 * facing * facing;'
        );
      };
      globe.push(material);
    }
  });
  const hanging = add('pendant', anchor(pendant), 'noite', [0.05, 0.66], 1.1, [0.02, 0.03]);
  hanging.object.traverse((node) => (node.castShadow = false));

  const outside = new MeshBasicMaterial({ toneMapped: false });
  const outsideMix = { night: { value: 0 }, tint: { value: new Color() }, city: { value: 0 } };
  maps.outsideDay.colorSpace = maps.outsideNight.colorSpace = SRGBColorSpace;
  outside.map = maps.outsideDay;
  outside.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { nightMap: { value: maps.outsideNight }, city: outsideMix.city, tint: outsideMix.tint });
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D nightMap; uniform float city; uniform vec3 tint;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = diffuseColor.rgb * tint + texture2D(nightMap, vMapUv).rgb * city;');
  };
  const view = new Mesh(new PlaneGeometry(26, 13), outside);
  view.position.set(-11, 1.8, -5);
  view.rotation.y = Math.PI / 2 - 0.35;
  root.add(view);

  const pane = new Mesh(
    new PlaneGeometry(2.8, 2.2),
    new MeshPhysicalMaterial({ color: '#000000', transparent: true, opacity: 0.1, roughness: 0.03, specularIntensity: 1, depthWrite: false })
  );
  pane.position.set(-3.24, 1.42, -0.1);
  pane.rotation.y = Math.PI / 2;
  root.add(pane);

  return { root, pieces, materials, rug, lamp, globe, outsideMix };
};

const tintTargets = (materials: Materials): [keyof Tints, Color][] => [
  ['wall', materials.wall.color], ['ceiling', materials.ceiling.color], ['sofa', materials.sofa.color], ['armchair', materials.armchair.color],
  ['pillowA', materials.pillowA.color], ['pillowB', materials.pillowB.color], ['rug', materials.rug.color], ['curtain', materials.curtain.color],
];

const damp = (from: number, to: number, rate: number, delta: number) => from + (to - from) * (1 - Math.exp(-rate * delta));

interface RoomProps {
  light: LightField;
  story: Story;
  /** Shared with the depth of field effect. */
  focus: { point: Vector3; depth: number };
  covered: () => boolean;
  onReady: () => void;
}

export const Room = ({ light, story, focus, covered, onReady }: RoomProps) => {
  const { loaded, gltf } = useAssets();
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const world = useMemo(
    () => build(loaded, gltf.map((file) => file.scene as unknown as Group), light, Math.min(high ? 12 : 4, gl.capabilities.getMaxAnisotropy())),
    [loaded, gltf, light, gl]
  );
  const day = useMemo(() => new Day(), []);
  const bounce = useMemo(() => new Color(1, 1, 1), []);
  const wallTint = useMemo(() => new Color(), []);
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const state = useRef({ scroll: window.scrollY, entrance: 0, frames: 0, ready: false, snapPalette: true, key: '' });

  const sun = useMemo(() => {
    const value = new DirectionalLight('#ffffff', 1);
    value.castShadow = true;
    value.shadow.mapSize.setScalar(high ? 2048 : 1024);
    const box = value.shadow.camera;
    box.left = box.bottom = -2.05;
    box.right = box.top = 2.05;
    box.near = 0.5;
    box.far = 14;
    value.shadow.bias = -0.0006;
    value.shadow.normalBias = 0.012;
    value.shadow.radius = high ? 6 : 3.2;
    return value;
  }, []);
  const spot = useMemo(() => {
    const [x, , z] = places.lamp;
    const value = new SpotLight('#ffc894', 0, 7, 58 * RAD, 0.35, 2);
    value.position.set(x, 1.42, z);
    value.target.position.set(x, 0, z);
    value.castShadow = high;
    value.shadow.mapSize.setScalar(1024);
    value.shadow.bias = -0.001;
    value.shadow.normalBias = 0.02;
    value.shadow.radius = 5;
    value.shadow.camera.near = 0.25;
    return value;
  }, []);

  useEffect(() => {
    scene.environment = light.environment.texture;
    const wake = () => {
      if (!covered()) invalidate();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || story.still) return;
      pointer.current.x = event.clientX / window.innerWidth - 0.5;
      pointer.current.y = event.clientY / window.innerHeight - 0.5;
      wake();
    };
    const leave = () => {
      pointer.current.x = pointer.current.y = 0;
      wake();
    };
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', wake);
    const unsubscribe = subscribePalette(() => invalidate());
    invalidate();
    return () => {
      window.removeEventListener('scroll', wake);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', wake);
      unsubscribe();
    };
  }, [scene, light, story, covered, invalidate]);

  useFrame((_, rawDelta) => {
    const now = state.current;
    const delta = Math.min(rawDelta, 1 / 20);
    let moving = false;

    now.scroll = story.still || Math.abs(window.scrollY - now.scroll) < 0.4 ? window.scrollY : damp(now.scroll, window.scrollY, 11, delta);
    if (now.scroll !== window.scrollY) moving = true;
    if (now.ready && now.entrance < 1) {
      now.entrance = story.still || import.meta.env.MODE === 'poster' ? Number(story.still) : Math.min(1, now.entrance + delta / 2.2);
      moving = true;
    }
    const p = pointer.current;
    p.sx = damp(p.sx, p.x, 4, delta);
    p.sy = damp(p.sy, p.y, 4, delta);
    if (Math.abs(p.sx - p.x) + Math.abs(p.sy - p.y) > 0.001) moving = true;

    const frame = story.frame(now.scroll);

    // Camera
    const aspect = size.width / size.height;
    const vertical = 2 * Math.atan(Math.tan((frame.fov * RAD) / 2) / Math.max(aspect, story.portrait ? 0.3 : 1.15));
    camera.fov = vertical / RAD;
    camera.position.set(...frame.position);
    camera.up.set(0, 1, 0);
    camera.lookAt(...frame.target);
    camera.translateX(p.sx * 0.22);
    camera.translateY(-p.sy * 0.12);
    camera.lookAt(...frame.target);
    camera.near = 0.15;
    camera.far = 40;
    camera.setViewOffset(size.width, size.height, -frame.shift[0] * size.width, frame.shift[1] * size.height, size.width, size.height);
    focus.point.set(...frame.focus);
    focus.depth = frame.depth;

    // Furniture
    const { materials, pieces } = world;
    const rugIn = frame.arrive.tapete;
    const drop = clamp01(rugIn / 0.3);
    materials.unroll.value = 0.02 + 0.98 * (1 - (1 - clamp01((rugIn - 0.24) / 0.76)) ** 2);
    world.rug.visible = rugIn > 0;
    world.rug.position.y = 2 * (1 - (1 - (1 - drop) ** 2.2));
    pieces.forEach((piece) => settle(piece, frame.arrive[piece.group]));

    // Light
    const lampSwitch = clamp01((frame.arrive.noite - 0.68) / 0.26);
    const lampOn = lampSwitch * lampSwitch * (3 - 2 * lampSwitch);
    day.set(frame.day, lampOn * 1.35);
    const entrance = 1 - (1 - now.entrance) ** 3;
    const tints = paletteTints[getPalette()];
    const blend = now.snapPalette ? 1 : 1 - Math.exp(-5 * delta);
    now.snapPalette = false;
    let difference = 0;
    // The empty room is always whitewashed: the headline is written over it.
    const painted = clamp01((frame.day - 0.08) / 0.4);
    wallTint.copy(paletteTints.cal.wall).lerp(tints.wall, painted);
    [...tintTargets(materials), ['bounce', bounce] as [keyof Tints, Color]].forEach(([name, color]) => {
      const goal = name === 'wall' ? wallTint : tints[name];
      color.lerp(goal, blend);
      difference += Math.abs(color.r - goal.r) + Math.abs(color.g - goal.g) + Math.abs(color.b - goal.b);
    });
    if (difference > 0.004) moving = true;

    light.update(day, bounce, entrance);
    sun.color.copy(day.sun).multiplyScalar(entrance);
    sun.visible = day.sun.r > 0.01;
    // Aim through the middle of the window.
    sun.target.position.set(-3.1, 1.42, -0.1);
    sun.position.copy(sun.target.position).addScaledVector(day.direction, -4);
    sun.target.updateMatrixWorld();
    spot.intensity = 3.2 * day.lamps * 1.15;

    const low = 1 - clamp01((frame.day - 3) / 1.4);
    materials.curtainGlow.value.copy(day.sky).multiplyScalar(0.05).add(sun.color.clone().multiplyScalar(0.035 + 0.02 * low));
    materials.shadeGlow.value.set('#ffae62').multiplyScalar(day.lamps * 0.62);
    materials.bulb.emissive.set('#ffc98f');
    materials.bulb.emissiveIntensity = day.lamps * 5;
    materials.bulbHeight.value = 1.42;
    world.globe.forEach((material) => {
      material.emissive.set('#ffb878');
      material.emissiveIntensity = day.lamps * 0.3;
    });
    world.outsideMix.tint.value.copy(day.sky).multiplyScalar(0.55).add(sun.color.clone().multiplyScalar(0.06));
    world.outsideMix.city.value = clamp01((frame.day - 4.3) / 0.5) * day.exposure * 0.35;

    if (++now.frames === 3 && !now.ready) {
      now.ready = true;
      onReady();
    }
    if (moving || now.frames < 5) invalidate();
  });

  return (
    <>
      <primitive object={world.root} />
      <primitive object={sun} />
      <primitive object={sun.target} />
      <primitive object={spot} />
      <primitive object={spot.target} />
    </>
  );
};

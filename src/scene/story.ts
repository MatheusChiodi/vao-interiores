/**
 * The script of the page: one camera, one room, one day.
 * Every DOM element with `data-cam` anchors a keyframe; `data-arrive` anchors
 * the arrival of a piece. Everything is a pure function of the scroll position,
 * so it plays backwards exactly as it plays forwards.
 */
export type Vec3 = [number, number, number];

interface Shot {
  position: Vec3;
  target: Vec3;
  /** Horizontal field of view in degrees on a landscape screen. */
  fov: number;
  /** World point kept in focus. */
  focus: Vec3;
  /** Depth kept sharp, in metres. */
  depth: number;
  /** Moves the picture on screen, in fractions of width and height. */
  shift: [number, number];
}

export interface Key extends Shot {
  /** 0 to 4 follows the sun from early morning to sunset, 5 is night. */
  day: number;
  portrait?: Partial<Shot>;
}

export const keys: Record<string, Key> = {
  vazio: {
    position: [1.5, 1.38, 5.1], target: [-0.45, 1.2, -1.2], fov: 48, focus: [0, 0.6, -1.4], depth: 6, shift: [0, 0], day: 0,
    portrait: { position: [1.7, 1.4, 4.9], target: [-1.35, 1.1, -0.9], fov: 33, shift: [0, 0.1] },
  },
  tapete: {
    position: [1.55, 1.75, 3.7], target: [0.15, 0.25, -0.7], fov: 45, focus: [0.3, 0, -0.2], depth: 2.6, shift: [0.1, 0], day: 0.55,
    portrait: { position: [1.5, 2, 4.2], target: [0.2, 0.2, -0.6], fov: 34, shift: [0, 0.16] },
  },
  sofa: {
    position: [-0.75, 1.3, 2.4], target: [0.72, 0.72, -2], fov: 42, focus: [0.75, 0.5, -1.8], depth: 1.7, shift: [0.13, 0], day: 1.15,
    portrait: { position: [-0.2, 1.35, 2.9], target: [0.72, 0.6, -2], fov: 32, shift: [0, 0.16] },
  },
  poltrona: {
    position: [0.75, 1.05, 2.35], target: [-1.45, 0.66, -0.05], fov: 38, focus: [-1.4, 0.55, 0.1], depth: 1.1, shift: [-0.13, 0], day: 1.9,
    portrait: { position: [0.95, 1.2, 2.7], target: [-1.45, 0.55, -0.05], fov: 26, shift: [0, 0.16] },
  },
  mesa: {
    position: [1.9, 1.12, 1.75], target: [0.55, 0.38, -0.55], fov: 38, focus: [0.6, 0.36, -0.3], depth: 0.9, shift: [0.14, 0], day: 2.55,
    portrait: { position: [1.95, 1.3, 2], target: [0.52, 0.3, -0.5], fov: 29, shift: [0, 0.17] },
  },
  livros: {
    position: [0.02, 0.86, 1.02], target: [0.56, 0.47, -0.5], fov: 34, focus: [0.36, 0.47, -0.32], depth: 0.42, shift: [-0.13, 0], day: 3.1,
    portrait: { position: [0.02, 0.92, 1.2], target: [0.58, 0.45, -0.5], fov: 24, shift: [0, 0.17] },
  },
  quadro: {
    position: [-0.6, 1.42, 2.7], target: [0.75, 1.5, -2.6], fov: 38, focus: [0.75, 1.7, -2.55], depth: 1.5, shift: [0.13, 0], day: 3.75,
    portrait: { position: [0.1, 1.4, 2.9], target: [0.75, 1.42, -2.6], fov: 24, shift: [0, 0.14] },
  },
  materiais: {
    position: [1.15, 1.32, 4.1], target: [-0.1, 0.98, -1.4], fov: 44, focus: [-0.4, 0.6, -0.9], depth: 3, shift: [-0.17, 0], day: 3.7,
    portrait: { position: [1.2, 1.4, 4.4], target: [-0.35, 0.85, -1.2], fov: 32, shift: [0, 0.2] },
  },
  noite: {
    position: [0.85, 1.22, 2.5], target: [-0.6, 1.12, -2.1], fov: 40, focus: [-0.85, 1.3, -2.05], depth: 1.7, shift: [-0.1, 0], day: 4.75,
    portrait: { position: [0.7, 1.3, 2.9], target: [-0.55, 1.1, -2.1], fov: 29, shift: [0, 0.12] },
  },
  servicos: {
    position: [1.75, 1.25, 1.9], target: [-0.7, 0.95, -2.1], fov: 46, focus: [-0.8, 1.2, -2], depth: 2.4, shift: [-0.27, 0], day: 5,
    portrait: { position: [0.7, 1.3, 2.9], target: [-0.4, 1, -2.1], fov: 30, shift: [0, 0.1] },
  },
  visita: {
    position: [-1.75, 1.2, 1.8], target: [1.5, 0.95, -2.2], fov: 46, focus: [1.3, 0.8, -1.9], depth: 2.4, shift: [0.27, 0], day: 5,
    portrait: { position: [-0.5, 1.3, 2.7], target: [1.2, 1.05, -2.2], fov: 30, shift: [0, 0.1] },
  },
  fim: {
    position: [1.5, 1.42, 5.1], target: [-0.35, 1.18, -1.2], fov: 49, focus: [0, 0.8, -1.6], depth: 5, shift: [0, 0], day: 5,
    portrait: { position: [1.6, 1.45, 5], target: [-0.3, 1.1, -1.2], fov: 34, shift: [0, 0.12] },
  },
};

/** Still frame for visitors who asked for less motion. */
export const stillKey: Key = { ...keys.materiais, shift: [0, 0], day: 3.6 };

export const pieces = ['tapete', 'sofa', 'poltrona', 'mesa', 'livros', 'quadro', 'noite'] as const;
export type PieceGroup = (typeof pieces)[number];

export interface Frame extends Shot {
  day: number;
  arrive: Record<PieceGroup, number>;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const flatten = (key: Key, portrait: boolean) => {
  const shot = portrait ? { ...key, ...key.portrait } : key;
  return [...shot.position, ...shot.target, shot.fov, ...shot.focus, shot.depth, ...shot.shift, key.day];
};

export class Story {
  private stops: { y: number; values: number[] }[] = [];
  private arrivals: { group: PieceGroup; y: number }[] = [];
  private viewport = 1;
  still = false;
  portrait = false;

  measure() {
    this.viewport = window.innerHeight;
    this.portrait = window.innerWidth / window.innerHeight < 0.9;
    const limit = document.documentElement.scrollHeight - this.viewport;
    const top = (element: Element) => element.getBoundingClientRect().top + window.scrollY;
    this.stops = [...document.querySelectorAll<HTMLElement>('[data-cam]')]
      .map((element) => {
        const height = Math.min(element.offsetHeight, this.viewport);
        const y = top(element) + height / 2 - this.viewport / 2;
        return { y: Math.min(limit, Math.max(0, y)), values: flatten(keys[element.dataset.cam!], this.portrait) };
      })
      .sort((a, b) => a.y - b.y);
    this.arrivals = [...document.querySelectorAll<HTMLElement>('[data-arrive]')].map((element) => ({
      group: element.dataset.arrive as PieceGroup,
      y: top(element) + Math.min(element.offsetHeight, this.viewport) / 2 - this.viewport / 2,
    }));
  }

  /** Smooth Hermite path through the stops: the camera never jerks at a keyframe. */
  private sample(y: number) {
    const { stops } = this;
    if (this.still || stops.length === 0) return flatten(this.still ? stillKey : keys.vazio, this.portrait);
    if (y <= stops[0].y) return stops[0].values;
    const last = stops.length - 1;
    if (y >= stops[last].y) return stops[last].values;
    let i = 0;
    while (stops[i + 1].y < y) i++;
    const a = stops[i];
    const b = stops[i + 1];
    const t = (y - a.y) / Math.max(1, b.y - a.y);
    // The camera lingers around each stop, where the caption is being read.
    const eased = t * t * t * (t * (t * 6 - 15) + 10) * 0.8 + t * 0.2;
    return a.values.map((value, k) => value + (b.values[k] - value) * eased);
  }

  frame(y: number): Frame {
    const v = this.sample(y);
    const arrive = {} as Record<PieceGroup, number>;
    pieces.forEach((group) => (arrive[group] = this.still ? 1 : 0));
    if (!this.still) {
      this.arrivals.forEach(({ group, y: at }) => {
        // Starts when the caption is most of a screen away, settles just before it is centred.
        arrive[group] = clamp01((y - (at - this.viewport * 0.72)) / (this.viewport * 0.66));
      });
    }
    return {
      position: [v[0], v[1], v[2]],
      target: [v[3], v[4], v[5]],
      fov: v[6],
      focus: [v[7], v[8], v[9]],
      depth: v[10],
      shift: [v[11], v[12]],
      day: v[13],
      arrive,
    };
  }
}

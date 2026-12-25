import { Color, Vector3 } from 'three';

/** Sun positions used in the light bake: elevation and azimuth in degrees. */
const SUN: [number, number][] = [[20, -27], [42, -16], [50, 8], [30, 34], [12, 32]];

interface Stop {
  at: number;
  sun: string;
  sunPower: number;
  sky: string;
  skyPower: number;
  exposure: number;
}

const stops: Stop[] = [
  { at: 0, sun: '#ffd9ae', sunPower: 8.5, sky: '#dbe8ff', skyPower: 1.5, exposure: 2.1 },
  { at: 1, sun: '#fff0d9', sunPower: 9, sky: '#e4eeff', skyPower: 1.9, exposure: 1.75 },
  { at: 2, sun: '#fff5e6', sunPower: 9, sky: '#e8f0ff', skyPower: 2.1, exposure: 1.65 },
  { at: 3, sun: '#ffe2b8', sunPower: 9, sky: '#e6ebf5', skyPower: 1.8, exposure: 1.75 },
  { at: 3.75, sun: '#ffc07e', sunPower: 8.5, sky: '#f3dcc8', skyPower: 1.1, exposure: 2.05 },
  { at: 4.2, sun: '#ff9a55', sunPower: 1.6, sky: '#c9b3c4', skyPower: 0.6, exposure: 2.8 },
  { at: 4.45, sun: '#ff8a4a', sunPower: 0, sky: '#7f90c4', skyPower: 0.32, exposure: 3.6 },
  { at: 5, sun: '#ff8a4a', sunPower: 0, sky: '#4a5f99', skyPower: 0.1, exposure: 4.2 },
];

const a = new Color();
const b = new Color();

export class Day {
  readonly direction = new Vector3();
  readonly sun = new Color();
  readonly sky = new Color();
  /** Weight of each baked sun position. */
  readonly weights = [0, 0, 0, 0, 0];
  lamps = 0;
  exposure = 1;

  /** `lampSwitch` is how far the lamps have arrived, 0 to 1. */
  set(day: number, lampSwitch: number) {
    let i = 0;
    while (i < stops.length - 2 && stops[i + 1].at < day) i++;
    const from = stops[i];
    const to = stops[i + 1];
    const t = Math.min(1, Math.max(0, (day - from.at) / (to.at - from.at)));
    const mix = (x: number, y: number) => x + (y - x) * t;
    this.exposure = mix(from.exposure, to.exposure);
    this.sun.lerpColors(a.set(from.sun), b.set(to.sun), t).multiplyScalar(mix(from.sunPower, to.sunPower) * this.exposure);
    this.sky.lerpColors(a.set(from.sky), b.set(to.sky), t).multiplyScalar(mix(from.skyPower, to.skyPower) * this.exposure);

    const position = Math.min(4, Math.max(0, day));
    const k = Math.min(3, Math.floor(position));
    const f = position - k;
    this.weights.fill(0);
    this.weights[k] = 1 - f;
    this.weights[k + 1] = f;
    const radians = Math.PI / 180;
    const elevation = (SUN[k][0] + (SUN[k + 1][0] - SUN[k][0]) * f) * radians;
    const azimuth = (SUN[k][1] + (SUN[k + 1][1] - SUN[k][1]) * f) * radians;
    this.direction.set(
      Math.cos(elevation) * Math.cos(azimuth),
      -Math.sin(elevation),
      -Math.cos(elevation) * Math.sin(azimuth)
    );
    this.lamps = lampSwitch * this.exposure;
  }
}

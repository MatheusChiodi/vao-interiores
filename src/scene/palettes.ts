import { Color } from 'three';
import type { PaletteId } from '../content';

export interface Tints {
  wall: Color;
  ceiling: Color;
  sofa: Color;
  armchair: Color;
  pillowA: Color;
  pillowB: Color;
  rug: Color;
  curtain: Color;
  /** How the wall colour stains the light bounced around the room. */
  bounce: Color;
}

const tints = (values: Record<keyof Tints, string>): Tints =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, new Color(value)])
  ) as unknown as Tints;

export const paletteTints: Record<PaletteId, Tints> = {
  cal: tints({
    wall: '#f6f1e7', ceiling: '#f7f4ee', sofa: '#e0d5c0', armchair: '#8d9b76', pillowA: '#a98d69', pillowB: '#87956e',
    rug: '#dcd3c1', curtain: '#f3ecdd', bounce: '#ffffff',
  }),
  oliva: tints({
    wall: '#8d9a76', ceiling: '#eeeade', sofa: '#ece3d0', armchair: '#cdb78d', pillowA: '#5f6d4b', pillowB: '#a07b52',
    rug: '#cfc7b2', curtain: '#efe9da', bounce: '#dfe6cf',
  }),
  tabaco: tints({
    wall: '#cbc1b0', ceiling: '#efe9de', sofa: '#8a6140', armchair: '#5a5953', pillowA: '#d6c9b0', pillowB: '#4f4a42',
    rug: '#b7aa94', curtain: '#e6dcc9', bounce: '#f4e9da',
  }),
};

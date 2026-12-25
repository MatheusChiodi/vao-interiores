import { useSyncExternalStore } from 'react';
import type { PaletteId } from '../content';

let current: PaletteId = 'cal';
const listeners = new Set<() => void>();

export const getPalette = () => current;

export const setPalette = (id: PaletteId) => {
  if (id === current) return;
  current = id;
  listeners.forEach((listener) => listener());
};

export const subscribePalette = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const usePalette = () => useSyncExternalStore(subscribePalette, getPalette);

// The slime looks bought in the shop: the palette worn by every slime and a face extra. Applied to the drawing code
// at once; pictures (SlimeIcon) redraw when they change (`useLookVersion`).
import { useSyncExternalStore } from 'react';
import { store } from './storage.js';
import { paintTiers } from './game/tiers.js';
import { setFaceExtra } from './game/draw.js';
import { PALETTES } from './game/shop.js';

let version = 0;
const listeners = new Set();

/** Wear a palette and a face extra (null for none), remembered on the device. */
export function wearLook({ palette = store.get('slime.palette', 'classic'), face = store.get('slime.face', null) } = {}) {
  store.set('slime.palette', palette);
  store.set('slime.face', face);
  paintTiers(PALETTES[palette] ?? PALETTES.classic);
  setFaceExtra(face);
  version++;
  listeners.forEach((listener) => listener());
}

export const wornLook = () => ({ palette: store.get('slime.palette', 'classic'), face: store.get('slime.face', null) });

/** A number that changes whenever the look does, for pictures to redraw. */
export const useLookVersion = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => version,
  );

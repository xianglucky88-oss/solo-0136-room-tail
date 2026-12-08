import { select, windows } from './window.js';
import { regress } from './regression.js';

export function qualities(curve, availableDb, clipped) {
  return Object.fromEntries(windows.map(([name, upper, lower]) => {
    if (clipped) return [name, { status: 'clipped', seconds: null }];
    if (availableDb < -lower + 8) return [name, { status: 'noise', seconds: null }];
    const selected = select(curve, upper, lower);
    if (!selected) return [name, { status: 'short', seconds: null }];
    const { slope, r2 } = regress(selected);
    const supported = slope < 0 && r2 >= 0.92;
    return [name, { status: supported ? 'ok' : 'fit', seconds: supported ? -60 / slope : null, r2, from: selected[0].seconds, to: selected.at(-1).seconds }];
  }));
}

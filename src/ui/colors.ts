// Color helpers for map shading and candidate theming.

import { PARTIES } from '../data/parties';

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

export function alpha(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/** Map fill for states with no lean at all (and the base the rating shades are mixed from). */
export const NEUTRAL = '#283043';
/** Map fill for states with no data yet (election night, before polls close). */
export const EMPTY = '#151c29';

export const DEM = PARTIES.DEM.color;
export const REP = PARTIES.REP.color;

export type Rating = 'tossup' | 'lean' | 'likely' | 'safe';

export function ratingOf(margin: number): Rating {
  const m = Math.abs(margin);
  if (m < 0.02) return 'tossup';
  if (m < 0.06) return 'lean';
  if (m < 0.12) return 'likely';
  return 'safe';
}

const RATING_MIX: Record<Rating, number> = { tossup: 0.3, lean: 0.52, likely: 0.76, safe: 1 };

/** Fill for a state led by `color` with a given margin. */
export function marginFill(color: string, margin: number): string {
  return mix(NEUTRAL, color, RATING_MIX[ratingOf(margin)]);
}

export function heatFill(color: string, t: number): string {
  return mix('#18202e', color, Math.max(0, Math.min(1, t)));
}

/** Shades shared by the ratings strip and the map, so the legend matches the map. */
export const RATING_COLORS: Record<'safeD' | 'likelyD' | 'leanD' | 'tossup' | 'leanR' | 'likelyR' | 'safeR', string> = {
  safeD: DEM,
  likelyD: mix(NEUTRAL, DEM, RATING_MIX.likely),
  leanD: mix(NEUTRAL, DEM, RATING_MIX.lean),
  tossup: '#4a5263',
  leanR: mix(NEUTRAL, REP, RATING_MIX.lean),
  likelyR: mix(NEUTRAL, REP, RATING_MIX.likely),
  safeR: REP,
};

/** White or ink text, whichever reads better on a given fill. */
export function inkOn(fill: string): string {
  const [r, g, b] = hexToRgb(fill.startsWith('#') ? fill : '#283043');
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.62 ? '#0b1019' : '#ffffff';
}

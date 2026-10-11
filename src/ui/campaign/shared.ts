// Small helpers shared by the campaign views.

import { L, type LStr } from '../../i18n';
import { STATES } from '../../data/states';
import { leaderOf, type Snapshot } from '../../engine/voterModel';

export const SWING_SET = ['PA', 'MI', 'WI', 'GA', 'AZ', 'NV', 'NC'];

export function momentumLabel(m: number): { text: LStr; tone: 'good' | 'bad' | 'muted' } {
  if (m >= 0.15) return { text: L('Silny impet', 'Strong momentum'), tone: 'good' };
  if (m >= 0.05) return { text: L('Rośnie', 'Rising'), tone: 'good' };
  if (m > -0.05) return { text: L('Stabilnie', 'Steady'), tone: 'muted' };
  if (m > -0.15) return { text: L('Słabnie', 'Fading'), tone: 'bad' };
  return { text: L('Załamanie', 'Collapsing'), tone: 'bad' };
}

/** Projected electoral votes split into "solid" (margin >= 6 pts) and "leaning" states. */
export function projectedEv(snap: Snapshot) {
  const solid: Record<string, number> = {};
  const lean: Record<string, number> = {};
  for (const s of STATES) {
    const l = leaderOf(snap.states[s.code].estimate);
    const bucket = l.margin >= 0.06 ? solid : lean;
    bucket[l.id] = (bucket[l.id] ?? 0) + s.ev;
  }
  return { solid, lean };
}

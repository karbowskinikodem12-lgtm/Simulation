import { useMemo, useState } from 'react';
import { Star } from 'lucide-react';
import { useGame } from '../../store/gameStore';
import { STATES } from '../../data/states';
import { PROFILES } from '../../data/profiles';
import { rateState, RATING_SHORT, type RatingKey } from '../../engine/voterModel';
import { pollAverage } from '../../engine/polls';
import { EVBar } from '../charts/EVBar';
import { Avatar, AnimatedNumber, Delta, PartyTag } from '../components/common';
import { RATING_COLORS } from '../colors';
import { nationalDelta } from '../selectors';
import { CandidateModal } from '../modals/CandidateModal';
import { projectedEv } from './shared';
import type { Candidate } from '../../engine/types';
import { useT } from '../../i18n/useT';

const RATING_ORDER: RatingKey[] = ['safeD', 'likelyD', 'leanD', 'tossup', 'leanR', 'likelyR', 'safeR'];

/** Broadcast-style scoreboard: both campaigns, projected electoral votes and the race ratings. */
export function RaceStrip() {
  const game = useGame((s) => s.game)!;
  const snap = useGame((s) => s.snap)!;
  const [open, setOpen] = useState<string | null>(null);
  const { t } = useT();
  const { solid, lean } = useMemo(() => projectedEv(snap), [snap]);
  const avg = pollAverage(game, 'national');
  const [a, b, ...rest] = game.candidates;
  const total = (id: string) => (solid[id] ?? 0) + (lean[id] ?? 0);
  const pollOf = (c: Candidate) => (avg?.results[c.id] ?? snap.national[c.id] * (1 - snap.undecided) * 100) as number;

  return (
    <div className="race-strip">
      <CandidateScore c={a} poll={pollOf(a)} ev={total(a.id)} solid={solid[a.id] ?? 0} side="left" onOpen={() => setOpen(a.id)} />
      <div className="race-center">
        <div className="race-caption">
          <span className="eyebrow">{t('Prognoza głosów elektorskich', 'Electoral vote projection')}</span>
          <span className="race-goal display">{t('270 DO ZWYCIĘSTWA', '270 TO WIN')}</span>
          <span className="eyebrow">{avg ? t(`${avg.count} sondaży · 14 dni`, `${avg.count} polls · 14 days`) : t('model', 'model')}</span>
        </div>
        <EVBar candidates={game.candidates} ev={solid} lean={lean} labels={false} height={12} />
        <RatingsStrip />
        {rest.length > 0 && (
          <div className="race-others">
            {rest.map((c) => (
              <button key={c.id} className="race-other" onClick={() => setOpen(c.id)}>
                <span className="legend-key" style={{ background: c.color }} />
                <span className="strong">{c.name}</span>
                <span className="mono text-2">{pollOf(c).toFixed(1)}%</span>
                <span className="mono muted">
                  {total(c.id)} {t('gł. el.', 'EV')}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      <CandidateScore c={b} poll={pollOf(b)} ev={total(b.id)} solid={solid[b.id] ?? 0} side="right" onOpen={() => setOpen(b.id)} />
      {open && <CandidateModal candId={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function CandidateScore({ c, poll, ev, solid, side, onOpen }: { c: Candidate; poll: number; ev: number; solid: number; side: 'left' | 'right'; onOpen: () => void }) {
  const game = useGame((s) => s.game)!;
  const { t, loc } = useT();
  const win = game.forecast?.winProb[c.id] ?? 0;
  const delta = nationalDelta(game, c.id);
  return (
    <button className={`cand-score ${side}`} onClick={onOpen} title={`${t('Profil kandydata', 'Candidate profile')} · ${loc(PROFILES[c.profile].label)}`}>
      <span className="cand-score-accent" style={{ background: c.color }} />
      <Avatar name={c.name} color={c.color} size={40} />
      <div className="cand-score-id">
        <div className="cand-score-name">
          {c.isPlayer && <Star className="you-star" />}
          <span className="ellipsis">{c.name}</span>
        </div>
        <div className="cand-score-line">
          <PartyTag c={c} />
          <span className="cand-score-stat">
            <span className="muted">{t('Sondaże', 'Polls')}</span>
            <b className="mono">
              <AnimatedNumber value={poll} digits={1} suffix="%" />
            </b>
            {Math.abs(delta) >= 0.05 && <Delta v={delta} />}
          </span>
          <span className="cand-score-stat">
            <span className="muted">{t('Szanse', 'Win')}</span>
            <b className="mono">{Math.round(win * 100)}%</b>
          </span>
        </div>
      </div>
      <div className="cand-score-ev">
        <span className="display" style={{ color: c.color }}>
          <AnimatedNumber value={ev} />
        </span>
        <span className="tb-sub">
          {t('pewne', 'solid')} {solid}
        </span>
      </div>
    </button>
  );
}

function RatingsStrip() {
  const game = useGame((s) => s.game)!;
  const snap = useGame((s) => s.snap)!;
  const { loc } = useT();
  const buckets = useMemo(() => {
    const out = Object.fromEntries(RATING_ORDER.map((k) => [k, { ev: 0, states: [] as string[] }])) as Record<RatingKey, { ev: number; states: string[] }>;
    for (const st of STATES) {
      const r = rateState(game, snap.states[st.code].estimate);
      out[r.key].ev += st.ev;
      out[r.key].states.push(st.code);
    }
    return out;
  }, [game, snap]);
  return (
    <div className="ratings-strip">
      {RATING_ORDER.map((k) => (
        <div key={k} className="rating-cell" title={`${loc(RATING_SHORT[k])}: ${buckets[k].states.join(', ') || '—'}`}>
          <span className="rating-label">
            <span className="rating-swatch" style={{ background: RATING_COLORS[k] }} />
            <span className="ellipsis">{loc(RATING_SHORT[k])}</span>
          </span>
          <b className="mono">{buckets[k].ev}</b>
        </div>
      ))}
    </div>
  );
}

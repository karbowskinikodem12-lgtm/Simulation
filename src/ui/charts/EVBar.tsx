import type { Candidate } from '../../engine/types';
import { EV_TO_WIN, TOTAL_EV } from '../../data/states';
import { alpha } from '../colors';
import { useT } from '../../i18n/useT';
import { AnimatedNumber } from '../components/common';

interface Props {
  candidates: Candidate[];
  ev: Record<string, number>;
  /** Optional "leaning" EV shown lighter next to solid EV. */
  lean?: Record<string, number>;
  height?: number;
  /** Show the candidate counts and the 270 caption above the bar. */
  labels?: boolean;
  /** Larger numbers for election night / results. */
  size?: 'md' | 'lg';
  /** Candidate names next to the counts (off when the names are shown elsewhere). */
  names?: boolean;
}

/**
 * Electoral-vote bar in the broadcast convention: the first candidate fills from the left, the
 * second from the right, others sit in between; a marker at the centre shows the 270 threshold.
 */
export function EVBar({ candidates, ev, lean, height = 22, labels = true, size = 'md', names = true }: Props) {
  const [a, b, ...rest] = candidates;
  const { t } = useT();
  const pct = (v: number) => (v / TOTAL_EV) * 100;
  const total = (id: string) => (ev[id] ?? 0) + (lean?.[id] ?? 0);
  const assigned = candidates.reduce((s, c) => s + total(c.id), 0);
  const winner = candidates.find((c) => (ev[c.id] ?? 0) >= EV_TO_WIN);

  const segs: { key: string; w: number; color: string; title: string }[] = [
    { key: 'a', w: pct(ev[a.id] ?? 0), color: a.color, title: `${a.name}: ${ev[a.id] ?? 0}` },
    ...(lean ? [{ key: 'al', w: pct(lean[a.id] ?? 0), color: alpha(a.color, 0.42), title: `${a.name} (lean): ${lean[a.id] ?? 0}` }] : []),
    ...rest.map((c) => ({ key: c.id, w: pct(total(c.id)), color: c.color, title: `${c.name}: ${total(c.id)}` })),
    { key: 'mid', w: pct(Math.max(0, TOTAL_EV - assigned)), color: 'transparent', title: '' },
    ...(lean ? [{ key: 'bl', w: pct(lean[b.id] ?? 0), color: alpha(b.color, 0.42), title: `${b.name} (lean): ${lean[b.id] ?? 0}` }] : []),
    { key: 'b', w: pct(ev[b.id] ?? 0), color: b.color, title: `${b.name}: ${ev[b.id] ?? 0}` },
  ].filter((s) => s.w > 0.01);

  return (
    <div className={`evbar ${size}${winner ? ' decided' : ''}`}>
      {labels && (
        <div className="evbar-head">
          <div className="evbar-side">
            <span className="evbar-count display">
              <AnimatedNumber value={total(a.id)} />
            </span>
            {names && <span className="evbar-name">{a.name}</span>}
          </div>
          <div className="evbar-goal">
            <span className="display">
              {EV_TO_WIN} {t('DO ZWYCIĘSTWA', 'TO WIN')}
            </span>
          </div>
          <div className="evbar-side right">
            {names && <span className="evbar-name">{b.name}</span>}
            <span className="evbar-count display">
              <AnimatedNumber value={total(b.id)} />
            </span>
          </div>
        </div>
      )}
      <div className="evbar-track" style={{ height }}>
        {segs.map((s) => (
          <div key={s.key} className="evbar-seg" style={{ width: `${s.w}%`, background: s.color }} title={s.title} />
        ))}
        <div className="evbar-marker" aria-hidden="true" />
      </div>
      {labels && rest.length > 0 && (
        <div className="evbar-others">
          {rest.map((c) => (
            <span key={c.id} className="legend-item">
              <span className="legend-key" style={{ background: c.color }} />
              {c.name} <b className="mono">{total(c.id)}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

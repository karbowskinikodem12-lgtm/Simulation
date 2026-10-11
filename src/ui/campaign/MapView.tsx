import { useMemo } from 'react';
import { ChartColumn, History, Mic, PartyPopper, Percent, Target, Vote, type LucideIcon } from 'lucide-react';
import { useGame, type MapMode } from '../../store/gameStore';
import { USMap, type MapMarker } from '../map/USMap';
import { STATE_BY_CODE, stateName } from '../../data/states';
import { leaderOf, rateState } from '../../engine/voterModel';
import { PHASES, phaseOf } from '../../engine/timeline';
import { candColor, dayLabel, effortStock, mapFills } from '../selectors';
import { DEM, REP, heatFill, marginFill, NEUTRAL, mix } from '../colors';
import { TUNING } from '../../engine/config';
import { SCHEDULE_META } from '../../engine/actions';
import type { GameState } from '../../engine/types';
import type { Snapshot } from '../../engine/voterModel';
import { L, type LStr } from '../../i18n';
import { useT } from '../../i18n/useT';

const MODES: { id: MapMode; label: LStr; icon: LucideIcon }[] = [
  { id: 'projection', label: L('Sondaże', 'Polls'), icon: ChartColumn },
  { id: 'winprob', label: L('Szanse', 'Win odds'), icon: Percent },
  { id: 'presence', label: L('Twoja kampania', 'Your campaign'), icon: Target },
  { id: 'lean', label: L('Historyczne', 'Historical'), icon: History },
];

export function StateTooltip({ game, snap, code, extra }: { game: GameState; snap: Snapshot; code: string; extra?: React.ReactNode }) {
  const s = STATE_BY_CODE[code];
  const est = snap.states[code].estimate;
  const und = snap.states[code].undecided;
  const l = leaderOf(est);
  const prob = game.forecast?.stateWinProb[code];
  const { t, loc } = useT();
  const rows = [...game.candidates].sort((a, b) => est[b.id] - est[a.id]);
  return (
    <>
      <div className="tt-head">
        <span>{loc(stateName(code))}</span>
        <span className="tag">
          {s.ev} {t('gł. el.', 'EV')}
        </span>
      </div>
      {rows.map((c) => (
        <div key={c.id} className="tt-row">
          <span className="row ellipsis">
            <span className="legend-key" style={{ background: c.color }} />
            <span className="ellipsis">{c.name}</span>
          </span>
          <span className="mono">
            <b>{(est[c.id] * (1 - und) * 100).toFixed(1)}%</b>
            {prob ? <span className="muted"> · {Math.round(prob[c.id] * 100)}%</span> : null}
          </span>
        </div>
      ))}
      <div className="tt-foot">
        {loc(rateState(game, est).label)} · {t('przewaga', 'margin')} {(l.margin * 100).toFixed(1)} {t('pkt', 'pts')}
        {extra}
      </div>
    </>
  );
}

function Legend({ mode }: { mode: MapMode }) {
  const game = useGame((s) => s.game)!;
  const { t } = useT();
  const focus = game.candidates.find((c) => c.id === game.playerId) ?? game.candidates[0];
  if (mode === 'presence') {
    return (
      <div className="map-legend">
        <span className="tiny muted">{t('Mniej', 'Less')}</span>
        <span className="legend-ramp">
          {[0.1, 0.3, 0.5, 0.75, 1].map((k) => (
            <span key={k} style={{ background: heatFill(focus.color, k) }} />
          ))}
        </span>
        <span className="tiny muted">{t('Więcej (wiece, reklamy, biura)', 'More (rallies, ads, offices)')}</span>
      </div>
    );
  }
  const [a, b] = mode === 'lean' ? [{ color: DEM, name: 'D' }, { color: REP, name: 'R' }] : [game.candidates[0], game.candidates[1]];
  const shades = mode === 'winprob' ? [1, 0.75, 0.5, 0.3] : [0.13, 0.08, 0.04, 0.01];
  const fill = (color: string, k: number) => (mode === 'winprob' ? mix(NEUTRAL, color, 0.15 + 0.85 * k) : marginFill(color, k));
  return (
    <div className="map-legend">
      <span className="tiny muted ellipsis" style={{ maxWidth: 110 }}>
        {a.name.split(' ').slice(-1)[0]}
      </span>
      <span className="legend-ramp">
        {shades.map((k) => (
          <span key={`a${k}`} style={{ background: fill(a.color, k) }} />
        ))}
        <span className="mid" style={{ background: '#4a5263' }} />
        {[...shades].reverse().map((k) => (
          <span key={`b${k}`} style={{ background: fill(b.color, k) }} />
        ))}
      </span>
      <span className="tiny muted ellipsis" style={{ maxWidth: 110 }}>
        {b.name.split(' ').slice(-1)[0]}
      </span>
      <span className="tiny faint">{mode === 'winprob' ? t('pewny · remis', 'certain · even') : t('pewny · remis', 'safe · toss-up')}</span>
    </div>
  );
}

export function MapView() {
  const game = useGame((s) => s.game)!;
  const snap = useGame((s) => s.snap)!;
  const mode = useGame((s) => s.mapMode);
  const selected = useGame((s) => s.selectedState);
  const { setMapMode, selectState } = useGame();
  const { t, loc } = useT();
  const fills = useMemo(() => mapFills(game, snap, mode), [game, snap, mode]);

  const markers = useMemo(() => {
    if (!game.playerId) return undefined;
    const m: Record<string, MapMarker> = {};
    const next = game.candidates.find((c) => c.id === game.playerId)!.schedule.find((a) => a.state);
    if (next?.state) m[next.state] = SCHEDULE_META[next.kind].icon;
    return m;
  }, [game]);

  return (
    <section className="view map-view">
      <div className="panel map-panel">
        <div className="map-toolbar">
          <div className="seg">
            {MODES.filter((m) => m.id !== 'presence' || game.playerId).map(({ id, label, icon: I }) => (
              <button key={id} className={mode === id ? 'on' : ''} onClick={() => setMapMode(id)}>
                <I />
                {loc(label)}
              </button>
            ))}
          </div>
          <Legend mode={mode} />
        </div>
        <div className="map-wrap">
          <USMap
            fills={fills}
            selected={selected}
            onSelect={(c) => selectState(selected === c ? null : c)}
            markers={markers}
            tooltip={(code) => (
              <StateTooltip
                game={game}
                snap={snap}
                code={code}
                extra={
                  mode === 'presence' && game.playerId ? (
                    <div>
                      {t('Wysiłek kampanii', 'Campaign effort')}: {effortStock(game, code, game.playerId).toFixed(1)}
                    </div>
                  ) : undefined
                }
              />
            )}
          />
        </div>
        <Timeline />
      </div>
    </section>
  );
}

function Timeline() {
  const game = useGame((s) => s.game)!;
  const { t, loc, lang } = useT();
  const T = game.settings.totalDays;
  const pct = (d: number) => `${(d / T) * 100}%`;
  const early = T - TUNING.earlyVotingDays;
  const phase = phaseOf(game);
  return (
    <div className="timeline">
      <div className="phase-track">
        {PHASES.filter((p) => p.to > p.from).map((p) => (
          <div key={p.id} className={`phase-seg${p.id === phase.id ? ' now' : ''}${game.day / T >= p.to ? ' past' : ''}`} style={{ width: `${(p.to - p.from) * 100}%` }} title={`${loc(p.label)}: ${loc(p.desc)}`}>
            <span>{loc(p.short)}</span>
          </div>
        ))}
      </div>
      <div className="timeline-track">
        <div className="timeline-early" style={{ left: pct(early), width: pct(TUNING.earlyVotingDays) }} title={t('Głosowanie przedterminowe', 'Early voting')} />
        <div className="timeline-fill" style={{ width: pct(game.day) }} />
        <div className="timeline-now" style={{ left: pct(game.day) }} />
        {game.conventions.map((cv) => (
          <div
            key={cv.candId}
            className={`timeline-mark${cv.done ? ' done' : ''}`}
            style={{ left: pct(cv.day), ['--mc' as string]: cv.done ? candColor(game, cv.candId) : undefined }}
            title={`${t('Konwencja', 'Convention')}: ${game.candidates.find((c) => c.id === cv.candId)?.name} · ${dayLabel(game, cv.day, false, lang)}`}
          >
            <PartyPopper />
          </div>
        ))}
        {game.debates.map((d) => (
          <div
            key={d.id}
            className={`timeline-mark${d.done ? ' done' : ''}`}
            style={{ left: pct(d.day), ['--mc' as string]: d.winner ? candColor(game, d.winner) : undefined }}
            title={`${loc(d.title)} · ${dayLabel(game, d.day, false, lang)}`}
          >
            <Mic />
          </div>
        ))}
        <div className="timeline-mark end" style={{ left: '100%' }} title={`${t('Dzień wyborów', 'Election Day')} · ${dayLabel(game, T, false, lang)}`}>
          <Vote />
        </div>
      </div>
      <div className="timeline-axis tiny faint">
        <span>{dayLabel(game, 0, false, lang)}</span>
        <span>
          {t('głosowanie przedterminowe od', 'early voting from')} {dayLabel(game, early, false, lang)}
        </span>
        <span>
          {t('Dzień wyborów', 'Election Day')} · {dayLabel(game, T, false, lang)}
        </span>
      </div>
    </div>
  );
}


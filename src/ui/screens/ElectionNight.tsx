import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Clock, Eye, Landmark, Radio, SkipForward, Trophy } from 'lucide-react';
import { useGame } from '../../store/gameStore';
import { STATES, STATE_BY_CODE, EV_TO_WIN, TOTAL_EV, stateName } from '../../data/states';
import { USMap, HatchPattern } from '../map/USMap';
import { EVBar } from '../charts/EVBar';
import { Avatar, PartyTag } from '../components/common';
import { EMPTY, marginFill } from '../colors';
import { createRng } from '../../engine/rng';
import { fmtVotes } from '../../engine/util';
import { LangSwitch } from '../components/LangSwitch';
import { Brand } from '../campaign/TopBar';
import { getLang, type Lang } from '../../i18n';
import { useT } from '../../i18n/useT';
import type { Candidate } from '../../engine/types';

const START = 18.5; // 6:30pm ET
const END = 27.5; // 3:30am ET

function clockLabel(t: number, lang: Lang = getLang()) {
  const h = Math.floor(t) % 24;
  const m = String(Math.floor((t % 1) * 60)).padStart(2, '0');
  if (lang === 'en') return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
  return `${String(h).padStart(2, '0')}:${m}`;
}

interface StateNight {
  code: string;
  reported: number;
  shares: Record<string, number>;
  leader: string;
  called: string | null;
  calledAt: number | null;
}

export function ElectionNight() {
  const game = useGame((s) => s.game)!;
  const setScreen = useGame((s) => s.setScreen);
  const result = game.result!;
  const { t: tr, loc, lang } = useT();
  const [t, setT] = useState(START);
  const [rate, setRate] = useState(1);
  const [queue, setQueue] = useState<string[]>([]);
  const [flash, setFlash] = useState<Set<string>>(new Set());
  const [victory, setVictory] = useState<'no' | 'show' | 'dismissed'>('no');
  const seen = useRef(new Set<string>());
  const last = useRef<number | null>(null);
  const paused = victory === 'show';

  // Deterministic per-state counting skew (early vs. late counted ballots).
  const skew = useMemo(() => {
    const rng = createRng(game.settings.seed ^ 0xabcdef);
    const out: Record<string, Record<string, number>> = {};
    for (const s of STATES) out[s.code] = Object.fromEntries(game.candidates.map((c) => [c.id, rng.normal(0, 0.025)]));
    return out;
  }, [game]);

  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  useEffect(() => {
    let raf = 0;
    const step = (now: number) => {
      if (last.current !== null) {
        const dt = (now - last.current) / 1000;
        if (!pausedRef.current) setT((v) => Math.min(END, v + dt * rate * (10 / 60))); // 10 game-minutes per second at 1x
      }
      last.current = now;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      last.current = null;
    };
  }, [rate]);

  const night = useMemo(() => {
    const out: Record<string, StateNight> = {};
    for (const s of STATES) {
      const r = result.states[s.code];
      const finalShares = r.shares;
      const sorted = Object.entries(finalShares).sort((a, b) => b[1] - a[1]);
      const margin = sorted[0][1] - sorted[1][1];
      const since = t - s.pollClose;
      let reported = since <= 0 ? 0 : 1 - Math.exp(-since * s.countSpeed * 1.25);
      if (reported > 0.985) reported = 1;
      const shares: Record<string, number> = {};
      let tot = 0;
      for (const c of game.candidates) {
        shares[c.id] = Math.max(0.001, finalShares[c.id] + skew[s.code][c.id] * (1 - reported));
        tot += shares[c.id];
      }
      for (const id of Object.keys(shares)) shares[id] /= tot;
      const needed = margin > 0.15 ? 0 : Math.max(0.25, 1 - margin * 8);
      const isCalled = since > 0 && reported >= needed;
      const calledAt = isCalled ? s.pollClose + (needed <= 0 ? 0 : -Math.log(1 - Math.min(0.985, needed)) / (s.countSpeed * 1.25)) : null;
      const leader = Object.entries(shares).sort((a, b) => b[1] - a[1])[0][0];
      out[s.code] = { code: s.code, reported, shares, leader, called: isCalled ? r.winner : null, calledAt };
    }
    return out;
  }, [t, result, game, skew]);

  const calledEv: Record<string, number> = {};
  for (const c of game.candidates) calledEv[c.id] = 0;
  let statesCalled = 0;
  let statesClosed = 0;
  for (const s of STATES) {
    const n = night[s.code];
    if (t >= s.pollClose) statesClosed++;
    if (n.called) {
      statesCalled++;
      for (const [id, ev] of Object.entries(result.states[s.code].ev)) calledEv[id] += ev;
    }
  }
  const evDecided = Object.values(calledEv).reduce((a, b) => a + b, 0);
  const projected = game.candidates.find((c) => calledEv[c.id] >= EV_TO_WIN);
  const allCalled = statesCalled === STATES.length;
  const finished = allCalled || t >= END;

  const fills: Record<string, string> = {};
  for (const s of STATES) {
    const n = night[s.code];
    const color = game.candidates.find((c) => c.id === result.states[s.code].winner)!.color;
    if (n.called) {
      const sh = Object.values(result.states[s.code].shares).sort((a, b) => b - a);
      fills[s.code] = marginFill(color, sh[0] - sh[1]);
    } else if (n.reported > 0) fills[s.code] = `url(#lead-${n.leader})`;
    else if (t >= s.pollClose) fills[s.code] = '#222b3b';
    else fills[s.code] = EMPTY;
  }

  const calls = STATES.filter((s) => night[s.code].called)
    .map((s) => ({ s, at: night[s.code].calledAt ?? 0 }))
    .sort((a, b) => b.at - a.at);

  const popular: Record<string, number> = {};
  let counted = 0;
  let totalVotes = 0;
  for (const c of game.candidates) popular[c.id] = 0;
  for (const s of STATES) {
    const n = night[s.code];
    const votes = result.states[s.code].totalVotes * n.reported;
    totalVotes += result.states[s.code].totalVotes;
    counted += votes;
    for (const c of game.candidates) popular[c.id] += votes * n.shares[c.id];
  }

  const keyRaces = STATES.map((s) => {
    const sh = Object.values(result.states[s.code].shares).sort((a, b) => b - a);
    return { s, m: sh[0] - sh[1] };
  })
    .sort((a, b) => a.m - b.m)
    .slice(0, 9)
    .sort((a, b) => b.s.ev - a.s.ev);

  const winner = game.candidates.find((c) => c.id === result.winner)!;

  // Queue newly called states for the "PROJECTED" lower third and flash them on the map.
  const callKey = calls.map((c) => c.s.code).join(',');
  useEffect(() => {
    const fresh = calls.filter((c) => !seen.current.has(c.s.code)).sort((a, b) => a.at - b.at);
    if (!fresh.length) return;
    fresh.forEach((c) => seen.current.add(c.s.code));
    // When skipping ahead, only announce the biggest prizes.
    const toShow = fresh.length > 8 ? [...fresh].sort((a, b) => b.s.ev - a.s.ev).slice(0, 4) : fresh;
    setQueue((q) => [...q, ...toShow.map((c) => c.s.code)].slice(-12));
    setFlash(new Set(fresh.map((c) => c.s.code)));
    const id = setTimeout(() => setFlash(new Set()), 1500);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callKey]);
  useEffect(() => {
    if (!queue.length) return;
    const ev = STATE_BY_CODE[queue[0]].ev;
    const ms = ((ev >= 10 ? 2600 : 1400) / Math.sqrt(rate)) * (queue.length > 4 ? 0.5 : 1);
    const id = setTimeout(() => setQueue((q) => q.slice(1)), ms);
    return () => clearTimeout(id);
  }, [queue, rate]);
  useEffect(() => {
    if (projected && victory === 'no') setVictory('show');
  }, [projected, victory]);
  const banner = queue[0];
  const bannerWinner = banner ? game.candidates.find((c) => c.id === night[banner]?.called) : undefined;
  const [a, b, ...rest] = game.candidates;

  return (
    <div className="night-screen">
      <header className="night-header">
        <Brand />
        <div className="vr" />
        <span className="live-badge">
          <span className="live-dot" />
          {finished ? tr('WYNIKI', 'RESULTS') : tr('NA ŻYWO', 'LIVE')}
        </span>
        <div className="night-title display">{tr('Wieczór wyborczy 2028', 'Election Night 2028')}</div>
        <div className="grow" />
        <div className="night-clock">
          <Clock />
          <span className="display">{clockLabel(t, lang)}</span>
          <span className="tiny muted">ET</span>
        </div>
        <div className="vr" />
        <div className="seg" role="group" aria-label={tr('Tempo liczenia', 'Counting speed')}>
          {[1, 3, 8].map((r) => (
            <button key={r} className={rate === r ? 'on' : ''} onClick={() => setRate(r)}>
              {r}×
            </button>
          ))}
        </div>
        <button className="btn sm" onClick={() => setT(END)} disabled={t >= END}>
          <SkipForward />
          {tr('Pomiń', 'Skip')}
        </button>
        <button className={`btn sm ${finished ? 'primary' : ''}`} onClick={() => setScreen('results')}>
          {tr('Podsumowanie wyborów', 'Election summary')}
          <ArrowRight />
        </button>
        <LangSwitch compact />
      </header>

      <section className="night-scoreboard">
        <ScoreSide c={a} votes={popular[a.id]} counted={counted} called={calledEv[a.id]} side="left" leading={calledEv[a.id] > calledEv[b.id]} />
        <div className="night-center">
          <EVBar candidates={game.candidates} ev={calledEv} height={30} size="lg" names={false} />
          <div className="night-stats">
            <span>
              <b className="mono">{statesCalled}</b>/{STATES.length} {tr('stanów rozstrzygniętych', 'states called')}
            </span>
            <span className="faint">·</span>
            <span>
              <b className="mono">{TOTAL_EV - evDecided}</b> {tr('głosów elektorskich w grze', 'electoral votes outstanding')}
            </span>
            <span className="faint">·</span>
            <span>
              <b className="mono">{totalVotes > 0 ? Math.round((counted / totalVotes) * 100) : 0}%</b> {tr('głosów policzonych', 'of votes counted')}
            </span>
          </div>
        </div>
        <ScoreSide c={b} votes={popular[b.id]} counted={counted} called={calledEv[b.id]} side="right" leading={calledEv[b.id] > calledEv[a.id]} />
      </section>
      {rest.length > 0 && (
        <div className="night-others">
          {rest.map((c) => (
            <span key={c.id} className="legend-item">
              <span className="legend-key" style={{ background: c.color }} />
              {c.name}: <b className="mono">{calledEv[c.id]}</b> {tr('gł. el.', 'EV')} · {counted > 0 ? ((popular[c.id] / counted) * 100).toFixed(1) : '0.0'}%
            </span>
          ))}
        </div>
      )}

      <div className="night-body">
        <div className="panel night-map">
          <div className="night-map-head">
            <div className="map-legend">
              <span className="legend-item">
                <span className="legend-sq" style={{ background: a.color }} />
                {tr('rozstrzygnięty', 'called')}
              </span>
              <span className="legend-item">
                <span className="legend-sq hatch" style={{ ['--hc' as string]: a.color }} />
                {tr('prowadzi', 'leading')}
              </span>
              <span className="legend-item">
                <span className="legend-sq" style={{ background: '#222b3b' }} />
                {tr('lokale zamknięte', 'polls closed')}
              </span>
              <span className="legend-item">
                <span className="legend-sq" style={{ background: EMPTY, boxShadow: 'inset 0 0 0 1px var(--line-3)' }} />
                {tr('głosowanie trwa', 'voting')}
              </span>
            </div>
            <span className="tiny muted">
              {statesClosed}/{STATES.length} {tr('stanów po zamknięciu lokali', 'states with polls closed')}
            </span>
          </div>

          {projected && victory === 'dismissed' && (
            <div className="winner-strip" style={{ boxShadow: `inset 3px 0 0 ${projected.color}` }}>
              <Trophy className="gold" />
              <span className="eyebrow">{tr('Projekcja', 'Projection')}</span>
              <span className="strong">{tr(`${projected.name} wygrywa wybory`, `${projected.name} wins the election`)}</span>
              <span className="mono muted">
                {calledEv[projected.id]} {tr('gł. el.', 'EV')}
              </span>
            </div>
          )}
          {finished && !projected && result.contingent && (
            <div className="winner-strip" style={{ boxShadow: `inset 3px 0 0 ${winner.color}` }}>
              <Landmark className="gold" />
              <span className="eyebrow">{tr(`Nikt nie ma ${EV_TO_WIN} głosów`, `No one reached ${EV_TO_WIN}`)}</span>
              <span className="strong">
                {tr('Izba Reprezentantów wybiera', 'The House of Representatives elects')}: {winner.name}
              </span>
            </div>
          )}

          <div className="night-map-wrap">
            <USMap
              fills={fills}
              flash={flash}
              defs={game.candidates.map((c) => (
                <HatchPattern key={c.id} id={`lead-${c.id}`} color={c.color} />
              ))}
              tooltip={(code) => <NightTooltip code={code} n={night[code]} t={t} />}
            />
          </div>

          {banner && bannerWinner && (
            <div className="call-banner" key={banner} style={{ ['--cc' as string]: bannerWinner.color }}>
              <div className="call-tag">
                <Radio />
                {tr('PROJEKCJA', 'PROJECTION')}
              </div>
              <div className="call-state display">{loc(stateName(banner)).toUpperCase()}</div>
              <div className="call-winner">
                <Avatar name={bannerWinner.name} color={bannerWinner.color} size={34} />
                <div>
                  <div className="eyebrow">{tr('Zwycięzca', 'Winner')}</div>
                  <div className="strong">{bannerWinner.name}</div>
                </div>
              </div>
              <div className="call-ev">
                <span className="display">+{result.states[banner].ev[bannerWinner.id] ?? STATE_BY_CODE[banner].ev}</span>
                <span className="eyebrow">{tr('gł. el.', 'EV')}</span>
              </div>
            </div>
          )}
        </div>

        <aside className="night-side">
          <div className="panel night-races">
            <div className="panel-head">
              <h3>{tr('Kluczowe stany', 'Key states')}</h3>
              <span className="tiny muted">{tr('najbliższe wyścigi', 'closest races')}</span>
            </div>
            <div className="race-list">
              {keyRaces.map(({ s }) => {
                const n = night[s.code];
                const sorted = game.candidates.map((c) => ({ c, v: n.shares[c.id] })).sort((x, y) => y.v - x.v);
                const calledBy = n.called ? game.candidates.find((c) => c.id === n.called)! : null;
                return (
                  <div key={s.code} className={`race-row${calledBy ? ' called' : ''}`}>
                    <div className="spread">
                      <span className="row" style={{ gap: 8 }}>
                        <span className="strong">{loc(stateName(s.code))}</span>
                        <span className="tag">{s.ev}</span>
                      </span>
                      {calledBy ? (
                        <span className="call-chip" style={{ background: calledBy.color }}>
                          <Check />
                          {calledBy.name.split(' ').slice(-1)[0]}
                        </span>
                      ) : n.reported > 0 ? (
                        <span className="tiny muted mono">
                          {Math.round(n.reported * 100)}% {tr('policzonych', 'counted')}
                        </span>
                      ) : (
                        <span className="tiny faint">
                          {tr('lokale do', 'polls close')} {clockLabel(s.pollClose, lang)}
                        </span>
                      )}
                    </div>
                    <div className="race-bar">
                      {n.reported > 0 ? (
                        sorted.map(({ c, v }) => <div key={c.id} style={{ width: `${v * 100}%`, background: c.color, opacity: calledBy || n.reported > 0.5 ? 1 : 0.65 }} />)
                      ) : (
                        <div style={{ width: '100%', background: 'var(--panel-3)' }} />
                      )}
                    </div>
                    {n.reported > 0 && (
                      <div className="spread tiny mono text-2">
                        {sorted.slice(0, 2).map(({ c, v }) => (
                          <span key={c.id} className="row" style={{ gap: 5 }}>
                            <span className="legend-key" style={{ background: c.color }} />
                            {(v * 100).toFixed(1)}%
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="panel night-calls">
            <div className="panel-head">
              <h3>{tr('Projekcje', 'Projections')}</h3>
              <span className="tiny muted mono">{calls.length}</span>
            </div>
            <div className="calls-list">
              {calls.length === 0 && <div className="empty">{tr('Pierwsze lokale zamykamy o 19:00 ET…', 'First polls close at 7:00 PM ET…')}</div>}
              {calls.map(({ s, at }) => {
                const w = game.candidates.find((c) => c.id === night[s.code].called)!;
                return (
                  <div key={s.code} className="call-item">
                    <span className="tiny muted mono call-time">{clockLabel(Math.max(s.pollClose, at), lang)}</span>
                    <span className="legend-key" style={{ background: w.color, width: 3, height: 14 }} />
                    <span className="grow ellipsis small">
                      <b>{loc(stateName(s.code))}</b> <span className="muted">{tr('dla', 'for')}</span> {w.name.split(' ').slice(-1)[0]}
                    </span>
                    <span className="mono small">{STATE_BY_CODE[s.code].ev}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {victory === 'show' && projected && (
        <div className="victory-overlay">
          <div className="confetti" aria-hidden="true">
            {Array.from({ length: 42 }, (_, i) => (
              <span
                key={i}
                style={{
                  left: `${(i * 37) % 100}%`,
                  background: i % 3 === 0 ? 'var(--gold)' : i % 3 === 1 ? projected.color : '#ffffff',
                  animationDelay: `${(i % 14) * 0.22}s`,
                  animationDuration: `${3.4 + (i % 5) * 0.5}s`,
                }}
              />
            ))}
          </div>
          <div className="victory-card" style={{ ['--vc' as string]: projected.color }}>
            <div className="eyebrow gold">{tr('Projekcja · wybory prezydenckie 2028', 'Projection · 2028 presidential election')}</div>
            <Avatar name={projected.name} color={projected.color} size={112} />
            <h1 className="display victory-name">{projected.name}</h1>
            <div className="victory-sub display">{tr('ZWYCIĘŻA W WYBORACH PREZYDENCKICH', 'WINS THE PRESIDENCY')}</div>
            <div className="victory-ev">
              <span className="display" style={{ color: projected.color }}>
                {calledEv[projected.id]}
              </span>
              <span className="muted">
                {tr('głosów elektorskich', 'electoral votes')}
                <br />
                {tr(`${EV_TO_WIN} potrzebnych do zwycięstwa`, `${EV_TO_WIN} needed to win`)}
              </span>
            </div>
            {game.playerId && <div className={`chip ${projected.isPlayer ? 'gold' : 'bad'}`}>{projected.isPlayer ? tr('Twoja kampania zwyciężyła!', 'Your campaign won!') : tr('Twoja kampania przegrała.', 'Your campaign lost.')}</div>}
            <div className="row" style={{ gap: 10, marginTop: 6 }}>
              <button className="btn lg" onClick={() => setVictory('dismissed')}>
                <Eye />
                {tr('Oglądaj dalej', 'Keep watching')}
              </button>
              <button className="btn primary lg" onClick={() => setScreen('results')}>
                {tr('Podsumowanie wyborów', 'Election summary')}
                <ArrowRight />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ScoreSide({ c, votes, counted, called, side, leading }: { c: Candidate; votes: number; counted: number; called: number; side: 'left' | 'right'; leading: boolean }) {
  const { t, lang } = useT();
  const share = counted > 0 ? (votes / counted) * 100 : 0;
  return (
    <div className={`score-side ${side}${leading ? ' leading' : ''}`}>
      <Avatar name={c.name} color={c.color} size={64} />
      <div className="col" style={{ gap: 4, minWidth: 0 }}>
        <div className="score-name ellipsis">{c.name}</div>
        <div className="row" style={{ gap: 6, justifyContent: side === 'right' ? 'flex-end' : undefined }}>
          <PartyTag c={c} />
          {called >= EV_TO_WIN && (
            <span className="chip gold">
              <Trophy />
              {t('Zwycięzca', 'Winner')}
            </span>
          )}
        </div>
        <div className="score-pop">
          <b className="mono">{share.toFixed(1)}%</b>
          <span className="muted mono">{fmtVotes(votes, lang)}</span>
        </div>
      </div>
    </div>
  );
}

function NightTooltip({ code, n, t: now }: { code: string; n: StateNight; t: number }) {
  const game = useGame((s) => s.game)!;
  const { t, loc, lang } = useT();
  const s = STATE_BY_CODE[code];
  const rows = [...game.candidates].sort((x, y) => n.shares[y.id] - n.shares[x.id]);
  return (
    <>
      <div className="tt-head">
        <span>{loc(stateName(code))}</span>
        <span className="tag">
          {s.ev} {t('gł. el.', 'EV')}
        </span>
      </div>
      {n.reported === 0 ? (
        <div className="small muted">{now >= s.pollClose ? t('Lokale zamknięte — czekamy na pierwsze wyniki', 'Polls closed — awaiting first results') : `${t('Lokale otwarte do', 'Polls open until')} ${clockLabel(s.pollClose, lang)} ET`}</div>
      ) : (
        <>
          {rows.map((c) => (
            <div key={c.id} className="tt-row">
              <span className="row ellipsis">
                <span className="legend-key" style={{ background: c.color }} />
                <span className="ellipsis">{c.name}</span>
                {n.called === c.id && <Check size={13} />}
              </span>
              <b className="mono">{(n.shares[c.id] * 100).toFixed(1)}%</b>
            </div>
          ))}
          <div className="tt-foot">
            {t(`Policzono ${Math.round(n.reported * 100)}% głosów`, `${Math.round(n.reported * 100)}% of votes counted`)}
            {n.called ? t(' · projekcja ogłoszona', ' · race called') : ''}
          </div>
        </>
      )}
    </>
  );
}

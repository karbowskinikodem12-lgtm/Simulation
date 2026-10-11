import { useMemo, useState } from 'react';
import { ArrowDown, ArrowDownRight, ArrowUpRight, ChartLine, CircleCheck, CircleX, Crosshair, Flag, House, LayoutDashboard, ListOrdered, Map as MapIcon, Medal, Mic, Plus, RotateCcw, ScrollText, Trophy, UsersRound, Vote, Wallet } from 'lucide-react';
import { useGame } from '../../store/gameStore';
import { STATES, STATE_BY_CODE, stateName } from '../../data/states';
import { PARTIES } from '../../data/parties';
import { USMap } from '../map/USMap';
import { EVBar } from '../charts/EVBar';
import { LineChart } from '../charts/LineChart';
import { Avatar, PartyTag } from '../components/common';
import { marginFill } from '../colors';
import { dayLabel } from '../selectors';
import { fmtMoney, fmtVotes } from '../../engine/util';
import { GROUP_LABEL, GROUP_SETS } from '../../engine/groups';
import { LangSwitch } from '../components/LangSwitch';
import { Brand } from '../campaign/TopBar';
import type { LStr } from '../../i18n';
import { useT } from '../../i18n/useT';

type Tab = 'summary' | 'states' | 'groups' | 'campaign';
type SortKey = 'name' | 'ev' | 'margin' | 'turnout';

export function ResultsScreen() {
  const game = useGame((s) => s.game)!;
  const { setScreen } = useGame();
  const [tab, setTab] = useState<Tab>('summary');
  const { t, loc, lang, q } = useT();
  const result = game.result;
  if (!result) {
    return (
      <div className="results-screen center" style={{ paddingTop: 80 }}>
        {t('Brak wyników.', 'No results.')}{' '}
        <button className="btn" onClick={() => setScreen('menu')}>
          {t('Menu', 'Menu')}
        </button>
      </div>
    );
  }
  const winner = game.candidates.find((c) => c.id === result.winner)!;
  const fills: Record<string, string> = {};
  for (const s of STATES) {
    const r = result.states[s.code];
    const sh = Object.values(r.shares).sort((a, b) => b - a);
    fills[s.code] = marginFill(game.candidates.find((c) => c.id === r.winner)!.color, sh[0] - sh[1]);
  }
  const player = game.candidates.find((c) => c.id === game.playerId);
  const tabs: [Tab, string, typeof LayoutDashboard][] = [
    ['summary', t('Podsumowanie', 'Summary'), LayoutDashboard],
    ['states', t('Wyniki w stanach', 'State results'), MapIcon],
    ['groups', t('Grupy wyborców', 'Voter groups'), UsersRound],
    ['campaign', t('Przebieg kampanii', 'Campaign recap'), ChartLine],
  ];

  return (
    <div className="results-screen">
      <header className="results-header">
        <Brand />
        <div className="vr" />
        <div className="results-heading">
          <div className="eyebrow">{t('Wybory prezydenckie 2028', '2028 Presidential Election')}</div>
          <div className="strong">{t('Wyniki ostateczne', 'Final results')}</div>
        </div>
        <nav className="tabs results-tabs">
          {tabs.map(([id, label, I]) => (
            <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
              <I />
              {label}
            </button>
          ))}
        </nav>
        <div className="grow" />
        <LangSwitch compact />
        <button className="btn sm" onClick={() => setScreen('election')}>
          <RotateCcw />
          {t('Powtórka wieczoru', 'Replay the night')}
        </button>
        <button className="btn sm primary" onClick={() => setScreen('setup')}>
          <Plus />
          {t('Nowe wybory', 'New election')}
        </button>
        <button className="btn sm ghost" onClick={() => setScreen('menu')}>
          <House />
          {t('Menu', 'Menu')}
        </button>
      </header>

      <div className="results-body" key={tab}>
        {tab === 'summary' && (
          <div className="results-summary rise-in">
            <div className="panel hero" style={{ boxShadow: `inset 4px 0 0 ${winner.color}` }}>
              <Avatar name={winner.name} color={winner.color} size={92} />
              <div className="grow col" style={{ gap: 6 }}>
                <span className={`hero-kicker${player ? (player.id === winner.id ? ' win' : ' loss') : ''}`}>
                  {player ? player.id === winner.id ? <Trophy /> : <Flag /> : <Medal />}
                  {player ? (player.id === winner.id ? t('Zwycięstwo', 'Victory') : t('Porażka', 'Defeat')) : t('Prezydent elekt', 'President-elect')}
                </span>
                <h1 className="hero-headline display">{loc(result.analysis.headline)}</h1>
                <div className="row wrap text-2" style={{ gap: 8 }}>
                  <PartyTag c={winner} />
                  <span>
                    {winner.name} · {loc(PARTIES[winner.party].name)} · {q(winner.slogan)}
                  </span>
                </div>
                <div className="summary-line">{loc(result.analysis.summary)}</div>
              </div>
              <div className="hero-stats">
                <div className="kpi">
                  <div className="kpi-label">{t('Frekwencja', 'Turnout')}</div>
                  <div className="hero-stat">{(result.turnout * 100).toFixed(1)}%</div>
                </div>
                <div className="kpi">
                  <div className="kpi-label">{t('Oddane głosy', 'Votes cast')}</div>
                  <div className="hero-stat">{fmtVotes(result.totalVotes, lang)}</div>
                </div>
              </div>
            </div>

            <div className="panel panel-body">
              <EVBar candidates={game.candidates} ev={result.ev} height={26} size="lg" />
            </div>

            <div className="results-grid">
              <div className="panel">
                <div className="panel-head">
                  <h3>
                    <Vote />
                    {t('Głosowanie powszechne', 'Popular vote')}
                  </h3>
                </div>
                <div className="panel-body col gap-16">
                  {[...game.candidates]
                    .sort((a, b) => result.popular[b.id] - result.popular[a.id])
                    .map((c) => (
                      <div key={c.id} className="col" style={{ gap: 6 }}>
                        <div className="spread">
                          <span className="row" style={{ gap: 9 }}>
                            <Avatar name={c.name} color={c.color} size={28} />
                            <span className="strong ellipsis">{c.name}</span>
                            <PartyTag c={c} />
                          </span>
                          <span className="row mono" style={{ gap: 8, alignItems: 'baseline' }}>
                            <b style={{ fontSize: 18 }}>{(result.popularShare[c.id] * 100).toFixed(1)}%</b>
                            <span className="muted small">{fmtVotes(result.popular[c.id], lang)}</span>
                          </span>
                        </div>
                        <div className="meter lg">
                          <div style={{ width: `${result.popularShare[c.id] * 100}%`, background: c.color }} />
                        </div>
                        <div className="tiny muted">
                          {result.ev[c.id]} {t('gł. el.', 'EV')} · {t('wygrane stany', 'states won')}: {STATES.filter((s) => result.states[s.code].winner === c.id).length} · {t('wydane', 'spent')} {fmtMoney(c.totals.spent, lang)} · {t('wiece', 'rallies')} {c.totals.rallies} · {t('wygrane debaty', 'debates won')} {c.totals.debatesWon}
                        </div>
                      </div>
                    ))}
                  <div className="results-minimap">
                    <USMap fills={fills} showLabels={false} callouts={false} />
                  </div>
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h3>
                    <Trophy />
                    {t(`Dlaczego wygrywa ${winner.name}?`, `Why ${winner.name} won`)}
                  </h3>
                </div>
                <div className="panel-body col gap-12">
                  <ul className="reason-list">
                    {result.analysis.reasons.map((r, i) => (
                      <li key={i}>
                        <CircleCheck className="good" />
                        <span>{loc(r)}</span>
                      </li>
                    ))}
                  </ul>
                  {result.analysis.caveats.length > 0 && (
                    <>
                      <div className="section-title" style={{ margin: '4px 0 0' }}>
                        {t('Co działało na korzyść rywali', 'What worked for the rivals')}
                      </div>
                      <ul className="reason-list">
                        {result.analysis.caveats.map((r, i) => (
                          <li key={i}>
                            <CircleX className="bad" />
                            <span>{loc(r)}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <div className="section-title" style={{ margin: '4px 0 0' }}>
                    {t('Czynniki w kluczowych stanach (zwycięzca vs. drugi kandydat)', 'Factors in key states (winner vs. runner-up)')}
                  </div>
                  <FactorChart factors={result.analysis.factors} color={winner.color} />
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h3>
                    <ScrollText />
                    {t('Najważniejsze wydarzenia kampanii', 'Key campaign events')}
                  </h3>
                </div>
                <div className="panel-body">
                  <KeyEvents />
                </div>
              </div>
            </div>
            <div className="results-grid two">
              <SwingStates />
              <BigWins />
            </div>
          </div>
        )}

        {tab === 'states' && <StatesTab fills={fills} />}
        {tab === 'groups' && <GroupsTab />}
        {tab === 'campaign' && <CampaignTab />}
      </div>
    </div>
  );
}

function FactorChart({ factors, color }: { factors: { label: LStr; value: number }[]; color: string }) {
  const max = Math.max(0.05, ...factors.map((f) => Math.abs(f.value)));
  const { loc } = useT();
  return (
    <div className="col" style={{ gap: 6 }}>
      {factors.map((f) => (
        <div key={f.label.en} className="factor-row">
          <span className="tiny text-2 ellipsis">{loc(f.label)}</span>
          <div className="factor-track">
            <div className="factor-zero" />
            <div
              className="factor-bar"
              style={{
                left: f.value >= 0 ? '50%' : `${50 - (Math.abs(f.value) / max) * 50}%`,
                width: `${(Math.abs(f.value) / max) * 50}%`,
                background: f.value >= 0 ? color : 'var(--bad)',
              }}
            />
          </div>
          <span className="tiny mono text-2 right">
            {f.value > 0 ? '+' : ''}
            {(f.value * 100).toFixed(0)}
          </span>
        </div>
      ))}
    </div>
  );
}

function KeyEvents() {
  const game = useGame((s) => s.game)!;
  const { t, loc, lang } = useT();
  const events = [...game.keyEvents]
    .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact) || a.day - b.day)
    .slice(0, 10)
    .sort((a, b) => a.day - b.day);
  return (
    <div className="timeline-list">
      {events.length === 0 && <div className="empty">{t('Spokojna kampania bez większych wstrząsów.', 'A calm campaign without major shocks.')}</div>}
      {events.map((e, i) => {
        const c = game.candidates.find((x) => x.id === e.candId);
        return (
          <div key={i} className="tl-item">
            <span className="tl-dot" style={{ background: c?.color ?? 'var(--gold)' }} />
            <div className="tiny muted">{dayLabel(game, e.day, false, lang)}</div>
            <div className="small">{loc(e.text)}</div>
          </div>
        );
      })}
    </div>
  );
}

function StatesTab({ fills }: { fills: Record<string, string> }) {
  const game = useGame((s) => s.game)!;
  const result = game.result!;
  const [sort, setSort] = useState<SortKey>('ev');
  const [selected, setSelected] = useState<string | null>(null);
  const [a, b] = [...game.candidates].sort((x, y) => result.ev[y.id] - result.ev[x.id]);
  const { t, loc, lang } = useT();
  const rows = useMemo(() => {
    const r = STATES.map((s) => {
      const res = result.states[s.code];
      const sh = Object.values(res.shares).sort((x, y) => y - x);
      return { s, res, margin: sh[0] - sh[1] };
    });
    const cmp: Record<SortKey, (x: (typeof r)[0], y: (typeof r)[0]) => number> = {
      name: (x, y) => loc(stateName(x.s.code)).localeCompare(loc(stateName(y.s.code)), lang),
      ev: (x, y) => y.s.ev - x.s.ev,
      margin: (x, y) => x.margin - y.margin,
      turnout: (x, y) => y.res.turnout - x.res.turnout,
    };
    return r.sort(cmp[sort]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, sort, lang]);
  const th = (k: SortKey, label: string) => (
    <th className={`sortable${sort === k ? ' sorted' : ''}${k === 'name' ? '' : ' r'}`} onClick={() => setSort(k)}>
      {label} {sort === k && <ArrowDown />}
    </th>
  );

  return (
    <div className="states-tab rise-in">
      <div className="panel states-map">
        <USMap fills={fills} selected={selected} onSelect={(c) => setSelected(c === selected ? null : c)} tooltip={(code) => <ResultTooltip code={code} />} />
        <div className="tiny muted center">{t('Mapa ostatecznych wyników · intensywność koloru = przewaga', 'Final results map · color intensity = margin')}</div>
      </div>
      <div className="panel table-wrap">
        <table className="table">
          <thead>
            <tr>
              {th('name', t('Stan', 'State'))}
              {th('ev', t('gł. el.', 'EV'))}
              {game.candidates.map((c) => (
                <th key={c.id} className="r">
                  <span className="row" style={{ gap: 5, justifyContent: 'flex-end' }}>
                    <span className="legend-key" style={{ background: c.color }} />
                    {c.name.split(' ').slice(-1)[0]}
                  </span>
                </th>
              ))}
              {th('margin', t('Przewaga', 'Margin'))}
              {th('turnout', t('Frekw.', 'Turnout'))}
              <th className="r">{t('Wcześniej', 'Early')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ s, res, margin }) => {
              const w = game.candidates.find((c) => c.id === res.winner)!;
              const split = Object.values(res.ev).filter((v) => v > 0).length > 1;
              return (
                <tr key={s.code} className={`clickable${selected === s.code ? ' sel' : ''}`} onClick={() => setSelected(s.code)}>
                  <td>
                    <span className="row" style={{ gap: 8 }}>
                      <span className="swatch" style={{ background: w.color }} />
                      <span className="strong">{loc(stateName(s.code))}</span>
                      {margin < 0.03 && <span className="tag">{t('o włos', 'razor-thin')}</span>}
                    </span>
                  </td>
                  <td className="r mono">{split ? game.candidates.map((c) => res.ev[c.id]).filter(Boolean).join('/') : s.ev}</td>
                  {game.candidates.map((c) => (
                    <td key={c.id} className={`r mono${c.id === res.winner ? ' strong' : ' text-2'}`}>
                      {(res.shares[c.id] * 100).toFixed(1)}%
                    </td>
                  ))}
                  <td className="r">
                    <span className="row mono" style={{ gap: 5, justifyContent: 'flex-end' }}>
                      <span className="legend-key" style={{ background: w.color }} />+{(margin * 100).toFixed(1)}
                    </span>
                  </td>
                  <td className="r mono">{(res.turnout * 100).toFixed(0)}%</td>
                  <td className="r mono muted">{(res.earlyShare * 100).toFixed(0)}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="tiny muted" style={{ padding: '10px 12px' }}>
          {a.name} vs {b.name}.{' '}
          {t('„Wcześniej” = odsetek głosów oddanych przed dniem wyborów. Maine i Nebraska przyznają część głosów według okręgów.', '“Early” = share of votes cast before Election Day. Maine and Nebraska award some electors by district.')}
        </div>
      </div>
    </div>
  );
}

function ResultTooltip({ code }: { code: string }) {
  const game = useGame((s) => s.game)!;
  const r = game.result!.states[code];
  const s = STATE_BY_CODE[code];
  const { t, loc, lang } = useT();
  const rows = [...game.candidates].sort((x, y) => r.shares[y.id] - r.shares[x.id]);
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
            <b>{(r.shares[c.id] * 100).toFixed(1)}%</b> <span className="muted">{fmtVotes(r.votes[c.id], lang)}</span>
          </span>
        </div>
      ))}
      <div className="tt-foot">
        {t('Frekwencja', 'Turnout')} {(r.turnout * 100).toFixed(1)}%
      </div>
    </>
  );
}

function CampaignTab() {
  const game = useGame((s) => s.game)!;
  const { t, loc, lang } = useT();
  const h = game.history;
  const markers = game.debates
    .filter((d) => d.done)
    .map((d, i) => ({ x: h.findIndex((x) => x.day === d.day), label: `D${i + 1}` }))
    .filter((m) => m.x >= 0);
  const lbl = (i: number) => dayLabel(game, h[i]?.day ?? 0, false, lang);
  const finalShares = game.result!.popularShare;
  return (
    <div className="campaign-tab rise-in">
      <div className="panel">
        <div className="panel-head">
          <h3>
            <ChartLine />
            {t('Poparcie w sondażach (średnia krajowa, %)', 'Poll support (national average, %)')}
          </h3>
        </div>
        <div className="panel-body">
          <LineChart height={250} series={game.candidates.map((c) => ({ id: c.id, label: c.name, color: c.color, values: h.map((x) => x.national[c.id] * (1 - x.undecided) * 100) }))} xLabels={lbl} markers={markers} yFormat={(v) => `${v.toFixed(0)}%`} />
          <div className="tiny muted" style={{ marginTop: 8 }}>
            {t('Wynik rzeczywisty', 'Actual result')}: {game.candidates.map((c) => `${c.name} ${(finalShares[c.id] * 100).toFixed(1)}%`).join(' · ')} —{' '}
            {t('różnica względem sondaży to błąd pomiaru i niezdecydowani.', 'the gap versus the polls is polling error plus undecided voters.')}
          </div>
        </div>
      </div>
      <div className="results-grid two">
        <div className="panel">
          <div className="panel-head">
            <h3>{t('Szanse na zwycięstwo (prognoza, %)', 'Win probability (forecast, %)')}</h3>
          </div>
          <div className="panel-body">
            <LineChart height={200} series={game.candidates.map((c) => ({ id: c.id, label: c.name, color: c.color, values: h.map((x) => x.winProb[c.id] * 100) }))} xLabels={lbl} yMin={0} yMax={100} markers={markers} refLine={50} refLabel="50%" yFormat={(v) => `${v.toFixed(0)}%`} legend={false} />
          </div>
        </div>
        <div className="panel">
          <div className="panel-head">
            <h3>{t('Prognozowane głosy elektorskie', 'Projected electoral votes')}</h3>
          </div>
          <div className="panel-body">
            <LineChart height={200} series={game.candidates.map((c) => ({ id: c.id, label: c.name, color: c.color, values: h.map((x) => x.ev[c.id] ?? 0) }))} xLabels={lbl} yMin={0} yMax={538} refLine={270} refLabel="270" markers={markers} legend={false} />
          </div>
        </div>
      </div>
      <div className="results-grid two">
        <div className="panel">
          <div className="panel-head">
            <h3>
              <Mic />
              {t('Debaty', 'Debates')}
            </h3>
          </div>
          <div className="panel-body col gap-12">
            {game.debates.map((d) => {
              const w = game.candidates.find((c) => c.id === d.winner);
              return (
                <div key={d.id} className="spread small">
                  <span>
                    {loc(d.title)} <span className="muted">· {dayLabel(game, d.day, false, lang)}</span>
                  </span>
                  {w ? (
                    <span className="row" style={{ gap: 6 }}>
                      <Trophy size={13} className="gold" />
                      <span className="legend-key" style={{ background: w.color }} />
                      {w.name} <span className="mono muted">{d.participants?.map((id) => `${d.flashPoll?.[id]}%`).join(' / ')}</span>
                    </span>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </div>
              );
            })}
            <div className="section-title" style={{ margin: '8px 0 0' }}>
              <span className="row" style={{ gap: 6 }}>
                <Wallet />
                {t('Finanse kampanii', 'Campaign finances')}
              </span>
            </div>
            <LineChart height={130} series={game.candidates.map((c) => ({ id: c.id, label: `${c.name} — ${t('gotówka', 'cash')}`, color: c.color, values: h.map((x) => x.funds?.[c.id] ?? 0) }))} xLabels={lbl} yMin={0} yFormat={(v) => fmtMoney(v, lang)} legend={false} />
            {game.candidates.map((c) => (
              <div key={c.id} className="spread small">
                <span className="row" style={{ gap: 7 }}>
                  <span className="legend-key" style={{ background: c.color }} />
                  {c.name}
                </span>
                <span className="mono text-2">
                  {t('zebrane', 'raised')} {fmtMoney(c.totals.raised, lang)} · {t('wydane', 'spent')} {fmtMoney(c.totals.spent, lang)} · {t('reklamy', 'ads')} {c.totals.adsRun}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="panel-head">
            <h3>
              <ListOrdered />
              {t('Kronika kampanii', 'Campaign chronicle')}
            </h3>
          </div>
          <div className="panel-body timeline-list" style={{ maxHeight: 420, overflow: 'auto' }}>
            {game.news
              .filter((n) => n.tone === 'breaking' || n.category === 'debate')
              .slice(0, 30)
              .map((n) => (
                <div key={n.id} className="tl-item">
                  <span className="tl-dot" style={{ background: game.candidates.find((c) => c.id === n.candId)?.color ?? 'var(--gold)' }} />
                  <div className="tiny muted">{dayLabel(game, n.day, false, lang)}</div>
                  <div className="small">{loc(n.headline)}</div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SwingStates() {
  const game = useGame((s) => s.game)!;
  const result = game.result!;
  const base = game.baseline;
  const { t, loc } = useT();
  const codes = result.analysis.swingStates.length ? result.analysis.swingStates : STATES.filter((s) => Math.abs(s.lean) < 0.04).map((s) => s.code);
  return (
    <div className="panel">
      <div className="panel-head">
        <h3>
          <Crosshair />
          {t('Stany wahające się', 'Swing states')}
        </h3>
        <span className="tiny muted">{t('wynik · zmiana od startu kampanii', 'result · change since campaign launch')}</span>
      </div>
      <div className="panel-body col" style={{ gap: 4 }}>
        {codes.map((code) => {
          const r = result.states[code];
          const w = game.candidates.find((c) => c.id === r.winner)!;
          const sorted = Object.entries(r.shares).sort((a, b) => b[1] - a[1]);
          const second = sorted[1][0];
          const margin = sorted[0][1] - sorted[1][1];
          const baseMargin = base ? (base.stateShares[code][w.id] ?? 0) - (base.stateShares[code][second] ?? 0) : 0;
          const flipped = base ? Object.entries(base.stateShares[code]).sort((a, b) => b[1] - a[1])[0][0] !== w.id : false;
          const d = margin - baseMargin;
          return (
            <div key={code} className="swing-row">
              <span className="swatch" style={{ background: w.color }} />
              <span className="strong ellipsis">{loc(stateName(code))}</span>
              <span className="tiny muted mono">{STATE_BY_CODE[code].ev}</span>
              <div className="stack">
                {game.candidates.map((c) => (
                  <div key={c.id} style={{ width: `${r.shares[c.id] * 100}%`, background: c.color }} />
                ))}
              </div>
              <span className="mono small right">+{(margin * 100).toFixed(1)}</span>
              <span className={`delta ${d >= 0 ? 'good' : 'bad'}`} title={t('Zmiana przewagi zwycięzcy względem początku kampanii', 'Change in the winner’s margin since the campaign began')}>
                {d >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {Math.abs(d * 100).toFixed(1)}
              </span>
              {flipped ? <span className="tag gold-tag">{t('Przejęty', 'Flipped')}</span> : <span />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BigWins() {
  const game = useGame((s) => s.game)!;
  const result = game.result!;
  const { t, loc } = useT();
  return (
    <div className="panel">
      <div className="panel-head">
        <h3>
          <Medal />
          {t('Największe zwycięstwa i porażki', 'Biggest wins and losses')}
        </h3>
      </div>
      <div className="panel-body bigwins-grid" style={{ gridTemplateColumns: `repeat(${game.candidates.length}, minmax(0, 1fr))` }}>
        {game.candidates.map((c) => {
          const rows = STATES.map((s) => {
            const sh = result.states[s.code].shares;
            const best = Math.max(...Object.entries(sh).filter(([id]) => id !== c.id).map(([, v]) => v));
            return { code: s.code, m: sh[c.id] - best };
          });
          const wins = rows.filter((r) => r.m > 0).sort((a, b) => b.m - a.m).slice(0, 3);
          const losses = rows.filter((r) => r.m < 0).sort((a, b) => a.m - b.m).slice(0, 3);
          const closest = rows.filter((r) => r.m < 0).sort((a, b) => b.m - a.m)[0];
          return (
            <div key={c.id} className="col" style={{ gap: 5 }}>
              <span className="row strong" style={{ gap: 7 }}>
                <span className="legend-key" style={{ background: c.color }} />
                {c.name}
              </span>
              <div className="eyebrow" style={{ marginTop: 4 }}>
                {t('Najwyższe wygrane', 'Largest wins')}
              </div>
              {wins.length === 0 && <div className="tiny muted">—</div>}
              {wins.map((r) => (
                <div key={r.code} className="spread small">
                  <span>{loc(stateName(r.code))}</span>
                  <span className="mono good">+{(r.m * 100).toFixed(1)}</span>
                </div>
              ))}
              <div className="eyebrow" style={{ marginTop: 6 }}>
                {t('Najdotkliwsze porażki', 'Heaviest losses')}
              </div>
              {losses.map((r) => (
                <div key={r.code} className="spread small">
                  <span>{loc(stateName(r.code))}</span>
                  <span className="mono bad">{(r.m * 100).toFixed(1)}</span>
                </div>
              ))}
              {closest && (
                <div className="tiny text-2" style={{ marginTop: 6 }}>
                  {t('Najbliżej wygranej', 'Closest to winning')}: <b>{loc(stateName(closest.code))}</b> ({(closest.m * 100).toFixed(1)} {t('pkt', 'pts')})
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GroupsTab() {
  const game = useGame((s) => s.game)!;
  const result = game.result!;
  const base = game.baseline;
  const { t, loc } = useT();
  return (
    <div className="groups-tab rise-in">
      <div className="panel">
        <div className="panel-head">
          <h3>
            <UsersRound />
            {t('Sondaż powyborczy — jak głosowały grupy wyborców', 'Exit poll — how voter groups voted')}
          </h3>
          <span className="tiny muted">{t('poparcie · frekwencja · zmiana od początku kampanii', 'support · turnout · change since campaign launch')}</span>
        </div>
        <div className="panel-body col gap-16">
          <div className="chart-legend" style={{ margin: 0 }}>
            {game.candidates.map((c) => (
              <span key={c.id} className="legend-item">
                <span className="legend-key" style={{ background: c.color }} />
                {c.name}
              </span>
            ))}
          </div>
          {GROUP_SETS.map((set) => (
            <div key={set.label.en} className="col" style={{ gap: 8 }}>
              <div className="eyebrow">{loc(set.label)}</div>
              {set.ids.map((g) => {
                const r = result.groups[g];
                const b = base?.groups[g];
                const lead = Object.entries(r.shares).sort((x, y) => y[1] - x[1])[0][0];
                const lc = game.candidates.find((c) => c.id === lead)!;
                const shift = b ? r.shares[lead] - b.shares[lead] : 0;
                return (
                  <div key={g} className="exit-row">
                    <span className="small strong ellipsis">{loc(GROUP_LABEL[g])}</span>
                    <div className="exit-bar">
                      {game.candidates.map((c) => (
                        <div key={c.id} style={{ width: `${r.shares[c.id] * 100}%`, background: c.color }}>
                          {r.shares[c.id] > 0.12 && <span>{Math.round(r.shares[c.id] * 100)}%</span>}
                        </div>
                      ))}
                    </div>
                    <span className="tiny mono text-2" title={t('Frekwencja w grupie', 'Turnout within the group')}>
                      <Vote size={12} className="muted" style={{ verticalAlign: -2, marginRight: 4 }} />
                      {Math.round(r.turnout * 100)}%
                      {b && (
                        <span className={r.turnout - b.turnout >= 0 ? 'good' : 'bad'}>
                          {' '}
                          ({r.turnout - b.turnout >= 0 ? '+' : ''}
                          {((r.turnout - b.turnout) * 100).toFixed(1)})
                        </span>
                      )}
                    </span>
                    <span className={`delta ${shift >= 0 ? 'good' : 'bad'}`} title={t(`Zmiana poparcia ${lc.name} od startu kampanii`, `Change in support for ${lc.name} since campaign launch`)}>
                      <span className="legend-key" style={{ background: lc.color, marginRight: 4 }} />
                      {shift >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                      {Math.abs(shift * 100).toFixed(1)}
                    </span>
                    <span className="tiny muted mono right" title={t('Udział w elektoracie', 'Share of the electorate')}>
                      {Math.round(r.size * 100)}% {t('elektoratu', 'of voters')}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="panel" style={{ alignSelf: 'start' }}>
        <div className="panel-head">
          <h3>{t('Co mówią sondaże powyborcze', 'What the exit polls say')}</h3>
        </div>
        <div className="panel-body col gap-12">
          <div className="summary-line" style={{ marginTop: 0 }}>
            {loc(result.analysis.summary)}
          </div>
          <ul className="reason-list">
            {result.analysis.reasons.slice(0, 3).map((r, i) => (
              <li key={i}>
                <CircleCheck className="good" />
                <span>{loc(r)}</span>
              </li>
            ))}
          </ul>
          <div className="tiny muted">
            {t('Frekwencja ogółem', 'Overall turnout')}: {(result.turnout * 100).toFixed(1)}%
            {base ? t(` (prognoza na starcie kampanii: ${(base.turnout * 100).toFixed(1)}%)`, ` (forecast at campaign launch: ${(base.turnout * 100).toFixed(1)}%)`) : ''}.{' '}
            {t('Grupy nakładają się na siebie — ten sam wyborca należy do grupy wiekowej, miejsca zamieszkania, wykształcenia i dochodu.', 'Groups overlap — the same voter belongs to an age group, a place type, an education level and an income bracket.')}
          </div>
        </div>
      </div>
    </div>
  );
}

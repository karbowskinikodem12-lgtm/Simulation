import { useState } from 'react';
import { ChartLine, Crosshair, ListOrdered, Percent, Sigma, Tally5 } from 'lucide-react';
import { useGame } from '../../../store/gameStore';
import { stateName } from '../../../data/states';
import { ISSUES } from '../../../data/issues';
import { pollAverage, scopeName } from '../../../engine/polls';
import { LineChart } from '../../charts/LineChart';
import { Icon } from '../../components/Icon';
import { Kpi } from '../../components/common';
import { dayLabel } from '../../selectors';
import { SWING_SET } from '../shared';
import { useT } from '../../../i18n/useT';

export function PollsView() {
  const game = useGame((s) => s.game)!;
  const snap = useGame((s) => s.snap)!;
  const selectState = useGame((s) => s.selectState);
  const { t, loc, lang } = useT();
  const [filter, setFilter] = useState<'all' | 'national' | 'swing'>('all');
  const h = game.history;
  const lbl = (i: number) => dayLabel(game, h[i]?.day ?? 0, false, lang);
  const markers = game.debates.filter((d) => d.done).map((d, i) => ({ x: h.findIndex((x) => x.day === d.day), label: `D${i + 1}` })).filter((m) => m.x >= 0);
  const polls = game.polls.filter((p) => (filter === 'all' ? true : filter === 'national' ? p.scope === 'national' : SWING_SET.includes(p.scope))).slice(0, 40);
  const avg = pollAverage(game, 'national');
  const salience = [...ISSUES].sort((a, b) => snap.salience[b.id] - snap.salience[a.id]);
  const maxSal = Math.max(...Object.values(snap.salience));

  return (
    <section className="view scroll-view">
      <div className="view-grid">
        <div className="panel span-8">
          <div className="panel-head">
            <h3>
              <ChartLine />
              {t('Średnia sondaży krajowych', 'National polling average')}
            </h3>
            <span className="tiny muted">{t('% poparcia, bez niezdecydowanych', '% support, excluding undecided')}</span>
          </div>
          <div className="panel-body">
            <LineChart height={240} series={game.candidates.map((c) => ({ id: c.id, label: c.name, color: c.color, values: h.map((x) => x.national[c.id] * (1 - x.undecided) * 100) }))} xLabels={lbl} markers={markers} yFormat={(v) => `${v.toFixed(0)}%`} />
          </div>
        </div>

        <div className="panel span-4">
          <div className="panel-head">
            <h3>
              <Sigma />
              {t('Prognoza', 'Forecast')}
            </h3>
            <span className="tiny muted">{t('400 symulacji', '400 simulations')}</span>
          </div>
          <div className="panel-body col gap-16">
            {game.candidates.map((c) => {
              const p = game.forecast?.winProb[c.id] ?? 0;
              return (
                <div key={c.id} className="col" style={{ gap: 6 }}>
                  <div className="spread">
                    <span className="row" style={{ gap: 7 }}>
                      <span className="legend-key" style={{ background: c.color }} />
                      <span className="strong ellipsis">{c.name}</span>
                    </span>
                    <span className="forecast-num">{Math.round(p * 100)}%</span>
                  </div>
                  <div className="meter lg">
                    <div style={{ width: `${p * 100}%`, background: c.color }} />
                  </div>
                  <div className="tiny muted">
                    {t('średnio', 'average')} {Math.round(game.forecast?.evMean[c.id] ?? 0)} {t('głosów elektorskich', 'electoral votes')}
                  </div>
                </div>
              );
            })}
            <div className="kpi-row">
              <Kpi label={t('Niezdecydowani', 'Undecided')} value={`${(avg?.undecided ?? snap.undecided * 100).toFixed(1)}%`} />
              <Kpi label={t('Frekwencja', 'Turnout')} value={`${(snap.turnout * 100).toFixed(0)}%`} sub={t('prognoza', 'projected')} />
              <Kpi label={t('Sondaże', 'Polls')} value={avg?.count ?? 0} sub={t('ostatnie 14 dni', 'last 14 days')} />
            </div>
          </div>
        </div>

        <div className="panel span-6">
          <div className="panel-head">
            <h3>
              <Percent />
              {t('Szanse na zwycięstwo', 'Win probability')}
            </h3>
          </div>
          <div className="panel-body">
            <LineChart height={190} series={game.candidates.map((c) => ({ id: c.id, label: c.name, color: c.color, values: h.map((x) => x.winProb[c.id] * 100) }))} xLabels={lbl} yMin={0} yMax={100} refLine={50} refLabel="50%" markers={markers} yFormat={(v) => `${v.toFixed(0)}%`} legend={false} />
          </div>
        </div>
        <div className="panel span-6">
          <div className="panel-head">
            <h3>
              <Tally5 />
              {t('Prognozowane głosy elektorskie', 'Projected electoral votes')}
            </h3>
          </div>
          <div className="panel-body">
            <LineChart height={190} series={game.candidates.map((c) => ({ id: c.id, label: c.name, color: c.color, values: h.map((x) => x.ev[c.id] ?? 0) }))} xLabels={lbl} yMin={0} yMax={538} refLine={270} refLabel="270" markers={markers} legend={false} />
          </div>
        </div>

        <div className="panel span-5">
          <div className="panel-head">
            <h3>
              <Crosshair />
              {t('Stany wahające się', 'Swing states')}
            </h3>
            <span className="tiny muted">{t('średnia 21 dni', '21-day average')}</span>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>{t('Stan', 'State')}</th>
                {game.candidates.map((c) => (
                  <th key={c.id} className="r">
                    <span className="row" style={{ gap: 5, justifyContent: 'flex-end' }}>
                      <span className="legend-key" style={{ background: c.color }} />
                      {c.name.split(' ').slice(-1)[0]}
                    </span>
                  </th>
                ))}
                <th className="r">{t('Przewaga', 'Margin')}</th>
                <th className="r">{t('Źródło', 'Source')}</th>
              </tr>
            </thead>
            <tbody>
              {SWING_SET.map((code) => {
                const a = pollAverage(game, code, 21);
                const est = snap.states[code];
                const vals = game.candidates.map((c) => (a ? a.results[c.id] : est.estimate[c.id] * (1 - est.undecided) * 100));
                const order = vals.map((v, i) => ({ v, i })).sort((x, y) => y.v - x.v);
                const lead = game.candidates[order[0].i];
                return (
                  <tr key={code} className="clickable" onClick={() => selectState(code)}>
                    <td className="strong">{loc(stateName(code))}</td>
                    {vals.map((v, i) => (
                      <td key={i} className={`r mono${i === order[0].i ? ' strong' : ' text-2'}`}>
                        {v.toFixed(1)}
                      </td>
                    ))}
                    <td className="r">
                      <span className="row" style={{ gap: 5, justifyContent: 'flex-end' }}>
                        <span className="legend-key" style={{ background: lead.color }} />
                        <span className="mono">+{(order[0].v - order[1].v).toFixed(1)}</span>
                      </span>
                    </td>
                    <td className="r tiny muted">{a ? t(`${a.count} sond.`, `${a.count} polls`) : t('model', 'model')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="panel span-7 polls-feed">
          <div className="panel-head">
            <h3>
              <ListOrdered />
              {t('Najnowsze sondaże', 'Latest polls')}
            </h3>
            <div className="seg">
              {(
                [
                  ['all', t('Wszystkie', 'All')],
                  ['national', t('Kraj', 'National')],
                  ['swing', t('Wahające się', 'Swing')],
                ] as const
              ).map(([id, l]) => (
                <button key={id} className={filter === id ? 'on' : ''} onClick={() => setFilter(id)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('Data', 'Date')}</th>
                  <th>{t('Zakres', 'Scope')}</th>
                  <th>{t('Pracownia', 'Pollster')}</th>
                  {game.candidates.map((c) => (
                    <th key={c.id} className="r">
                      <span className="legend-key" style={{ background: c.color }} />
                    </th>
                  ))}
                  <th className="r">n</th>
                  <th className="r">±</th>
                </tr>
              </thead>
              <tbody>
                {polls.map((p) => {
                  const top = Math.max(...Object.values(p.results));
                  return (
                    <tr key={p.id} className={p.scope !== 'national' ? 'clickable' : ''} onClick={() => p.scope !== 'national' && selectState(p.scope)}>
                      <td className="muted">{dayLabel(game, p.day, false, lang)}</td>
                      <td>
                        <span className="row" style={{ gap: 6 }}>
                          <span className="strong">{loc(scopeName(p.scope))}</span>
                          {SWING_SET.includes(p.scope) && <span className="tag">{t('wahający', 'swing')}</span>}
                        </span>
                      </td>
                      <td className="text-2">{p.pollster}</td>
                      {game.candidates.map((c) => (
                        <td key={c.id} className={`r mono${p.results[c.id] === top ? ' strong' : ' text-2'}`}>
                          {p.results[c.id].toFixed(0)}%
                        </td>
                      ))}
                      <td className="r mono muted">{p.sample}</td>
                      <td className="r mono muted">{p.moe}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {polls.length === 0 && <div className="empty">{t('Brak sondaży', 'No polls yet')}</div>}
          </div>
        </div>

        <div className="panel span-12">
          <div className="panel-head">
            <h3>{t('Agenda kampanii — najważniejsze tematy', 'Campaign agenda — top issues')}</h3>
            <span className="tiny muted">{t('udział tematu w uwadze wyborców', 'share of voter attention')}</span>
          </div>
          <div className="panel-body issue-grid">
            {salience.map((iss) => (
              <div key={iss.id} className="issue-bar">
                <span className="row ellipsis" style={{ gap: 7 }}>
                  <Icon name={iss.icon} size={14} className="muted" />
                  <span className="ellipsis">{loc(iss.label)}</span>
                </span>
                <div className="meter">
                  <div style={{ width: `${(snap.salience[iss.id] / maxSal) * 100}%`, background: 'var(--gold)' }} />
                </div>
                <span className="mono tiny muted">{(snap.salience[iss.id] * 100).toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

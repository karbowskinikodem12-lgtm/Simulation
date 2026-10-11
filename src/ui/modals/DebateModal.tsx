import { useEffect } from 'react';
import { ArrowRight, ArrowDownRight, ArrowUpRight, ClipboardList, Mic, Newspaper, Rocket, ShieldCheck, ShieldAlert, Swords } from 'lucide-react';
import { useGame } from '../../store/gameStore';
import { APPROACH_META } from '../../data/debateText';
import { ISSUE_BY_ID } from '../../data/issues';
import { APPROACHES, DEBATE_ROUNDS, STRATEGIES, STRATEGY_META } from '../../engine/debate';
import { issueEdge } from '../../engine/voterModel';
import { Avatar, Modal } from '../components/common';
import { Icon } from '../components/Icon';
import { DEM, REP } from '../colors';
import { useT } from '../../i18n/useT';

export function DebateModal() {
  const game = useGame((s) => s.game)!;
  const { debatePick, debateFinish, debateClose, debateStrategy } = useGame();
  const { t, loc, q } = useT();
  const live = game.liveDebate;
  const answering = !!live && live.stage === 'rounds' && live.round < DEBATE_ROUNDS;

  // Number keys answer the current question.
  useEffect(() => {
    if (!answering) return;
    const onKey = (e: KeyboardEvent) => {
      const i = Number(e.key) - 1;
      if (i >= 0 && i < APPROACHES.length) debatePick(APPROACHES[i]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answering, live?.round, debatePick]);

  if (!live) return null;
  const slot = game.debates.find((d) => d.id === live.slotId)!;
  const parts = live.participants.map((id) => game.candidates.find((c) => c.id === id)!);
  const roundsDone = live.round >= DEBATE_ROUNDS;
  const last = live.rounds[live.rounds.length - 1];
  const topic = !roundsDone ? live.topics[live.round] : null;
  const edge = topic && game.playerId ? issueEdge(game, game.playerId, topic) : 0;
  const totalAll = parts.reduce((a, c) => a + Math.max(1, live.totals[c.id]), 0);
  const report = slot.report;

  return (
    <Modal xl className="debate-modal">
      <div className="debate-header">
        <div className="row" style={{ gap: 10 }}>
          {live.stage === 'report' ? (
            <span className="chip">
              <ClipboardList />
              {t('PO DEBACIE', 'POST-DEBATE')}
            </span>
          ) : (
            <span className="live-badge">
              <span className="live-dot" />
              {t('NA ŻYWO', 'LIVE')}
            </span>
          )}
          <h2 className="display debate-title">{loc(slot.title)}</h2>
        </div>
        {live.stage !== 'strategy' && (
          <div className="round-pips">
            {Array.from({ length: DEBATE_ROUNDS }, (_, i) => (
              <span key={i} className={`round-pip${i < live.round ? ' done' : ''}${i === live.round && live.stage === 'rounds' ? ' now' : ''}`}>
                {i + 1}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="modal-body debate-body">
        {live.stage === 'strategy' && (
          <div className="col gap-16">
            <div className="briefing">
              <div className="eyebrow">{t('Odprawa przed debatą', 'Pre-debate briefing')}</div>
              <div className="briefing-q">{t('Sztab czeka na decyzję: jaką strategię przyjmujesz na dzisiejszy wieczór?', 'Your team is waiting: what is your strategy for tonight?')}</div>
              <div className="row wrap" style={{ gap: 6 }}>
                <span className="tiny muted">{t('Spodziewane tematy', 'Expected topics')}:</span>
                {live.topics.map((tp, i) => (
                  <span key={`${tp}${i}`} className="chip">
                    <Icon name={ISSUE_BY_ID[tp].icon} />
                    {loc(ISSUE_BY_ID[tp].label)}
                  </span>
                ))}
              </div>
            </div>
            <div className="strategy-cards">
              {STRATEGIES.map((st) => (
                <button key={st} className="approach-btn" onClick={() => debateStrategy(st)}>
                  <span className="approach-icon">
                    <Icon name={STRATEGY_META[st].icon} size={20} />
                  </span>
                  <span className="strong">{loc(STRATEGY_META[st].label)}</span>
                  <span className="tiny muted">{loc(STRATEGY_META[st].desc)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {live.stage !== 'strategy' && (
          <div className="debate-podiums" style={{ gridTemplateColumns: `repeat(${parts.length}, minmax(0, 1fr))` }}>
            {parts.map((c) => {
              const share = Math.max(1, live.totals[c.id]) / totalAll;
              const strat = live.strategies[c.id];
              return (
                <div key={c.id} className={`podium${c.isPlayer ? ' me' : ''}`} style={{ boxShadow: `inset 0 3px 0 ${c.color}` }}>
                  <Avatar name={c.name} color={c.color} size={56} />
                  <div className="strong" style={{ marginTop: 8 }}>
                    {c.name}
                  </div>
                  <div className="tiny muted row" style={{ gap: 5, justifyContent: 'center' }}>
                    {strat && (c.isPlayer || live.stage === 'report') ? (
                      <>
                        <Icon name={STRATEGY_META[strat].icon} size={12} />
                        {loc(STRATEGY_META[strat].label)}
                      </>
                    ) : (
                      `${t('Przygotowanie', 'Preparation')} ${Math.round(c.debatePrep)}/100`
                    )}
                  </div>
                  {report ? (
                    <div className="grade display">{report.grades[c.id]}</div>
                  ) : (
                    <div className="meter lg" style={{ width: '100%', marginTop: 12 }}>
                      <div style={{ width: `${live.round ? share * 100 : 100 / parts.length}%`, background: c.color }} />
                    </div>
                  )}
                  {last && !report && (
                    <div className="podium-pick">
                      <Icon name={APPROACH_META[last.picks[c.id]].icon} size={13} />
                      {loc(APPROACH_META[last.picks[c.id]].label)}
                      <b className="mono">
                        {last.scores[c.id].toFixed(0)} {t('pkt', 'pts')}
                      </b>
                    </div>
                  )}
                  {report && slot.flashPoll && (
                    <div className="small text-2" style={{ marginTop: 4 }}>
                      {t('Sondaż po debacie', 'Post-debate poll')}: <b className="mono">{slot.flashPoll[c.id]}%</b>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {last && live.stage === 'rounds' && (
          <div className="debate-commentary">
            <Mic />
            <div className="col" style={{ gap: 4 }}>
              {last.commentary.map((line, i) => (
                <div key={i} className="small text-2">
                  {loc(line)}
                </div>
              ))}
            </div>
          </div>
        )}

        {live.stage === 'rounds' && !roundsDone && topic && (
          <div className="col gap-12">
            <div className="question-box">
              <div className="spread">
                <span className="eyebrow row" style={{ gap: 6 }}>
                  {t('Runda', 'Round')} {live.round + 1} / {DEBATE_ROUNDS}
                  <span className="faint">·</span>
                  <Icon name={ISSUE_BY_ID[topic].icon} size={13} />
                  {loc(ISSUE_BY_ID[topic].label)}
                </span>
                <span className={`chip ${edge > 0.1 ? 'good' : edge < -0.1 ? 'bad' : ''}`}>
                  {edge > 0.1 ? <ShieldCheck /> : edge < -0.1 ? <ShieldAlert /> : <Swords />}
                  {edge > 0.1 ? t('Temat Ci sprzyja', 'Favorable topic') : edge < -0.1 ? t('Trudny temat', 'Tough topic') : t('Temat neutralny', 'Neutral topic')}
                </span>
              </div>
              <div className="question-text">{q(loc(live.questions[live.round]))}</div>
              <div className="tiny muted">
                {edge > 0.1
                  ? t('Twoje stanowisko jest bliższe wyborcom.', 'Your position is closer to voters.')
                  : edge < -0.1
                    ? t('Większość wyborców myśli inaczej niż Ty. Rozważ unik.', 'Most voters disagree with you. Consider a pivot.')
                    : t('Żaden kandydat nie ma tu wyraźnej przewagi.', 'Neither side has a clear edge here.')}
              </div>
            </div>
            <div className="approach-grid">
              {APPROACHES.map((a, i) => (
                <button key={a} className="approach-btn" onClick={() => debatePick(a)}>
                  <span className="row spread" style={{ width: '100%' }}>
                    <span className="approach-icon">
                      <Icon name={APPROACH_META[a].icon} size={18} />
                    </span>
                    <span className="kbd">{i + 1}</span>
                  </span>
                  <span className="strong">{loc(APPROACH_META[a].label)}</span>
                  <span className="tiny muted">{loc(APPROACH_META[a].desc)}</span>
                  <span className="approach-counter tiny">
                    {t('Kontruje', 'Counters')}: {loc(APPROACH_META[APPROACH_META[a].beats].label)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {live.stage === 'rounds' && roundsDone && (
          <div className="col" style={{ alignItems: 'center', gap: 14, padding: '10px 0' }}>
            <div className="display" style={{ fontSize: 24, letterSpacing: '0.04em' }}>
              {t('Koniec debaty', 'The debate is over')}
            </div>
            <button className="btn primary lg" onClick={debateFinish}>
              {t('Zobacz oceny, reakcje mediów i sondaż', 'See grades, media reaction and the poll')}
              <ArrowRight />
            </button>
          </div>
        )}

        {live.stage === 'report' && report && (
          <div className="report-grid">
            <div className="col" style={{ gap: 8 }}>
              <div className="section-title" style={{ margin: 0 }}>
                <span className="row" style={{ gap: 6 }}>
                  <Newspaper />
                  {t('Reakcje mediów', 'Media reaction')}
                </span>
              </div>
              {report.headlines.map((h) => (
                <div key={h.outlet} className="headline-card" style={{ borderLeftColor: h.lean > 0 ? REP : h.lean < 0 ? DEM : 'var(--line-3)' }}>
                  <div className="eyebrow">{h.outlet}</div>
                  <div className="small strong">{loc(h.text)}</div>
                </div>
              ))}
            </div>
            <div className="col" style={{ gap: 8 }}>
              <div className="section-title" style={{ margin: 0 }}>
                <span className="row" style={{ gap: 6 }}>
                  <Rocket />
                  {t('Wpływ na kampanię', 'Campaign impact')}
                </span>
              </div>
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('Kandydat', 'Candidate')}</th>
                    <th className="r">{t('Sondaże', 'Polls')}</th>
                    <th className="r">{t('Impet', 'Momentum')}</th>
                  </tr>
                </thead>
                <tbody>
                  {game.candidates.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <span className="row" style={{ gap: 7 }}>
                          <span className="legend-key" style={{ background: c.color }} />
                          <span className="strong ellipsis">{c.name}</span>
                        </span>
                      </td>
                      <td className={`r mono ${report.pollShift[c.id] >= 0 ? 'good' : 'bad'}`} title={t('Zmiana w średniej krajowej', 'Change in the national average')}>
                        <span className="row" style={{ gap: 2, justifyContent: 'flex-end' }}>
                          {report.pollShift[c.id] >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                          {Math.abs(report.pollShift[c.id]).toFixed(1)} {t('pkt', 'pts')}
                        </span>
                      </td>
                      <td className={`r mono ${report.momentumShift[c.id] >= 0 ? 'good' : 'bad'}`} title={t('Zmiana impetu', 'Momentum change')}>
                        {report.momentumShift[c.id] >= 0 ? '+' : ''}
                        {(report.momentumShift[c.id] * 100).toFixed(0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="tiny muted">{t('Pełny efekt w sondażach pojawi się w ciągu kilku dni — impet stopniowo wygasa.', 'The full effect will show in polls over the next few days — momentum fades gradually.')}</div>
            </div>
          </div>
        )}
      </div>

      {live.stage === 'report' && report && (
        <div className="modal-foot">
          <button className="btn primary lg" onClick={debateClose}>
            {t('Wróć do kampanii', 'Back to the campaign')}
            <ArrowRight />
          </button>
        </div>
      )}
    </Modal>
  );
}

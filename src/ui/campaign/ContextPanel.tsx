import { useState } from 'react';
import { Building2, Clapperboard, Crosshair, DoorOpen, Flag, HandCoins, Landmark, Mic, Plane, Smartphone, Target, TriangleAlert, Trophy, Tv, UsersRound, X } from 'lucide-react';
import { useGame } from '../../store/gameStore';
import { STATE_BY_CODE, REGION_LABEL, DONOR_HUBS, stateName } from '../../data/states';
import { ISSUES, ISSUE_BY_ID } from '../../data/issues';
import { TUNING } from '../../engine/config';
import { AD_KIND_LABEL, SCHEDULE_META, mediaIntensity, officeCost, saturation, suggestedBudget, travelCost } from '../../engine/actions';
import { leaderOf, rateState, stateIdeals, stateSalience, NATIONAL_IDEAL } from '../../engine/voterModel';
import { pollAverage } from '../../engine/polls';
import { fmtMoney } from '../../engine/util';
import type { AdChannel, AdKind, GroupId, IssueId, ScheduleKind } from '../../engine/types';
import { RATING_COLORS, inkOn } from '../colors';
import { GROUP_LABEL } from '../../engine/groups';
import { battlegrounds, candColor, dayLabel } from '../selectors';
import { Sparkline } from '../charts/LineChart';
import { Icon } from '../components/Icon';
import { useT } from '../../i18n/useT';

const STATE_GROUPS: GroupId[] = ['young', 'senior', 'city', 'suburb', 'rural', 'college', 'noncollege', 'independent'];
const AMOUNTS = [0.5, 1, 2.5, 5, 10, 20];

export function ContextPanel() {
  const selected = useGame((s) => s.selectedState);
  return <aside className="context">{selected ? <StatePanel key={selected} code={selected} /> : <NationalPanel />}</aside>;
}

/* ------------------------------------------------------------------ Media buy */

function MediaBuyForm({ scope }: { scope: string }) {
  const game = useGame((s) => s.game)!;
  const runMedia = useGame((s) => s.runMedia);
  const { t, loc, lang } = useT();
  const player = game.candidates.find((c) => c.id === game.playerId)!;
  const rivals = game.candidates.filter((c) => c.id !== player.id);
  const channels: AdChannel[] = scope === 'national' ? ['tv', 'digital'] : ['tv', 'digital', 'canvass'];
  const [channel, setChannel] = useState<AdChannel>('tv');
  const [kind, setKind] = useState<AdKind>('positive');
  const [days, setDays] = useState(7);
  const [amount, setAmount] = useState(() => suggestedBudget('tv', scope));
  const [target, setTarget] = useState(rivals[0].id);
  const [issue, setIssue] = useState<IssueId>('economy');
  const ch = channels.includes(channel) ? channel : 'tv';
  const intensity = mediaIntensity(player, ch, scope, amount, days);
  const ref = mediaIntensity(player, ch, scope, suggestedBudget(ch, scope, days), days);
  const sat = saturation(game, player.id, ch, scope);
  const perMillion = intensity / Math.max(0.1, amount);
  const where = scope === 'national' ? t('w całym kraju', 'nationwide') : t(`w stanie ${loc(stateName(scope))}`, `in ${loc(stateName(scope))}`);
  const channelMeta: Record<AdChannel, { icon: typeof Tv; label: string }> = {
    tv: { icon: Tv, label: 'TV' },
    digital: { icon: Smartphone, label: t('Internet', 'Digital') },
    canvass: { icon: DoorOpen, label: t('Od drzwi do drzwi', 'Door-to-door') },
  };

  return (
    <div className="buy-form">
      <div className="buy-row">
        <span className="buy-label">{t('Kanał', 'Channel')}</span>
        <div className="seg block">
          {channels.map((c) => {
            const M = channelMeta[c];
            return (
              <button
                key={c}
                className={ch === c ? 'on' : ''}
                onClick={() => {
                  setChannel(c);
                  setAmount(suggestedBudget(c, scope, days));
                  if (c === 'canvass') setKind('positive');
                }}
              >
                <M.icon />
                {M.label}
              </button>
            );
          })}
        </div>
      </div>
      {ch !== 'canvass' && (
        <div className="buy-row">
          <span className="buy-label">{t('Przekaz', 'Message')}</span>
          <div className="seg block">
            {(Object.keys(AD_KIND_LABEL) as AdKind[]).map((k) => (
              <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>
                {k === 'positive' ? t('Pozytywna', 'Positive') : k === 'attack' ? t('Atak', 'Attack') : t('Tematyczna', 'Issue')}
              </button>
            ))}
          </div>
        </div>
      )}
      {ch !== 'canvass' && kind === 'attack' && (
        <select className="select" value={target} onChange={(e) => setTarget(e.target.value)} aria-label={t('Cel', 'Target')}>
          {rivals.map((r) => (
            <option key={r.id} value={r.id}>
              {t('Cel', 'Target')}: {r.name}
            </option>
          ))}
        </select>
      )}
      {ch !== 'canvass' && kind === 'issue' && (
        <select className="select" value={issue} onChange={(e) => setIssue(e.target.value as IssueId)} aria-label={t('Temat', 'Issue')}>
          {ISSUES.map((i) => (
            <option key={i.id} value={i.id}>
              {loc(i.label)}
            </option>
          ))}
        </select>
      )}
      <div className="buy-row">
        <div className="spread">
          <span className="buy-label">{t('Budżet', 'Budget')}</span>
          <b className="mono">{fmtMoney(amount, lang)}</b>
        </div>
        <input type="range" min={0.2} max={Math.max(1, Math.min(40, Math.floor(player.funds)))} step={0.1} value={Math.min(amount, Math.max(1, player.funds))} onChange={(e) => setAmount(Number(e.target.value))} aria-label={t('Budżet', 'Budget')} />
        <div className="amount-chips">
          {AMOUNTS.map((a) => (
            <button key={a} className={Math.abs(amount - a) < 0.05 ? 'on' : ''} disabled={a > player.funds} onClick={() => setAmount(a)}>
              {fmtMoney(a, lang)}
            </button>
          ))}
        </div>
      </div>
      <div className="spread">
        <div className="seg">
          {[7, 14].map((d) => (
            <button key={d} className={days === d ? 'on' : ''} onClick={() => setDays(d)}>
              {d} {t('dni', 'days')}
            </button>
          ))}
        </div>
        <div className="col" style={{ gap: 3, alignItems: 'flex-end' }}>
          <span className="tiny muted">{t('Siła oddziaływania', 'Impact')}</span>
          <EffectPips value={intensity / Math.max(0.01, ref)} />
        </div>
      </div>
      {sat > 0.5 && (
        <div className="info-box warn-box">
          <TriangleAlert />
          {t('Rynek mocno nasycony — kolejne wydatki dadzą niewiele.', 'Market heavily saturated — more spending will do little.')}
        </div>
      )}
      <div className="tiny muted">
        {t(`Efekt maleje z każdym kolejnym milionem (${(perMillion * 100).toFixed(0)} pkt/1 mln). `, `Each extra million has less effect (${(perMillion * 100).toFixed(0)} pts per $1M). `)}
        {ch === 'canvass'
          ? t('Agitacja od drzwi do drzwi głównie mobilizuje Twoich wyborców do pójścia na wybory.', 'Door-to-door mainly gets your own voters to turn out.')
          : ch === 'digital'
            ? t('Internet trafia głównie do młodszych wyborców.', 'Digital mostly reaches younger voters.')
            : t('Telewizja najlepiej trafia do starszych wyborców.', 'TV works best with older voters.')}
      </div>
      <button
        className="btn primary block"
        disabled={player.funds < amount}
        onClick={() => runMedia({ channel: ch, scope, kind: ch === 'canvass' ? 'positive' : kind, amount, days, targetId: kind === 'attack' ? target : undefined, issue: kind === 'issue' ? issue : undefined })}
      >
        {t('Wydaj', 'Spend')} {fmtMoney(amount, lang)} {where}
      </button>
    </div>
  );
}

function EffectPips({ value }: { value: number }) {
  const n = Math.max(0, Math.min(5, Math.round(value * 2.5)));
  return (
    <span className="pips" aria-label={`${n}/5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < n ? 'on' : ''} />
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ Schedule buttons */

function ActionRow({ kind, state, issue, disabledReason }: { kind: ScheduleKind; state?: string; issue?: IssueId; disabledReason?: string }) {
  const schedule = useGame((s) => s.schedule);
  const player = useGame((s) => s.game!.candidates.find((c) => c.id === s.game!.playerId)!);
  const { t, loc, lang } = useT();
  const meta = SCHEDULE_META[kind];
  const full = player.schedule.length >= TUNING.maxScheduleLength;
  return (
    <button className="action-row" disabled={full || !!disabledReason} onClick={() => schedule(kind, { state, issue })} title={disabledReason ?? (full ? t('Harmonogram jest pełny', 'The schedule is full') : loc(meta.hint))}>
      <span className="action-icon">
        <Icon name={meta.icon} size={16} />
      </span>
      <span className="grow col" style={{ gap: 1 }}>
        <span className="strong">{loc(meta.label)}</span>
        <span className="tiny muted action-hint">{disabledReason ?? loc(meta.hint)}</span>
      </span>
      <span className="action-meta">
        {meta.cost > 0 && <span>{fmtMoney(meta.cost, lang)}</span>}
        {meta.stamina !== 0 && (
          <span className={meta.stamina < 0 ? 'good' : ''}>
            {meta.stamina > 0 ? `−${meta.stamina}` : `+${-meta.stamina}`} {t('kond.', 'stam.')}
          </span>
        )}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ State */

function StatePanel({ code }: { code: string }) {
  const game = useGame((s) => s.game)!;
  const snap = useGame((s) => s.snap)!;
  const { selectState, buildOffice } = useGame();
  const { t, loc, lang } = useT();
  const s = STATE_BY_CODE[code];
  const sup = snap.states[code];
  const l = leaderOf(sup.estimate);
  const prob = game.forecast?.stateWinProb[code];
  const rating = rateState(game, sup.estimate);
  const leadProb = prob ? Math.max(...Object.values(prob)) : 0.5;
  const competitiveness =
    leadProb < 0.7
      ? { t: t('bardzo wysoka', 'very high'), c: 'var(--gold)' }
      : leadProb < 0.85
        ? { t: t('wysoka', 'high'), c: 'var(--warn)' }
        : leadProb < 0.97
          ? { t: t('umiarkowana', 'moderate'), c: 'var(--text-2)' }
          : { t: t('niska', 'low'), c: 'var(--muted)' };
  const avg = pollAverage(game, code, 21);
  const player = game.candidates.find((c) => c.id === game.playerId);
  const rt = game.states[code];
  const sal = stateSalience(code, snap.salience);
  const topIssues = [...ISSUES].sort((a, b) => sal[b.id] - sal[a.id]).slice(0, 4);
  const ideals = stateIdeals(code);
  const recentPolls = game.polls.filter((p) => p.scope === code).slice(0, 4);
  const focusIdx = player ? game.candidates.indexOf(player) : 0;
  const trend = game.history.slice(-30).map((h) => {
    const arr = h.stateEst[code];
    const others = arr.filter((_, i) => i !== focusIdx);
    return (arr[focusIdx] - Math.max(...others)) * 100;
  });
  const offices = player ? rt.offices[player.id] ?? 0 : 0;
  const ratingColor = RATING_COLORS[rating.key];

  return (
    <div className="context-scroll rise-in">
      <div className="state-head" style={{ boxShadow: `inset 0 3px 0 ${candColor(game, l.id)}` }}>
        <div className="spread top">
          <div className="col" style={{ gap: 3 }}>
            <span className="eyebrow">{loc(REGION_LABEL[s.region])}</span>
            <h2 className="state-name display">{loc(stateName(code))}</h2>
          </div>
          <button className="btn ghost icon sm" onClick={() => selectState(null)} title={t('Zamknij', 'Close')} aria-label={t('Zamknij', 'Close')}>
            <X />
          </button>
        </div>
        <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
          <span className="chip">
            <Flag />
            {s.ev} {t('głosów elektorskich', 'electoral votes')}
          </span>
          <span className="chip" style={{ background: ratingColor, borderColor: 'transparent', color: inkOn(ratingColor) }}>
            {loc(rating.label)}
          </span>
          {l.margin < 0.06 && (
            <span className="chip gold">
              <Crosshair />
              {t('Stan wahający się', 'Swing state')}
            </span>
          )}
          {s.districts && <span className="chip">{t('Podział głosów wg okręgów', 'Splits votes by district')}</span>}
          {DONOR_HUBS.has(code) && (
            <span className="chip">
              <HandCoins />
              {t('Centrum darczyńców', 'Donor hub')}
            </span>
          )}
        </div>
      </div>

      <div className="section">
        <div className="section-title">
          {t('Poparcie (sondaże)', 'Support (polls)')}
          <span className="row" style={{ gap: 6 }}>
            <span className="tiny faint" style={{ textTransform: 'none', letterSpacing: 0 }}>
              {t('trend 30 dni', '30-day trend')}
            </span>
            <Sparkline values={trend} color={player?.color ?? game.candidates[0].color} width={64} height={18} />
          </span>
        </div>
        <div className="col" style={{ gap: 10 }}>
          {[...game.candidates]
            .sort((a, b) => sup.estimate[b.id] - sup.estimate[a.id])
            .map((c) => {
              const v = (avg?.results[c.id] ?? sup.estimate[c.id] * (1 - sup.undecided) * 100) as number;
              return (
                <div key={c.id} className="col" style={{ gap: 5 }}>
                  <div className="spread small">
                    <span className="row" style={{ gap: 7 }}>
                      <span className="legend-key" style={{ background: c.color }} />
                      <span className="strong ellipsis">{c.name}</span>
                    </span>
                    <span className="mono">
                      <b>{v.toFixed(1)}%</b>
                      {prob && <span className="muted"> · {Math.round(prob[c.id] * 100)}%</span>}
                    </span>
                  </div>
                  <div className="meter lg">
                    <div style={{ width: `${v}%`, background: c.color }} />
                  </div>
                </div>
              );
            })}
        </div>
        <div className="tiny muted" style={{ marginTop: 10 }}>
          {t('Niezdecydowani', 'Undecided')} {(sup.undecided * 100).toFixed(1)}% · {avg ? t(`średnia z ${avg.count} sondaży`, `average of ${avg.count} polls`) : t('brak świeżych sondaży — estymacja modelu', 'no recent polls — model estimate')}
          {prob && ` · ${t('drugi wynik: szansa wygranej', 'second figure: win chance')}`}
        </div>
        <div className="kpi-row" style={{ marginTop: 12 }}>
          <div className="kpi">
            <div className="kpi-label">{t('Konkurencyjność', 'Competitiveness')}</div>
            <div className="strong" style={{ color: competitiveness.c }}>
              {competitiveness.t}
            </div>
          </div>
          <div className="kpi">
            <div className="kpi-label">{t('Frekwencja', 'Turnout')}</div>
            <div className="strong">
              {Math.round(sup.turnout * 100)}% <span className="tiny muted">(2020: {Math.round(s.turnout * 100)}%)</span>
            </div>
          </div>
        </div>
      </div>

      {player && (
        <div className="section">
          <div className="section-title">
            {t('Działania w stanie', 'State actions')}
            <span className="row tiny" style={{ gap: 4, textTransform: 'none', letterSpacing: 0 }}>
              <Plane />
              {STATE_BY_CODE[player.location]?.code ?? '—'}: {fmtMoney(travelCost(player.location, code), lang)}
            </span>
          </div>
          <div className="col" style={{ gap: 6 }}>
            <ActionRow kind="rally" state={code} />
            <ActionRow kind="townhall" state={code} />
            <ActionRow kind="fundraiser" state={code} />
            <div className="office-row">
              <span className="action-icon">
                <Building2 size={16} />
              </span>
              <span className="grow col" style={{ gap: 3 }}>
                <span className="strong">{t('Biuro terenowe', 'Field office')}</span>
                <span className="tiny muted">{t('Stała obecność i mobilizacja w dniu wyborów.', 'Permanent presence and Election Day turnout.')}</span>
                <span className="office-pips">
                  {Array.from({ length: TUNING.maxOffices }, (_, i) => (
                    <span key={i} className={i < offices ? 'on' : ''} />
                  ))}
                </span>
              </span>
              <button className="btn sm" disabled={offices >= TUNING.maxOffices || player.funds < officeCost(code)} onClick={() => buildOffice(code)}>
                {t('Otwórz', 'Open')} · {fmtMoney(officeCost(code), lang)}
              </button>
            </div>
          </div>
          <div className="subhead">
            <Clapperboard />
            {t('Wydatki kampanii', 'Campaign spending')}
          </div>
          <MediaBuyForm scope={code} />
        </div>
      )}

      <div className="section">
        <div className="section-title">{t('Grupy wyborców', 'Voter groups')}</div>
        <div className="col" style={{ gap: 7 }}>
          {STATE_GROUPS.map((g) => (
            <div key={g} className="group-row">
              <span className="tiny text-2 ellipsis" title={loc(GROUP_LABEL[g])}>
                {loc(GROUP_LABEL[g])}
              </span>
              <div className="stack">
                {game.candidates.map((c) => (
                  <div key={c.id} style={{ width: `${sup.groupsEst[g][c.id] * 100}%`, background: c.color }} title={`${c.name}: ${(sup.groupsEst[g][c.id] * 100).toFixed(0)}%`} />
                ))}
              </div>
              <span className="tiny mono muted right" title={t('Udział w elektoracie stanu', 'Share of the state electorate')}>
                {Math.round(sup.groups[g].size * 100)}%
              </span>
            </div>
          ))}
        </div>
        <div className="tiny faint" style={{ marginTop: 8 }}>
          {t('Paski: poparcie w grupie · liczba: udział grupy wśród dorosłych mieszkańców.', 'Bars: support within the group · number: group share of adult residents.')}
        </div>
      </div>

      <div className="section">
        <div className="section-title">{t('Kluczowe tematy w stanie', 'Key issues in the state')}</div>
        <div className="col" style={{ gap: 7 }}>
          {topIssues.map((iss) => {
            const myPos = player?.positions[iss.id];
            const dist = myPos !== undefined ? Math.abs(myPos - ideals[iss.id]) : null;
            return (
              <div key={iss.id} className="spread small">
                <span className="row" style={{ gap: 7 }}>
                  <Icon name={iss.icon} size={14} className="muted" />
                  {loc(iss.label)}
                </span>
                {dist !== null ? (
                  <span className={`chip ${dist < 25 ? 'good' : dist > 55 ? 'bad' : ''}`}>{dist < 25 ? t('zgodne z Tobą', 'aligned with you') : dist > 55 ? t('daleko od Ciebie', 'far from you') : t('częściowo zgodne', 'partly aligned')}</span>
                ) : (
                  <span className="tiny mono muted">{(sal[iss.id] * 100).toFixed(0)}%</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="section">
        <div className="section-title">{t('Obecność kampanii', 'Campaign presence')}</div>
        <table className="table compact">
          <thead>
            <tr>
              <th></th>
              <th className="r" title={t('Wiece i wizyty', 'Rallies and visits')}>
                <Mic />
              </th>
              <th className="r" title={t('Reklamy TV', 'TV ads')}>
                <Tv />
              </th>
              <th className="r" title={t('Kampania internetowa', 'Digital campaign')}>
                <Smartphone />
              </th>
              <th className="r" title={t('Od drzwi do drzwi', 'Door-to-door')}>
                <DoorOpen />
              </th>
              <th className="r" title={t('Biura terenowe', 'Field offices')}>
                <Building2 />
              </th>
            </tr>
          </thead>
          <tbody>
            {game.candidates.map((c) => (
              <tr key={c.id}>
                <td>
                  <span className="row" style={{ gap: 6 }}>
                    <span className="legend-key" style={{ background: c.color }} />
                    <span className="ellipsis" style={{ maxWidth: 80 }}>
                      {c.name.split(' ').slice(-1)[0]}
                    </span>
                  </span>
                </td>
                <td className="r mono">{(rt.presence[c.id] ?? 0).toFixed(1)}</td>
                <td className="r mono">{(rt.ads[c.id] ?? 0).toFixed(1)}</td>
                <td className="r mono">{(rt.digital[c.id] ?? 0).toFixed(1)}</td>
                <td className="r mono">{(rt.canvass[c.id] ?? 0).toFixed(1)}</td>
                <td className="r mono">
                  {rt.offices[c.id] ?? 0}/{TUNING.maxOffices}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {recentPolls.length > 0 && (
        <div className="section">
          <div className="section-title">{t('Sondaże w stanie', 'State polls')}</div>
          <div className="col" style={{ gap: 6 }}>
            {recentPolls.map((p) => (
              <div key={p.id} className="spread tiny">
                <span className="muted ellipsis">
                  {dayLabel(game, p.day, false, lang)} · {p.pollster}
                </span>
                <span className="row mono" style={{ gap: 8 }}>
                  {game.candidates.map((c) => (
                    <span key={c.id} className="row" style={{ gap: 4 }}>
                      <span className="legend-key" style={{ background: c.color }} />
                      {p.results[c.id].toFixed(0)}
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ National */

function NationalPanel() {
  const game = useGame((s) => s.game)!;
  const snap = useGame((s) => s.snap)!;
  const selectState = useGame((s) => s.selectState);
  const { t, loc, lang } = useT();
  const player = game.candidates.find((c) => c.id === game.playerId);
  const [issue, setIssue] = useState<IssueId>(() => {
    if (!player) return 'economy';
    return [...ISSUES].sort((a, b) => Math.abs(player.positions[a.id] - NATIONAL_IDEAL[a.id]) - Math.abs(player.positions[b.id] - NATIONAL_IDEAL[b.id]))[0].id;
  });
  const bg = battlegrounds(snap);
  const myAds = player ? game.ads.filter((a) => a.candId === player.id) : [];
  const nextDebate = game.debates.find((d) => !d.done);
  const salience = [...ISSUES].sort((a, b) => snap.salience[b.id] - snap.salience[a.id]).slice(0, 5);
  const maxSal = Math.max(...Object.values(snap.salience));

  return (
    <div className="context-scroll">
      <div className="context-head">
        <div>
          <div className="eyebrow">{player ? t('Sztab kampanii', 'Campaign HQ') : t('Tryb obserwatora', 'Spectator mode')}</div>
          <h2 className="context-title">{t('Działania ogólnokrajowe', 'National operations')}</h2>
        </div>
        <Landmark className="muted" size={20} />
      </div>

      {player ? (
        <div className="section">
          <div className="info-box" style={{ marginBottom: 10 }}>
            <Target />
            {t('Kliknij stan na mapie, aby zaplanować wiec, reklamę lub biuro terenowe.', 'Click a state on the map to schedule a rally, an ad or a field office.')}
          </div>
          <div className="col" style={{ gap: 6 }}>
            <select className="select" value={issue} onChange={(e) => setIssue(e.target.value as IssueId)} aria-label={t('Temat przemówienia', 'Speech topic')}>
              {ISSUES.map((i) => (
                <option key={i.id} value={i.id}>
                  {t('Temat', 'Topic')}: {loc(i.label)}
                </option>
              ))}
            </select>
            <ActionRow kind="speech" issue={issue} />
            <ActionRow kind="interview" />
            <ActionRow kind="socialBlitz" />
            <ActionRow kind="debatePrep" disabledReason={nextDebate ? undefined : t('Brak zaplanowanych debat', 'No debates scheduled')} />
            <ActionRow kind="rest" />
          </div>
          <div className="subhead">
            <Clapperboard />
            {t('Kampania ogólnokrajowa', 'National campaign')}
          </div>
          <MediaBuyForm scope="national" />
        </div>
      ) : (
        <div className="section small text-2">{t('Sztaby AI prowadzą kampanie. Kliknij stan, aby zobaczyć szczegóły.', 'AI campaigns are running. Click a state to see details.')}</div>
      )}

      {player && (
        <div className="section">
          <div className="section-title">
            {t('Przygotowanie do debaty', 'Debate preparation')}
            <span className="mono">{Math.round(player.debatePrep)}/100</span>
          </div>
          <div className="meter lg">
            <div style={{ width: `${player.debatePrep}%`, background: 'var(--gold)' }} />
          </div>
          {nextDebate && (
            <div className="tiny muted" style={{ marginTop: 8 }}>
              {loc(nextDebate.title)}: {dayLabel(game, nextDebate.day, false, lang)} ({t(`za ${nextDebate.day - game.day} dni`, `in ${nextDebate.day - game.day} days`)})
            </div>
          )}
        </div>
      )}

      <div className="section">
        <div className="section-title">
          <span className="row" style={{ gap: 6 }}>
            <Crosshair />
            {t('Pole bitwy', 'Battleground')}
          </span>
          <span className="tiny faint" style={{ textTransform: 'none', letterSpacing: 0 }}>
            {t('najbliższe wyścigi', 'closest races')}
          </span>
        </div>
        {bg.length === 0 && <div className="empty">{t('Brak wyrównanych stanów.', 'No close states.')}</div>}
        <div className="col" style={{ gap: 2 }}>
          {bg.map(({ s, l }) => (
            <button key={s.code} className="bg-row" onClick={() => selectState(s.code)}>
              <span className="bg-code" style={{ background: candColor(game, l.id), color: inkOn(candColor(game, l.id)) }}>
                {s.code}
              </span>
              <span className="grow ellipsis left">{loc(stateName(s.code))}</span>
              <span className="tiny muted mono">
                {s.ev} {t('gł. el.', 'EV')}
              </span>
              <span className="bg-margin mono">+{(l.margin * 100).toFixed(1)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="section">
        <div className="section-title">{t('Agenda mediów', 'Media agenda')}</div>
        <div className="col" style={{ gap: 7 }}>
          {salience.map((iss) => (
            <div key={iss.id} className="issue-bar">
              <span className="row ellipsis small" style={{ gap: 7 }}>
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

      {myAds.length > 0 && (
        <div className="section">
          <div className="section-title">{t('Twoje aktywne reklamy', 'Your active ads')}</div>
          <div className="col" style={{ gap: 6 }}>
            {myAds.map((a) => (
              <div key={a.id} className="spread small">
                <span className="row ellipsis" style={{ gap: 7 }}>
                  {a.channel === 'canvass' ? <DoorOpen size={14} className="muted" /> : a.channel === 'digital' ? <Smartphone size={14} className="muted" /> : <Tv size={14} className="muted" />}
                  <span className="ellipsis">
                    {a.scope === 'national' ? t('Cały kraj', 'National') : loc(stateName(a.scope))}
                    {a.kind === 'attack' ? ` · ${t('atak', 'attack')}` : ''}
                    {a.issue ? ` · ${loc(ISSUE_BY_ID[a.issue].short)}` : ''}
                  </span>
                </span>
                <span className="tiny muted mono">
                  {a.daysLeft} {t('dni', 'days')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="section">
        <div className="section-title">{t('Debaty', 'Debates')}</div>
        <div className="col" style={{ gap: 7 }}>
          {game.debates.map((d) => {
            const w = game.candidates.find((c) => c.id === d.winner);
            return (
              <div key={d.id} className="spread small">
                <span className="row" style={{ gap: 7 }}>
                  <Mic size={14} className="muted" />
                  {loc(d.title)}
                </span>
                {d.done && w ? (
                  <span className="row tiny" style={{ gap: 5 }}>
                    <Trophy size={13} className="gold" />
                    <span className="legend-key" style={{ background: w.color }} />
                    {w.name.split(' ').slice(-1)[0]} ({d.flashPoll?.[d.winner!]}%)
                  </span>
                ) : (
                  <span className="tiny muted">{dayLabel(game, d.day, false, lang)}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="section tiny faint row" style={{ gap: 6 }}>
        <UsersRound size={13} />
        {t('Wybierz stan na mapie lub w tabelach, aby zobaczyć jego szczegóły.', 'Pick a state on the map or in the tables to see its details.')}
      </div>
    </div>
  );
}

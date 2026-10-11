import { Flame, Gauge, MapPin, MessageCircle, Smartphone, Star, ThumbsUp, TrendingUp, UsersRound, Zap } from 'lucide-react';
import { useGame } from '../../store/gameStore';
import { PARTIES } from '../../data/parties';
import { AI_STYLE_LABEL, PROFILES, STAT_LABEL, TRAIT_META, VISIBLE_STATS } from '../../data/profiles';
import { stateName } from '../../data/states';
import { ISSUES, positionLabel } from '../../data/issues';
import { SOCIAL_STRATEGY_META, viralPotential } from '../../engine/social';
import { pollAverage } from '../../engine/polls';
import type { Candidate, CandidateStats } from '../../engine/types';
import { Avatar, Delta, PartyTag } from './common';
import { Icon } from './Icon';
import { Sparkline } from '../charts/LineChart';
import { nationalDelta } from '../selectors';
import { momentumLabel } from '../campaign/shared';
import { L, type LStr } from '../../i18n';
import { useT } from '../../i18n/useT';

/** Rivals' stats are only known roughly — campaigns never know each other's numbers. */
function fuzzyL(v: number): LStr {
  if (v >= 80) return L('bardzo wysoka', 'very high');
  if (v >= 65) return L('wysoka', 'high');
  if (v >= 45) return L('średnia', 'average');
  if (v >= 30) return L('niska', 'low');
  return L('bardzo niska', 'very low');
}

export function CandidateHeader({ c, size = 64 }: { c: Candidate; size?: number }) {
  const { t, loc, q } = useT();
  return (
    <div className="cand-header">
      <Avatar name={c.name} color={c.color} size={size} />
      <div className="grow col" style={{ gap: 4 }}>
        <div className="row" style={{ gap: 8 }}>
          <h2 className="cand-header-name">{c.name}</h2>
          {c.isPlayer && (
            <span className="chip gold">
              <Star />
              {t('Twój kandydat', 'Your candidate')}
            </span>
          )}
        </div>
        <div className="row wrap small text-2" style={{ gap: 8 }}>
          <PartyTag c={c} />
          <span>{loc(PARTIES[c.party].name)}</span>
          <span className="faint">·</span>
          <span>{loc(PROFILES[c.profile].label)}</span>
          <span className="faint">·</span>
          <span className="row" style={{ gap: 4 }}>
            <MapPin size={13} className="muted" />
            {loc(stateName(c.homeState))}
          </span>
        </div>
        <div className="tiny muted">
          {q(c.slogan)} · {t('styl kampanii', 'campaign style')}: {loc(AI_STYLE_LABEL[c.style]).toLowerCase()}
        </div>
      </div>
    </div>
  );
}

export function CandidateProfile({ candId, compact = false }: { candId: string; compact?: boolean }) {
  const game = useGame((s) => s.game)!;
  const snap = useGame((s) => s.snap);
  const { t, loc } = useT();
  const c = game.candidates.find((x) => x.id === candId)!;
  const own = c.isPlayer || !game.playerId;
  const avg = pollAverage(game, 'national');
  const poll = avg?.results[c.id] ?? (snap ? snap.national[c.id] * (1 - snap.undecided) * 100 : 0);
  const ml = momentumLabel(c.momentum);
  const spark = game.history.slice(-30).map((h) => h.national[c.id] * 100);
  const momPct = Math.max(-1, Math.min(1, c.momentum / 0.3));

  return (
    <div className="cand-profile col gap-16">
      {!compact && <CandidateHeader c={c} />}

      <div className="profile-kpis">
        <div className="kpi">
          <div className="kpi-label">{t('Sondaże', 'Polls')}</div>
          <div className="kpi-value">
            {poll.toFixed(1)}%
          </div>
          <div className="row" style={{ gap: 6 }}>
            <Delta v={nationalDelta(game, c.id)} suffix={t(' pkt / 7 dni', ' pts / 7d')} />
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-label">{t('Szanse', 'Win prob.')}</div>
          <div className="kpi-value">{Math.round((game.forecast?.winProb[c.id] ?? 0) * 100)}%</div>
          <Sparkline values={spark} color={c.color} width={92} height={18} />
        </div>
        <div className="kpi">
          <div className="kpi-label">{t('Impet', 'Momentum')}</div>
          <div className={`kpi-value small-value ${ml.tone === 'muted' ? '' : ml.tone}`}>{loc(ml.text)}</div>
          <div className="mom-meter" title={`${t('Impet', 'Momentum')} ${(c.momentum * 100).toFixed(0)}`}>
            <div className="mom-zero" />
            <div className="mom-fill" style={{ left: momPct >= 0 ? '50%' : `${50 + momPct * 50}%`, width: `${Math.abs(momPct) * 50}%`, background: momPct >= 0 ? 'var(--good)' : 'var(--bad)' }} />
          </div>
        </div>
      </div>

      <div className="profile-facts">
        <span title={t('Wizerunek netto (sympatia)', 'Net favorability')}>
          <ThumbsUp />
          <span className="muted">{t('Wizerunek', 'Favorability')}</span>
          <b className={c.favorability >= 0 ? 'good' : 'bad'}>
            {c.favorability >= 0 ? '+' : ''}
            {c.favorability.toFixed(0)}
          </b>
        </span>
        <span title={t('Entuzjazm wyborców', 'Voter enthusiasm')}>
          <Flame />
          <span className="muted">{t('Entuzjazm', 'Enthusiasm')}</span>
          <b>{c.enthusiasm.toFixed(0)}</b>
        </span>
        <span title={t('Rozgłos w mediach społecznościowych', 'Social media buzz')}>
          <TrendingUp />
          <span className="muted">{t('Rozgłos', 'Buzz')}</span>
          <b className={c.social.buzz >= 0 ? 'good' : 'bad'}>
            {c.social.buzz >= 0 ? '+' : ''}
            {(c.social.buzz * 100).toFixed(0)}
          </b>
        </span>
      </div>

      <div className="col" style={{ gap: 8 }}>
        <div className="section-title" style={{ margin: 0 }}>
          {t('Cechy', 'Traits')}
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          {c.traits.length === 0 && <span className="tiny muted">{t('Brak wyróżniających cech.', 'No distinctive traits.')}</span>}
          {c.traits.map((tr) => (
            <span key={tr} className={`chip ${TRAIT_META[tr].good ? 'good' : 'bad'}`} title={loc(TRAIT_META[tr].desc)}>
              <Icon name={TRAIT_META[tr].icon} />
              {loc(TRAIT_META[tr].label)}
            </span>
          ))}
        </div>
      </div>

      <div className="col" style={{ gap: 8 }}>
        <div className="section-title" style={{ margin: 0 }}>
          <span className="row" style={{ gap: 6 }}>
            <Gauge />
            {t('Umiejętności', 'Skills')}
          </span>
          {!own && <span className="tiny faint">{t('szacunek sztabu', 'staff estimate')}</span>}
        </div>
        <div className="stat-grid">
          {VISIBLE_STATS.map((k) => (
            <StatLine key={k} k={k} v={c.stats[k]} own={own} color={c.color} />
          ))}
          <div className="col" style={{ gap: 5 }}>
            <div className="spread tiny">
              <span className="muted">{loc(STAT_LABEL.scandalRisk)}</span>
              <span className="text-2">{own ? loc(fuzzyL(c.stats.scandalRisk)) : '?'}</span>
            </div>
            <div className="tiny faint">{t('ukryte — ujawnia się w trakcie kampanii', 'hidden — revealed during the campaign')}</div>
          </div>
        </div>
      </div>

      <div className="col" style={{ gap: 8 }}>
        <div className="section-title" style={{ margin: 0 }}>
          <span className="row" style={{ gap: 6 }}>
            <Smartphone />
            {t('Media społecznościowe', 'Social media')}
          </span>
        </div>
        <div className="profile-facts">
          <span>
            <UsersRound />
            <b>{c.social.followers.toFixed(1)}</b>
            <span className="muted">{t('mln obserwujących', 'M followers')}</span>
          </span>
          <span>
            <MessageCircle />
            <b>{c.social.engagement.toFixed(1)}%</b>
            <span className="muted">{t('zaangażowanie', 'engagement')}</span>
          </span>
          <span>
            <Zap />
            <b>{Math.round(viralPotential(c) * 100)}</b>
            <span className="muted">{t('potencjał wiralowy', 'viral potential')}</span>
          </span>
          <span>
            <Icon name={SOCIAL_STRATEGY_META[c.social.strategy].icon} />
            <span className="text-2">{loc(SOCIAL_STRATEGY_META[c.social.strategy].label)}</span>
          </span>
        </div>
      </div>

      <div className="col" style={{ gap: 8 }}>
        <div className="section-title" style={{ margin: 0 }}>
          {t('Program', 'Platform')}
        </div>
        <div className="platform-list">
          {ISSUES.map((iss) => {
            const v = c.positions[iss.id];
            return (
              <div key={iss.id} className="platform-row" title={`${loc(iss.left)} | ${loc(iss.right)}`}>
                <span className="row ellipsis" style={{ gap: 7 }}>
                  <Icon name={iss.icon} size={14} className="muted" />
                  <span className="ellipsis">{loc(iss.label)}</span>
                </span>
                <div className="stance-track">
                  <span className="stance-mid" />
                  <span className="stance-dot" style={{ left: `${(v + 100) / 2}%`, background: c.color }} />
                </div>
                <span className="tiny text-2 ellipsis">{loc(positionLabel(v))}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatLine({ k, v, own, color }: { k: keyof CandidateStats; v: number; own: boolean; color: string }) {
  const { loc } = useT();
  return (
    <div className="col" style={{ gap: 5 }}>
      <div className="spread tiny">
        <span className="muted">{loc(STAT_LABEL[k])}</span>
        <span className="mono text-2">{own ? Math.round(v) : loc(fuzzyL(v))}</span>
      </div>
      <div className="meter">
        <div style={{ width: `${own ? v : Math.round(v / 20) * 20}%`, background: own ? color : `repeating-linear-gradient(90deg, ${color} 0 5px, transparent 5px 8px)` }} />
      </div>
    </div>
  );
}

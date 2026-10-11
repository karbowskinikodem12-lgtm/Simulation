import { useState } from 'react';
import { MessageCircle, Newspaper, Smartphone, TrendingUp, UsersRound, Zap } from 'lucide-react';
import { useGame } from '../../../store/gameStore';
import { SOCIAL_STRATEGY_META, viralPotential } from '../../../engine/social';
import type { NewsItem, Severity, SocialStrategy } from '../../../engine/types';
import { Icon } from '../../components/Icon';
import { dayLabel } from '../../selectors';
import { L, type LStr } from '../../../i18n';
import { useT } from '../../../i18n/useT';

export const CATEGORY_LABEL: Record<string, LStr> = {
  ads: L('reklamy', 'ads'),
  campaign: L('kampania', 'campaign'),
  crisis: L('kryzys', 'crisis'),
  debate: L('debata', 'debate'),
  disaster: L('katastrofa', 'disaster'),
  economy: L('gospodarka', 'economy'),
  endorsement: L('poparcie', 'endorsement'),
  event: L('wydarzenie', 'event'),
  gaffe: L('gafa', 'gaffe'),
  ground: L('teren', 'ground game'),
  media: L('media', 'media'),
  money: L('finanse', 'money'),
  opportunity: L('okazja', 'opportunity'),
  polls: L('sondaże', 'polls'),
  rally: L('wiec', 'rally'),
  scandal: L('skandal', 'scandal'),
  social: L('media społecznościowe', 'social media'),
  speech: L('przemówienie', 'speech'),
  world: L('świat', 'world'),
};

const SEV_LABEL: Record<Severity, LStr | null> = {
  major: L('Ważne', 'Major'),
  moderate: L('Istotne', 'Notable'),
  minor: null,
};

export function NewsCard({ n }: { n: NewsItem }) {
  const game = useGame((s) => s.game)!;
  const { loc, lang } = useT();
  const c = game.candidates.find((x) => x.id === n.candId);
  const sev = SEV_LABEL[n.severity];
  return (
    <article className={`news-card sev-${n.severity} tone-${n.tone}`}>
      <div className="news-meta">
        <span className="news-dot" style={{ background: c?.color ?? 'var(--faint)' }} />
        <span>{dayLabel(game, n.day, false, lang)}</span>
        <span className="faint">·</span>
        <span>{CATEGORY_LABEL[n.category] ? loc(CATEGORY_LABEL[n.category]) : n.category}</span>
        {sev && <span className={`news-sev ${n.severity}`}>{loc(sev)}</span>}
      </div>
      <div className="news-headline">{loc(n.headline)}</div>
      {n.body && n.severity !== 'minor' && <div className="news-body">{loc(n.body)}</div>}
    </article>
  );
}

export function MediaView() {
  const game = useGame((s) => s.game)!;
  const setSocial = useGame((s) => s.setSocialStrategy);
  const { t, loc } = useT();
  const [onlyImportant, setOnlyImportant] = useState(false);
  const player = game.candidates.find((c) => c.id === game.playerId);
  const news = game.news.filter((n) => !onlyImportant || n.severity !== 'minor').slice(0, 60);

  return (
    <section className="view media-view">
      <div className="panel news-panel">
        <div className="panel-head">
          <h3>
            <Newspaper />
            {t('Serwis informacyjny', 'Newsroom')}
          </h3>
          <div className="seg">
            <button className={!onlyImportant ? 'on' : ''} onClick={() => setOnlyImportant(false)}>
              {t('Wszystkie', 'All')}
            </button>
            <button className={onlyImportant ? 'on' : ''} onClick={() => setOnlyImportant(true)}>
              {t('Tylko ważne', 'Major only')}
            </button>
          </div>
        </div>
        <div className="news-list">
          {news.map((n) => (
            <NewsCard key={n.id} n={n} />
          ))}
          {news.length === 0 && <div className="empty">{t('Brak wiadomości', 'No news yet')}</div>}
        </div>
      </div>

      <div className="col gap-12" style={{ minHeight: 0, overflow: 'auto' }}>
        <div className="panel">
          <div className="panel-head">
            <h3>
              <Smartphone />
              {t('Media społecznościowe', 'Social media')}
            </h3>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>{t('Kandydat', 'Candidate')}</th>
                <th className="r" title={t('Obserwujący', 'Followers')}>
                  <UsersRound />
                </th>
                <th className="r" title={t('Zaangażowanie', 'Engagement')}>
                  <MessageCircle />
                </th>
                <th className="r" title={t('Rozgłos (impet w sieci)', 'Buzz (online momentum)')}>
                  <TrendingUp />
                </th>
                <th className="r" title={t('Potencjał wiralowy', 'Viral potential')}>
                  <Zap />
                </th>
              </tr>
            </thead>
            <tbody>
              {game.candidates.map((c) => (
                <tr key={c.id}>
                  <td>
                    <span className="row" style={{ gap: 7 }}>
                      <span className="legend-key" style={{ background: c.color }} />
                      <span className="strong ellipsis">{c.name.split(' ').slice(-1)[0]}</span>
                    </span>
                  </td>
                  <td className="r mono">
                    {c.social.followers.toFixed(1)} {t('mln', 'M')}
                  </td>
                  <td className="r mono">{c.social.engagement.toFixed(1)}%</td>
                  <td className={`r mono ${c.social.buzz >= 0 ? 'good' : 'bad'}`}>
                    {c.social.buzz >= 0 ? '+' : ''}
                    {(c.social.buzz * 100).toFixed(0)}
                  </td>
                  <td className="r mono">{Math.round(viralPotential(c) * 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {player && (
          <div className="panel">
            <div className="panel-head">
              <h3>{t('Strategia zespołu cyfrowego', 'Digital team strategy')}</h3>
            </div>
            <div className="panel-body col">
              <div className="option-grid">
                {(Object.keys(SOCIAL_STRATEGY_META) as SocialStrategy[]).map((k) => (
                  <button key={k} className={`option${player.social.strategy === k ? ' on' : ''}`} onClick={() => setSocial(k)}>
                    <span className="option-icon">
                      <Icon name={SOCIAL_STRATEGY_META[k].icon} />
                    </span>
                    <span className="col" style={{ gap: 2 }}>
                      <span className="strong">{loc(SOCIAL_STRATEGY_META[k].label)}</span>
                      <span className="tiny muted">{loc(SOCIAL_STRATEGY_META[k].desc)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

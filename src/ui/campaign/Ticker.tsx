import { useState } from 'react';
import { ScrollText } from 'lucide-react';
import { useGame } from '../../store/gameStore';
import { dayLabel } from '../selectors';
import { Modal, CloseButton } from '../components/common';
import { NewsCard } from './views/MediaView';
import { useT } from '../../i18n/useT';

export function Ticker() {
  const game = useGame((s) => s.game)!;
  const toggleLog = useGame((s) => s.toggleLog);
  const { t, loc, lang } = useT();
  const items = game.news.slice(0, 12);
  const loop = [...items, ...items];
  const latest = game.news[0];
  const breaking = latest?.tone === 'breaking' && latest.day === game.day;
  return (
    <footer className="ticker" onClick={() => toggleLog(true)} title={t('Kliknij, aby otworzyć dziennik', 'Click to open the log')}>
      <div className={`ticker-label${breaking ? ' breaking' : ''}`}>
        {breaking && <span className="live-dot" />}
        {breaking ? t('PILNE', 'BREAKING') : t('WIADOMOŚCI', 'NEWS')}
      </div>
      <div className="ticker-viewport">
        <div className="ticker-track" style={{ animationDuration: `${Math.max(48, items.length * 10)}s` }}>
          {loop.map((n, i) => {
            const c = game.candidates.find((x) => x.id === n.candId);
            return (
              <span key={`${n.id}-${i}`} className={`ticker-item tone-${n.tone}`}>
                <span className="ticker-dot" style={{ background: c?.color ?? 'var(--faint)' }} />
                <span className="ticker-date">{dayLabel(game, n.day, false, lang)}</span>
                {loc(n.headline)}
              </span>
            );
          })}
        </div>
      </div>
    </footer>
  );
}

export function NewsLog() {
  const game = useGame((s) => s.game)!;
  const toggleLog = useGame((s) => s.toggleLog);
  const { t } = useT();
  const [onlyImportant, setOnlyImportant] = useState(false);
  const news = game.news.filter((n) => !onlyImportant || n.severity !== 'minor');
  return (
    <Modal wide onClose={() => toggleLog(false)}>
      <div className="modal-head">
        <ScrollText className="muted" />
        <h2 className="grow">{t('Dziennik kampanii', 'Campaign log')}</h2>
        <div className="seg">
          <button className={!onlyImportant ? 'on' : ''} onClick={() => setOnlyImportant(false)}>
            {t('Wszystkie', 'All')}
          </button>
          <button className={onlyImportant ? 'on' : ''} onClick={() => setOnlyImportant(true)}>
            {t('Tylko ważne', 'Major only')}
          </button>
        </div>
        <CloseButton onClick={() => toggleLog(false)} title={t('Zamknij', 'Close')} />
      </div>
      <div className="modal-body news-list" style={{ padding: 0 }}>
        {news.map((n) => (
          <NewsCard key={n.id} n={n} />
        ))}
      </div>
    </Modal>
  );
}

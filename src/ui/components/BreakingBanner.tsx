import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useGame } from '../../store/gameStore';
import { useT } from '../../i18n/useT';

/** Lower-third "BREAKING NEWS" banner for major events. Auto-dismisses after a few seconds. */
export function BreakingBanner() {
  const item = useGame((s) => s.breaking);
  const dismiss = useGame((s) => s.dismissBreaking);
  const game = useGame((s) => s.game);
  const { t, loc } = useT();
  useEffect(() => {
    if (!item) return;
    const id = setTimeout(dismiss, 6000);
    return () => clearTimeout(id);
  }, [item, dismiss]);
  if (!item || !game) return null;
  const c = game.candidates.find((x) => x.id === item.candId);
  return (
    <div className="bn-banner" key={item.id} role="status">
      <div className="bn-label">
        <span className="live-dot" />
        {t('PILNE', 'BREAKING')}
      </div>
      <div className="bn-body">
        <div className="bn-head">{loc(item.headline)}</div>
        {item.body && <div className="bn-sub">{loc(item.body)}</div>}
      </div>
      {c && <span className="bn-cand" style={{ background: c.color }} />}
      <button className="bn-close" onClick={dismiss} aria-label={t('Zamknij', 'Close')}>
        <X />
      </button>
      <div className="bn-timer" />
    </div>
  );
}

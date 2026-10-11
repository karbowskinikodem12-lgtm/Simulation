import { Bot, CalendarDays, Eye, Plus, X } from 'lucide-react';
import { useGame } from '../../store/gameStore';
import { stateName } from '../../data/states';
import { ISSUE_BY_ID } from '../../data/issues';
import { TUNING } from '../../engine/config';
import { SCHEDULE_META } from '../../engine/actions';
import { dayLabel } from '../selectors';
import { Icon } from '../components/Icon';
import { useT } from '../../i18n/useT';

/** The candidate's seven-day plan, docked under the main view. */
export function ScheduleDock() {
  const game = useGame((s) => s.game)!;
  const unschedule = useGame((s) => s.unschedule);
  const toggleAutopilot = useGame((s) => s.toggleAutopilot);
  const { t, loc, lang } = useT();
  const player = game.candidates.find((c) => c.id === game.playerId);

  if (!player) {
    return (
      <div className="dock spectator">
        <Eye />
        <div>
          <div className="strong">{t('Tryb obserwatora', 'Spectator mode')}</div>
          <div className="small muted">{t('Kandydatami sterują sztaby AI. Ustaw prędkość i obserwuj, jak zmienia się mapa.', 'AI campaigns run every candidate. Set the speed and watch the map change.')}</div>
        </div>
      </div>
    );
  }

  const slots = Array.from({ length: TUNING.maxScheduleLength }, (_, i) => player.schedule[i]);
  return (
    <div className="dock">
      <div className="dock-head">
        <div className="section-title" style={{ margin: 0 }}>
          <span className="row" style={{ gap: 6 }}>
            <CalendarDays />
            {t('Harmonogram', 'Schedule')}
          </span>
          <span className="mono">
            {player.schedule.length}/{TUNING.maxScheduleLength}
          </span>
        </div>
        <button className={`btn sm${player.autopilot ? ' active' : ''}`} onClick={toggleAutopilot} title={t('Gdy harmonogram jest pusty, sztab sam planuje wiece i zbiórki (bez wydawania na reklamy).', 'When the schedule is empty, staff plan rallies and fundraisers themselves (no ad spending).')}>
          <Bot />
          {t('Autopilot', 'Autopilot')}
          <span className={`switch${player.autopilot ? ' on' : ''}`} aria-hidden="true" />
        </button>
      </div>
      <div className="dock-slots">
        {slots.map((a, i) => (
          <div key={a?.id ?? `empty${i}`} className={`slot${a ? '' : ' empty'}${i === 0 ? ' next' : ''}`}>
            <div className="slot-day">{i === 0 ? t('Jutro', 'Tomorrow') : dayLabel(game, game.day + i + 1, false, lang)}</div>
            {a ? (
              <>
                <div className="slot-main">
                  <span className="slot-icon">
                    <Icon name={SCHEDULE_META[a.kind].icon} size={14} />
                  </span>
                  <span className="ellipsis">{loc(SCHEDULE_META[a.kind].label)}</span>
                </div>
                <div className="slot-sub ellipsis">{a.state ? loc(stateName(a.state)) : a.issue ? loc(ISSUE_BY_ID[a.issue].label) : t('Cały kraj', 'National')}</div>
                <button className="slot-x" onClick={() => unschedule(a.id)} title={t('Usuń', 'Remove')} aria-label={t('Usuń', 'Remove')}>
                  <X />
                </button>
              </>
            ) : (
              <div className="slot-free">
                <Plus />
                {player.autopilot ? t('sztab', 'staff') : t('wolne', 'free')}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

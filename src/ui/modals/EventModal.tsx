import { useEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { useGame } from '../../store/gameStore';
import { TEMPLATE_BY_ID } from '../../engine/events';
import { fill } from '../../engine/effects';
import { Modal } from '../components/common';
import { Icon } from '../components/Icon';
import { dayLabel } from '../selectors';
import { L, type LStr } from '../../i18n';
import { useT } from '../../i18n/useT';

const CATEGORY_LABEL: Record<string, LStr> = {
  economy: L('Gospodarka', 'Economy'),
  scandal: L('Skandal', 'Scandal'),
  crisis: L('Kryzys', 'Crisis'),
  endorsement: L('Poparcie', 'Endorsement'),
  opportunity: L('Okazja', 'Opportunity'),
  disaster: L('Katastrofa', 'Disaster'),
  world: L('Świat', 'World'),
  media: L('Media', 'Media'),
};

export function EventModal() {
  const game = useGame((s) => s.game)!;
  const chooseEvent = useGame((s) => s.chooseEvent);
  const { t: tr, loc, lang } = useT();
  const pe = game.pendingEvent;
  const choices = pe ? (TEMPLATE_BY_ID[pe.templateId].choices?.length ?? 0) : 0;

  // Number keys pick a response.
  useEffect(() => {
    if (!choices) return;
    const onKey = (e: KeyboardEvent) => {
      const i = Number(e.key) - 1;
      if (i >= 0 && i < choices) chooseEvent(i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choices, pe?.templateId, chooseEvent]);

  if (!pe) return null;
  const t = TEMPLATE_BY_ID[pe.templateId];
  const urgent = t.tone === 'breaking' || t.tone === 'bad';
  return (
    <Modal className="event-modal">
      <div className={`event-banner${urgent ? ' urgent' : ''}`}>
        <span className="row" style={{ gap: 8 }}>
          {t.tone === 'breaking' && <span className="live-dot" />}
          <span className="event-kicker">{t.tone === 'breaking' ? tr('PILNE', 'BREAKING') : loc(CATEGORY_LABEL[t.category]) || t.category}</span>
        </span>
        <span className="tiny">
          {tr('Decyzja sztabu', 'Campaign decision')} · {dayLabel(game, game.day, false, lang)}
        </span>
      </div>
      <div className="modal-head top" style={{ alignItems: 'flex-start' }}>
        <div className={`event-icon${urgent ? ' urgent' : ''}`}>
          <Icon name={t.icon} size={24} />
        </div>
        <div className="col" style={{ gap: 8 }}>
          <h2 style={{ fontSize: 19, lineHeight: 1.3 }}>{loc(fill(t.title, game, pe.ctx))}</h2>
          <p className="text-2" style={{ lineHeight: 1.55 }}>
            {loc(fill(t.text, game, pe.ctx))}
          </p>
        </div>
      </div>
      <div className="modal-body col" style={{ gap: 8 }}>
        <div className="section-title" style={{ margin: 0 }}>
          {tr('Jak reagujesz?', 'How do you respond?')}
        </div>
        {t.choices!.map((ch, i) => (
          <button key={i} className="choice-btn" onClick={() => chooseEvent(i)}>
            <span className="choice-num">{i + 1}</span>
            <span className="grow col" style={{ gap: 2 }}>
              <span className="strong">{loc(fill(ch.label, game, pe.ctx))}</span>
              <span className="small muted">{loc(fill(ch.hint, game, pe.ctx))}</span>
            </span>
            <ChevronRight className="choice-arrow" />
          </button>
        ))}
      </div>
    </Modal>
  );
}

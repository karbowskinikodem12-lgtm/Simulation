import { useState } from 'react';
import { Activity, Landmark } from 'lucide-react';
import { useGame } from '../../../store/gameStore';
import { PARTIES } from '../../../data/parties';
import { economyIndex } from '../../../engine/voterModel';
import type { Economy } from '../../../engine/types';
import { dayLabel } from '../../selectors';
import { LineChart, Sparkline } from '../../charts/LineChart';
import { Delta } from '../../components/common';
import { useT } from '../../../i18n/useT';

type Key = keyof Economy;

export function EconomyView() {
  const game = useGame((s) => s.game)!;
  const { t, loc, lang } = useT();
  const e = game.economy;
  const h = game.econHistory.slice(-90);
  const econ = economyIndex(e);
  const inc = game.settings.incumbentParty;
  const [focus, setFocus] = useState<Key>('gdp');

  const rows: { key: Key; label: string; value: (x: Economy) => string; good: 'up' | 'down'; digits: number }[] = [
    { key: 'gdp', label: t('Wzrost PKB', 'GDP growth'), value: (x) => `${x.gdp.toFixed(1)}%`, good: 'up', digits: 1 },
    { key: 'inflation', label: t('Inflacja', 'Inflation'), value: (x) => `${x.inflation.toFixed(1)}%`, good: 'down', digits: 1 },
    { key: 'unemployment', label: t('Bezrobocie', 'Unemployment'), value: (x) => `${x.unemployment.toFixed(1)}%`, good: 'down', digits: 1 },
    { key: 'rate', label: t('Stopy procentowe (Fed)', 'Interest rate (Fed)'), value: (x) => `${x.rate.toFixed(2)}%`, good: 'down', digits: 2 },
    { key: 'stocks', label: t('Giełda (indeks)', 'Stock index'), value: (x) => x.stocks.toFixed(0), good: 'up', digits: 0 },
    { key: 'gas', label: t('Benzyna (galon)', 'Gas (gallon)'), value: (x) => `$${x.gas.toFixed(2)}`, good: 'down', digits: 2 },
    { key: 'confidence', label: t('Zaufanie konsumentów', 'Consumer confidence'), value: (x) => `${x.confidence.toFixed(0)}`, good: 'up', digits: 0 },
  ];
  const sel = rows.find((r) => r.key === focus)!;
  const approvalTone = game.approval >= 47 ? 'good' : game.approval < 42 ? 'bad' : 'warn';

  return (
    <section className="view scroll-view">
      <div className="view-grid">
        <div className="panel span-4">
          <div className="panel-head">
            <h3>
              <Landmark />
              {t('Ocena administracji', 'Administration approval')}
            </h3>
          </div>
          <div className="panel-body col gap-12">
            <div className="row" style={{ alignItems: 'baseline', gap: 10 }}>
              <span className={`hero-num ${approvalTone}`}>{game.approval.toFixed(0)}%</span>
              <span className="muted small">{t('aprobata prezydenta', 'presidential approval')}</span>
            </div>
            <div className="meter lg">
              <div style={{ width: `${game.approval}%`, background: `var(--${approvalTone})` }} />
            </div>
            <div className="small text-2">
              {inc ? (
                <>
                  {t('Partia rządząca', 'Governing party')}: <b>{loc(PARTIES[inc].name)}</b>.{' '}
                  {game.approval >= 47
                    ? t('Dobre notowania pomagają jej kandydatowi.', 'Strong numbers help its candidate.')
                    : game.approval < 42
                      ? t('Słabe notowania ciążą jej kandydatowi.', 'Weak numbers weigh on its candidate.')
                      : t('Notowania neutralne.', 'Approval is neutral.')}
                </>
              ) : (
                t('Brak kandydata partii rządzącej — ocena administracji wpływa słabiej.', 'No governing-party candidate — approval matters less.')
              )}
            </div>
            <div className="spread">
              <span className="eyebrow">{t('Koniunktura', 'Economic climate')}</span>
              <span className={`chip ${econ > 0.25 ? 'good' : econ < -0.25 ? 'bad' : ''}`}>{econ > 0.25 ? t('Ożywienie', 'Expansion') : econ < -0.25 ? t('Spowolnienie', 'Slowdown') : t('Stabilnie', 'Stable')}</span>
            </div>
            <div className="tiny muted">{t('Dane makro zmieniają się codziennie; raporty o pracy i inflacji co miesiąc, posiedzenia Fed co 3 tygodnie.', 'Macro data moves daily; jobs and inflation reports are monthly, Fed meetings every 3 weeks.')}</div>
          </div>
        </div>

        <div className="panel span-8">
          <div className="panel-head">
            <h3>
              <Activity />
              {sel.label}
            </h3>
            <span className="tiny muted">{t('ostatnie 90 dni · kliknij wskaźnik poniżej', 'last 90 days · click an indicator below')}</span>
          </div>
          <div className="panel-body">
            <LineChart height={220} series={[{ id: sel.key, label: sel.label, color: '#a9b2c2', values: h.map((p) => p[sel.key] as number) }]} xLabels={(i) => dayLabel(game, h[i]?.day ?? 0, false, lang)} yFormat={(v) => v.toFixed(sel.digits)} area legend={false} />
          </div>
        </div>

        <div className="span-12 econ-tiles">
          {rows.map((r) => {
            const vals = h.map((p) => p[r.key] as number);
            const delta = vals.length > 7 ? vals[vals.length - 1] - vals[vals.length - 8] : 0;
            const goodDir = (delta > 0) === (r.good === 'up');
            return (
              <button key={r.key} className={`panel econ-tile${focus === r.key ? ' on' : ''}`} onClick={() => setFocus(r.key)}>
                <span className="kpi-label">{r.label}</span>
                <span className="econ-value">{r.value(e)}</span>
                <span className="spread">
                  <Delta v={delta} digits={r.digits} goodWhenUp={r.good === 'up'} />
                  <Sparkline values={vals.slice(-30)} color={Math.abs(delta) < 1e-6 ? '#727d91' : goodDir ? '#3cb88e' : '#e5574f'} width={72} height={20} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

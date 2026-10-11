import { useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Wallet } from 'lucide-react';
import { useGame } from '../../../store/gameStore';
import { FUND_LABEL, SPEND_LABEL } from '../../../engine/actions';
import { fmtMoney } from '../../../engine/util';
import type { FundSource, SpendCategory } from '../../../engine/types';
import { LineChart } from '../../charts/LineChart';
import { Kpi } from '../../components/common';
import { dayLabel } from '../../selectors';
import { useT } from '../../../i18n/useT';

export function FinanceView() {
  const game = useGame((s) => s.game)!;
  const { t, loc, lang } = useT();
  const [sel, setSel] = useState(game.playerId ?? game.candidates[0].id);
  const c = game.candidates.find((x) => x.id === sel)!;
  const h = game.history;
  const netWeek = h.length > 7 ? h[h.length - 1].funds[c.id] - h[h.length - 8].funds[c.id] : 0;
  const raised = (Object.entries(c.ledger.raised) as [FundSource, number][]).sort((a, b) => b[1] - a[1]);
  const spent = (Object.entries(c.ledger.spent) as [SpendCategory, number][]).sort((a, b) => b[1] - a[1]);
  const maxR = Math.max(1, ...raised.map(([, v]) => v));
  const maxS = Math.max(1, ...spent.map(([, v]) => v));

  return (
    <section className="view scroll-view">
      <div className="view-toolbar">
        <div className="seg">
          {game.candidates.map((x) => (
            <button key={x.id} className={sel === x.id ? 'on' : ''} onClick={() => setSel(x.id)}>
              <span className="legend-key" style={{ background: x.color }} />
              {x.name}
            </button>
          ))}
        </div>
      </div>
      <div className="view-grid">
        <div className="panel span-12">
          <div className="kpi-band">
            <Kpi label={t('Gotówka', 'Cash on hand')} value={fmtMoney(c.funds, lang)} tone={c.funds < 3 ? 'bad' : undefined} />
            <Kpi label={t('Bilans 7 dni', '7-day net')} value={`${netWeek >= 0 ? '+' : ''}${fmtMoney(netWeek, lang)}`} tone={netWeek >= 0 ? 'good' : 'bad'} />
            <Kpi label={t('Zebrane łącznie', 'Total raised')} value={fmtMoney(c.totals.raised, lang)} />
            <Kpi label={t('Wydane łącznie', 'Total spent')} value={fmtMoney(c.totals.spent, lang)} />
            <Kpi label={t('Kampanie reklamowe', 'Ad buys')} value={c.totals.adsRun} />
          </div>
        </div>
        <div className="panel span-12">
          <div className="panel-head">
            <h3>
              <Wallet />
              {t('Gotówka w czasie', 'Cash over time')}
            </h3>
          </div>
          <div className="panel-body">
            <LineChart height={200} series={[{ id: c.id, label: c.name, color: c.color, values: h.map((x) => x.funds[c.id] ?? 0) }]} xLabels={(i) => dayLabel(game, h[i]?.day ?? 0, false, lang)} yMin={0} yFormat={(v) => fmtMoney(v, lang)} area legend={false} />
          </div>
        </div>
        <div className="panel span-6">
          <div className="panel-head">
            <h3>
              <ArrowDownToLine />
              {t('Wpływy', 'Raised')}
            </h3>
            <span className="mono small">{fmtMoney(c.totals.raised, lang)}</span>
          </div>
          <div className="panel-body col">
            {raised.map(([k, v]) => (
              <div key={k} className="fin-row">
                <span className="small text-2 ellipsis">{loc(FUND_LABEL[k])}</span>
                <div className="meter">
                  <div style={{ width: `${(v / maxR) * 100}%`, background: 'var(--good)' }} />
                </div>
                <span className="mono small">{fmtMoney(v, lang)}</span>
              </div>
            ))}
            <div className="tiny muted">{t('Drobni darczyńcy reagują na rozgłos i impet, duzi — na szanse wygranej.', 'Small donors respond to buzz and momentum, big donors to win chances.')}</div>
          </div>
        </div>
        <div className="panel span-6">
          <div className="panel-head">
            <h3>
              <ArrowUpFromLine />
              {t('Wydatki', 'Spent')}
            </h3>
            <span className="mono small">{fmtMoney(c.totals.spent, lang)}</span>
          </div>
          <div className="panel-body col">
            {spent.map(([k, v]) => (
              <div key={k} className="fin-row">
                <span className="small text-2 ellipsis">{loc(SPEND_LABEL[k])}</span>
                <div className="meter">
                  <div style={{ width: `${(v / maxS) * 100}%`, background: 'var(--text-2)' }} />
                </div>
                <span className="mono small">{fmtMoney(v, lang)}</span>
              </div>
            ))}
            <div className="tiny muted">{t('Stałe koszty sztabu rosną z liczbą biur terenowych.', 'Fixed staff costs grow with the number of field offices.')}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

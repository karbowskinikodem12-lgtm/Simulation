import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChartLine, CircleHelp, History, Map as MapIcon, Mic, Zap, type LucideIcon } from 'lucide-react';
import { useGame } from '../../store/gameStore';
import { USMap } from '../map/USMap';
import { STATES, EV_TO_WIN, TOTAL_EV } from '../../data/states';
import { DEM, REP, marginFill } from '../colors';
import { HelpModal } from '../modals/HelpModal';
import { LangSwitch } from '../components/LangSwitch';
import { Brand } from '../campaign/TopBar';
import { L } from '../../i18n';
import { useT } from '../../i18n/useT';

/** A plausible-looking random map for the title screen, re-rolled every couple of seconds. */
function randomMap(seed: number) {
  const fills: Record<string, string> = {};
  let d = 0;
  for (const s of STATES) {
    const noise = Math.sin(seed * 12.9898 + s.ev * 78.233 + s.fips.charCodeAt(1)) * 0.08;
    const m = s.lean + noise;
    fills[s.code] = marginFill(m > 0 ? REP : DEM, m);
    if (m <= 0) d += s.ev;
  }
  return { fills, d, r: TOTAL_EV - d };
}

export function MainMenu() {
  const { setScreen, hasSave, loadSave, toast } = useGame();
  const { t } = useT();
  const [tick, setTick] = useState(1);
  const [help, setHelp] = useState(false);
  const save = useMemo(() => hasSave(), [hasSave]);
  useEffect(() => {
    const id = setInterval(() => setTick((v) => v + 1), 2400);
    return () => clearInterval(id);
  }, []);
  const map = useMemo(() => randomMap(tick), [tick]);

  const features: [LucideIcon, string, string][] = [
    [MapIcon, t('50 stanów + DC', '50 states + DC'), t('Kolegium Elektorów, stany wahające się i podział głosów w Maine i Nebrasce.', 'Electoral College, swing states and split electors in Maine and Nebraska.')],
    [ChartLine, t('Sondaże i prognoza', 'Polls & forecast'), t('Pracownie z efektem domu i model Monte Carlo szans na wygraną.', 'Pollsters with house effects and a Monte Carlo win model.')],
    [Mic, t('Debaty i wiece', 'Debates & rallies'), t('Strategia debat, harmonogram kandydata, reklamy i biura terenowe.', 'Debate strategy, candidate schedule, ads and field offices.')],
    [Zap, t('Wydarzenia', 'Events'), t('Skandale, kryzysy, październikowa niespodzianka i decyzje pod presją.', 'Scandals, crises, the October Surprise and decisions under pressure.')],
  ];

  return (
    <div className="menu-screen">
      <header className="menu-top">
        <Brand />
        <LangSwitch />
      </header>

      <div className="menu-map" aria-hidden="true">
        <USMap fills={map.fills} showLabels={false} callouts={false} />
        <div className="menu-tally">
          <span className="display" style={{ color: DEM }}>
            {map.d}
          </span>
          <div className="menu-tally-bar">
            <div style={{ width: `${(map.d / TOTAL_EV) * 100}%`, background: DEM }} />
            <div style={{ width: `${(map.r / TOTAL_EV) * 100}%`, background: REP }} />
            <span className="menu-tally-mark" />
          </div>
          <span className="display" style={{ color: REP }}>
            {map.r}
          </span>
          <span className="menu-tally-goal display">
            {EV_TO_WIN} {t('DO ZWYCIĘSTWA', 'TO WIN')}
          </span>
        </div>
      </div>

      <div className="menu-content rise-in">
        <div className="eyebrow menu-kicker">{t('Wybory prezydenckie USA · 7 listopada 2028', 'U.S. Presidential Election · November 7, 2028')}</div>
        <h1 className="menu-title display">
          Road to <span>270</span>
        </h1>
        <p className="menu-sub">
          {t(
            'Stwórz własnych kandydatów, poprowadź kampanię przez 50 stanów, wygrywaj debaty, reaguj na kryzysy i zdobądź większość w Kolegium Elektorów.',
            'Create your own candidates, campaign across all 50 states, win debates, handle crises and secure a majority in the Electoral College.',
          )}
        </p>
        <div className="menu-actions">
          <button className="btn primary lg" onClick={() => setScreen('setup')}>
            {t('Nowa kampania', 'New campaign')}
            <ArrowRight />
          </button>
          <button
            className="btn lg"
            disabled={!save}
            onClick={() => {
              if (!loadSave()) toast(L('Nie udało się wczytać zapisu', 'Could not load the save'), 'err');
            }}
          >
            <History />
            {t('Kontynuuj zapisaną grę', 'Continue saved game')}
          </button>
          <button className="btn ghost lg" onClick={() => setHelp(true)}>
            <CircleHelp />
            {t('Jak grać?', 'How to play?')}
          </button>
        </div>
        <div className="menu-features">
          {features.map(([I, title, d]) => (
            <div key={title} className="feature">
              <span className="feature-icon">
                <I />
              </span>
              <div>
                <div className="strong">{title}</div>
                <div className="small muted">{d}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <footer className="menu-foot tiny faint">
        <span>{t('Symulacja fikcyjnej kampanii · dane stanów oparte na wynikach historycznych', 'A fictional campaign simulation · state data based on historical results')}</span>
        <span>v3</span>
      </footer>
      {help && <HelpModal onClose={() => setHelp(false)} />}
    </div>
  );
}

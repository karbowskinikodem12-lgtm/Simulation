import { CircleAlert, CircleHelp, LogOut, Pause, Save, ScrollText, Star, Vote, Wallet, Zap } from 'lucide-react';
import { useGame, usePlayer, type Speed } from '../../store/gameStore';
import { dayLabel } from '../selectors';
import { bankedTotal } from '../../engine/election';
import { fmtMoney } from '../../engine/util';
import { TUNING } from '../../engine/config';
import { phaseOf } from '../../engine/timeline';
import { LangSwitch } from '../components/LangSwitch';
import { useT } from '../../i18n/useT';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand${compact ? ' compact' : ''}`}>
      <span className="brand-mark">
        <Star />
      </span>
      <span className="brand-name display">
        ROAD TO <b>270</b>
      </span>
    </div>
  );
}

export function TopBar() {
  const game = useGame((s) => s.game)!;
  const speed = useGame((s) => s.speed);
  const { setSpeed, toggleLog, toggleHelp, save, quitToMenu } = useGame();
  const player = usePlayer();
  const { t, loc, lang } = useT();
  const phase = phaseOf(game);
  const daysLeft = game.settings.totalDays - game.day;
  const blocked = !!game.pendingEvent || !!game.liveDebate;
  const banked = bankedTotal(game);
  const progress = game.day / game.settings.totalDays;
  const speeds: { s: Speed; label: string; title: string }[] = [
    { s: 1, label: '1×', title: t('Prędkość 1 (klawisz 1)', 'Speed 1 (key 1)') },
    { s: 2, label: '2×', title: t('Prędkość 2 (klawisz 2)', 'Speed 2 (key 2)') },
    { s: 3, label: '3×', title: t('Prędkość 3 (klawisz 3)', 'Speed 3 (key 3)') },
  ];

  return (
    <header className="topbar">
      <Brand />
      <div className="vr" />
      <div className="tb-block">
        <div className="tb-date">{dayLabel(game, game.day, true, lang)}</div>
        <div className="tb-sub">
          {t('Dzień', 'Day')} {game.day} / {game.settings.totalDays}
        </div>
      </div>
      <div className="tb-countdown">
        <span className="display">{daysLeft}</span>
        <span className="tb-sub">
          {t('dni do', 'days to')}
          <br />
          {t('wyborów', 'Election Day')}
        </span>
      </div>
      <div className="tb-block tb-phase" title={loc(phase.desc)}>
        <div className="tb-sub">{t('Faza kampanii', 'Campaign phase')}</div>
        <div className="tb-phase-name">{loc(phase.label)}</div>
      </div>

      <div className="tb-clock">
        <div className="seg" role="group" aria-label={t('Prędkość czasu', 'Time speed')}>
          <button className={speed === 0 ? 'on' : ''} onClick={() => setSpeed(0)} title={t('Pauza (spacja)', 'Pause (space)')} aria-label={t('Pauza', 'Pause')}>
            <Pause />
          </button>
          {speeds.map(({ s, label, title }) => (
            <button key={s} className={speed === s ? 'on' : ''} disabled={blocked} onClick={() => setSpeed(s)} title={title}>
              {label}
            </button>
          ))}
        </div>
        <div className="tb-progress" title={`${Math.round(progress * 100)}%`}>
          <div style={{ width: `${progress * 100}%` }} />
        </div>
      </div>

      {blocked && (
        <div className="tb-alert">
          <CircleAlert />
          {t('Czeka na Twoją decyzję', 'Awaiting your decision')}
        </div>
      )}

      <div className="grow" />

      {daysLeft < TUNING.earlyVotingDays && (
        <div className="tb-stat" title={t('Głosy oddane przed dniem wyborów', 'Ballots cast before Election Day')}>
          <Vote />
          <div>
            <div className="tb-sub">{t('Głosy oddane wcześniej', 'Early votes cast')}</div>
            <div className="tb-stat-val">
              {banked.toFixed(1)} {t('mln', 'M')}
            </div>
          </div>
        </div>
      )}
      {player && (
        <>
          <div className="tb-stat">
            <Wallet />
            <div>
              <div className="tb-sub">{t('Fundusze kampanii', 'Campaign funds')}</div>
              <div className={`tb-stat-val${player.funds < 3 ? ' bad' : ''}`}>{fmtMoney(player.funds, lang)}</div>
            </div>
          </div>
          <div className="tb-stat tb-stamina">
            <Zap />
            <div className="grow">
              <div className="spread">
                <span className="tb-sub">{t('Kondycja', 'Stamina')}</span>
                <span className="tb-sub mono">{Math.round(player.stamina)}</span>
              </div>
              <div className="meter">
                <div style={{ width: `${player.stamina}%`, background: player.stamina < 30 ? 'var(--bad)' : player.stamina < 60 ? 'var(--warn)' : 'var(--good)' }} />
              </div>
            </div>
          </div>
        </>
      )}
      <div className="vr" />
      <LangSwitch compact />
      <div className="row" style={{ gap: 2 }}>
        <button className="btn ghost icon" onClick={() => toggleLog(true)} title={t('Dziennik kampanii', 'Campaign log')} aria-label={t('Dziennik kampanii', 'Campaign log')}>
          <ScrollText />
        </button>
        <button className="btn ghost icon" onClick={() => toggleHelp(true)} title={t('Pomoc', 'Help')} aria-label={t('Pomoc', 'Help')}>
          <CircleHelp />
        </button>
        <button className="btn ghost icon" onClick={save} title={t('Zapisz grę', 'Save game')} aria-label={t('Zapisz grę', 'Save game')}>
          <Save />
        </button>
        <button className="btn ghost icon" onClick={quitToMenu} title={t('Wyjdź do menu', 'Quit to menu')} aria-label={t('Wyjdź do menu', 'Quit to menu')}>
          <LogOut />
        </button>
      </div>
    </header>
  );
}

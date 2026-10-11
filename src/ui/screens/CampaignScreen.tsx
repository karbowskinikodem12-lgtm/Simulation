import { useEffect } from 'react';
import { useGame, type Speed } from '../../store/gameStore';
import { TopBar } from '../campaign/TopBar';
import { NavRail } from '../campaign/NavRail';
import { RaceStrip } from '../campaign/RaceStrip';
import { MapView } from '../campaign/MapView';
import { ScheduleDock } from '../campaign/ScheduleDock';
import { ContextPanel } from '../campaign/ContextPanel';
import { Ticker, NewsLog } from '../campaign/Ticker';
import { PollsView } from '../campaign/views/PollsView';
import { CandidatesView } from '../campaign/views/CandidatesView';
import { MediaView } from '../campaign/views/MediaView';
import { EconomyView } from '../campaign/views/EconomyView';
import { FinanceView } from '../campaign/views/FinanceView';
import { EventModal } from '../modals/EventModal';
import { DebateModal } from '../modals/DebateModal';
import { HelpModal } from '../modals/HelpModal';
import { BreakingBanner } from '../components/BreakingBanner';

/** Milliseconds per campaign day at each speed. */
const DAY_MS: Record<Speed, number> = { 0: 0, 1: 1500, 2: 750, 3: 300 };

export function CampaignScreen() {
  const speed = useGame((s) => s.speed);
  const game = useGame((s) => s.game);
  const view = useGame((s) => s.leftTab);
  const showLog = useGame((s) => s.showLog);
  const showHelp = useGame((s) => s.showHelp);
  const { tick, setSpeed, selectState, toggleHelp } = useGame();
  const blocked = !!game?.pendingEvent || !!game?.liveDebate;

  // Campaign clock.
  useEffect(() => {
    if (!speed || blocked || showHelp) return;
    const id = setInterval(tick, DAY_MS[speed]);
    return () => clearInterval(id);
  }, [speed, blocked, showHelp, tick]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        const s = useGame.getState().speed;
        setSpeed(s === 0 ? 1 : 0);
      } else if (e.key === '1' || e.key === '2' || e.key === '3') {
        // Digits pick answers while a decision or debate is open.
        const g = useGame.getState().game;
        if (!g?.pendingEvent && !g?.liveDebate) setSpeed(Number(e.key) as Speed);
      }
      else if (e.key === 'Escape') selectState(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSpeed, selectState]);

  if (!game) return null;
  return (
    <div className="campaign-screen">
      <TopBar />
      <div className="campaign-body">
        <NavRail />
        <main className="campaign-main">
          <RaceStrip />
          <div className="view-host" key={view}>
            {view === 'map' && <MapView />}
            {view === 'polls' && <PollsView />}
            {view === 'candidates' && <CandidatesView />}
            {view === 'media' && <MediaView />}
            {view === 'economy' && <EconomyView />}
            {view === 'finance' && <FinanceView />}
          </div>
          <ScheduleDock />
        </main>
        <ContextPanel />
      </div>
      <Ticker />
      <BreakingBanner />
      {game.pendingEvent && <EventModal />}
      {game.liveDebate && !game.pendingEvent && <DebateModal />}
      {showLog && <NewsLog />}
      {showHelp && <HelpModal onClose={() => toggleHelp(false)} />}
    </div>
  );
}

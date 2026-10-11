import { ChartLine, Landmark, Map as MapIcon, Newspaper, UsersRound, Wallet, type LucideIcon } from 'lucide-react';
import { useGame, type LeftTab } from '../../store/gameStore';
import { L, type LStr } from '../../i18n';
import { useT } from '../../i18n/useT';

const ITEMS: { id: LeftTab; icon: LucideIcon; label: LStr }[] = [
  { id: 'map', icon: MapIcon, label: L('Mapa', 'Map') },
  { id: 'polls', icon: ChartLine, label: L('Sondaże', 'Polls') },
  { id: 'candidates', icon: UsersRound, label: L('Kandydaci', 'Candidates') },
  { id: 'media', icon: Newspaper, label: L('Media', 'Media') },
  { id: 'economy', icon: Landmark, label: L('Gospodarka', 'Economy') },
  { id: 'finance', icon: Wallet, label: L('Finanse', 'Finance') },
];

/** Primary navigation between the campaign HQ views. */
export function NavRail() {
  const view = useGame((s) => s.leftTab);
  const setView = useGame((s) => s.setLeftTab);
  const { loc } = useT();
  return (
    <nav className="navrail" aria-label="Campaign">
      {ITEMS.map(({ id, icon: I, label }) => (
        <button key={id} className={`nav-item${view === id ? ' on' : ''}`} onClick={() => setView(id)} aria-current={view === id ? 'page' : undefined} title={loc(label)}>
          <I />
          <span>{loc(label)}</span>
        </button>
      ))}
    </nav>
  );
}

import { useGame } from '../../../store/gameStore';
import { CandidateHeader, CandidateProfile } from '../../components/CandidateProfile';

export function CandidatesView() {
  const game = useGame((s) => s.game)!;
  return (
    <section className="view scroll-view">
      <div className="cand-columns" style={{ gridTemplateColumns: `repeat(${game.candidates.length}, minmax(0, 1fr))` }}>
        {game.candidates.map((c) => (
          <div key={c.id} className="panel cand-column" style={{ boxShadow: `inset 0 3px 0 ${c.color}` }}>
            <div className="panel-body">
              <CandidateHeader c={c} size={56} />
            </div>
            <div className="panel-body" style={{ paddingTop: 0 }}>
              <CandidateProfile candId={c.id} compact />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

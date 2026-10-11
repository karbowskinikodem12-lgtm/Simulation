import { Modal, CloseButton } from '../components/common';
import { CandidateHeader, CandidateProfile } from '../components/CandidateProfile';
import { useGame } from '../../store/gameStore';
import { useT } from '../../i18n/useT';

export function CandidateModal({ candId, onClose }: { candId: string; onClose: () => void }) {
  const game = useGame((s) => s.game)!;
  const { t } = useT();
  const c = game.candidates.find((x) => x.id === candId)!;
  return (
    <Modal onClose={onClose} wide>
      <div className="modal-head" style={{ boxShadow: `inset 3px 0 0 ${c.color}` }}>
        <div className="grow">
          <CandidateHeader c={c} />
        </div>
        <CloseButton onClick={onClose} title={t('Zamknij', 'Close')} />
      </div>
      <div className="modal-body">
        <CandidateProfile candId={candId} compact />
      </div>
    </Modal>
  );
}

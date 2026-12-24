import { LandmarkIcon } from './landmarks/LandmarkIcon';
import { cityById } from '../data/cities';
import type { ScoringOverlay as Overlay } from '../game/types';

interface Props {
  overlay: Overlay;
  onClose: () => void;
}

export function ScoringOverlay({ overlay, onClose }: Props) {
  return (
    <div className="overlay" role="dialog" aria-label="得分卡">
      <div className="modal prize">
        <LandmarkIcon cityId={overlay.cityId} size={112} />
        <h2>{overlay.title}</h2>
        <p>
          抵达 {cityById(overlay.cityId).name}，收入 {overlay.points} 分。
        </p>
        <p>{overlay.blurb}</p>
        <button type="button" className="primary" onClick={onClose}>
          收下风物卡
        </button>
      </div>
    </div>
  );
}

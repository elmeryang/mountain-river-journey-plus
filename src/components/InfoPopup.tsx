import { useEffect } from 'react';
import { cityById } from '../data/cities';
import type { InfoPopup as InfoPopupState } from '../game/types';

interface Props {
  popup: InfoPopupState;
  traveler: string;
  onClose: () => void;
}

export function InfoPopup({ popup, traveler, onClose }: Props) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 4500);
    return () => window.clearTimeout(timer);
  }, [popup, onClose]);

  return (
    <button type="button" className="panel fact-popup" onClick={onClose} aria-label="城市见闻">
      <strong>
        {traveler}在{cityById(popup.cityId).name}的见闻 · {popup.fact.category}
      </strong>
      <p>{popup.fact.text}</p>
    </button>
  );
}

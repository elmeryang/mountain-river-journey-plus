import { useEffect } from 'react';
import { cityById } from '../data/cities';
import { pieceById } from '../data/pieces';
import { scoringPoints } from '../game/scoring';
import type { PlayerState } from '../game/types';
import { Dialog } from './Guide';
import { LandmarkIcon } from './landmarks/LandmarkIcon';
import { TicketTray } from './TicketTray';

export function PrivateCards({ player, close }: { player: PlayerState; close: () => void }) {
  useEffect(() => {
    const timeout = window.setTimeout(close, 20000);
    window.addEventListener('blur', close);
    window.addEventListener('pagehide', close);
    document.addEventListener('visibilitychange', close);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener('blur', close);
      window.removeEventListener('pagehide', close);
      document.removeEventListener('visibilitychange', close);
    };
  }, [close]);

  return (
    <Dialog title={player.name + ' · ' + pieceById(player.pieceId).name} close={close}>
      <div className="private-cards">
        <div className="destination">
          <LandmarkIcon cityId={player.destinationId} size={92} />
          <div>秘密目的地<strong>{cityById(player.destinationId).name}</strong></div>
        </div>
        <TicketTray hand={player.hand} />
        <h3>我的风物卡 <small>{scoringPoints(player)} 分</small></h3>
        <p>{player.scoringCards.map(id => cityById(id).name).join(' · ') || '尚未收集'}</p>
        <button className="primary" onClick={close}>收起卡牌</button>
        <small>20 秒后自动收起，请勿镜像此屏幕</small>
      </div>
    </Dialog>
  );
}

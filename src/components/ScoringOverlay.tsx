import { useEffect } from 'react';
import type { PublicBoardState } from '../game/publicBoard';
import { pieceById } from '../data/pieces';
import { cityById } from '../data/cities';
import { preparePostcard, readPostcard } from '../audio/postcard';
import { Particles } from './Particles';
import { PostcardArt } from './PublicCards';
import type { ScoringCardDef } from '../game/types';

interface Props {
  overlay: ScoringCardDef;
  score?: number;
  traveler?: string;
  board?: PublicBoardState;
  moving?: boolean;
  volume?: number;
  inspect?: boolean;
  onClose?: () => void;
}

export function ScoringOverlay({ overlay, board, score, traveler, moving, volume = 0, inspect, onClose }: Props) {
  const { cityId, title, blurb, points } = overlay;
  useEffect(() => {
    if (moving) {
      if (volume) void preparePostcard(cityId);
      return;
    }
    // Only the host advances the award queue. Leave time for a TV with
    // sound enabled to finish its line even when the handset is muted.
    if (inspect || !onClose) return readPostcard(cityId, volume, () => {}, !inspect);
    const advance = onClose;
    let timer = window.setTimeout(advance, volume ? 9600 : 8200);
    const stop = readPostcard(cityId, volume, () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(advance, 750);
    }, true);
    return () => { window.clearTimeout(timer); stop?.(); };
  }, [cityId, volume, moving, inspect, onClose]);

  if (moving) return null;
  const waiting=board?.waiting?.map(id=>pieceById(board.players[id].pieceId).name);
  return (
    <div className="overlay reveal-scene"
      role={onClose ? 'dialog' : 'status'} aria-label={inspect ? '城市卡介绍' : '得分卡'} data-city={cityId}>
      <div className="reveal-content">
        {!inspect && <Particles />}
        <div className="reveal-banner">{inspect ? '城市卡预览 · 未计分' : waiting ?
          waiting.join('、') + ' 在站获得新翻开的城市卡' : (traveler ?? '') + ' 收集了城市卡'}</div>
        <div className={inspect ? "postcard-preview" : "reveal-flip"}>
          {!inspect && <div className="reveal-back" aria-hidden="true">山<br/>河<br/>之<br/>旅</div>}
          <article className="reveal-face">
            <PostcardArt id={cityId} />
            {!inspect && <span className="reveal-points">+{points}<small> 分</small></span>}
            <header><h2>{cityById(cityId).name}</h2><b>{title}</b></header>
            <p>{blurb}</p>
            {inspect && <footer>停在{cityById(cityId).name}可得 {points} 分</footer>}
            {score !== undefined && (waiting?.length??1)===1 && <footer>当前积分 <strong>{score}</strong> 分</footer>}
          </article>
        </div>
        {onClose && <button type="button" className="primary" onClick={onClose}>
          {inspect ? '放回桌面' : '收下城市卡'}
        </button>}
      </div>
    </div>
  );
}

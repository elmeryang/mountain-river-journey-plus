import { PIECES } from '../data/pieces';
import { PieceIcon } from './PieceIcon';
import { TicketTray } from './TicketTray';

interface Props {
  onStart: () => void;
}

export function SetupScreen({ onStart }: Props) {
  return (
    <section className="panel setup-screen">
      <div className="hud-row">
        <span className="seal">启程</span>
        <div className="brand">
          <h1>山河之旅 Plus</h1>
          <p>六人同游 · 北京出发 · 传机共玩 · 投屏可观</p>
        </div>
      </div>
      <p>
        掷出两枚彩骰领取车票，沿同色路线行走。路过风物城可收得分卡，抵达自己的目的地即结算。城市事件固定发生，没有交易。
      </p>
      <div className="piece-grid">
        {PIECES.map((piece) => (
          <div key={piece.id} className="piece-chip">
            <PieceIcon pieceId={piece.id} />
            <span>{piece.name}</span>
          </div>
        ))}
      </div>
      <TicketTray />
      <button type="button" className="primary" onClick={onStart} style={{ marginTop: 16 }}>
        开始旅程
      </button>
    </section>
  );
}

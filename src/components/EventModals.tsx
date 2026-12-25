import { TICKET_COLORS } from '../data/tickets';
import { cityById } from '../data/cities';
import type { GameState, TicketColor } from '../game/types';
import { TicketCard } from './TicketCard';

interface Props {
  state: GameState;
  onGoColor: (color: TicketColor) => void;
  onBonusColor: (color: TicketColor) => void;
  onFreeMove: (cityId: GameState['reachableCityIds'][number]) => void;
  onSkipFreeMove: () => void;
}

export function EventModals({
  state,
  onGoColor,
  onBonusColor,
  onFreeMove,
  onSkipFreeMove,
}: Props) {
  if (state.phase === 'chooseGo') {
    return (
      <div className="overlay" role="dialog" aria-label="选择GO颜色">
        <div className="modal">
          <h2>GO 万能骰</h2>
          <p>请选择任意一种车票颜色。</p>
          <div className="ticket-tray">
            {TICKET_COLORS.map((color) => (
              <TicketCard key={color} color={color} onClick={() => onGoColor(color)} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (state.phase === 'shanghaiBonus') {
    return (
      <div className="overlay" role="dialog" aria-label="上海事件">
        <div className="modal">
          <h2>上海 · 多拿一张车票</h2>
          <p>请选择要额外获得的颜色。</p>
          <div className="ticket-tray">
            {TICKET_COLORS.map((color) => (
              <TicketCard key={color} color={color} onClick={() => onBonusColor(color)} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (state.phase === 'guangzhouFreeMove') {
    return (
      <div className="overlay" role="dialog" aria-label="广州事件">
        <div className="modal">
          <h2>广州 · 免费走任意颜色一步</h2>
          <div className="controls-row">
            {state.reachableCityIds.map((cityId) => (
              <button key={cityId} type="button" onClick={() => onFreeMove(cityId)}>
                {cityById(cityId).name}
              </button>
            ))}
            <button type="button" onClick={onSkipFreeMove}>
              放弃免费一步
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

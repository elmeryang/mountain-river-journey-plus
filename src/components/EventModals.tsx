import { TICKETS, TICKET_COLORS } from '../data/tickets';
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
  if (state.phase === 'chooseGo' || state.phase === 'shanghaiBonus') {
    const go = state.phase === 'chooseGo';
    const hand = state.players[state.currentPlayerIndex]!.hand;
    const dice = state.dice;
    const choose = go ? onGoColor : onBonusColor;
    return (
      <div className="overlay" role="dialog" aria-label={go ? '选择GO颜色' : '上海事件'}>
        <div className="modal ticket-counter">
          <h2>{go ? 'GO 万能骰' : '上海 · 自选两张车票'}</h2>
          <section aria-label="已有票根">
            <h3>手中票根 <span>{hand.length} 张</span></h3>
            <div className="ticket-tray">
              {TICKET_COLORS.map(color => <TicketCard key={color} color={color}
                count={hand.filter(item => item === color).length} />)}
            </div>
            {go && dice && <div className="roll-picks" aria-live="polite">本次掷骰
              {dice.faces.map((face, i) => {
                const color = face === 'go' ? dice.chosen[i] : face;
                const ticket = color && TICKETS[color];
                return ticket ? <b key={i} style={{background:ticket.hex, color:ticket.ink}}>{ticket.label}票</b>
                  : <b key={i} className={i === state.pendingGoIndex ? 'choosing' : ''}>GO</b>;
              })}
            </div>}
          </section>
          <p>{go ? (dice?.faces.every(f => f === 'go') && dice.faces.length === 2
            ? '选择第' + (state.pendingGoIndex === 0 ? '一' : '二') + '张车票 · 可以同色' : '选一张车票')
            : '还可选 ' + state.bonusRemaining + ' 张，可以同色'}</p>
          <div className="ticket-tray">
            {TICKET_COLORS.map(color => <TicketCard key={color} color={color} onClick={() => choose(color)} />)}
          </div>
        </div>
      </div>
    );
  }

  if (state.phase === 'freeMove') {
    const ferry = state.players[state.currentPlayerIndex]?.cityId === 'guangzhou';
    return (
      <div className="overlay" role="dialog" aria-label="免费行程">
        <div className="modal">
          <h2>{ferry ? '广州 · 免费乘船去海口' : '重庆 · 免费坐轻轨走一站'}</h2>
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

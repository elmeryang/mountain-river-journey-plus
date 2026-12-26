import { TICKETS, TICKET_COLORS } from '../data/tickets';
import type { GameState, TicketColor } from '../game/types';

interface Props {
  state: Pick<GameState,'phase'|'dice'|'pendingGoIndex'|'bonusRemaining'> & { players:{hand: TicketColor[]}[]; currentPlayerIndex:number };
  onGoColor: (color: TicketColor) => void;
  onBonusColor: (color: TicketColor) => void;
}

export function EventModals({
  state,
  onGoColor,
  onBonusColor,
}: Props) {
  if (state.phase === 'chooseGo' || state.phase === 'shanghaiBonus') {
    const go = state.phase === 'chooseGo';
    const hand = state.players[state.currentPlayerIndex]!.hand;
    const dice = state.dice;
    const choose = go ? onGoColor : onBonusColor;
    return (
      <section className="ticket-counter" aria-label={go ? '选择GO颜色' : '上海奖励选票'}>
        <div className="pick-caption">
          <strong>{go ? 'GO 选票' : '上海赠票'}</strong>
          <span>{go && dice && dice.faces.filter(face => face === 'go').length === 2
            ? '第 ' + (state.pendingGoIndex === 0 ? 1 : 2) + ' / 2 张'
            : go ? '选 1 张' : '还可选 ' + state.bonusRemaining + ' 张'}</span>
        </div>
        <div className="ticket-tray" aria-label="已有票根">
          {TICKET_COLORS.map(color => {
            const ticket = TICKETS[color];
            const count = hand.filter(t => t === color).length;
            return <button key={color} type="button" className="ticket-option"
              aria-label={ticket.label + '票'} style={{backgroundColor:ticket.hex, color:ticket.ink}}
              onClick={() => choose(color)}>
              <b>{ticket.label}</b>
              <small aria-label={ticket.label + '票，' + count + '张'}>已有 {count}</small>
            </button>;
          })}
        </div>
      </section>
    );
  }

  return null;
}

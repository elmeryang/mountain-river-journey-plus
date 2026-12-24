import { TICKETS } from '../data/tickets';
import type { TicketColor } from '../game/types';

interface Props {
  color: TicketColor;
  count?: number;
  onClick?: () => void;
}

export function TicketCard({ color, count, onClick }: Props) {
  const ticket = TICKETS[color];
  const content = (
    <>
      <span>{ticket.label}<small>{ticket.value}分</small></span>
      {count !== undefined && <b>×{count}</b>}
    </>
  );
  const props = {
    className: 'ticket' + (count === 0 ? ' empty' : ''),
    style: { backgroundColor: ticket.hex, color: ticket.ink },
    'aria-label': `${ticket.label}票 ${ticket.value}分` + (count !== undefined && !onClick ? `，${count}张` : ''),
  };
  return onClick
    ? <button type="button" {...props} onClick={onClick}>{content}</button>
    : <div {...props}>{content}</div>;
}

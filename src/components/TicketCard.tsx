import { TICKETS } from '../data/tickets';
import type { TicketColor } from '../game/types';

interface Props {
  color: TicketColor;
  count?: number;
  selected?: boolean;
  onClick?: () => void;
  compact?: boolean;
}

export function TicketCard({ color, count, selected, onClick, compact }: Props) {
  const ticket = TICKETS[color];
  const content = (
    <>
      <span>{ticket.label}</span>
      <small>{ticket.value} 分</small>
      {typeof count === 'number' ? <small>×{count}</small> : null}
    </>
  );
  const style = {
    background: ticket.hex,
    color: ticket.ink,
    outline: selected ? '3px solid #1E2421' : undefined,
    minHeight: compact ? 64 : 88,
  };
  if (onClick) {
    return (
      <button
        type="button"
        className="ticket-card"
        style={style}
        onClick={onClick}
        aria-label={`${ticket.label}票 ${ticket.value}分`}
      >
        {content}
      </button>
    );
  }
  return (
    <div className="ticket-card" style={style} aria-label={`${ticket.label}票 ${ticket.value}分`}>
      {content}
    </div>
  );
}

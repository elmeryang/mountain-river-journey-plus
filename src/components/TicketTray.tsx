import { TICKET_COLORS } from '../data/tickets';
import type { TicketColor } from '../game/types';
import { TicketCard } from './TicketCard';

interface Props {
  hand?: TicketColor[];
  onPick?: (color: TicketColor) => void;
  title?: string;
}

export function TicketTray({ hand, onPick, title = '车票原色' }: Props) {
  return (
    <section className="panel" aria-label={title}>
      <strong>{title}</strong>
      <div className="ticket-tray" style={{ marginTop: 8 }}>
        {TICKET_COLORS.map((color) => (
          <TicketCard
            key={color}
            color={color}
            count={hand ? hand.filter((item) => item === color).length : undefined}
            onClick={onPick ? () => onPick(color) : undefined}
          />
        ))}
      </div>
    </section>
  );
}

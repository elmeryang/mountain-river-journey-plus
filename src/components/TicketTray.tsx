import { handScore, TICKET_COLORS } from '../data/tickets';
import type { TicketColor } from '../game/types';
import { TicketCard } from './TicketCard';

export function TicketTray({ hand, title = '我的车票' }: { hand?: TicketColor[]; title?: string }) {
  return (
    <section aria-label="车票">
      {hand && <h3>{title} <small>{hand.length} 张 · {handScore(hand)} 分</small></h3>}
      <div className="ticket-tray">
        {TICKET_COLORS.map((color) => (
          <TicketCard key={color} color={color} count={hand?.filter((item) => item === color).length} />
        ))}
      </div>
    </section>
  );
}

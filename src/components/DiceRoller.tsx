import { TICKETS } from '../data/tickets';
import type { DiceRoll } from '../game/types';

interface Props {
  dice: DiceRoll | null;
  canRoll: boolean;
  onRoll: () => void;
}

export function DiceRoller({ dice, canRoll, onRoll }: Props) {
  return (
    <section className="panel" aria-label="骰子">
      <div className="hud-row">
        <strong>双色骰</strong>
        <button type="button" className="primary" onClick={onRoll} disabled={!canRoll}>
          掷骰
        </button>
      </div>
      <div className="hud-row" style={{ marginTop: 8 }}>
        {[0, 1].map((index) => {
          const face = dice?.faces[index];
          const chosen = dice?.chosen[index];
          const label =
            face === 'go'
              ? chosen
                ? `GO→${TICKETS[chosen].label}`
                : 'GO'
              : face
                ? TICKETS[face].label
                : '·';
          const background =
            face && face !== 'go'
              ? TICKETS[face].hex
              : chosen
                ? TICKETS[chosen].hex
                : '#fffaf0';
          const color =
            face && face !== 'go'
              ? TICKETS[face].ink
              : chosen
                ? TICKETS[chosen].ink
                : '#1E2421';
          return (
            <div
              key={index}
              className="ticket-card"
              style={{ background, color, minWidth: 64, minHeight: 64 }}
              aria-label={`骰子${index + 1}`}
            >
              {label}
            </div>
          );
        })}
      </div>
    </section>
  );
}

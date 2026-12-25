import { TICKET_COLORS } from '../data/tickets';
import { pickOne } from './rng';
import type { PlayerState, Rng, TicketColor } from './types';

export function drawRandomTicket(rng: Rng): TicketColor {
  return pickOne(rng, TICKET_COLORS);
}

export function dealInitialHand(rng: Rng, count = 3): TicketColor[] {
  return Array.from({ length: count }, () => drawRandomTicket(rng));
}

export function countColor(hand: TicketColor[], color: TicketColor): number {
  return hand.filter((item) => item === color).length;
}

export function removeOne(hand: TicketColor[], color: TicketColor): TicketColor[] {
  const index = hand.indexOf(color);
  if (index < 0) {
    throw new Error(`Hand does not contain ${color}`);
  }
  return [...hand.slice(0, index), ...hand.slice(index + 1)];
}

export function applyZeroHandSafetyNet(
  player: PlayerState,
  rng: Rng,
): { player: PlayerState; drawn: TicketColor | null } {
  if (player.hand.length > 0) {
    return { player, drawn: null };
  }
  const drawn = drawRandomTicket(rng);
  return {
    player: { ...player, hand: [drawn] },
    drawn,
  };
}

export function discardRandomTicket(
  hand: TicketColor[],
  rng: Rng,
): { hand: TicketColor[]; discarded: TicketColor | null } {
  if (hand.length === 0) {
    return { hand, discarded: null };
  }
  const discarded = pickOne(rng, hand);
  return { hand: removeOne(hand, discarded), discarded };
}

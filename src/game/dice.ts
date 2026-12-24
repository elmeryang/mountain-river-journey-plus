import { TICKET_COLORS } from '../data/tickets';
import { randInt } from './rng';
import type { DieFace, DiceRoll, Rng, TicketColor } from './types';

export const DIE_FACES: DieFace[] = [...TICKET_COLORS, 'go'];

export function rollDie(rng: Rng): DieFace {
  return DIE_FACES[randInt(rng, DIE_FACES.length)] as DieFace;
}

export function rollTwoDice(rng: Rng): DiceRoll {
  return {
    faces: [rollDie(rng), rollDie(rng)],
    chosen: [null, null],
  };
}

export function pendingGoIndex(dice: DiceRoll): 0 | 1 | null {
  if (dice.faces[0] === 'go' && dice.chosen[0] === null) {
    return 0;
  }
  if (dice.faces[1] === 'go' && dice.chosen[1] === null) {
    return 1;
  }
  return null;
}

export function resolveDie(face: DieFace, chosen: TicketColor | null): TicketColor {
  if (face === 'go') {
    if (!chosen) {
      throw new Error('GO die still needs a color choice');
    }
    return chosen;
  }
  return face;
}

export function ticketsFromDice(dice: DiceRoll): TicketColor[] {
  return [
    resolveDie(dice.faces[0], dice.chosen[0]),
    resolveDie(dice.faces[1], dice.chosen[1]),
  ];
}

export function applyGoChoice(
  dice: DiceRoll,
  index: 0 | 1,
  color: TicketColor,
): DiceRoll {
  const chosen: [TicketColor | null, TicketColor | null] = [
    dice.chosen[0],
    dice.chosen[1],
  ];
  chosen[index] = color;
  return { faces: dice.faces, chosen };
}

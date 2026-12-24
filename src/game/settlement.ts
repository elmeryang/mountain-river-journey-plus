import { hopsFromBeijing } from './graph';
import { scoringPoints } from './scoring';
import { handScore } from '../data/tickets';
import type { CityId, PlayerState, ScoreBreakdown } from './types';

export function destinationBonus(destinationId: CityId): number {
  const hops = hopsFromBeijing(destinationId);
  const maxHops = 8;
  return Math.max(2, (maxHops - hops + 1) * 2);
}

export function scorePlayer(player: PlayerState): ScoreBreakdown {
  const scoring = scoringPoints(player);
  const handPoints = handScore(player.hand);
  const bonus = destinationBonus(player.destinationId);
  return {
    playerId: player.id,
    name: player.name,
    pieceId: player.pieceId,
    destinationId: player.destinationId,
    scoringPoints: scoring,
    handPoints,
    destinationBonus: bonus,
    total: scoring + handPoints + bonus,
    scoringCards: [...player.scoringCards],
    hand: [...player.hand],
  };
}

export function settleGame(players: PlayerState[]): {
  settlement: ScoreBreakdown[];
  winnerIds: number[];
} {
  const settlement = players
    .map(scorePlayer)
    .sort((a, b) => b.total - a.total || a.playerId - b.playerId);
  const best = settlement[0]?.total ?? 0;
  const winnerIds = settlement
    .filter((row) => row.total === best)
    .map((row) => row.playerId);
  return { settlement, winnerIds };
}

export function arrivedAtOwnDestination(player: PlayerState): boolean {
  return player.cityId === player.destinationId;
}

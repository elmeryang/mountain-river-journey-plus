import { scoringCard } from '../data/scoringCards';
import { scoringPoints } from './scoring';
import type { CityId, PlayerState, ScoreBreakdown } from './types';

export const WIN_SCORE = 12;

export function destinationPoints(id: CityId): number {
  return scoringCard(id)?.points ?? 0;
}

export function pointsAtDestination(player: PlayerState) {
  return player.scoringCards.includes(player.destinationId) ? 0 : destinationPoints(player.destinationId);
}

export function arrivedAtOwnDestination(player: PlayerState) {
  return player.cityId === player.destinationId;
}

export function scorePlayer(player: PlayerState): ScoreBreakdown {
  const scoring = scoringPoints(player);
  const destination = arrivedAtOwnDestination(player) ? pointsAtDestination(player) : 0;
  return {
    playerId: player.id,
    name: player.name,
    pieceId: player.pieceId,
    scoringPoints: scoring - player.eventPoints,
    eventPoints: player.eventPoints,
    destinationPoints: destination,
    total: scoring + destination,
  };
}

export function hasWon(player: PlayerState) {
  return arrivedAtOwnDestination(player) && scorePlayer(player).total >= WIN_SCORE;
}

export function settleGame(players: PlayerState[]) {
  // Only the player who has just landed can qualify, even if an opponent
  // has more points. Keep the seats in the same order as the live scoreboard.
  const winner = players.find(hasWon);
  return { settlement: players.map(scorePlayer), winnerIds: winner ? [winner.id] : [] };
}

import { scoringCard } from '../data/scoringCards';
import type { CityId, PlayerState, ScoringOverlay } from './types';

export function collectScoringCardsAlongPath(
  player: PlayerState,
  path: CityId[],
  faceUp: CityId[],
  deck: CityId[],
): {
  player: PlayerState;
  faceUp: CityId[];
  deck: CityId[];
  overlays: ScoringOverlay[];
} {
  let nextPlayer = player;
  let nextFaceUp = [...faceUp];
  let nextDeck = [...deck];
  const overlays: ScoringOverlay[] = [];
  const visited = path.slice(1);

  for (const cityId of visited) {
    if (!nextFaceUp.includes(cityId)) {
      continue;
    }
    const card = scoringCard(cityId);
    if (!card) {
      continue;
    }
    nextPlayer = {
      ...nextPlayer,
      scoringCards: [...nextPlayer.scoringCards, cityId],
    };
    nextFaceUp = nextFaceUp.filter((id) => id !== cityId);
    if (nextDeck.length > 0) {
      const [drawn, ...rest] = nextDeck;
      nextDeck = rest;
      if (drawn) {
        nextFaceUp = [...nextFaceUp, drawn];
      }
    }
    overlays.push({
      cityId,
      playerId: nextPlayer.id,
      points: card.points,
      title: card.title,
      blurb: card.blurb,
    });
  }

  return {
    player: nextPlayer,
    faceUp: nextFaceUp,
    deck: nextDeck,
    overlays,
  };
}

export function scoringPoints(player: PlayerState): number {
  return player.scoringCards.reduce((sum, cityId) => {
    return sum + (scoringCard(cityId)?.points ?? 0);
  }, player.eventPoints + (player.quizPoints ?? 0));
}

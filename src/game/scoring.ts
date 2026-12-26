import { scoringCard } from '../data/scoringCards';
import { dealScoringDeck } from './setup';
import type { CityId, PlayerState, Rng, ScoringOverlay } from './types';

export function collectScoringCardsAlongPath(
  player: PlayerState, path: CityId[], faceUp: CityId[], deck: CityId[],
  table?: { players:PlayerState[]; rng:Rng },
) {
  const nextFaceUp = [...faceUp];
  let nextDeck = [...deck];
  const overlays: ScoringOverlay[] = [];
  const players = table ? table.players.map(p=>p.id===player.id ? player : p) : [player];

  function award(cityId:CityId, ids:number[], waiting:boolean) {
    const card=scoringCard(cityId)!;
    nextFaceUp.splice(nextFaceUp.indexOf(cityId),1);
    players.forEach((p,i)=>{
      if (ids.includes(p.id)) players[i]={...p,scoringCards:[...p.scoringCards,cityId]};
    });
    overlays.push({...card,playerId:ids[0]!,...(waiting ? {waiting:ids} : {})});
  }

  // Refill at the instant a card leaves the table, before the next leg.
  // A newly flipped city already occupied by resting travelers pays all of
  // them once; the one physical card still starts only one quiz.
  function refill() {
    while (nextFaceUp.length<3) {
      if (!nextDeck.length && table) {
        const paid=overlays.map(card=>card.cityId);
        nextDeck=dealScoringDeck(table.rng,players,[...nextFaceUp,...paid]);
        // A very long journey could cover the entire season. Only recycle
        // unoccupied cities in this case so a refill cannot feed itself.
        if (!nextDeck.length) nextDeck=dealScoringDeck(table.rng,players,
          [...nextFaceUp,...players.map(p=>p.cityId)]);
      }
      const drawn=nextDeck.shift();
      if (!drawn) return;
      nextFaceUp.push(drawn);
      const waiting=players.filter(p=>p.id!==player.id && p.cityId===drawn);
      if (waiting.length) award(drawn,waiting.map(p=>p.id),true);
    }
  }

  for (const id of path.length===1 ? path : path.slice(1)) {
    if (!nextFaceUp.includes(id) || !scoringCard(id)) continue;
    award(id,[player.id],path.length===1);
    refill();
  }
  return { player:players.find(p=>p.id===player.id)!, players, faceUp:nextFaceUp, deck:nextDeck, overlays };
}

export function scoringPoints(player: PlayerState): number {
  return player.scoringCards.reduce((sum, cityId) => {
    return sum + (scoringCard(cityId)?.points ?? 0);
  }, player.eventPoints + (player.quizPoints ?? 0));
}

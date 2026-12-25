import { CITY_IDS } from '../data/cities';
import { edgesFrom, otherEnd } from '../data/edges';
import { TICKET_COLORS } from '../data/tickets';
import { countColor, removeOne } from './tickets';
import { pathEdges } from './graph';
import type { CityId, EdgeDef, PlayerState, TicketColor } from './types';

function canPayEdge(hand: TicketColor[], edge: EdgeDef) {
  return hand.includes(edge.color);
}

export function canTraversePath(
  player: PlayerState,
  path: CityId[],
): boolean {
  if ((player.restriction === 'short' && path.length > 2) || path.length < 2 || path[0] !== player.cityId) {
    return false;
  }
  let hand = [...player.hand];
  try {
    for (const edge of pathEdges(path)) {
      if (!canPayEdge(hand, edge)) {
        return false;
      }
      hand = removeOne(hand, edge.color);
    }
    return true;
  } catch {
    return false;
  }
}

export function payPath(player: PlayerState, path: CityId[]): TicketColor[] {
  if (!canTraversePath(player, path)) {
    throw new Error('Cannot pay for the selected path');
  }
  let hand = [...player.hand];
  for (const edge of pathEdges(path)) {
    hand = removeOne(hand, edge.color);
  }
  return hand;
}

export interface ReachablePath {
  cityId: CityId;
  path: CityId[];
}

export function findReachablePaths(player: PlayerState): ReachablePath[] {
  // Search in order of fare (one ticket per link). A different mix of
  // remaining colors can still open a new route from an already seen stop.
  const counts = TICKET_COLORS.map(color => countColor(player.hand, color));
  const arrivals = new Map<CityId, number[][]>([[player.cityId, [counts]]]);
  const queue = [{ cityId: player.cityId, path: [player.cityId], counts }];
  const results: ReachablePath[] = [];
  for (const current of queue) {
    for (const edge of edgesFrom(current.cityId)) {
      const color = TICKET_COLORS.indexOf(edge.color);
      if (!current.counts[color]) continue;
      const cityId = otherEnd(edge, current.cityId);
      const remaining = [...current.counts];
      remaining[color]--;
      const seen = arrivals.get(cityId);
      // Revisiting the same stop with fewer of every available color
      // cannot improve any onward trip. This also eliminates all cycles.
      if (seen?.some(prior => prior.every((n, i) => n >= remaining[i]))) continue;
      const path = [...current.path, cityId];
      if (seen) seen.push(remaining);
      else {
        arrivals.set(cityId, [remaining]);
        results.push({ cityId, path });
      }
      if (player.restriction !== 'short') queue.push({ cityId, path, counts: remaining });
    }
    if (arrivals.size === CITY_IDS.length) break;
  }
  return results;
}

export function reachableCityIds(player: PlayerState): CityId[] {
  return findReachablePaths(player).map((item) => item.cityId);
}

export function pathToCity(
  player: PlayerState,
  cityId: CityId,
): CityId[] | null {
  return findReachablePaths(player).find((item) => item.cityId === cityId)?.path ?? null;
}

export function adjacentCities(cityId: CityId): CityId[] {
  return edgesFrom(cityId).map((edge) => otherEnd(edge, cityId));
}

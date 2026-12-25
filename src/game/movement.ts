import { edgesFrom, otherEnd } from '../data/edges';
import { removeOne } from './tickets';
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
  const results: ReachablePath[] = [];
  const bestLength = new Map<CityId, number>();

  const walk = (cityId: CityId, hand: TicketColor[], path: CityId[]) => {
    for (const edge of edgesFrom(cityId)) {
      if (!canPayEdge(hand, edge)) {
        continue;
      }
      const nextCity = otherEnd(edge, cityId);
      if (path.includes(nextCity)) {
        continue;
      }
      const nextHand = removeOne(hand, edge.color);
      const nextPath = [...path, nextCity];
      const previous = bestLength.get(nextCity);
      if (previous === undefined || nextPath.length < previous) {
        bestLength.set(nextCity, nextPath.length);
        const existing = results.findIndex((item) => item.cityId === nextCity);
        if (existing >= 0) {
          results[existing] = { cityId: nextCity, path: nextPath };
        } else {
          results.push({ cityId: nextCity, path: nextPath });
        }
      }
      if (player.restriction !== 'short') walk(nextCity, nextHand, nextPath);
    }
  };

  walk(player.cityId, [...player.hand], [player.cityId]);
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

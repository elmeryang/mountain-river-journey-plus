import { edgesFrom, otherEnd } from '../data/edges';
import { countColor, removeOne } from './tickets';
import { pathEdges } from './graph';
import type { CityId, EdgeDef, PlayerState, TicketColor } from './types';

export function stepCost(player: PlayerState): number {
  return player.frozenThisTurn ? 2 : 1;
}

export function canPayEdge(
  hand: TicketColor[],
  edge: EdgeDef,
  cost: number,
): boolean {
  return countColor(hand, edge.color) >= cost;
}

export function payEdge(
  hand: TicketColor[],
  edge: EdgeDef,
  cost: number,
): TicketColor[] {
  let next = hand;
  for (let i = 0; i < cost; i += 1) {
    next = removeOne(next, edge.color);
  }
  return next;
}

export function canTraversePath(
  player: PlayerState,
  path: CityId[],
): boolean {
  if (path.length < 2 || path[0] !== player.cityId) {
    return false;
  }
  let hand = [...player.hand];
  const cost = stepCost(player);
  try {
    for (const edge of pathEdges(path)) {
      if (!canPayEdge(hand, edge, cost)) {
        return false;
      }
      hand = payEdge(hand, edge, cost);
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
  const cost = stepCost(player);
  for (const edge of pathEdges(path)) {
    hand = payEdge(hand, edge, cost);
  }
  return hand;
}

export interface ReachablePath {
  cityId: CityId;
  path: CityId[];
}

export function findReachablePaths(player: PlayerState): ReachablePath[] {
  const cost = stepCost(player);
  const results: ReachablePath[] = [];
  const bestLength = new Map<CityId, number>();

  const walk = (cityId: CityId, hand: TicketColor[], path: CityId[]) => {
    for (const edge of edgesFrom(cityId)) {
      if (!canPayEdge(hand, edge, cost)) {
        continue;
      }
      const nextCity = otherEnd(edge, cityId);
      if (path.includes(nextCity)) {
        continue;
      }
      const nextHand = payEdge(hand, edge, cost);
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
      walk(nextCity, nextHand, nextPath);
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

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

// The reachability search above deliberately merges equivalent arrivals.
// When comparing routes, two arrivals with identical fares can collect
// different cards. Enumerate simple paths by length, only as far as requested.
const links = new Map(CITY_IDS.map(id=>[id,edgesFrom(id)]));
export function routeChoices(player:PlayerState, to:CityId, limit:number):CityId[][] {
  const from=player.cityId;
  if (from===to || !player.hand.length || limit<1) return [];
  const distance=new Map<CityId,number>([[to,0]]);
  const stops=[to];
  for (const id of stops) {
    for (const edge of links.get(id)!) {
      if (!player.hand.includes(edge.color)) continue;
      const other=otherEnd(edge,id);
      if (!distance.has(other)) {
        distance.set(other,distance.get(id)!+1);
        stops.push(other);
      }
    }
  }
  const max=player.restriction==='short' ? 1 : Math.min(player.hand.length,stops.length-1);
  const counts=Object.fromEntries(TICKET_COLORS.map(c=>[c,countColor(player.hand,c)]));
  const results:CityId[][]=[];
  const path=[from];
  function visit(city:CityId,left:number) {
    if (city===to) {
      if (!left) results.push([...path]);
      return;
    }
    if (distance.get(city)! > left) return;
    for (const edge of links.get(city)!) {
      const next=otherEnd(edge,city);
      if (!counts[edge.color] || path.includes(next)) continue;
      counts[edge.color]--;
      path.push(next);
      visit(next,left-1);
      path.pop();
      counts[edge.color]++;
      if (results.length>=limit) return;
    }
  }
  for (let steps=distance.get(from)??Infinity; steps<=max && results.length<limit; steps++) visit(from,steps);
  return results;
}

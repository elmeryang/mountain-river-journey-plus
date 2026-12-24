import { CITIES, START_CITY_ID, cityById } from '../data/cities';
import { EDGES, edgesFrom, findEdge, otherEnd } from '../data/edges';
import type { CityId, EdgeDef } from './types';

export function neighbors(cityId: CityId): CityId[] {
  return edgesFrom(cityId).map((edge) => otherEnd(edge, cityId));
}

export function degree(cityId: CityId): number {
  return edgesFrom(cityId).length;
}

export function shortestHops(from: CityId, to: CityId): number {
  if (from === to) {
    return 0;
  }
  const queue: Array<{ id: CityId; dist: number }> = [{ id: from, dist: 0 }];
  const seen = new Set<CityId>([from]);
  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) {
      break;
    }
    for (const next of neighbors(current.id)) {
      if (seen.has(next)) {
        continue;
      }
      if (next === to) {
        return current.dist + 1;
      }
      seen.add(next);
      queue.push({ id: next, dist: current.dist + 1 });
    }
  }
  return Number.POSITIVE_INFINITY;
}

export function hopsFromBeijing(cityId: CityId): number {
  return shortestHops(START_CITY_ID, cityId);
}

export function isConnectedGraph(): boolean {
  const start = CITIES[0]?.id;
  if (!start) {
    return false;
  }
  const seen = new Set<CityId>([start]);
  const stack: CityId[] = [start];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) {
      break;
    }
    for (const next of neighbors(current)) {
      if (!seen.has(next)) {
        seen.add(next);
        stack.push(next);
      }
    }
  }
  return seen.size === CITIES.length;
}

export function allCitiesHaveMinDegree(minDegree: number): boolean {
  return CITIES.every((city) => degree(city.id) >= minDegree);
}

export function edgeBetween(a: CityId, b: CityId): EdgeDef {
  const edge = findEdge(a, b);
  if (!edge) {
    throw new Error(`No edge between ${a} and ${b}`);
  }
  return edge;
}

export function pathEdges(path: CityId[]): EdgeDef[] {
  const edges: EdgeDef[] = [];
  for (let i = 0; i < path.length - 1; i += 1) {
    edges.push(edgeBetween(path[i] as CityId, path[i + 1] as CityId));
  }
  return edges;
}

export function elevationOf(cityId: CityId): number {
  return cityById(cityId).elevation;
}

export function westHighEastLowHolds(): boolean {
  const plateau = CITIES.filter((city) => city.band === 'plateau');
  const coast = CITIES.filter((city) => city.band === 'coast');
  const plateauAvg =
    plateau.reduce((sum, city) => sum + city.elevation, 0) / plateau.length;
  const coastAvg =
    coast.reduce((sum, city) => sum + city.elevation, 0) / coast.length;
  return plateauAvg > coastAvg;
}

export { EDGES, edgesFrom, findEdge, otherEnd };

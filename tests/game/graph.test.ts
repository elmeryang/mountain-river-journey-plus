import { CITIES } from '../../src/data/cities';
import {
  allCitiesHaveMinDegree,
  degree,
  hopsFromBeijing,
  isConnectedGraph,
  pathEdges,
  shortestHops,
  westHighEastLowHolds,
} from '../../src/game/graph';

describe('map graph', () => {
  it('has 21 cities, connected, no dead ends', () => {
    expect(CITIES.length).toBeGreaterThanOrEqual(18);
    expect(CITIES.length).toBeLessThanOrEqual(22);
    expect(isConnectedGraph()).toBe(true);
    expect(allCitiesHaveMinDegree(2)).toBe(true);
    expect(degree('beijing')).toBeGreaterThanOrEqual(2);
  });

  it('keeps west-high east-low elevation', () => {
    expect(westHighEastLowHolds()).toBe(true);
    expect(hopsFromBeijing('beijing')).toBe(0);
    expect(shortestHops('beijing', 'haikou')).toBeGreaterThan(2);
  });

  it('builds edges along a path', () => {
    const edges = pathEdges(['beijing', 'zhengzhou', 'wuhan']);
    expect(edges).toHaveLength(2);
  });
});

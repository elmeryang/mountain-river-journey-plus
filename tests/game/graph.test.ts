import { destinationPool } from '../../src/game/setup';
import { CITIES, isStation } from '../../src/data/cities';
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
  it('has 50 stops, connected, no dead ends', () => {
    expect(CITIES).toHaveLength(50);
    expect(shortestHops('beijing', 'tianjin')).toBe(1);
    expect(isConnectedGraph()).toBe(true);
    expect(allCitiesHaveMinDegree(2)).toBe(true);
    expect(degree('beijing')).toBeGreaterThanOrEqual(2);
  });

  it('charges a separate ticket for each relay and deals only full city cards', () => {
    expect(CITIES.filter(c => isStation(c.id))).toHaveLength(28);
    expect(destinationPool()).toHaveLength(21);
    expect(destinationPool().some(isStation)).toBe(false);
    expect(hopsFromBeijing('urumqi')).toBeGreaterThanOrEqual(6);
    expect(hopsFromBeijing('lhasa')).toBeGreaterThanOrEqual(5);
    expect(hopsFromBeijing('kunming')).toBeGreaterThanOrEqual(5);
    expect(shortestHops('shenyang','shanghai')).toBe(2);
    expect(new Set(CITIES.map(c => c.id)).size).toBe(CITIES.length);
    expect(CITIES.every(c => c.facts.length > 0)).toBe(true);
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

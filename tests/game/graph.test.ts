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
  it('has 54 stops, connected, no dead ends', () => {
    expect(CITIES).toHaveLength(54);
    expect(shortestHops('beijing', 'tianjin')).toBe(1);
    expect(isConnectedGraph()).toBe(true);
    expect(allCitiesHaveMinDegree(2)).toBe(true);
    expect(degree('beijing')).toBeGreaterThanOrEqual(2);
  });

  it('charges a separate ticket for each relay and deals only full city cards', () => {
    expect(CITIES.filter(c => isStation(c.id))).toHaveLength(25);
    expect(destinationPool()).toHaveLength(28);
    expect(destinationPool().some(isStation)).toBe(false);
    expect(hopsFromBeijing('urumqi')).toBeGreaterThanOrEqual(6);
    expect(hopsFromBeijing('lhasa')).toBeGreaterThanOrEqual(5);
    expect(hopsFromBeijing('kunming')).toBeGreaterThanOrEqual(5);
    expect(shortestHops('shenyang','shanghai')).toBe(2);
    expect(new Set(CITIES.map(c => c.id)).size).toBe(CITIES.length);
    expect(CITIES.every(c => c.facts.length > 0)).toBe(true);
  });

  it('keeps every capital and the two approaches to the western scoring loop', () => {
    const capitals = '石家庄 太原 沈阳 长春 哈尔滨 南京 杭州 合肥 福州 南昌 济南 郑州 武汉 长沙 广州 海口 成都 贵阳 昆明 西安 兰州 西宁 台北 呼和浩特 南宁 拉萨 银川 乌鲁木齐 北京 天津 上海 重庆 香港 澳门';
    const names = CITIES.map(c => c.name);
    expect(names).toEqual(expect.arrayContaining(capitals.split(' ')));
    expect(new Set(names).size).toBe(names.length);
    expect(pathEdges(['urumqi','yining','kashgar','hotan','shigatse','lhasa'])).toHaveLength(5);
    expect(pathEdges(['hotan','korla','golmud'])).toHaveLength(2);
    expect(pathEdges(['zhangye','xining','golmud'])).toHaveLength(2);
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

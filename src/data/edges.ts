import type { CityId, EdgeDef, TicketColor } from '../game/types';

function edge(from: CityId, to: CityId, color: TicketColor): EdgeDef {
  return { id: `${from}-${to}-${color}`, from, to, color };
}

export const EDGES: EdgeDef[] = [
  edge('urumqi', 'dunhuang', 'yellow'),
  edge('urumqi', 'golmud', 'purple'),
  edge('dunhuang', 'golmud', 'red'),
  edge('dunhuang', 'lanzhou', 'blue'),
  edge('golmud', 'lhasa', 'black'),
  edge('golmud', 'chengdu', 'green'),
  edge('lhasa', 'chengdu', 'purple'),
  edge('lhasa', 'kunming', 'yellow'),
  edge('lanzhou', 'xian', 'green'),
  edge('lanzhou', 'chengdu', 'red'),
  edge('chengdu', 'chongqing', 'blue'),
  edge('chengdu', 'kunming', 'red'),
  edge('chongqing', 'xian', 'yellow'),
  edge('chongqing', 'wuhan', 'green'),
  edge('chongqing', 'changsha', 'purple'),
  edge('kunming', 'changsha', 'blue'),
  edge('kunming', 'guangzhou', 'black'),
  edge('xian', 'zhengzhou', 'red'),
  edge('xian', 'beijing', 'yellow'),
  edge('zhengzhou', 'beijing', 'blue'),
  edge('zhengzhou', 'wuhan', 'green'),
  edge('zhengzhou', 'nanjing', 'purple'),
  edge('beijing', 'tianjin', 'green'),
  edge('tianjin', 'nanjing', 'purple'),
  edge('beijing', 'shenyang', 'red'),
  edge('beijing', 'harbin', 'black'),
  edge('harbin', 'shenyang', 'blue'),
  edge('shenyang', 'shanghai', 'yellow'),
  edge('wuhan', 'changsha', 'red'),
  edge('wuhan', 'nanjing', 'blue'),
  edge('wuhan', 'hangzhou', 'yellow'),
  edge('changsha', 'guangzhou', 'green'),
  edge('changsha', 'fuzhou', 'black'),
  edge('nanjing', 'shanghai', 'red'),
  edge('nanjing', 'hangzhou', 'green'),
  edge('shanghai', 'hangzhou', 'blue'),
  edge('hangzhou', 'fuzhou', 'purple'),
  edge('fuzhou', 'guangzhou', 'yellow'),
  edge('guangzhou', 'haikou', 'red'),
  edge('haikou', 'fuzhou', 'blue'),
];

export function otherEnd(edgeDef: EdgeDef, cityId: CityId): CityId {
  return edgeDef.from === cityId ? edgeDef.to : edgeDef.from;
}

export function edgesFrom(cityId: CityId): EdgeDef[] {
  return EDGES.filter((item) => item.from === cityId || item.to === cityId);
}

export function findEdge(a: CityId, b: CityId): EdgeDef | undefined {
  return EDGES.find(
    (item) =>
      (item.from === a && item.to === b) || (item.from === b && item.to === a),
  );
}

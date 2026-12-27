import type { CityId, EdgeDef, TicketColor } from '../game/types';

function edge(from: CityId, to: CityId, color: TicketColor): EdgeDef {
  return { id: `${from}-${to}-${color}`, from, to, color };
}

export const EDGES: EdgeDef[] = [
  edge('urumqi', 'hami', 'yellow'),
  edge('hami', 'dunhuang', 'green'),
  edge('urumqi', 'korla', 'purple'),
  edge('korla', 'golmud', 'red'),
  edge('dunhuang', 'golmud', 'red'),
  edge('dunhuang', 'zhangye', 'blue'),
  edge('zhangye', 'lanzhou', 'black'),
  edge('golmud', 'lhasa', 'black'),
  edge('golmud', 'xining', 'green'),
  edge('xining', 'chengdu', 'black'),
  edge('zhangye', 'xining', 'yellow'),
  edge('lhasa', 'chamdo', 'purple'),
  edge('chamdo', 'chengdu', 'blue'),
  edge('lhasa', 'nyingchi', 'yellow'),
  edge('nyingchi', 'lijiang', 'purple'),
  edge('lijiang', 'kunming', 'green'),
  edge('lanzhou', 'xian', 'green'),
  edge('lanzhou', 'chengdu', 'red'),
  edge('chengdu', 'chongqing', 'blue'),
  edge('chengdu', 'xichang', 'red'),
  edge('xichang', 'kunming', 'yellow'),
  edge('chongqing', 'xian', 'yellow'),
  edge('chongqing', 'yichang', 'green'),
  edge('yichang', 'wuhan', 'yellow'),
  edge('chongqing', 'changsha', 'purple'),
  edge('kunming', 'guiyang', 'blue'),
  edge('guiyang', 'changsha', 'black'),
  edge('kunming', 'nanning', 'black'),
  edge('nanning', 'guangzhou', 'blue'),
  edge('xian', 'zhengzhou', 'red'),
  edge('xian', 'beijing', 'yellow'),
  edge('zhengzhou', 'beijing', 'blue'),
  edge('zhengzhou', 'wuhan', 'green'),
  edge('zhengzhou', 'nanjing', 'purple'),
  edge('beijing', 'tianjin', 'green'),
  edge('tianjin', 'nanjing', 'purple'),
  edge('beijing', 'shenyang', 'red'),
  edge('beijing', 'harbin', 'black'),
  edge('harbin', 'changchun', 'blue'),
  edge('changchun', 'shenyang', 'purple'),
  edge('shenyang', 'yantai', 'yellow'),
  edge('yantai', 'shanghai', 'blue'),
  edge('wuhan', 'changsha', 'red'),
  edge('wuhan', 'nanjing', 'blue'),
  edge('wuhan', 'hangzhou', 'yellow'),
  edge('changsha', 'guangzhou', 'green'),
  edge('changsha', 'nanchang', 'black'),
  edge('nanchang', 'fuzhou', 'red'),
  edge('nanjing', 'shanghai', 'red'),
  edge('nanjing', 'hangzhou', 'green'),
  edge('shanghai', 'hangzhou', 'blue'),
  edge('hangzhou', 'fuzhou', 'purple'),
  edge('fuzhou', 'guangzhou', 'yellow'),
  edge('guangzhou', 'haikou', 'red'),
  edge('haikou', 'xiamen', 'blue'),
  edge('xiamen', 'fuzhou', 'green'),
  edge('urumqi', 'yining', 'black'),
  edge('yining', 'kashgar', 'blue'),
  edge('kashgar', 'hotan', 'red'),
  edge('hotan', 'shigatse', 'green'),
  edge('shigatse', 'lhasa', 'red'),
  edge('hotan', 'korla', 'yellow'),
  edge('beijing', 'zhangjiakou', 'yellow'),
  edge('zhangjiakou', 'hohhot', 'purple'),
  edge('hohhot', 'yinchuan', 'blue'),
  edge('yinchuan', 'lanzhou', 'red'),
  edge('yinchuan', 'zhangye', 'green'),
  edge('zhangjiakou', 'hulunbuir', 'black'),
  edge('zhangjiakou', 'shijiazhuang', 'green'),
  edge('shijiazhuang', 'taiyuan', 'red'),
  edge('taiyuan', 'xian', 'blue'),
  edge('taiyuan', 'hohhot', 'yellow'),
  edge('zhengzhou', 'jinan', 'yellow'),
  edge('jinan', 'tianjin', 'black'),
  edge('wuhan', 'hefei', 'purple'),
  edge('hefei', 'nanjing', 'yellow'),
  edge('hulunbuir', 'qiqihar', 'purple'),
  edge('qiqihar', 'harbin', 'red'),
  edge('xian', 'hanzhong', 'purple'),
  edge('hanzhong', 'chengdu', 'yellow'),
  edge('xiamen', 'guangzhou', 'black'),
  edge('fuzhou', 'taiwan', 'blue'),
  edge('xiamen', 'taiwan', 'red'),
  edge('xiamen', 'hongkong', 'yellow'),
  edge('guangzhou', 'hongkong', 'purple'),
  edge('guangzhou', 'macau', 'blue'),
  edge('macau', 'hongkong', 'green'),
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

import type { CityId, ScoringCardDef } from '../game/types';
import { CITIES, START_CITY_ID } from './cities';

const POINTS: Record<CityId, number> = {
  beijing: 0,
  tianjin: 1,
  harbin: 3,
  shenyang: 2,
  zhengzhou: 1,
  wuhan: 2,
  changsha: 2,
  xian: 2,
  lanzhou: 3,
  chengdu: 3,
  chongqing: 2,
  kunming: 4,
  lhasa: 4,
  urumqi: 4,
  dunhuang: 4,
  golmud: 4,
  shanghai: 1,
  nanjing: 1,
  hangzhou: 1,
  fuzhou: 3,
  guangzhou: 2,
  haikou: 4,
};

const BLURBS: Record<CityId, string> = {
  beijing: '京华烟云',
  tianjin: '海河夜色与茶馆相声',
  harbin: '冰城灯火与红肠香',
  shenyang: '关外宫殿与饺子热气',
  zhengzhou: '中原枢纽的烩面香',
  wuhan: '江城过早与黄鹤楼',
  changsha: '湘江夜色与火宫殿',
  xian: '长安鼓乐与泡馍',
  lanzhou: '黄河铁桥边的牛肉面',
  chengdu: '锦官城里的茶与火锅',
  chongqing: '山城夜景与小面',
  kunming: '春城花事与米线',
  lhasa: '日光城里的经幡',
  urumqi: '天山脚下的巴扎',
  dunhuang: '沙洲月牙与壁画',
  golmud: '盐湖镜面上的长路',
  shanghai: '外滩灯影与生煎',
  nanjing: '秦淮灯船与盐水鸭',
  hangzhou: '西湖烟雨与龙井',
  fuzhou: '闽江潮声与鱼丸',
  guangzhou: '珠江早茶与骑楼',
  haikou: '椰风骑楼与清补凉',
};

export const SCORING_CARDS: ScoringCardDef[] = CITIES.filter(
  (city) => city.id !== START_CITY_ID,
).map((city) => ({
  cityId: city.id,
  points: POINTS[city.id],
  title: `${city.name}风物`,
  blurb: BLURBS[city.id],
}));

export const SCORING_BY_CITY: Record<CityId, ScoringCardDef | undefined> =
  Object.fromEntries(SCORING_CARDS.map((card) => [card.cityId, card])) as Record<
    CityId,
    ScoringCardDef | undefined
  >;

export function scoringCard(cityId: CityId): ScoringCardDef | undefined {
  return SCORING_BY_CITY[cityId];
}

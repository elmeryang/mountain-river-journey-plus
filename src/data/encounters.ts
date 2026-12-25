import type { CityId, Rng } from '../game/types';

// Tile order matches the two illustrated sheets. The spoken line doubles as a subtitle.
export const ENCOUNTERS = {
  harbin: {
    tile: 0,
    good: { title: '冰雕奇遇', line: '冰雕亮灯了，冰城的夜景真漂亮。加两分！', effect: 'two' },
    bad: { title: '暴风雪', line: '前方有暴风雪，先退回上一站。', effect: 'back' },
  },
  xian: {
    tile: 1,
    good: { title: '梦回大唐', line: '长安花灯亮了，加一分！', effect: 'one' },
    bad: { title: '古城迷路', line: '在古城里迷路了，弄丢了一张车票！', effect: 'discard' },
  },
  chengdu: {
    tile: 2,
    good: { title: '熊猫见面会', line: '大熊猫跟你打招呼，安逸得很！加两分。', effect: 'two' },
    bad: { title: '火锅太辣', line: '这锅底有点辣，下回合只能掷一颗骰子。', effect: 'single' },
  },
  chongqing: {
    tile: 3,
    good: { title: '穿楼轻轨', line: '轻轨穿楼而过，免费去相邻的一站。', effect: 'adjacent' },
    bad: { title: '山城迷路', line: '山城的路绕晕了，退回上一站。', effect: 'back' },
  },
  shanghai: {
    tile: 4,
    good: { title: '高铁特快', line: '高铁进站了，来挑两张车票。', effect: 'tickets' },
    bad: { title: '错过末班车', line: '没赶上末班车，还丢了一张车票。', effect: 'discard' },
  },
  guangzhou: {
    tile: 5,
    good: { title: '海上快船', line: '码头有快船，免费去海口！', effect: 'ferry' },
    bad: { title: '台风来袭', line: '台风来了！下回合只能走一站。', effect: 'short' },
  },
  dunhuang: {
    tile: 6,
    good: { title: '飞天奇遇', line: '壁画里的飞天翩翩起舞，加两分！', effect: 'two' },
    bad: { title: '沙尘暴', line: '沙尘暴来了！快退回上一站！', effect: 'back' },
  },
  lhasa: {
    tile: 7,
    good: { title: '日照金山', line: '雪山变成金色了！加两分！', effect: 'two' },
    bad: { title: '高原反应', line: '遇到高原反应，下一轮休息。', effect: 'rest' },
  },
  tianjin: {
    tile: 8,
    good: { title: '天津之眼夜游', line: '天津之眼亮灯了，真好看！加一分。', effect: 'one' },
    bad: { title: '听相声坐过站', line: '相声听得太入迷，一不留神坐到了北京。', effect: 'beijing' },
  },
} as const satisfies Partial<Record<CityId, {
  tile: number;
  good: { title: string; line: string; effect: string };
  bad: { title: string; line: string; effect: string };
}>>;

export type Encounter = { cityId: keyof typeof ENCOUNTERS; outcome: 'good' | 'bad' };

export function hasEncounter(cityId: CityId): cityId is Encounter['cityId'] {
  return Object.hasOwn(ENCOUNTERS, cityId);
}

export function drawEncounter(cityId: CityId, rng: Rng): Encounter | null {
  if (!hasEncounter(cityId)) return null;
  const n = rng();
  if (n >= .65) return null;
  return { cityId, outcome: n < .4 ? 'good' : 'bad' };
}

export function story({ cityId, outcome }: Encounter) {
  return ENCOUNTERS[cityId][outcome];
}

export const effects: Record<ReturnType<typeof story>['effect'], string> = {
  one: '＋1 分', two: '＋2 分', tickets: '自选 2 张车票', adjacent: '免费走 1 站',
  ferry: '免费去海口', discard: '随机丢 1 张票', rest: '休息 1 回合',
  single: '下回合掷 1 枚骰子', short: '下回合限走 1 站', back: '退回上一站', beijing: '前往北京',
};

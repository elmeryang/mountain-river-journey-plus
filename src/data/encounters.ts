import type { CityId, Rng } from '../game/types';

// Tile order matches the two illustrated sheets. The spoken line doubles as a subtitle.
export const ENCOUNTERS = {
  harbin: {
    tile: 0,
    good: { title: '冰雕奇遇', line: '哇，冰雕全亮起来了！加两分！', effect: 'two' },
    bad: { title: '暴风雪', line: '好冷呀！暴风雪来了，快退回上一站！', effect: 'back' },
  },
  xian: {
    tile: 1,
    good: { title: '梦回大唐', line: '长安的花灯真美！加一分！', effect: 'one' },
    bad: { title: '古城迷路', line: '在古城里迷路了，弄丢了一张车票！', effect: 'discard' },
  },
  chengdu: {
    tile: 2,
    good: { title: '熊猫见面会', line: '看，大熊猫在向你招手！加两分！', effect: 'two' },
    bad: { title: '火锅太辣', line: '好辣好辣！下回合只能掷一颗骰子啦！', effect: 'single' },
  },
  chongqing: {
    tile: 3,
    good: { title: '穿楼轻轨', line: '轻轨穿楼啦！可以免费去相邻的一站！', effect: 'adjacent' },
    bad: { title: '山城迷路', line: '怎么又绕回来了？退回上一站吧！', effect: 'back' },
  },
  shanghai: {
    tile: 4,
    good: { title: '高铁特快', line: '高铁进站啦！快挑两张车票吧！', effect: 'tickets' },
    bad: { title: '错过末班车', line: '糟糕，没赶上末班车，还丢了一张车票！', effect: 'discard' },
  },
  guangzhou: {
    tile: 5,
    good: { title: '海上快船', line: '快船要开啦！可以免费去海口！', effect: 'ferry' },
    bad: { title: '台风来袭', line: '台风来了！下回合只能走一站。', effect: 'short' },
  },
  dunhuang: {
    tile: 6,
    good: { title: '飞天奇遇', line: '壁画里的飞天跳起舞啦！加两分！', effect: 'two' },
    bad: { title: '沙尘暴', line: '沙尘暴来了！快退回上一站！', effect: 'back' },
  },
  lhasa: {
    tile: 7,
    good: { title: '日照金山', line: '雪山变成金色了！加两分！', effect: 'two' },
    bad: { title: '高原反应', line: '有点儿头晕，下一轮休息一下吧。', effect: 'rest' },
  },
  tianjin: {
    tile: 8,
    good: { title: '天津之眼夜游', line: '天津之眼亮灯啦！加一分！', effect: 'one' },
    bad: { title: '听相声坐过站', line: '相声太逗了！一不留神，坐到北京啦！', effect: 'beijing' },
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

import type { CityId, Rng } from '../game/types';

// 0–8 are paired illustrations. The remaining tiles show the local 3D miniature.
// Each spoken line doubles as a subtitle.
export const ENCOUNTERS = {
  harbin: {
    tile: 0,
    good: { title: '冰雕奇遇', line: '冰雕亮灯了，冰城的夜景真漂亮。加一分！', effect: 'one' },
    bad: { title: '暴风雪', line: '这雪下得也忒大了，赶紧退回上一站！', effect: 'back' },
  },
  xian: {
    tile: 1,
    good: { title: '梦回大唐', line: '长安城的花灯亮咧，美得很！加一分！', effect: 'one' },
    bad: { title: '古城迷路', line: '哎呀，在老城转迷咧，丢了一张车票。', effect: 'discard' },
  },
  chengdu: {
    tile: 2,
    good: { title: '熊猫见面会', line: '熊猫给你打招呼咯，安逸得很！加一分！', effect: 'one' },
    bad: { title: '火锅太辣', line: '这锅底辣得很，下回合只能摇一颗骰子。', effect: 'single' },
  },
  chongqing: {
    tile: 3,
    good: { title: '穿楼轻轨', line: '轻轨穿楼咯，巴适！免费走一站！', effect: 'adjacent' },
    bad: { title: '山城迷路', line: '勒个路绕晕了，退回上一站。', effect: 'back' },
  },
  shanghai: {
    tile: 4,
    good: { title: '高铁特快', line: '高铁到站啦，侬来挑两张车票！', effect: 'tickets' },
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
    good: { title: '日照金山', line: '扎西德勒！雪山变成金色了！加一分！', effect: 'one' },
    bad: { title: '高原反应', line: '有点高原反应，下一轮歇一歇。', effect: 'rest' },
  },
  tianjin: {
    tile: 8,
    good: { title: '天津之眼夜游', line: '嚯，天津之眼亮灯啦！倍儿好看，加一分！', effect: 'one' },
    bad: { title: '听相声坐过站', line: '介相声听得太入迷，坐过站到北京啦！', effect: 'beijing' },
  },
  beijing: {
    tile: 9,
    good: { title: '中轴晨钟', line: '登上钟楼，听见清晨第一声钟响。加一分！', effect: 'one' },
    bad: { title: '胡同绕圈', line: '这胡同儿绕得慌，下回合只能走一站。', effect: 'short' },
  },
  urumqi: {
    tile: 10,
    good: { title: '巴扎寻宝', line: '亚克西，猜对了葡萄品种！自选一张车票。', effect: 'ticket' },
    bad: { title: '天山阵风', line: '天山的风一吹，一张车票飞走啦！', effect: 'discard' },
  },
  golmud: {
    tile: 11,
    good: { title: '盐湖双影', line: '盐湖照出两片星空，这张照片拿了大奖！加两分！', effect: 'two' },
    bad: { title: '盐路积水', line: '盐湖边的路积水了，得绕道走。下回合只能走一站。', effect: 'short' },
  },
  lanzhou: {
    tile: 12,
    good: { title: '黄河快筏', line: '羊皮筏子来咧！顺水免费走一站！', effect: 'adjacent' },
    bad: { title: '面馆长队', line: '牛肉面太香，排队排到快发车了。下回合只掷一颗骰子。', effect: 'single' },
  },
  kunming: {
    tile: 13,
    good: { title: '滇池来信', line: '红嘴鸥来滇池过冬啦，给你加一分！', effect: 'one' },
    bad: { title: '石林岔道', line: '在石林走岔了，退回上一站。', effect: 'back' },
  },
  shenyang: {
    tile: 14,
    good: { title: '宫灯点亮', line: '八角殿的宫灯全亮啦，真带劲儿！加一分！', effect: 'one' },
    bad: { title: '雪地打滑', line: '路面结冰了，小心脚下。下回合只能走一站。', effect: 'short' },
  },
  zhengzhou: {
    tile: 15,
    good: { title: '枢纽换乘', line: '这趟车赶得真中！自选一张车票。', effect: 'ticket' },
    bad: { title: '站台变更', line: '换站台啦，险些没赶上！下回合只摇一颗骰子。', effect: 'single' },
  },
  wuhan: {
    tile: 16,
    good: { title: '江城渡轮', line: '赶上过江轮渡了，蛮好！免费走一站！', effect: 'adjacent' },
    bad: { title: '江雾封航', line: '江上雾太大，船开不成咯！退回上一站。', effect: 'back' },
  },
  changsha: {
    tile: 17,
    good: { title: '橘洲焰火', line: '橘子洲的烟花，蛮好看咧！加一分！', effect: 'one' },
    bad: { title: '夜市挤丢票', line: '夜市里人挤人，搞丢了一张车票！', effect: 'discard' },
  },
  nanjing: {
    tile: 18,
    good: { title: '秦淮灯谜', line: '秦淮河上猜中灯谜啦，真不丑！加一分！', effect: 'one' },
    bad: { title: '城门落锁', line: '到了城门，才发现今天提早关门。退回上一站。', effect: 'back' },
  },
  hangzhou: {
    tile: 19,
    good: { title: '荷叶听雨', line: '西湖细雨，荷叶上滚着一颗颗珍珠。加一分！', effect: 'one' },
    bad: { title: '断桥借伞', line: '雨越下越大，先去亭子里避一避。下回合只掷一颗骰子。', effect: 'single' },
  },
  fuzhou: {
    tile: 20,
    good: { title: '榕荫茶席', line: '老榕树下的茶会，抽中了旅行券！自选一张车票。', effect: 'ticket' },
    bad: { title: '古巷绕远', line: '三坊七巷里拐错了弯。下回合只能走一站。', effect: 'short' },
  },
  haikou: {
    tile: 21,
    good: { title: '椰风赶海', line: '退潮了，捡到一枚漂亮的贝壳！加一分！', effect: 'one' },
    bad: { title: '海风卷票', line: '海风卷走了帽檐上的一张车票。', effect: 'discard' },
  },
  hami: {
    tile: 22,
    good: { title: '甜瓜大赛', line: '一拍就选中了最甜的哈密瓜！加一分！', effect: 'one' },
    bad: { title: '瓜车慢行', line: '满载甜瓜的车队正在慢慢过桥。下回合只能走一站。', effect: 'short' },
  },
  korla: {
    tile: 23,
    good: { title: '香梨丰收', line: '帮果农摘香梨，收到了一份谢礼。自选一张车票。', effect: 'ticket' },
    bad: { title: '果筐翻了', line: '梨子滚了一地，帮忙捡一捡。下回合只掷一颗骰子。', effect: 'single' },
  },
  zhangye: {
    tile: 25,
    good: { title: '七彩丹霞', line: '晚霞落在七彩丹霞上，拍到了双彩虹！加两分！', effect: 'two' },
    bad: { title: '山径湿滑', line: '雨后的丹霞步道有些滑，得慢慢走。下回合只能走一站。', effect: 'short' },
  },
  chamdo: {
    tile: 28,
    good: { title: '峡谷便桥', line: '新桥通车，少绕一座山！免费走一站！', effect: 'adjacent' },
    bad: { title: '河谷落石', line: '峡谷里有落石，等路面清理干净。下回合只掷一颗骰子。', effect: 'single' },
  },
  nyingchi: {
    tile: 29,
    good: { title: '桃林花雨', line: '一阵风吹过，桃花落了满肩。加一分！', effect: 'one' },
    bad: { title: '云雾遮峰', line: '河谷里云雾弥漫，得放慢脚步。下回合只能走一站。', effect: 'short' },
  },
  lijiang: {
    tile: 30,
    good: { title: '水车许愿', line: '古城水车转了整整一圈，愿望成真！加一分！', effect: 'one' },
    bad: { title: '石桥失票', line: '过石桥时，一张车票掉进了水渠。', effect: 'discard' },
  },
  xichang: {
    tile: 31,
    good: { title: '火箭升空', line: '倒数结束，亲眼见证火箭冲上云霄！加两分！', effect: 'two' },
    bad: { title: '湖边逆风', line: '邛海边顶风划船，费劲得很！下回合只摇一颗骰子。', effect: 'single' },
  },
  guiyang: {
    tile: 32,
    good: { title: '酸汤暖胃', line: '酸汤鱼好吃得很，赶路都有劲咯！加一分！', effect: 'one' },
    bad: { title: '山雨突至', line: '石梯打滑，走慢点嘛，下回合只走一站。', effect: 'short' },
  },
  nanning: {
    tile: 33,
    good: { title: '绿城快线', line: '树荫底下招招手，搭上车咯！免费走一站！', effect: 'adjacent' },
    bad: { title: '粉摊小插曲', line: '吃碗老友粉，汤汁打湿了一张车票。', effect: 'discard' },
  },
  nanchang: {
    tile: 34,
    good: { title: '滕阁诗会', line: '在滕王阁接对了下一句诗！加一分！', effect: 'one' },
    bad: { title: '江风误船', line: '赣江风急，游船临时靠岸。下回合只掷一颗骰子。', effect: 'single' },
  },
  yantai: {
    tile: 35,
    good: { title: '渔船归港', line: '帮渔民收好缆绳，换来一张船票。自选一张车票。', effect: 'ticket' },
    bad: { title: '浪高返航', line: '浪头太大，咱得返航，退回上一站。', effect: 'back' },
  },
  yining: {
    tile: 36,
    good: { title: '花田留影', line: '紫色花田里，蝴蝶落在了镜头前。加一分！', effect: 'one' },
    bad: { title: '草场绕行', line: '牧羊人正在转场，换条小路走。下回合只能走一站。', effect: 'short' },
  },
  kashgar: {
    tile: 37,
    good: { title: '老城新馕', line: '刚出炉的馕分给了同行的朋友。加一分！', effect: 'one' },
    bad: { title: '巴扎太热闹', line: '逛巴扎忘了时间，只好赶下一班。下回合只掷一颗骰子。', effect: 'single' },
  },
  hotan: {
    tile: 38,
    good: { title: '河滩拾玉', line: '河滩上找到一块温润的小玉石！加一分！', effect: 'one' },
    bad: { title: '绿洲迷途', line: '风沙吹没了驼队的脚印。退回上一站。', effect: 'back' },
  },
  shigatse: {
    tile: 39,
    good: { title: '青稞金浪', line: '帮忙收完青稞，搭上了顺风车！免费走一站！', effect: 'adjacent' },
    bad: { title: '山道霜冻', line: '清早的山道结了霜，慢点走。下回合只能走一站。', effect: 'short' },
  },
  xiamen: {
    tile: 40,
    good: { title: '琴岛合奏', line: '听出街角的钢琴曲，赢得一张船票！自选一张车票。', effect: 'ticket' },
    bad: { title: '海雾停渡', line: '鼓浪屿藏进了雾里，轮渡暂时停航。下回合只掷一颗骰子。', effect: 'single' },
  },
  zhangjiakou: {
    tile: 41,
    good: { title: '雪道飞驰', line: '顺着雪道一出溜，免费走一站！', effect: 'adjacent' },
    bad: { title: '关口大风', line: '关口这风可真大，吹跑了一张车票！', effect: 'discard' },
  },
  hohhot: {
    tile: 42,
    good: { title: '奶茶飘香', line: '围着炉火喝奶茶，交到了新朋友！加一分！', effect: 'one' },
    bad: { title: '烧麦等笼', line: '最后一笼卖完了，还得等一等。下回合只掷一颗骰子。', effect: 'single' },
  },
  yinchuan: {
    tile: 43,
    good: { title: '水渠引路', line: '跟着水渠抄近路，提前到了车站。自选一张车票。', effect: 'ticket' },
    bad: { title: '沙丘陷车', line: '车轮陷进了沙子，得回去换车。退回上一站。', effect: 'back' },
  },
  qiqihar: {
    tile: 44,
    good: { title: '双鹤齐飞', line: '瞅瞅，两只丹顶鹤一块儿飞起来了！加两分！', effect: 'two' },
    bad: { title: '湿地护鸟', line: '别惊着小鹤，咱绕着走。下回合只走一站。', effect: 'short' },
  },
  hulunbuir: {
    tile: 45,
    good: { title: '草原驰骋', line: '牧民带你骑马，穿过大片草原！免费走一站！', effect: 'adjacent' },
    bad: { title: '马蹄沾泥', line: '雨后草地泥泞，停下来清理马蹄。下回合只掷一颗骰子。', effect: 'single' },
  },
  changchun: {
    tile: 47,
    good: { title: '老电车来了', line: '叮当，老电车来啦！自个儿选张车票吧！', effect: 'ticket' },
    bad: { title: '坐反方向', line: '光顾着瞅窗外，车坐反了！退回上一站。', effect: 'back' },
  },
  hanzhong: {
    tile: 48,
    good: { title: '金色花海', line: '汉江边的油菜花开成了金色海洋。加一分！', effect: 'one' },
    bad: { title: '花粉喷嚏', line: '一连打了三个喷嚏，一张车票飞走了！', effect: 'discard' },
  },
  yichang: {
    tile: 49,
    good: { title: '船闸放行', line: '船闸刚好开启，顺利过坝！免费走一站！', effect: 'adjacent' },
    bad: { title: '排队过闸', line: '前面还有好几艘大船要过闸。下回合只掷一颗骰子。', effect: 'single' },
  },
  shijiazhuang: {
    tile: 24,
    good: { title: '石桥飞虹', line: '在赵州桥上找齐了四个小桥洞！加一分！', effect: 'one' },
    bad: { title: '桥头落票', line: '趴在桥栏上看鱼，车票飘进河里了。丢一张车票。', effect: 'discard' },
  },
  taiyuan: {
    tile: 26,
    good: { title: '双塔合影', line: '两座宝塔全拍进照片里啦！加一分！', effect: 'one' },
    bad: { title: '面馆排队', line: '刀削面太香了，排队等一碗吧。下回合只能走一站。', effect: 'short' },
  },
  jinan: {
    tile: 27,
    good: { title: '三泉齐涌', line: '趵突泉的三个泉眼一起冒泡啦！加一分！', effect: 'one' },
    bad: { title: '湖畔迷路', line: '大明湖边赏荷花，走错了路。退回上一站。', effect: 'back' },
  },
  hefei: {
    tile: 46,
    good: { title: '科学岛探秘', line: '科学岛的实验成功啦！自选一张车票。', effect: 'ticket' },
    bad: { title: '湖风拦船', line: '巢湖上风浪太大，等风小一点。下回合只能走一站。', effect: 'short' },
  },
  xining: {
    tile: 53,
    good: { title: '白塔晴空', line: '白塔上空飘来一朵彩云，带来好运！免费走一站！', effect: 'adjacent' },
    bad: { title: '山口降雪', line: '山口飘起了雪花，回去取件厚外套吧。退回上一站。', effect: 'back' },
  },
  taiwan: {
    tile: 50,
    good: { title: '象山夜景', line: '登上象山，台北的万家灯火都在脚下。加一分！', effect: 'one' },
    bad: { title: '夜市人潮', line: '夜市里人太多，慢慢走。下回合只能走一站。', effect: 'short' },
  },
  hongkong: {
    tile: 51,
    good: { title: '叮叮车进站', line: '叮叮车来了，送你一张自选车票！', effect: 'ticket' },
    bad: { title: '渡轮停航', line: '海上风浪太大，渡轮停航了。退回上一站。', effect: 'back' },
  },
  macau: {
    tile: 52,
    good: { title: '蛋挞出炉', line: '赶上第一炉葡式蛋挞，外酥里嫩。加一分！', effect: 'one' },
    bad: { title: '小巷绕路', line: '在小巷里多绕了一圈，下回合只能摇一颗骰子。', effect: 'single' },
  },
} as const satisfies Record<CityId, {
  tile: number;
  good: { title: string; line: string; effect: string };
  bad: { title: string; line: string; effect: string };
}>;

export type Encounter = { cityId: keyof typeof ENCOUNTERS; outcome: 'good' | 'bad' };

export function hasEncounter(cityId: CityId): cityId is Encounter['cityId'] {
  return Object.hasOwn(ENCOUNTERS, cityId);
}

export const odds = { good:35, bad:25, quiet:40 } as const;

export function drawEncounter(cityId: CityId, rng: Rng): Encounter | null {
  if (!hasEncounter(cityId)) return null;
  const n = rng();
  if (n >= (odds.good + odds.bad)/100) return null;
  return { cityId, outcome: n < odds.good/100 ? 'good' : 'bad' };
}

export function story({ cityId, outcome }: Encounter) {
  return ENCOUNTERS[cityId][outcome];
}

export const effects: Record<ReturnType<typeof story>['effect'], string> = {
  one: '＋1 分', two: '＋2 分', ticket: '自选 1 张车票', tickets: '自选 2 张车票', adjacent: '免费走 1 站',
  ferry: '免费去海口', discard: '随机丢 1 张票', rest: '休息 1 回合',
  single: '下回合掷 1 枚骰子', short: '下回合限走 1 站', back: '退回上一站', beijing: '前往北京',
};

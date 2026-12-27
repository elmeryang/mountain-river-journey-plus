import type { CityId, ScoringCardDef } from '../game/types';

// Artwork order within the sheets in public/art. The corresponding
// voice/card-<city>.mp3 reads the scene and its award.
export const SCORING_CARDS: ScoringCardDef[] = [
  { cityId: 'tianjin', points: 1, title: '海河夜游', blurb: '天津，坐上摩天轮，海河的灯火尽收眼底。' },
  { cityId: 'harbin', points: 3, title: '冰城灯会', blurb: '哈尔滨，冰雕里亮起彩灯，整座城都闪闪发光！' },
  { cityId: 'shenyang', points: 2, title: '红墙飞檐', blurb: '沈阳，故宫的八角大殿，戴着一顶金色的帽子！' },
  { cityId: 'zhengzhou', points: 1, title: '黄河飞桥', blurb: '郑州，火车跨过黄河，像一条飞奔的长龙！' },
  { cityId: 'wuhan', points: 2, title: '黄鹤凌云', blurb: '武汉，登上黄鹤楼，看长江滚滚向东流！' },
  { cityId: 'changsha', points: 2, title: '橘洲烟火', blurb: '长沙，橘子洲的烟花，把湘江映成了彩色！' },
  { cityId: 'xian', points: 2, title: '长安灯市', blurb: '西安，长安城里花灯亮，一步一景看不完！' },
  { cityId: 'lanzhou', points: 3, title: '一清二白', blurb: '兰州，牛肉面汤清萝卜白，再来一勺红辣椒！' },
  { cityId: 'chengdu', points: 3, title: '竹林憨客', blurb: '成都，竹林里传来咔嚓声，熊猫开饭啦！' },
  { cityId: 'chongqing', points: 2, title: '穿楼轻轨', blurb: '重庆，轻轨钻进了居民楼，又从另一边开出来啦！' },
  { cityId: 'kunming', points: 3, title: '滇池来客', blurb: '昆明，红嘴鸥飞过滇池，来春城过冬啦！' },
  { cityId: 'lhasa', points: 4, title: '雪域红宫', blurb: '拉萨，布达拉宫依山而建，红墙白墙层层叠叠。' },
  { cityId: 'urumqi', points: 4, title: '天山巴扎', blurb: '乌鲁木齐，巴扎里瓜果飘香，葡萄甜得像蜜！' },
  { cityId: 'dunhuang', points: 3, title: '月牙清泉', blurb: '敦煌，沙漠里藏着一弯泉水，像不像月牙？' },
  { cityId: 'golmud', points: 3, title: '盐湖之镜', blurb: '格尔木，盐湖水面像镜子，脚下也有蓝天白云！' },
  { cityId: 'shanghai', points: 1, title: '浦江华灯', blurb: '上海，东方明珠亮起来，黄浦江上灯火摇。' },
  { cityId: 'nanjing', points: 1, title: '秦淮灯影', blurb: '南京，画舫摇过秦淮河，水里也点起一串灯。' },
  { cityId: 'hangzhou', points: 1, title: '西湖听雨', blurb: '杭州，西湖飘起小雨，荷叶上滚着一颗颗珍珠。' },
  { cityId: 'fuzhou', points: 3, title: '榕荫古巷', blurb: '福州，老榕树撑开绿伞，给三坊七巷送来清凉。' },
  { cityId: 'guangzhou', points: 2, title: '一盅两件', blurb: '广州，茶楼里蒸笼一开，晶莹的虾饺上桌啦！' },
  { cityId: 'haikou', points: 4, title: '椰风海韵', blurb: '海口，椰子树在海风里摇，浪花追着脚丫跑！' },
  { cityId: 'taiwan', points: 4, title: '云中竹节', blurb: '台北，夕阳照亮一零一大楼，像竹子一样节节高。' },
  { cityId: 'hongkong', points: 3, title: '维港扬帆', blurb: '香港，红帆船驶过维多利亚港，两岸的灯火倒映在水中。' },
  { cityId: 'macau', points: 3, title: '花映大三巴', blurb: '澳门，沿着石阶看大三巴牌坊，三角梅开得正好。' },
  { cityId: 'kashgar', points: 5, title: '古城灯火', blurb: '喀什，穿过老城的拱门，彩灯一路亮到巷子深处。' },
  { cityId: 'yining', points: 4, title: '紫色花海', blurb: '伊宁，风吹过薰衣草，紫色的波浪一直涌到河边。' },
  { cityId: 'hotan', points: 4, title: '白玉河畔', blurb: '和田，昆仑山下的河水，冲出了一颗颗温润的白玉。' },
  { cityId: 'shigatse', points: 4, title: '金顶晨光', blurb: '日喀则，阳光洒在寺院的金顶上，山脚下的青稞也闪着金光。' },
];

export const SCORING_BY_CITY = new Map(SCORING_CARDS.map(card => [card.cityId, card]));

export function scoringCard(cityId: CityId): ScoringCardDef | undefined {
  return SCORING_BY_CITY.get(cityId);
}

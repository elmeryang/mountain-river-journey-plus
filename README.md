# 山河之旅 Plus

纯前端国风家庭聚会桌游原型。六位旅人从北京出发，掷彩骰、走同色路线、收集风物得分卡，先抵达自己的目的地后结算。支持 iPad 触控、传机共玩，以及 AirPlay 投屏到电视。

公开试玩：<https://elmeryang.github.io/mountain-river-journey-plus/>

## 玩法摘要

- 6 名玩家，棋子分别为兵马俑、熊猫、青铜大立人、锦鲤、仙鹤、醒狮，全部从北京出发。
- 每人一张公开目的地；地图上同时翻开 3 张风物得分卡。
- 车票六色：红 1、蓝 2、绿 2、黄 3、紫 4、黑 5。每回合掷两枚骰，颜色面拿对应票，GO 可自选颜色。
- 可留票停留，也可一次支付多张票连续前进。路过或到达得分城即收卡并补牌。
- 城市事件固定、非随机：上海多拿一票、广州免费一步、成都补随机票、拉萨跳过一轮并补偿、重庆丢最便宜的票、哈尔滨下回合冰冻半步、敦煌沙尘暴送回并补偿、西安可偷票。
- 任何人手牌变为 0 时自动补 1 张随机票。没有玩家交易。
- 进入城市会弹出一条当地见闻（美食 / 地貌 / 历史 / 方言），约 4.5 秒后自动消失，不影响胜负。

## 本地开发

```bash
npm ci
npm run dev
```

开发服务器默认地址见终端输出。资源路径已按 GitHub Pages 的 `/mountain-river-journey-plus/` 配置。

## 测试与覆盖率

```bash
bash scripts/test-with-coverage.sh
```

脚本会跑单元测试与系统/集成测试，并在行覆盖率低于 `MIN_COVERAGE`（默认 80）时失败。

## Docker 预览与测试

```bash
docker compose up --build
```

浏览器打开 <http://localhost:8080/mountain-river-journey-plus/>。

跑容器内测试：

```bash
docker compose --profile test run --rm test
```

## 模块结构

- `src/game/`：可注入 RNG 的规则引擎（骰子、车票、移动、固定事件、零票保护、得分卡、结算、见闻、状态机）。
- `src/data/`：城市坐标与海拔、路线、棋子、车票分值、得分卡。
- `src/audio/`：Web Audio 占位合成（五声音阶循环、事件/脚步音效、静音与音量、iOS 首次手势解锁）。
- `src/components/`：水墨地图、地标、棋子、骰子、车票托盘、方向键、事件弹窗、见闻、得分动画、结算页。
- `tests/`：规则单测、音频 mock 测试、整局与 UI 流程测试。

## 替换占位美术与音频

第一版地标、棋子和地图均为内联 SVG，音频为振荡器合成。之后可：

1. 替换 `src/components/landmarks/LandmarkIcon.tsx` 与 `src/components/PieceIcon.tsx` 中的图形，或改为引用 `public/` 下的图片。
2. 在 `src/audio/synth.ts` 中改为播放真实竹笛 / 古琴音频文件。
3. 规则代码只依赖城市 `landmark` 字段和棋子 `id`，不必改 `src/game/`。

请始终使用相对路径或 Vite `base`，不要写死站点根路径 `/assets/...`。

## GitHub Pages

推送到 `main` 后，`.github/workflows/deploy-pages.yml` 会构建 `dist` 并发布到上述 Pages 地址。

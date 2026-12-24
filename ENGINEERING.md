# Engineering Standards — 《山河之旅 Plus》(`mountain-river-journey-plus`)

synced-from: elmeryang/engineering-standards@aecf595 (2026-12-24)

本文件是本仓库工程规范的**唯一源（source of truth）**。Notion、聊天、会议纪要、口头约定都不是规范源；有冲突时以本文件为准。

---

## Project overrides | 项目特例

以下条款明确覆盖共享模板 `engineering-standards` 的默认值：

| 被覆盖条款 | 覆盖内容 | 原因 | 确认人 / 日期 |
| --- | --- | --- | --- |
| Remote access（AWS + Tailscale） | 本项目第一版使用 **GitHub 公开仓库 + GitHub Pages** 托管（GitHub Actions 自动构建发布到 `https://elmeryang.github.io/mountain-river-journey-plus/`）。 | 第一版为纯前端静态家庭桌游原型，无后端服务、无数据库、无私人数据或 API 密钥；方便 iPad 无需 localhost 直接访问。若未来加入联机或云存档后端，需重新启用 AWS + Tailscale。 | Elmer Yang / 2026-12-24 |
| Remote MCP（`/mcp` + Bearer） | 第一版不提供 MCP 端点。 | 纯静态浏览器应用，无后端运行时。 | Elmer Yang / 2026-12-24 |

---

## Local preview before PRs | 开 PR 前先在本机验证

优先在 agent 自己的机器上验证代码变更（本地预览 / 本地 Docker），通过后再开 PR。CI 是门禁，不是第一次测试。

合并前至少做到：
1. 相关测试在本机（或本机 Docker）跑绿。
2. 改过的主路径按真实使用方式走一遍（UI 要实际点击/操作，不只截一张图）。
3. 改了状态写入逻辑后，检查读该状态的其他界面或结算流程。

---

## Dockerize for test + deploy | 测试与构建一律容器化

- 仓库根目录提供 `Dockerfile`（静态构建 + nginx 预览）和 `docker-compose.yml`（本地预览与跑测试）。
- `README.md` 写清本地运行、Docker 预览与测试、以及 GitHub Pages 自动部署说明。

---

## Tests | 单测 + 系统/集成测试

行为变更必须同时有两类测试：
- **Unit tests**：游戏规则/状态机/骰子/车票/事件/结算/百科等纯逻辑，快、稳定、可离线。
- **System / integration tests**：覆盖完整对局主路径（6 人回合循环、路过得分卡、固定城市事件、零票自动补票、到达目的地结算与重开）以及核心 UI 交互路径。

不要用无断言、只为冲行数的测试凑覆盖率。

---

## Coverage gate | 覆盖率 ≥ 80%

- **行覆盖率（line coverage）门槛：≥ 80%。** 低于 80%，CI（`.github/workflows/ci.yml` → `scripts/test-with-coverage.sh`）必须失败。
- 可排除的范围：类型声明（`*.d.ts`）、构建配置与纯入口引导文件（`src/main.tsx`）；具体排除清单见测试配置（`vitest.config.ts`）。
- 当前 `vitest.config.ts` 排除：`src/**/*.d.ts`、`src/vite-env.d.ts`、`src/main.tsx`、`vite.config.ts`、`vitest.config.ts`。
- 本地与 CI 统一执行：`bash scripts/test-with-coverage.sh`（可用环境变量 `MIN_COVERAGE`，默认 `80`）。
- Docker 测试：`docker compose --profile test run --rm test`；预览：`docker compose up --build`（<http://localhost:8080/mountain-river-journey-plus/>）。

---

## Responsive mobile web | iPad / 手机浏览器与 AirPlay 投屏

本项目主要场景为 **iPad Safari 触控操作 + AirPlay 投屏到电视**（同时支持桌面浏览器与键盘方向键 + 确认）：

1. **Viewport**：`width=device-width, initial-scale=1, viewport-fit=cover`。
2. **安全区**：使用 `env(safe-area-inset-*)`，避免刘海/Home Indicator 遮挡。
3. **布局**：Flex/Grid 流式布局 + 可滚动回退，避免小屏裁切。
4. **触控**：可点按钮与方向键触控热区 ≥ **44×44 pt**，无 hover-only 交互。
5. **投屏友好**：高亮路径 + 克制平滑动画，避免高频闪烁或过重特效（减少 AirPlay 延迟观感）；车票采用高对比原版颜色显眼摆放。

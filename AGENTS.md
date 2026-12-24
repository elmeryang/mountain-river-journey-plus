# AGENTS.md

给 Cursor / Cloud Agent / 其他自动化 agent 的入口。规范正文是 [`ENGINEERING.md`](./ENGINEERING.md)，先读再改。

**不要把 Notion 当规范源。**

## 开 PR 前

1. 在**当前这台机器**上验证（本地预览 / 本地 Docker），不要把第一次测试交给 GitHub CI。
2. 用 Docker 路径跑测试或部署预览；项目必须能容器化。
3. 单测和系统/集成测试都要有；行覆盖率 **≥ 80%**，否则 CI 应失败。
4. UI 变更按真实用户路径操作一遍，不只截图。

## 本项目特例

本项目《山河之旅 Plus》第一版为**纯前端静态 Web 游戏**（无后端、无数据库、无用户数据/密钥），经仓库拥有者 Elmer Yang 确认（2026-12-24）公开托管于 GitHub Pages（`https://elmeryang.github.io/mountain-river-journey-plus/`）。因此覆盖了共享规范中的 AWS + Tailscale 与 Remote MCP 两条要求，详见 [`ENGINEERING.md`](./ENGINEERING.md)「Project overrides」。

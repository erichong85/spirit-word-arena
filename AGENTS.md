# 项目协作与发布规范（Spirit Word Arena）

本仓库采用**「GitHub Pages 单一正式入口覆盖更新 + Git 分支开发 + 语义化 Tag 留档」**模式，线上地址固定为 `https://erichong85.github.io/spirit-word-arena/`。

## 每次代码变更后的默认工作流

每当本仓库产生功能迭代、Bug 修复或美术/词库更新时，Agent 必须主动提醒用户或按需直接完成以下闭环，并在完成后明确告知具体执行了哪些步骤：

1. **分支隔离（避免改坏 `main`）**
   - 较大改动或新特性：先从 `main` 切分支（`feat/<name>` 或 `fix/<name>`），验证通过后再合并回 `main`。
   - 微小修复可直接提交，但合并/推送前同样必须通过校验。
2. **合并 / 推送前必检**
   - 运行 `npm test`（Vitest 全绿）和 `npm run build`（TypeScript + Vite 构建零错误）。
   - **存档兼容性检查**：若修改了 `src/data/types.ts` 或 `src/engine/storage.ts` 中的 `SaveData` 结构，必须保证 `loadSaveData()` 对旧版 `localStorage` 键（`spirit-word-arena:v1`）向后兼容，新增字段一律提供安全默认值。
   - **资产管线检查**：若在 `raw-assets/` 新增或替换了原画/4×4 词图，主动执行 `npm run process-assets` 刷新 `public/assets/`。
3. **版本留档与线上发布**
   - 使用规范提交信息（`feat:` / `fix:` / `chore:` / `art:`）提交变更。
   - 若属于可感知的新版本迭代：更新 `CHANGELOG.md`，递增语义化版本并打带注释 Tag（如 `v1.0.1` / `v1.1.0` / `v2.0.0`），同步 `git push origin main --follow-tags`。
   - 推送 `main` 后，GitHub Actions（`.github/workflows/deploy.yml`）会自动测试、打包并热更新线上 GitHub Pages；若用户要求，可顺手检查部署流水线状态并汇报结果。

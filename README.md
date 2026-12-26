# xbrowser-plugins

xbrowser 站点与能力插件的 monorepo，以及它们共用的工具包 [`@xbrowser/plugin-kit`](packages/plugin-kit)。

- `plugins/<name>/` — 每个插件一个目录（源码即发布物，由 xbrowser 的 jiti 加载器直接加载）
- `packages/plugin-kit/` — 84 个插件共同依赖的工具箱（登录交接、发布流程、媒体契约、输入辅助、页面类型）
- `tests/` — 插件测试，跟着插件走

本仓库由 `dyyz1993/xbrowser` 的 `.xcli/plugins` + `tests/plugins` 经 `git filter-repo` 迁移而来（历史保留）。

## 发布到市场

插件发到 marketplace 由本仓库自己负责，不跟 CLI 发版走：合并进 `master` 的改动碰到了 `plugins/**`，就自动把版本号高于市场的插件发上去（[`.github/workflows/publish-marketplace.yml`](.github/workflows/publish-marketplace.yml) → [`scripts/publish-plugins.mjs`](scripts/publish-plugins.mjs)）。

一次发布的流程：

1. 改插件
2. 升版本：`plugins/<name>/package.json` 里的 `version` 和 `xbrowser.version` 两处一起改，并在 `CHANGELOG.md` 顶上补一段
3. 开 PR，合并进 `master`——合并后自动上架

上架规则：目录的 `package.json` 有 `xbrowser.slug`，且同目录有 `CHANGELOG.md`、`MARKET_DESCRIPTION.md`、`LICENSE` 三件套的才算可发布；本地版本**高于**市场版本的才发，相等或更低跳过，市场没有的新插件直接上架。`pnpm install` 生成的 `plugins/<name>/node_modules` 不会进发布包。

要手动发（只发某一个，或自动那次红了要补发）：Actions → **Publish plugins to the marketplace** → **Run workflow**，`only` 填插件 slug（逗号分隔，留空 = 全部）；勾上 `dry_run` 只看会发哪些、跳过哪些，不上传。

令牌在仓库 Secret `XBROWSER_MARKETPLACE_TOKEN` 里，脚本只从这个环境变量读——不要写进代码、提交信息或日志。

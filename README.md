# xbrowser-plugins

xbrowser 站点与能力插件的 monorepo，以及它们共用的工具包 [`@xbrowser/plugin-kit`](packages/plugin-kit)。

- `plugins/<name>/` — 每个插件一个目录（源码即发布物，由 xbrowser 的 jiti 加载器直接加载）
- `packages/plugin-kit/` — 84 个插件共同依赖的工具箱（登录交接、发布流程、媒体契约、输入辅助、页面类型）
- `tests/` — 插件测试，跟着插件走

本仓库由 `dyyz1993/xbrowser` 的 `.xcli/plugins` + `tests/plugins` 经 `git filter-repo` 迁移而来（历史保留）。

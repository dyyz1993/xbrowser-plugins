# xbrowser-plugins

这里维护 xbrowser 的站点插件和 [@xbrowser/plugin-kit](packages/plugin-kit)。[CLI 与浏览器驱动](https://github.com/dyyz1993/xbrowser)、[市场网站与 API](https://github.com/dyyz1993/xbrowser-marketplace)、[使用文档](https://docs.xbrowser.dev) 各有独立仓库。

## 写自己的插件

个人项目可以放在任意工作目录，直接从模板开始。先安装 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)，在 `xbrowser create --help` 中确认有 `hello` 模板。这个示例不需要开浏览器。

```sh
xbrowser create hello-local --template hello
cd hello-local
npm install
npm run typecheck
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
xbrowser plugin install .
xbrowser hello-local hello --name Alice
xbrowser plugin uninstall hello-local
```

- [从零开始](https://docs.xbrowser.dev/plugins/plugin-guide) 包含旧版 CLI 可用的手写示例。
- [读取页面](https://docs.xbrowser.dev/plugins/page-plugin) 说明如何使用当前会话的页面和声明权限。
- [投稿指南](https://docs.xbrowser.dev/plugins/publish-guide) 介绍 `npm pack`、网页上传、公开 npm 版本和审核。第三方作者可以直接[提交自己的包](https://xbrowser.dev/zh/publish)。
- 想用命令行投稿，可选装本仓库的 [marketplace 插件](plugins/marketplace)。投稿命令来自插件。

## 参与仓库开发

维护者请使用 Node.js 22 和 `package.json` 指定的 pnpm 10。以下命令在本仓库根目录运行。

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm typecheck:plugins
pnpm check:contracts
pnpm test
```

| 目录 | 修改内容 |
| --- | --- |
| [plugins/](plugins) | 一个子目录对应一个插件。目录名、`xbrowser.slug`、注册的站点名保持一致。入口为根部的 `index.ts` 或 `index.js`。 |
| [packages/plugin-kit/](packages/plugin-kit) | 页面类型、登录交接、媒体与输入辅助等公共工具。 |
| [tests/](tests) | 插件行为、共享工具与发布脚本的回归测试。 |
| [scripts/](scripts) | 独立编译、命令说明校验、市场版本比较和打包上传。 |

本仓库保留了从 CLI 仓库迁移时的提交历史。请在这里修改插件和测试。CLI 中保留的旧插件副本不会随本仓库更新。

### 修改一个命令

1. 在插件入口声明参数、返回值和真实示例，维护对应测试。填写实际需要的站点、登录条件和权限，避免在示例或快照中保留本机路径、账号或凭据。
2. 在 `package.json` 同步 `xbrowser.commands`。命令说明使用根部的 `xbrowser-commands.json` 或内嵌的 `xbrowser.commandsDocs`。直接登记 npm 包时需要内嵌说明。
3. 新插件缺少说明时，运行 `pnpm docs:commands <slug>`。脚本会根据注册信息补建说明和 README，保留已有的命令说明和手写 README。修改已有命令时应手动核对参数、结果和示例，再重新生成带标记的 README。输出字段相对于成功响应的 `data`，`[].title` 代表列表元素的标题，`[]` 代表单个列表元素，`$` 表示整个结果。可空结果和多个分支不保证每次都返回全部字段。
4. 在不带发布凭据的工作区运行上面的检查。`check:contracts` 会加载本仓库源码并注册命令，核对版本、站点、命令和说明。必填参数遗漏、过期参数、必填状态冲突、已删除的固定输出字段都会给出提示。站点或单条命令要求登录时需设置 `xbrowser.requiresLogin: true`，在命令说明中保留明确的 `loginRequired` 值。它不会调用命令处理函数。检查陌生插件时先静态查看源码和 `plugin inspect` 输出。

手写 README 和市场简介可以用 `<!-- xbrowser:commands -->` 与 `<!-- /xbrowser:commands -->` 包住一个自动更新区。只在这两个标记之间生成命令和权限说明，保留前后的手写内容。脚本不会代写缺失的市场简介、许可证或变更记录。

以 `baidu` 为例，只核对一个目录可运行以下命令。

```sh
node scripts/check-contracts.mjs baidu
xbrowser plugin validate ./plugins/baidu --publish --json
xbrowser plugin inspect ./plugins/baidu --json
```

### 检查已安装的版本

```sh
xbrowser plugin check baidu --json
xbrowser plugin check --offline
```

支持 `plugin check` 的 CLI 可以只读比较市场版本、依赖要求和本机运行情况。请按[命令返回约定](https://docs.xbrowser.dev/plugins/plugin-metadata#health)区分正常空列表和响应格式变化。发布前用测试数据覆盖两种情况，以及登录失效、网络错误和恢复后的正常响应。旧版 CLI 可以用 `xbrowser plugin update` 查看版本，带插件名会尝试安装更新。

## 官方插件发布

[发布工作流](.github/workflows/publish-marketplace.yml) 在合并到 `master` 且涉及 `plugins/**` 时运行。它先执行 [CI](.github/workflows/ci.yml)，然后比较所有候选插件与市场的版本。CLI 发版不触发这里的插件发布。

- 提交新版本前同步提高 `version` 和 `xbrowser.version`，在 `CHANGELOG.md` 记录变化。确认 `LICENSE` 的授权范围，更新 `MARKET_DESCRIPTION.md`。缺少其中任一文件的目录会被跳过，CLI 静态检查通过也不例外。
- `pnpm check:contracts` 和发布预览会核实候选插件的授权声明、市场简介、许可文件及当前版本的变更内容。变更记录用 `## [1.2.3]` 这类标题，正文写在下一行。不要用空文件凑齐材料。
- [逐个核对插件来源](PLUGIN_SOURCES.md)。OpenCLI 迁移批次中，有些插件当时已有命令，另一些只有站点框架、后续才加入命令。两类都保留上游 Apache-2.0 许可和署名，XBrowser 自有部分采用 MIT。相应目录采用 `(MIT AND Apache-2.0)` 声明，保留完整 `LICENSE` 和说明来源及改动的 `NOTICE`。其他插件按各自目录中的授权文件处理。
- Actions 的 `verify_only` 模式只读核对公开版本和历史审核记录，存在无法解释的缺失版本时任务失败。正式发布和只读核对均使用现有发布账号权限检查旧账号提交的同名条目，只报告汇总数量，不代审或覆盖。匿名 `dry_run` 不访问审核接口。
- [上传脚本](scripts/publish-plugins.mjs) 预演只检查公开版本，404 也可能表示尚未公开。正式上传前还会通过 `/api/plugins/mine` 核对作者记录，跳过已下架、同版本待审及未升级的被拒版本。作者记录不完整时停止上传。其他查询失败会标为 `unknown` 并使任务失败。它使用系统 `tar`，上传前请检查整个插件目录。
- 只读预览无需令牌，会向目标市场查询版本。可设置 `XBROWSER_MARKETPLACE_URL` 指向测试服务。

```sh
node scripts/publish-plugins.mjs --only baidu --dry-run
```

也可在 GitHub Actions 中手动运行 **Publish plugins to the marketplace**，用 `only` 限定逗号分隔的标识，勾选 `dry_run` 可只做预览。正式上传只在发布步骤使用仓库密钥 `XBROWSER_MARKETPLACE_TOKEN`。提交成功后以市场返回的审核状态为准，普通投稿通过审核后才会出现在公开列表中。

查询、上传和回查之间至少间隔 800 毫秒，给市场每分钟 100 次的请求限额留出余量。工作流设置 `XBROWSER_VERIFY_PUBLICATION=1`，将待审核的版本记入 `pending`，对已通过审核的版本用匿名请求核对公开详情。若缓存尚未刷新，只重查详情，最长等待两轮缓存过期。最终仍不匹配的版本列入 `unverified`，任务以失败结束。先核对市场状态，避免重复上传。

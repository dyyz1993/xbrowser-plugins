# X / Twitter 插件

查询公开资料、时间线和回复，在授权账号中管理自己的推文。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/twitter` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `shell`、`env-secrets`、`filesystem-write`、`filesystem-read`、`network`、`clipboard`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `search` | 搜索 X/Twitter 推文 | `--query` | 可选 |
| `profile` | 获取 X/Twitter 用户资料 | `--username` | 无需 |
| `timeline` | 获取 X/Twitter 用户最新推文 | `--username` | 可选 |
| `replies` | 获取推文回复 | `--id` | 可选 |
| `liked` | 获取用户点赞的推文 | `--username` | 可选 |
| `search-image` | 搜索 Twitter/X 图片 | `--query` | 可选 |
| `download` | 下载 X/Twitter 推文里的视频（本机 yt-dlp 执行，不开浏览器、不需要登录态） | `--url` | 无需 |
| `post` | 在 X/Twitter 发布推文，支持最多四张图片 | `--text` | 需要 |
| `post-api` | 通过 X API v2 发布推文，适合 CI 自动化 | `--text` | 需要 |
| `reply` | 回复指定推文，支持图片附件 | `--tweet-url`、`--text` | 需要 |
| `retweet` | 转发或引用指定推文 | `--tweet-url` | 需要 |
| `like` | 点赞指定推文 | `--tweet-url` | 需要 |
| `delete` | 按推文 ID 或 URL 删除自己的推文 | `--tweet` | 需要 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema twitter --json
xbrowser twitter search --help
```
<!-- /xbrowser:commands -->

## 读取示例

确认当前浏览器会话已满足站点的登录要求。仅在有权访问的范围内运行。

```sh
xbrowser twitter search --query "TypeScript" --json
xbrowser twitter profile --username github --json
```

## 使用说明

- `timeline` 读取指定用户的时间线，`replies` 接受推文 ID。请以命令说明为准，旧文档中的 `timeline-advanced` 和 `tweets` 已经移除。
- `post`、`reply`、`retweet`、`like`、`delete` 等会修改真实账号内容。执行前请确认账号、操作对象和授权。`post-api` 使用独立的 API 凭据，凭据不能随包分发。
- `download` 需要本机的 `yt-dlp`。只下载有权保存和使用的内容。

## 会话和排查

使用 `--session` 选择测试会话。同一个名字会复用浏览器状态，测试结束后用 `xbrowser session close --session 会话名` 关闭。若站点要求登录，请在自己的浏览器会话内完成登录，不要在问题报告中提供 Cookie、令牌或原始个人数据。

用 `xbrowser plugin schema twitter --json` 核对当前版本的参数和返回字段。报告问题时附上 CLI 版本、插件版本和已脱敏的错误信息。

参阅 [更新记录](CHANGELOG.md) 和 [MIT 许可证](LICENSE)。问题可提交到[插件仓库](https://github.com/dyyz1993/xbrowser-plugins/issues)。

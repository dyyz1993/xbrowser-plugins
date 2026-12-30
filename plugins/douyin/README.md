# 抖音 插件

读取已获授权的视频信息、评论、作者资料和作品列表，支持字幕与下载命令。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/douyin` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `shell`、`filesystem-write`、`filesystem-read`、`network`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `videos` | 采集用户作品列表（网络拦截） | `--url` | 需要 |
| `profile` | 获取用户详细资料（XHR 拦截） | `--url` | 需要 |
| `detail` | 获取视频详细信息（XHR 拦截，支持短链） | `--url` | 需要 |
| `comments` | 获取视频评论（网络拦截） | `--aweme-id` | 需要 |
| `user-comments` | 获取用户喜欢的视频列表（网络拦截） | `--uid` | 需要 |
| `search` | 搜索抖音视频 | `--keyword` | 未单独声明 |
| `ai-subtitle` | 通过抖音 AI 提取视频字幕 | `--url` | 需要 |
| `download` | 下载抖音视频（无需登录） | `--url` | 需要 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema douyin --json
xbrowser douyin videos --help
```
<!-- /xbrowser:commands -->

## 读取示例

确认当前浏览器会话已满足站点的登录要求。仅在有权访问的范围内运行。

```sh
xbrowser douyin search --keyword "城市公园" --max-pages 1 --json
xbrowser douyin comments --help
```

## 使用说明

- `detail` 接受视频 URL，`comments` 接受视频 ID。`user-comments` 读取指定用户的喜欢列表，不返回这个用户发布的评论。
- 使用 `--max-pages` 限制结果规模。读取结果前检查 `success`，空列表也可能由访问范围、登录状态或内容不可见引起。
- 字幕与下载功能可能调用站点服务、写入本机文件或运行外部工具。请在授权范围内使用，遵守服务条款。仅用于学习研究。

## 会话和排查

使用 `--session` 选择测试会话。同一个名字会复用浏览器状态，测试结束后用 `xbrowser session close --session 会话名` 关闭。若站点要求登录，请在自己的浏览器会话内完成登录，不要在问题报告中提供 Cookie、令牌或原始个人数据。

用 `xbrowser plugin schema douyin --json` 核对当前版本的参数和返回字段。报告问题时附上 CLI 版本、插件版本和已脱敏的错误信息。

参阅 [更新记录](CHANGELOG.md) 和 [MIT 许可证](LICENSE)。问题可提交到[插件仓库](https://github.com/dyyz1993/xbrowser-plugins/issues)。

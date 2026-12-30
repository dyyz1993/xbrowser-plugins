# XBrowser Gemini 插件

## 插件简介

XBrowser Gemini插件用于Google Gemini AI 助手。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/gemini` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `shell`、`filesystem-write`、`filesystem-read`、`network`、`clipboard`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `list` | 列出历史会话 | — | 未单独声明 |
| `chat` | 发送消息 | `--message` | 未单独声明 |
| `music` | 自动切换制作音乐模式，生成并下载音乐（需 chrome-bridge） | `--prompt` | 未单独声明 |
| `music-status` | 等待异步音乐任务完成并下载产物 | `--task-id` | 未单独声明 |
| `login` | 登录 Gemini（Google 账号） | — | 未单独声明 |
| `usage` | 读取 Gemini 当前用量和周限额（含重置时间） | — | 需要 |
| `task-open` | 通过 chrome-bridge 开一个命名任务分组 tab | `--name` | 未单独声明 |
| `task-close` | 关闭命名任务分组 | `--name` | 未单独声明 |
| `task-list` | 列出当前任务分组 | — | 未单独声明 |
| `generate-image` | 异步生成图片并下载到本地（需 chrome-bridge） | `--prompt` | 未单独声明 |
| `generate-video` | 异步生成视频并下载到本地（需 chrome-bridge） | `--prompt` | 未单独声明 |
| `history-list` | 列出 Gemini 历史会话（需 chrome-bridge） | — | 未单独声明 |
| `history-download-video` | 从历史会话重新下载视频（按标题关键词搜索） | `--keyword` | 未单独声明 |
| `download-video` | 从指定 Gemini 会话 URL 下载已生成视频（不重新生成） | `--url` | 未单独声明 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema gemini --json
xbrowser gemini list --help
```
<!-- /xbrowser:commands -->

## 图片和音乐任务

确认当前账号有可用额度后再提交。以下命令可能消耗额度。异步任务返回标识后，将 `TASK_ID` 替换为实际值。

```sh
xbrowser gemini generate-image --prompt "赛博朋克城市夜景" --ratio 16:9
xbrowser gemini music --prompt "大海" --wait false
xbrowser gemini music-status --task-id TASK_ID
```

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 图片默认保存到 `~/.xbrowser/downloads/`，生成等待默认 180 秒
3. 音乐命令依赖 `chrome-bridge`，产物保存到 `~/.xbrowser/downloads/`
4. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

# XBrowser 豆包 插件

## 插件简介

XBrowser 豆包插件用于豆包 (Doubao) — 会话管理、图像/视频/音乐生成、文件管理、联网搜索。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/doubao` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-write`、`filesystem-read`、`network`、`clipboard`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `list` | 列出所有历史会话 | — | 未单独声明 |
| `new` | 创建新的空白对话 | — | 未单独声明 |
| `open` | 通过标题打开指定会话（模糊匹配） | `--title` | 未单独声明 |
| `chat` | 发送消息并等待 AI 回复，支持文件上传和搜索来源提取 | `--message` | 未单独声明 |
| `image` | 文生图（Text-to-Image） | `--prompt` | 未单独声明 |
| `extract-images` | 从已有对话中提取全部图片（HD 优先，缩略图回退） | `--chat-id` | 未单独声明 |
| `image-cutout` | AI 抠图（背景移除） | `--image` | 未单独声明 |
| `image-vary` | 以图生图（Variation），基于参考图生成变体 | `--image` | 未单独声明 |
| `my-creations` | 查看创作历史（图片/视频/全部） | — | 未单独声明 |
| `video` | 提交视频生成任务（异步，支持单/多张图片附件，可显式标记首/尾帧） | `--prompt` | 未单独声明 |
| `video-status` | 检查视频生成任务状态（pending/processing/completed/failed） | `--task` | 未单独声明 |
| `video-result` | 获取已完成视频并下载到本地 | `--task` | 未单独声明 |
| `music` | 通过豆包音乐生成面板创建音乐。传 --lyric 使用自定义歌词，传 --timeout 同步等待音频 URL，否则异步提交 | — | 未单独声明 |
| `music-status` | 检查当前页面音乐生成状态（需保持同一 --session） | — | 未单独声明 |
| `music-result` | 获取已完成音乐的音频 URL（需保持同一 --session） | — | 未单独声明 |
| `upload` | 上传文件到豆包云盘 | — | 未单独声明 |
| `cloud-drive` | 查看豆包云盘文件列表 | — | 未单独声明 |
| `mode` | 切换豆包 AI 模型 | `--model` | 未单独声明 |
| `search` | 联网搜索并返回带来源的结果 | `--query` | 未单独声明 |
| `attach` | 上传附件（支持 pdf/txt/csv/docx/xlsx/pptx/md/mobi/epub 及图片，最多50个文件） | `--type` | 未单独声明 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema doubao --json
xbrowser doubao list --help
```
<!-- /xbrowser:commands -->

## 使用末帧图片

确认当前账号有可用额度，再把路径替换为自己的文件。生成视频可能消耗额度。

```sh
xbrowser doubao video --prompt "让画面动起来" --last-frame /absolute/path/end.jpg
```

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

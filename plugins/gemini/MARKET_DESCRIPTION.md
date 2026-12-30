# Gemini

> Google Gemini AI 助手

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `shell`、`filesystem-write`、`filesystem-read`、`network`、`clipboard`。

## 命令

- `list` 列出历史会话
- `chat` 发送消息。必填参数为 `--message`
- `music` 自动切换制作音乐模式，生成并下载音乐（需 chrome-bridge）。必填参数为 `--prompt`
- `music-status` 等待异步音乐任务完成并下载产物。必填参数为 `--task-id`
- `login` 登录 Gemini（Google 账号）
- `usage` 读取 Gemini 当前用量和周限额（含重置时间）
- `task-open` 通过 chrome-bridge 开一个命名任务分组 tab。必填参数为 `--name`
- `task-close` 关闭命名任务分组。必填参数为 `--name`
- `task-list` 列出当前任务分组
- `generate-image` 异步生成图片并下载到本地（需 chrome-bridge）。必填参数为 `--prompt`
- `generate-video` 异步生成视频并下载到本地（需 chrome-bridge）。必填参数为 `--prompt`
- `history-list` 列出 Gemini 历史会话（需 chrome-bridge）
- `history-download-video` 从历史会话重新下载视频（按标题关键词搜索）。必填参数为 `--keyword`
- `download-video` 从指定 Gemini 会话 URL 下载已生成视频（不重新生成）。必填参数为 `--url`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema gemini --json
xbrowser gemini list --help
```
<!-- /xbrowser:commands -->

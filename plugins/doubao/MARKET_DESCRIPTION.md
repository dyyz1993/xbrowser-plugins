# 豆包

> 豆包 (Doubao) — 会话管理、图像/视频/音乐生成、文件管理、联网搜索

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-write`、`filesystem-read`、`network`、`clipboard`。

## 命令

- `list` 列出所有历史会话
- `new` 创建新的空白对话
- `open` 通过标题打开指定会话（模糊匹配）。必填参数为 `--title`
- `chat` 发送消息并等待 AI 回复，支持文件上传和搜索来源提取。必填参数为 `--message`
- `image` 文生图（Text-to-Image）。必填参数为 `--prompt`
- `extract-images` 从已有对话中提取全部图片（HD 优先，缩略图回退）。必填参数为 `--chat-id`
- `image-cutout` AI 抠图（背景移除）。必填参数为 `--image`
- `image-vary` 以图生图（Variation），基于参考图生成变体。必填参数为 `--image`
- `my-creations` 查看创作历史（图片/视频/全部）
- `video` 提交视频生成任务（异步，支持单/多张图片附件，可显式标记首/尾帧）。必填参数为 `--prompt`
- `video-status` 检查视频生成任务状态（pending/processing/completed/failed）。必填参数为 `--task`
- `video-result` 获取已完成视频并下载到本地。必填参数为 `--task`
- `music` 通过豆包音乐生成面板创建音乐。传 --lyric 使用自定义歌词，传 --timeout 同步等待音频 URL，否则异步提交
- `music-status` 检查当前页面音乐生成状态（需保持同一 --session）
- `music-result` 获取已完成音乐的音频 URL（需保持同一 --session）
- `upload` 上传文件到豆包云盘
- `cloud-drive` 查看豆包云盘文件列表
- `mode` 切换豆包 AI 模型。必填参数为 `--model`
- `search` 联网搜索并返回带来源的结果。必填参数为 `--query`
- `attach` 上传附件（支持 pdf/txt/csv/docx/xlsx/pptx/md/mobi/epub 及图片，最多50个文件）。必填参数为 `--type`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema doubao --json
xbrowser doubao list --help
```
<!-- /xbrowser:commands -->

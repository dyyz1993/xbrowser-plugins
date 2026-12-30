# X / Twitter 插件

查询公开资料、时间线和回复，在授权账号中管理自己的推文。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `shell`、`env-secrets`、`filesystem-write`、`filesystem-read`、`network`、`clipboard`。

## 命令

- `search` 搜索 X/Twitter 推文。必填参数为 `--query`
- `profile` 获取 X/Twitter 用户资料。必填参数为 `--username`
- `timeline` 获取 X/Twitter 用户最新推文。必填参数为 `--username`
- `replies` 获取推文回复。必填参数为 `--id`
- `liked` 获取用户点赞的推文。必填参数为 `--username`
- `search-image` 搜索 Twitter/X 图片。必填参数为 `--query`
- `download` 下载 X/Twitter 推文里的视频（本机 yt-dlp 执行，不开浏览器、不需要登录态）。必填参数为 `--url`
- `post` 在 X/Twitter 发布推文，支持最多四张图片。必填参数为 `--text`
- `post-api` 通过 X API v2 发布推文，适合 CI 自动化。必填参数为 `--text`
- `reply` 回复指定推文，支持图片附件。必填参数为 `--tweet-url`、`--text`
- `retweet` 转发或引用指定推文。必填参数为 `--tweet-url`
- `like` 点赞指定推文。必填参数为 `--tweet-url`
- `delete` 按推文 ID 或 URL 删除自己的推文。必填参数为 `--tweet`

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

# 抖音 插件

读取已获授权的视频信息、评论、作者资料和作品列表，支持字幕与下载命令。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `shell`、`filesystem-write`、`filesystem-read`、`network`。

## 命令

- `videos` 采集用户作品列表（网络拦截）。必填参数为 `--url`
- `profile` 获取用户详细资料（XHR 拦截）。必填参数为 `--url`
- `detail` 获取视频详细信息（XHR 拦截，支持短链）。必填参数为 `--url`
- `comments` 获取视频评论（网络拦截）。必填参数为 `--aweme-id`
- `user-comments` 获取用户喜欢的视频列表（网络拦截）。必填参数为 `--uid`
- `search` 搜索抖音视频。必填参数为 `--keyword`
- `ai-subtitle` 通过抖音 AI 提取视频字幕。必填参数为 `--url`
- `download` 下载抖音视频（无需登录）。必填参数为 `--url`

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

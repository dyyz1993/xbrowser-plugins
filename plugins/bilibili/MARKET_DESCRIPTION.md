# 哔哩哔哩

搜索视频和图片，登录后还可以发布动态、评论或点赞。

## 使用示例

示例只搜索视频。评论、点赞和动态会影响当前账号，请先核对页面及登录身份。

```sh
xbrowser bilibili search --query "天文摄影" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search` 搜索 B站视频 — 导航到搜索页，采集视频结果。必填参数为 `--query`
- `post` 发布 B站动态 — 导航到动态页，输入内容并发布。必填参数为 `--text`
- `comment` 评论 B站视频 — 导航到视频页，输入评论并提交。必填参数为 `--url`、`--text`
- `like` 点赞 B站视频 — 导航到视频页，点击点赞按钮。必填参数为 `--url`
- `search-image` B站图片搜索 — 搜索视频封面及相关图片。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema bilibili --json
xbrowser bilibili search --help
```
<!-- /xbrowser:commands -->

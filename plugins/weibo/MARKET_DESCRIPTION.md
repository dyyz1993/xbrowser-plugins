# 微博

> 微博图片搜索

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `post` 发布微博 — 导航到微博首页，输入内容并发布。必填参数为 `--text`
- `repost` 转发微博 — 导航到微博详情页，输入评论并转发。必填参数为 `--url`
- `search-image` 微博图片搜索 - 搜索微博中的图片内容。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema weibo --json
xbrowser weibo post --help
```
<!-- /xbrowser:commands -->

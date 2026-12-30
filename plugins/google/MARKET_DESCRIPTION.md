# Google

> Google Search & Images

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `search-image` Google Images search - extract image URLs, sizes, and metadata。必填参数为 `--query`
- `webmaster-config` 保存 Google Search Console 配置（站点域名）。必填参数为 `--site`
- `push-url` 通过 Google ping 通知 Google 抓取 sitemap，或在浏览器中提交 URL

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema google --json
xbrowser google search-image --help
```
<!-- /xbrowser:commands -->

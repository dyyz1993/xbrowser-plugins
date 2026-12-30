# Bing

> Bing Search & Images

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `search-image` Bing Images search - extract image URLs, sizes, and metadata。必填参数为 `--query`
- `webmaster-config` 保存 Bing Webmaster/IndexNow API 配置。必填参数为 `--host`、`--key`
- `push-url` 通过 Bing IndexNow API 即时推送 URL（即时索引协议）。必填参数为 `--urls`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema bing --json
xbrowser bing search-image --help
```
<!-- /xbrowser:commands -->

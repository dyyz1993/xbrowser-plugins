# 百度

> 百度搜索 - 真实浏览器操作

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `search` 百度搜索并提取多页结果。必填参数为 `--query`
- `hotsearch` 获取百度热搜榜
- `suggest` 获取百度搜索建议/联想词。必填参数为 `--query`
- `news` 获取百度新闻资讯。必填参数为 `--query`
- `seo-rank` 查询指定域名在百度搜索中的排名。必填参数为 `--domain`、`--keyword`
- `webmaster-config` 保存百度站长 API 配置（site 和 token）。必填参数为 `--site`、`--token`
- `push-url` 通过百度站长 API 主动推送 URL。必填参数为 `--urls`
- `search-image` 百度图片搜索。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema baidu --json
xbrowser baidu search --help
```
<!-- /xbrowser:commands -->

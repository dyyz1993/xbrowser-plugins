# XBrowser 百度 插件

## 插件简介

XBrowser 百度插件用于百度搜索 - 真实浏览器操作。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/baidu` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `search` | 百度搜索并提取多页结果 | `--query` | 未单独声明 |
| `hotsearch` | 获取百度热搜榜 | — | 未单独声明 |
| `suggest` | 获取百度搜索建议/联想词 | `--query` | 未单独声明 |
| `news` | 获取百度新闻资讯 | `--query` | 未单独声明 |
| `seo-rank` | 查询指定域名在百度搜索中的排名 | `--domain`、`--keyword` | 未单独声明 |
| `webmaster-config` | 保存百度站长 API 配置（site 和 token） | `--site`、`--token` | 未单独声明 |
| `push-url` | 通过百度站长 API 主动推送 URL | `--urls` | 未单独声明 |
| `search-image` | 百度图片搜索 | `--query` | 未单独声明 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema baidu --json
xbrowser baidu search --help
```
<!-- /xbrowser:commands -->

## 搜索示例

```sh
xbrowser baidu search --query "TypeScript" --pages 1 --json
```

站长配置与推送需要网站权限。请先核对目标站点和凭据。

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

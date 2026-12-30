# XBrowser 掘金 插件

## 插件简介

XBrowser 掘金插件用于掘金 SEO 外链 - 中文技术社区 (DA 70+, 百度收录好)。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/juejin` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-read`、`network`、`cookies`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `login` | 登录掘金（GitHub OAuth / 手机号） | — | 需要 |
| `publish` | 在掘金发布文章（Markdown，含外链） | `--title` | 需要 |
| `draft` | 在掘金保存草稿（自动上传 Markdown 中的本地图片到掘金 CDN） | `--title` | 需要 |
| `update-profile` | 更新掘金个人资料（添加外链） | `--url` | 需要 |
| `fetch-articles` | 通过掘金内容接口（content_api article/query_list）读取当前登录用户的文章列表 | — | 需要 |
| `upload-image` | 上传图片到掘金 CDN（返回 CDN URL；一次一张，暂不支持多张） | — | 需要 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema juejin --json
xbrowser juejin login --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

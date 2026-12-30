# XBrowser Product Hunt 插件

## 插件简介

XBrowser Product Hunt插件用于Product Hunt SEO 外链 - 产品发布平台 (DA 91, dofollow, 高权重)。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/producthunt` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `login` | 登录 Product Hunt（Google OAuth） | — | 需要 |
| `submit-product` | 提交新产品（含 dofollow 外链） | `--name`、`--tagline`、`--url`、`--description` | 需要 |
| `comment` | 在产品页面评论（含外链） | `--product-url`、`--content` | 需要 |
| `update-profile` | 更新 Product Hunt 个人资料（添加外链） | `--url` | 需要 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema producthunt --json
xbrowser producthunt login --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

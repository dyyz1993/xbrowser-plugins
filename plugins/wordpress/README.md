# XBrowser WordPress 插件

## 插件简介

XBrowser WordPress插件用于WordPress.com SEO 外链 - 博客平台 (DA 93, dofollow)。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/wordpress` 目录检查源码和访问权限。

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
| `login` | 登录 WordPress.com | — | 需要 |
| `publish` | 在 WordPress.com 发布文章（dofollow 外链） | `--title`、`--content` | 需要 |
| `draft` | 在 WordPress.com 保存草稿 | `--title`、`--content` | 需要 |
| `update-profile` | 更新 WordPress.com 个人资料（添加外链） | `--url` | 需要 |
| `create-page` | 在 WordPress.com 创建静态页面（dofollow 外链） | `--title`、`--content` | 需要 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema wordpress --json
xbrowser wordpress login --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

# XBrowser Blogger 插件

## 插件简介

XBrowser Blogger插件用于Blogger.com SEO 外链 - Google 免费博客平台 (DA 89, dofollow)。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/blogger` 目录检查源码和访问权限。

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
| `login` | 登录 Blogger（Google 账号） | — | 需要 |
| `create-blog` | 创建新的 Blogger 博客 | `--title`、`--address` | 需要 |
| `publish` | 在 blogger 发布文章（自动填标题正文 + 提交） | `--title` | 需要 |
| `update-profile` | 更新 Blogger 个人资料（添加外链） | `--url` | 需要 |
| `draft` | 在 blogger 编辑器填入文章（自动保存草稿，不发布） | `--title` | 需要 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema blogger --json
xbrowser blogger login --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

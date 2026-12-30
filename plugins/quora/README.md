# XBrowser Quora 插件

## 插件简介

XBrowser Quora插件用于Quora SEO 外链 - 问答平台 (DA 92, nofollow, 136M 月流量)。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/quora` 目录检查源码和访问权限。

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
| `login` | 登录 Quora（Google / 邮箱） | — | 需要 |
| `answer` | 回答问题（含外链） | `--question-url`、`--content` | 需要 |
| `publish` | 创建 Quora 文章（Space 帖子） | `--title`、`--content` | 需要 |
| `publish-article` | （已弃用别名，请用 publish）创建 Quora 文章（Space 帖子） | `--title`、`--content` | 需要 |
| `update-profile` | 更新 Quora 个人资料（添加外链） | `--url` | 需要 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema quora --json
xbrowser quora login --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

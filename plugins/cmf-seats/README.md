# XBrowser CMF Seats 插件

## 插件简介

XBrowser CMF Seats插件用于座椅CMF评论查询（颜色/材质/触感）。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/cmf-seats` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
插件未声明登录要求，使用前请确认各命令是否依赖登录状态。
作者声明的权限包括 `filesystem-read`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `query` | 查询指定车型的座椅CMF评论 | `--car` | 未单独声明 |
| `list` | 列出所有支持的车型 | — | 未单独声明 |
| `stats` | 统计CMF关键词频率 | — | 未单独声明 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema cmf-seats --json
xbrowser cmf-seats query --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

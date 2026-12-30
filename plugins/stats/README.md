# XBrowser 国家统计局 插件

## 插件简介

XBrowser 国家统计局插件用于国家统计局 - 分省年度经济数据。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/stats` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `filesystem-write`、`network`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `indicators` | 列出分省年度数据所有可用指标 | — | 无需 |
| `gdp` | 获取各省地区生产总值（GDP） | — | 无需 |
| `retail` | 获取各省社会消费品零售总额 | — | 无需 |
| `query` | 通用指标查询（输入指标名称查询各省数据） | `--indicator` | 无需 |
| `report` | 生成 HTML 可视化报告 | — | 无需 |
| `export` | 导出缓存数据为 JSON/CSV | — | 无需 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema stats --json
xbrowser stats indicators --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

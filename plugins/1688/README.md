# XBrowser 1688 插件

## 插件简介

XBrowser 1688插件用于1688阿里巴巴 - 店铺信息、商品列表、商品详情、搜索采集。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/1688` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `cookies`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `shop` | 获取1688店铺信息 | — | 未单独声明 |
| `products` | 获取1688店铺商品列表 | — | 未单独声明 |
| `product-detail` | 获取1688商品详情 | — | 未单独声明 |
| `search` | 搜索1688商品 | `--query` | 未单独声明 |
| `categories` | 获取1688店铺分类列表 | — | 未单独声明 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema 1688 --json
xbrowser 1688 shop --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

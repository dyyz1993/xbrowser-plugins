# XBrowser 淘宝 插件

## 插件简介

XBrowser 淘宝插件用于淘宝 - 商品搜索、详情、店铺、评价与优惠券采集（需登录态）。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/taobao` 目录检查源码和访问权限。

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
| `login` | 登录淘宝（扫码 / 账号密码），支持登录态检测与状态保存 | — | 未单独声明 |
| `search` | 搜索淘宝商品（DOM + 网络拦截双模式） | `--query` | 未单独声明 |
| `search-advanced` | 淘宝高级搜索（支持价格区间、发货地等筛选） | `--keyword` | 未单独声明 |
| `detail` | 获取淘宝商品详情（支持 URL 或商品 ID） | — | 未单独声明 |
| `item-detail` | 获取商品完整详情（包含 SKU、评价统计、优惠信息） | `--item-id` | 未单独声明 |
| `reviews` | 获取淘宝商品评价（支持类型筛选、追评、媒体筛选） | — | 未单独声明 |
| `shop` | 获取淘宝店铺信息（支持店铺 URL 或 ID） | — | 未单独声明 |
| `seller-items` | 获取店铺商品列表 | `--shop-id` | 未单独声明 |
| `coupons` | 获取商品优惠券信息 | `--item-id` | 未单独声明 |
| `update-profile` | 更新淘宝店铺信息（卖家功能） | — | 未单独声明 |
| `search-image` | 淘宝图片搜索 | `--query` | 未单独声明 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema taobao --json
xbrowser taobao login --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

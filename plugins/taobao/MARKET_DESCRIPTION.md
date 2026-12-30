# 淘宝

> 淘宝 - 商品搜索、详情、店铺、评价与优惠券采集（需登录态）

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `cookies`。

## 命令

- `login` 登录淘宝（扫码 / 账号密码），支持登录态检测与状态保存
- `search` 搜索淘宝商品（DOM + 网络拦截双模式）。必填参数为 `--query`
- `search-advanced` 淘宝高级搜索（支持价格区间、发货地等筛选）。必填参数为 `--keyword`
- `detail` 获取淘宝商品详情（支持 URL 或商品 ID）
- `item-detail` 获取商品完整详情（包含 SKU、评价统计、优惠信息）。必填参数为 `--item-id`
- `reviews` 获取淘宝商品评价（支持类型筛选、追评、媒体筛选）
- `shop` 获取淘宝店铺信息（支持店铺 URL 或 ID）
- `seller-items` 获取店铺商品列表。必填参数为 `--shop-id`
- `coupons` 获取商品优惠券信息。必填参数为 `--item-id`
- `update-profile` 更新淘宝店铺信息（卖家功能）
- `search-image` 淘宝图片搜索。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema taobao --json
xbrowser taobao login --help
```
<!-- /xbrowser:commands -->

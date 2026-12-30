# 闲鱼商品

按关键词查找二手商品，使用商品 ID 查看详情。

## 使用示例

示例仅检索商品。`order` 涉及订单操作，请先核对商品、价格和收货信息，避免用它做可用性测试。

```sh
xbrowser goofish search --keyword "机械键盘" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search` 搜索闲鱼商品并切换排序。必填参数为 `--keyword`
- `detail` 打开闲鱼商品详情页。必填参数为 `--item-id`
- `order` 打开闲鱼下单页面（不含付款，需人工完成）。必填参数为 `--item-id`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema goofish --json
xbrowser goofish search --help
```
<!-- /xbrowser:commands -->

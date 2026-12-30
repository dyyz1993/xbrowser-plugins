# 京东图片搜索

检索京东的商品图片，快速比较同类商品的外观和款式。

## 使用示例

图片可能对应不同规格，购买前请核对商品详情、型号和实时价格。

```sh
xbrowser jd search-image --query "折叠台灯" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` 京东商品图片搜索 - 搜索京东商品图片。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema jd --json
xbrowser jd search-image --help
```
<!-- /xbrowser:commands -->

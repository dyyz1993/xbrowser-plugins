# Booking.com 酒店

按目的地找住宿，比较搜索页上的名称、评分和价格。

## 使用示例

可用 `--checkin` 和 `--checkout` 限定日期。税费、房型和可订状态请在预订页确认。

```sh
xbrowser booking search --destination Tokyo --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search` 搜索 Booking.com 酒店，返回名称/评分/价格。必填参数为 `--destination`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema booking --json
xbrowser booking search --help
```
<!-- /xbrowser:commands -->

## 代码来源

[OpenCLI](https://github.com/jackwener/OpenCLI) 迁移提交 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 只创建了站点框架。首批命令在 [068e371](https://github.com/dyyz1993/xbrowser-plugins/commit/068e3714704d2e3f55575feb682c5636801f8a24) 中加入。保留上游 Apache-2.0 许可和署名，XBrowser 自有部分采用 MIT。详见包内 `NOTICE` 和 `LICENSE`。

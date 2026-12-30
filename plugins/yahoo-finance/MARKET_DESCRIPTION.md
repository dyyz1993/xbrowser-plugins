# Yahoo Finance 行情

按证券代码查询交易价格和市场信息，便于核对报价。

## 使用示例

请核对交易所、计价货币和报价时间。显示的价格可能有延迟。

```sh
xbrowser yahoo-finance quote --symbol AAPL
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `quote` Get stock quote from Yahoo Finance。必填参数为 `--symbol`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema yahoo-finance --json
xbrowser yahoo-finance quote --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

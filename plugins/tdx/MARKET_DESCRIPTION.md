# A 股行情查询

按带交易所前缀的股票代码，通过新浪财经行情接口查询 A 股报价。

## 使用示例

股票代码请标明沪深市场。请同时核对行情时间和停牌状态，数据可能延迟。

```sh
xbrowser tdx quote --symbol sh600519
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `quote` 获取 A 股实时行情（通过新浪财经 API）。必填参数为 `--symbol`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema tdx --json
xbrowser tdx quote --help
```
<!-- /xbrowser:commands -->

## 代码来源

[OpenCLI](https://github.com/jackwener/OpenCLI) 迁移提交 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 只创建了站点框架。首批命令在 [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) 中加入。保留上游 Apache-2.0 许可和署名，XBrowser 自有部分采用 MIT。详见包内 `NOTICE` 和 `LICENSE`。

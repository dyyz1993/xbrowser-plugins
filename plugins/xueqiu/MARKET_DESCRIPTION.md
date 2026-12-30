# 雪球行情

按股票代码读取报价，或查看热门股票信息。

## 使用示例

不同交易所的代码前缀和交易时间不同。行情可能延迟，站点也可能要求登录。

```sh
xbrowser xueqiu quote --symbol SH600519
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `quote` 获取股票实时行情（A股/港股/美股）。必填参数为 `--symbol`
- `hot` 雪球热门股票

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema xueqiu --json
xbrowser xueqiu quote --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

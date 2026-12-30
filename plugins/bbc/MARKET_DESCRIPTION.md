# BBC 新闻

通过 NewsAPI 读取 BBC News 头条，返回标题、摘要、日期和原文链接。

## 使用示例

需在本地安全配置 `NEWSAPI_KEY`，无需 BBC 网站账号。额度与内容范围取决于 NewsAPI 套餐。

```sh
xbrowser bbc news --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `env-secrets`、`network`。

## 命令

- `news` Get BBC News headlines

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema bbc --json
xbrowser bbc news --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

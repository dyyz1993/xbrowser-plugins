# 同花顺热股

查看同花顺热股榜并限制返回条数，记录市场关注度变化。

## 使用示例

榜单随时间改变，热度本身不能说明投资收益或风险。

```sh
xbrowser ths hot-rank --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `hot-rank` 同花顺热股榜

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema ths --json
xbrowser ths hot-rank --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

# Apple 播客

按主题查找播客，或用 `top` 浏览榜单，整理下一期收听清单。

## 使用示例

搜索范围和榜单受地区影响。播放与订阅请在播客应用中完成。

```sh
xbrowser apple-podcasts search --query "design history" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `search` Search Apple Podcasts。必填参数为 `--query`
- `top` Get top podcasts from Apple Podcasts

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema apple-podcasts --json
xbrowser apple-podcasts search --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

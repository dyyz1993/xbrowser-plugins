# Steam

> Steam 游戏评论抓取 — 通过 Review API 批量获取所有语言评论

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `reviews` 抓取 Steam 游戏的全部评论（cursor 分页，100/页）。必填参数为 `--app-id`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema steam --json
xbrowser steam reviews --help
```
<!-- /xbrowser:commands -->

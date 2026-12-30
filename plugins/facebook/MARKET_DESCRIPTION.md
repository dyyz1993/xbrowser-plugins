# Facebook图片搜索

查找 Facebook 上当前账号可见的图片，也能在登录后操作帖子。

## 使用示例

发帖、点赞、评论和分享会改变账号状态或公开内容。示例只做图片检索。

```sh
xbrowser facebook search-image --query "urban garden" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Facebook 图片搜索 - 搜索 Facebook 中的公开图片。必填参数为 `--query`
- `post` 在 Facebook 发布状态更新。必填参数为 `--text`
- `like` 点赞指定帖子。必填参数为 `--post-url`
- `comment` 评论指定帖子。必填参数为 `--post-url`、`--text`
- `share` 分享指定帖子。必填参数为 `--post-url`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema facebook --json
xbrowser facebook search-image --help
```
<!-- /xbrowser:commands -->

# Reddit图片搜索

从 Reddit 的图片帖中查找参考，也支持登录后的发帖与社区互动。

## 使用示例

发帖、评论、投票和订阅都会改变账号状态。示例只检索图片。

```sh
xbrowser reddit search-image --query "woodworking" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Reddit 图片搜索 - 搜索 Reddit 中的图片帖子。必填参数为 `--query`
- `post` 在 Reddit 提交文本帖子。必填参数为 `--title`
- `comment` 评论指定帖子。必填参数为 `--post-url`、`--text`
- `vote` 对指定帖子进行投票（上投票/下投票）。必填参数为 `--post-url`、`--direction`
- `subscribe` 订阅指定 subreddit。必填参数为 `--subreddit`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema reddit --json
xbrowser reddit search-image --help
```
<!-- /xbrowser:commands -->

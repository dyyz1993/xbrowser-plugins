# Tumblr图片搜索

搜索 Tumblr 上的图片内容，便于发现同一主题下的速写与创作。

## 使用示例

转发链中的账号未必是原作者，转载请核实出处。

```sh
xbrowser tumblr search-image --query "urban sketching" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Tumblr 图片搜索 - 搜索 Tumblr 上的图片内容。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema tumblr --json
xbrowser tumblr search-image --help
```
<!-- /xbrowser:commands -->

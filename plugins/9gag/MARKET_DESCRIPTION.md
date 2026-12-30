# 9GAG图片搜索

从 9GAG 查找带图帖子，用于了解一个主题下的社区讨论。

## 使用示例

同一图片可能被多次转载，请在引用前查找原作者。

```sh
xbrowser 9gag search-image --query "cats" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` 9GAG 图片搜索 - 搜索 9GAG 上的搞笑图片和梗图。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema 9gag --json
xbrowser 9gag search-image --help
```
<!-- /xbrowser:commands -->

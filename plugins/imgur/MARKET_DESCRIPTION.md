# Imgur图片搜索

从 Imgur 搜索带图内容，用于浏览手作、摄影等主题的社区分享。

## 使用示例

同一帖子可能包含整组图片，引用时请核对上下文和作者。

```sh
xbrowser imgur search-image --query "woodworking" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Imgur 图片搜索 - 搜索 Imgur 上的图片。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema imgur --json
xbrowser imgur search-image --help
```
<!-- /xbrowser:commands -->

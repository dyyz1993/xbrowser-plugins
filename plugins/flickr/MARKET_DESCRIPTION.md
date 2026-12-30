# Flickr图片搜索

检索 Flickr 摄影作品，比较不同地点的景色和构图。

## 使用示例

每张照片的授权可能不同，使用前请逐张核对许可与署名。

```sh
xbrowser flickr search-image --query "coastal path" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Search images on Flickr。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema flickr --json
xbrowser flickr search-image --help
```
<!-- /xbrowser:commands -->

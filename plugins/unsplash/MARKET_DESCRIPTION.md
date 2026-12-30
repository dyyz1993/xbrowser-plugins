# Unsplash图片搜索

从 Unsplash 搜索摄影作品，用于文章题图或场景参考。

## 使用示例

选图后请到原始照片页确认作者、许可和可用尺寸。

```sh
xbrowser unsplash search-image --query "reading room" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Search Unsplash photos with metadata。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema unsplash --json
xbrowser unsplash search-image --help
```
<!-- /xbrowser:commands -->

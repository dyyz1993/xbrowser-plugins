# DeviantArt图片搜索

搜索 DeviantArt 上的插画与数字艺术作品，比较同一题材的表现手法。

## 使用示例

部分作品只对登录用户可见，使用作品前请核对作者声明。

```sh
xbrowser deviantart search-image --query "botanical drawing" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Search images on DeviantArt。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema deviantart --json
xbrowser deviantart search-image --help
```
<!-- /xbrowser:commands -->

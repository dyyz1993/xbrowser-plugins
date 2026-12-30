# Pexels图片搜索

按关键词查找 Pexels 摄影素材，为文章或演示筛选配图。

## 使用示例

实际使用时请确认素材许可，尤其留意可识别的人物和品牌。

```sh
xbrowser pexels search-image --query "morning light" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Search Pexels photos with metadata。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema pexels --json
xbrowser pexels search-image --help
```
<!-- /xbrowser:commands -->

# Behance图片搜索

从 Behance 设计项目里搜集书籍、品牌或排版的视觉参考。

## 使用示例

缩略图仅展示项目的一部分，完整设计说明和作者信息请到项目页查看。

```sh
xbrowser behance search-image --query "book design" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Search images on Behance。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema behance --json
xbrowser behance search-image --help
```
<!-- /xbrowser:commands -->

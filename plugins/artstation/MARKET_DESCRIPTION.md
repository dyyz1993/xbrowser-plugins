# ArtStation图片搜索

按关键词检索 ArtStation 的作品，用于整理场景设计和概念美术参考。

## 使用示例

同一项目可能包含多幅作品，引用时请确认项目页和创作者的署名要求。

```sh
xbrowser artstation search-image --query "environment concept" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Search images on ArtStation。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema artstation --json
xbrowser artstation search-image --help
```
<!-- /xbrowser:commands -->

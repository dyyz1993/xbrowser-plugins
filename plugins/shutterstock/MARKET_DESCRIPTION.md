# Shutterstock图片搜索

检索 Shutterstock 的图库素材，初选背景与插画。

## 使用示例

请核对素材的授权等级和使用范围，预览图可能带水印。

```sh
xbrowser shutterstock search-image --query "abstract paper" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Shutterstock image search。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema shutterstock --json
xbrowser shutterstock search-image --help
```
<!-- /xbrowser:commands -->

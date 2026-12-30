# Getty Images图片搜索

查找 Getty Images 图库中的主题图片，方便编辑团队初选配图。

## 使用示例

选用前请确认编辑用途、地域、期限和授权价格，预览图不能代替授权原图。

```sh
xbrowser gettyimages search-image --query "city skyline" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Getty Images image search。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema gettyimages --json
xbrowser gettyimages search-image --help
```
<!-- /xbrowser:commands -->

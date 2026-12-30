# 全景网图片搜索

在全景网检索创意和商业图片，按场景挑选候选素材。

## 使用示例

请在详情页核对商业用途、使用期限和分辨率限制。

```sh
xbrowser quanjing search-image --query "城市通勤" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` 全景网图片搜索 - 搜索创意素材图片。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema quanjing --json
xbrowser quanjing search-image --help
```
<!-- /xbrowser:commands -->

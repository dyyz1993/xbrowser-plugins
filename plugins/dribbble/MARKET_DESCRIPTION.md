# Dribbble图片搜索

查找 Dribbble 上的界面设计作品，便于比较移动导航、图标和交互细节。

## 使用示例

展示图可能是概念稿，请到作品页确认是否提供可用的设计文件。

```sh
xbrowser dribbble search-image --query "mobile navigation" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Search images on Dribbble。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema dribbble --json
xbrowser dribbble search-image --help
```
<!-- /xbrowser:commands -->

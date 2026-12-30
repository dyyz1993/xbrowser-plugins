# 内容草稿与封面

查看内置案例，为不同平台生成内容草稿或标题封面。

## 使用示例

示例仅列出案例。生成草稿和封面前请核对本地输出位置，发布前自行审阅内容。

```sh
xbrowser content cases
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `filesystem-write`、`filesystem-read`。

## 命令

- `cases` 列出内置推广 case（标题/语言/平台/建议命令）
- `draft` 把内置 case 渲染成可发布的 Markdown 文章（替换 {{VAR}}，输出平台建议命令）。必填参数为 `--case`
- `cover` 用浏览器自渲染 OG 封面图（自举演示：xbrowser 自己给自己画封面）。必填参数为 `--title`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema content --json
xbrowser content cases --help
```
<!-- /xbrowser:commands -->

# Dev.to

> Dev.to SEO 外链 - 开发者社区 (DA 51, UGC/nofollow, 高流量)

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-read`。

## 命令

- `login` 登录 Dev.to（GitHub OAuth / 邮箱）
- `publish` 在 Dev.to 发布文章（Markdown，含外链）。必填参数为 `--title`
- `draft` 在 Dev.to 保存草稿。必填参数为 `--title`、`--content`
- `update-profile` 更新 Dev.to 个人资料（添加外链）。必填参数为 `--url`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema devto --json
xbrowser devto login --help
```
<!-- /xbrowser:commands -->

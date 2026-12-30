# Hashnode

> Hashnode SEO 外链 - 开发者博客平台 (DA 80+, 自定义域名 dofollow)

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `login` 登录 Hashnode（GitHub / Google / 邮箱）
- `publish` 在 Hashnode 发布文章（含外链）。必填参数为 `--title`、`--content`
- `draft` 在 Hashnode 保存草稿。必填参数为 `--title`、`--content`
- `update-profile` 更新 Hashnode 个人资料（添加外链）。必填参数为 `--url`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema hashnode --json
xbrowser hashnode login --help
```
<!-- /xbrowser:commands -->

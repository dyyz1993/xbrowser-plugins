# WordPress

> WordPress.com SEO 外链 - 博客平台 (DA 93, dofollow)

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `login` 登录 WordPress.com
- `publish` 在 WordPress.com 发布文章（dofollow 外链）。必填参数为 `--title`、`--content`
- `draft` 在 WordPress.com 保存草稿。必填参数为 `--title`、`--content`
- `update-profile` 更新 WordPress.com 个人资料（添加外链）。必填参数为 `--url`
- `create-page` 在 WordPress.com 创建静态页面（dofollow 外链）。必填参数为 `--title`、`--content`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema wordpress --json
xbrowser wordpress login --help
```
<!-- /xbrowser:commands -->

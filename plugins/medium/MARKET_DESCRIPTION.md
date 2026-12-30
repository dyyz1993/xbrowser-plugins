# Medium

> Medium SEO 外链 - 内容平台 (DA 96, nofollow, 241M 月流量)

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `login` 登录 Medium（Google / 邮箱）
- `publish` 在 Medium 发布文章（含外链）。必填参数为 `--title`、`--content`
- `draft` 在 Medium 保存草稿。必填参数为 `--title`、`--content`
- `import` 在 Medium 导入文章（设置 canonical URL）。必填参数为 `--url`
- `update-profile` 更新 Medium 个人资料（添加外链）。必填参数为 `--url`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema medium --json
xbrowser medium login --help
```
<!-- /xbrowser:commands -->

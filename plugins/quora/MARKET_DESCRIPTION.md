# Quora

> Quora SEO 外链 - 问答平台 (DA 92, nofollow, 136M 月流量)

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `login` 登录 Quora（Google / 邮箱）
- `answer` 回答问题（含外链）。必填参数为 `--question-url`、`--content`
- `publish` 创建 Quora 文章（Space 帖子）。必填参数为 `--title`、`--content`
- `publish-article` （已弃用别名，请用 publish）创建 Quora 文章（Space 帖子）。必填参数为 `--title`、`--content`
- `update-profile` 更新 Quora 个人资料（添加外链）。必填参数为 `--url`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema quora --json
xbrowser quora login --help
```
<!-- /xbrowser:commands -->

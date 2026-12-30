# Blogger

> Blogger.com SEO 外链 - Google 免费博客平台 (DA 89, dofollow)

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `login` 登录 Blogger（Google 账号）
- `create-blog` 创建新的 Blogger 博客。必填参数为 `--title`、`--address`
- `publish` 在 blogger 发布文章（自动填标题正文 + 提交）。必填参数为 `--title`
- `update-profile` 更新 Blogger 个人资料（添加外链）。必填参数为 `--url`
- `draft` 在 blogger 编辑器填入文章（自动保存草稿，不发布）。必填参数为 `--title`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema blogger --json
xbrowser blogger login --help
```
<!-- /xbrowser:commands -->

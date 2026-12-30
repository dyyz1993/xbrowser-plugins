# CSDN

> CSDN SEO 外链 - 中文技术平台 (DA 80+, 百度排名 #1)

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `shell`、`filesystem-read`、`network`。

## 命令

- `login` 登录 CSDN（GitHub / 邮箱 / 手机号）
- `publish` 在 CSDN 发布博客文章（含外链）。必填参数为 `--title`
- `draft` 发草稿到 CSDN MD 编辑器（含横版配图直传；草稿先行，不自动发布）。必填参数为 `--title`
- `update-profile` 更新 CSDN 个人资料（添加外链）。必填参数为 `--url`
- `fetch-articles` 获取 CSDN 用户文章列表或搜索文章

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema csdn --json
xbrowser csdn login --help
```
<!-- /xbrowser:commands -->

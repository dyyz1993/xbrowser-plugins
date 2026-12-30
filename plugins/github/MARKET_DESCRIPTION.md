# GitHub

> GitHub SEO 外链 - Profile / README / Gist

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `env-secrets`、`network`。

## 命令

- `update-profile` 更新 GitHub 个人资料页（Bio、网站、公司等）
- `add-social-link` 添加社交链接到 GitHub Profile。必填参数为 `--url`
- `create-gist` 创建 GitHub Gist（带外链）。必填参数为 `--content`
- `get-profile` 获取 GitHub 用户 Profile 信息
- `create-repo` 创建 GitHub 仓库。必填参数为 `--name`
- `edit-readme` 编辑 GitHub 仓库的 README.md 文件。必填参数为 `--repo`、`--content`
- `review-deployment` 审批或拒绝 GitHub Actions 环境部署（无需 GitHub 网页登录）。必填参数为 `--repo`、`--run-id`、`--environment`、`--state`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema github --json
xbrowser github update-profile --help
```
<!-- /xbrowser:commands -->

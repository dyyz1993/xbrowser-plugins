# XBrowser GitHub 插件

## 插件简介

XBrowser GitHub插件用于GitHub SEO 外链 - Profile / README / Gist。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/github` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `env-secrets`、`network`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `update-profile` | 更新 GitHub 个人资料页（Bio、网站、公司等） | — | 未单独声明 |
| `add-social-link` | 添加社交链接到 GitHub Profile | `--url` | 未单独声明 |
| `create-gist` | 创建 GitHub Gist（带外链） | `--content` | 未单独声明 |
| `get-profile` | 获取 GitHub 用户 Profile 信息 | — | 未单独声明 |
| `create-repo` | 创建 GitHub 仓库 | `--name` | 未单独声明 |
| `edit-readme` | 编辑 GitHub 仓库的 README.md 文件 | `--repo`、`--content` | 未单独声明 |
| `review-deployment` | 审批或拒绝 GitHub Actions 环境部署（无需 GitHub 网页登录） | `--repo`、`--run-id`、`--environment`、`--state` | 未单独声明 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema github --json
xbrowser github update-profile --help
```
<!-- /xbrowser:commands -->

## Actions 部署审批

```sh
xbrowser github review-deployment --help
```

审批会改变 GitHub 仓库状态。此命令使用 GitHub API，需由有权限的操作者提供 `GITHUB_TOKEN`，无需登录 GitHub 网页。先在 GitHub 确认仓库、运行编号和目标环境，再选择 `approved` 或 `rejected`。不要把令牌写在文档或命令历史中。

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

# 插件市场投稿

在命令行核对市场账号，登录后把本地插件目录打包并提交审核。

## 使用示例

示例只检查登录状态。请使用环境变量管理凭据，确保目标市场可信。执行 `publish` 前请核对包内文件和版本。

```sh
xbrowser marketplace status
```

## 访问说明

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `shell`、`env-secrets`、`filesystem-read`、`network`。

## 命令

- `login` 验证并保存市场令牌，或使用邮箱和环境变量中的密码登录
- `status` 查看 Marketplace 登录状态
- `publish` 打包插件目录并提交到市场审核。必填参数为 `--directory`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema marketplace --json
xbrowser marketplace login --help
```
<!-- /xbrowser:commands -->

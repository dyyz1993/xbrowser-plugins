# Backlink Auto

> 自动注册+提交外链（CDP安全模式，逐站执行）

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `shell`、`env-secrets`、`filesystem-write`、`filesystem-read`。

## 命令

- `run` 逐个站点自动注册并提交外链（CDP安全模式）
- `sms` 读取最新短信验证码
- `read-email` 从163网页邮箱读取验证码。必填参数为 `--from`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema backlink-auto --json
xbrowser backlink-auto run --help
```
<!-- /xbrowser:commands -->

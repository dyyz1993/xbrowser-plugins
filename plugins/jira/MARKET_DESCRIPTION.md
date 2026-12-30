# Jira 事项

用 JQL 检索团队事项，或按事项编号查看状态、经办人和优先级。

## 使用示例

请在本地成对配置 `ATLASSIAN_DOMAIN` 和 `ATLASSIAN_AUTHORIZATION`。只填实际的 `*.atlassian.net` 团队主机名和完整授权头值，使用只读权限。默认查询近 30 天创建的事项。

```sh
xbrowser jira issues --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `env-secrets`、`network`。

## 命令

- `issues` 搜索 Jira Issues (JQL)
- `issue` 获取单个 Jira Issue 详情。必填参数为 `--key`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema jira --json
xbrowser jira issues --help
```
<!-- /xbrowser:commands -->

## 代码来源

[OpenCLI](https://github.com/jackwener/OpenCLI) 迁移提交 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 只创建了站点框架。首批命令在 [a72da9d](https://github.com/dyyz1993/xbrowser-plugins/commit/a72da9d090c91905e85262b926f66bac8ec15d07) 中加入。保留上游 Apache-2.0 许可和署名，XBrowser 自有部分采用 MIT。详见包内 `NOTICE` 和 `LICENSE`。

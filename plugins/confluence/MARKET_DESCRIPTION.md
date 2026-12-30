# Confluence 页面

在授权的团队空间浏览页面、按关键词检索文档，返回标题和页面链接。

## 使用示例

通过本地环境成对配置 `ATLASSIAN_DOMAIN` 和 `ATLASSIAN_AUTHORIZATION`。域名只填团队的 `*.atlassian.net` 主机名，凭据填写完整授权头值。请使用只读权限，切勿把凭据写进命令或分享结果。

```sh
xbrowser confluence pages --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `env-secrets`、`network`。

## 命令

- `pages` 列出 Confluence 页面
- `search` 搜索 Confluence 内容。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema confluence --json
xbrowser confluence pages --help
```
<!-- /xbrowser:commands -->

## 代码来源

[OpenCLI](https://github.com/jackwener/OpenCLI) 迁移提交 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 只创建了站点框架。首批命令在 [a72da9d](https://github.com/dyyz1993/xbrowser-plugins/commit/a72da9d090c91905e85262b926f66bac8ec15d07) 中加入。保留上游 Apache-2.0 许可和署名，XBrowser 自有部分采用 MIT。详见包内 `NOTICE` 和 `LICENSE`。

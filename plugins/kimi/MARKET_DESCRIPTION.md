# Kimi 对话

在浏览器中向 Kimi 发送问题并等待回复。

## 使用示例

需要先在当前会话登录。消息会提交给 Kimi，可能写入历史记录或消耗额度，请避免输入敏感资料。

```sh
xbrowser kimi chat --message "请用一句话解释月相"
```

## 访问说明

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `chat` 发送消息并等待 Kimi 回复。必填参数为 `--message`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema kimi --json
xbrowser kimi chat --help
```
<!-- /xbrowser:commands -->

## 代码来源

[OpenCLI](https://github.com/jackwener/OpenCLI) 迁移提交 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 只创建了站点框架。首批命令在 [4195bca](https://github.com/dyyz1993/xbrowser-plugins/commit/4195bca96b5e5e4dec17db7e6e24c35392c85899) 中加入。保留上游 Apache-2.0 许可和署名，XBrowser 自有部分采用 MIT。详见包内 `NOTICE` 和 `LICENSE`。

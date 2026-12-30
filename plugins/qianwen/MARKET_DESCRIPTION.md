# 通义千问

> 通义千问 (Qianwen) — 会话管理、消息发送、附件上传

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `list` 列出所有历史会话
- `new` 创建新的空白对话
- `open` 通过标题打开指定会话（模糊匹配）。必填参数为 `--title`
- `chat` 发送消息并等待 AI 回复。必填参数为 `--message`
- `attach` 上传附件（图片或文件）

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema qianwen --json
xbrowser qianwen list --help
```
<!-- /xbrowser:commands -->

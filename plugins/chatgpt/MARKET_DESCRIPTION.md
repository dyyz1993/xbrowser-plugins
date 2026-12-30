# ChatGPT

> ChatGPT AI 助手 — 会话管理、消息发送、附件上传、联网搜索

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `network`。

## 命令

- `list` 列出所有历史会话
- `new` 创建新的空白对话
- `open` 通过标题打开指定会话（模糊匹配）。必填参数为 `--title`
- `chat` 发送消息并等待 AI 回复。必填参数为 `--message`
- `attach` 发送附件（图片/文件/URL）。必填参数为 `--type`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema chatgpt --json
xbrowser chatgpt list --help
```
<!-- /xbrowser:commands -->

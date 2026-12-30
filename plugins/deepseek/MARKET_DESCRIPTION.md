# DeepSeek

> DeepSeek 聊天助手 — 会话管理、消息发送、模式切换、附件上传

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `network`。

## 命令

- `list` 列出所有历史会话
- `new` 创建新的空白对话
- `open` 通过标题打开指定会话（模糊匹配）。必填参数为 `--title`
- `chat` 发送消息并等待 AI 回复。必填参数为 `--message`
- `mode` 切换快速模式/专家模式。必填参数为 `--mode`
- `think` 切换深度思考模式。必填参数为 `--state`
- `search` 切换智能搜索（联网搜索）。必填参数为 `--state`
- `attach` 发送附件（图片/文件/URL）。必填参数为 `--type`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema deepseek --json
xbrowser deepseek list --help
```
<!-- /xbrowser:commands -->

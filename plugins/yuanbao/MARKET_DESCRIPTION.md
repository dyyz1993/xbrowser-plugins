# 腾讯元宝

> 腾讯元宝 (Yuanbao) — 会话管理、消息发送、附件上传

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-write`、`network`。

## 命令

- `list` 列出所有历史会话
- `new` 创建新的空白对话
- `open` 通过标题打开指定会话（模糊匹配）。必填参数为 `--title`
- `chat` 发送消息并等待 AI 回复，支持文件上传。必填参数为 `--message`
- `attach` 上传附件到当前对话
- `image` AI Image Generation。必填参数为 `--prompt`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema yuanbao --json
xbrowser yuanbao list --help
```
<!-- /xbrowser:commands -->

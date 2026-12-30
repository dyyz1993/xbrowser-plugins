# Udio

> Udio AI 音乐生成 — 音乐创作、Credits 查询、歌曲库管理、hCaptcha 处理

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-write`、`network`。

## 命令

- `create` 在 Udio 上生成音乐。支持自定义 prompt、歌词、风格、纯音乐模式。含 hCaptcha 自动检测。必填参数为 `--prompt`
- `status` 检查 Udio 最新歌曲生成状态（被动拦截 API 数据）
- `result` 获取 Udio 最新生成的音乐音频 URL
- `library` 查看 Udio 歌曲库/创作历史
- `billing` 查询 Udio Credits 使用情况和订阅状态
- `download` 下载音乐到本地（返回 curl 命令或直接下载）。必填参数为 `--url`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema udio --json
xbrowser udio create --help
```
<!-- /xbrowser:commands -->

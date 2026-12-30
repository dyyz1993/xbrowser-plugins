# Mureka

> Mureka AI 音乐生成 — 聊天式音乐创作、积分查询、歌曲管理

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-write`、`network`。

## 命令

- `create` 在 Mureka 上创建音乐。支持简易/自定义/配乐模式，--wait 同步等待结果。必填参数为 `--prompt`
- `status` 检查当前音乐生成状态
- `result` 获取最新生成的音乐音频 URL（被动拦截页面数据）
- `library` 查看已创作的歌曲列表
- `billing` 查询 Mureka 积分余额、免费试用次数、可用模型
- `download` 下载音乐到本地（返回 curl 命令或直接下载）。必填参数为 `--url`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema mureka --json
xbrowser mureka create --help
```
<!-- /xbrowser:commands -->

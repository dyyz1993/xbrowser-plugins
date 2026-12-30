# Suno

> Suno AI 音乐生成 — 音乐创作、自定义歌词/风格、同步/异步生成

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `create` 在 Suno 上生成音乐。传 --prompt/--lyric 填入描述，--style 点击风格标签，--instrumental 切换纯音乐。--wait 同步等待结果
- `status` 检查当前页面音乐生成状态（被动拦截 feed 数据）
- `result` 获取最新生成的音乐音频 URL（被动拦截页面 feed 数据）
- `library` 查看 Suno 创作历史/歌曲列表

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema suno --json
xbrowser suno create --help
```
<!-- /xbrowser:commands -->

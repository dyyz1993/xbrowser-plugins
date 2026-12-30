# XBrowser Udio 插件

## 插件简介

XBrowser Udio插件用于Udio AI 音乐生成 — 音乐创作、Credits 查询、歌曲库管理、hCaptcha 处理。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/udio` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-write`、`network`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `create` | 在 Udio 上生成音乐。支持自定义 prompt、歌词、风格、纯音乐模式。含 hCaptcha 自动检测 | `--prompt` | 未单独声明 |
| `status` | 检查 Udio 最新歌曲生成状态（被动拦截 API 数据） | — | 未单独声明 |
| `result` | 获取 Udio 最新生成的音乐音频 URL | — | 未单独声明 |
| `library` | 查看 Udio 歌曲库/创作历史 | — | 未单独声明 |
| `billing` | 查询 Udio Credits 使用情况和订阅状态 | — | 未单独声明 |
| `download` | 下载音乐到本地（返回 curl 命令或直接下载） | `--url` | 未单独声明 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema udio --json
xbrowser udio create --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

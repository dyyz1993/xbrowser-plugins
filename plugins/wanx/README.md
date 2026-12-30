# XBrowser 通义万相 插件

## 插件简介

XBrowser 通义万相插件用于万相(Wanx) AI 视频生成 — 文生视频、图生视频、签到、积分查询。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/wanx` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-write`、`filesystem-read`、`network`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `sign` | 万相签到；只调用已知的安全签到接口，不消费创作次数 | — | 未单独声明 |
| `balance` | 查询万相剩余创作次数/积分 | — | 未单独声明 |
| `video` | 生成万相视频，支持文生视频和图生视频（首帧/尾帧） | `--prompt` | 未单独声明 |
| `result` | 查询万相视频生成结果 | `--task-id` | 未单独声明 |
| `image` | 生成万相 2.7 Pro 图片；提交前检查灵感值 | `--prompt` | 未单独声明 |
| `image-result` | 查询万相图片任务并下载结果 | `--task-id` | 未单独声明 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema wanx --json
xbrowser wanx sign --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

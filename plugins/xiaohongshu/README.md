# XBrowser 小红书 插件

## 插件简介

XBrowser 小红书插件用于小红书数据采集。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/xiaohongshu` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `detail` | 获取笔记详情（API 拦截） | `--note-id` | 需要 |
| `notes` | 采集用户笔记列表（API 拦截） | `--user-id` | 需要 |
| `profile` | 获取用户资料（API 拦截 + DOM 兜底） | `--user-id` | 需要 |
| `search` | 搜索笔记（API 拦截） | `--keyword` | 需要 |
| `comments` | 获取笔记评论（API 拦截） | `--note-id` | 需要 |
| `feed` | 获取首页推荐（API 拦截） | — | 需要 |
| `resolve-url` | 解析小红书短链 | `--url` | 未单独声明 |
| `search-image` | 小红书图片搜索 | `--query` | 未单独声明 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema xiaohongshu --json
xbrowser xiaohongshu detail --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

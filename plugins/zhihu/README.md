# XBrowser 知乎 插件

## 插件简介

XBrowser 知乎插件用于知乎 - 知识问答与内容采集 (DA 93)。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/zhihu` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-read`、`network`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `search` | 搜索知乎问题、回答、文章 | `--query` | 无需 |
| `trending` | 获取知乎热榜 | — | 无需 |
| `question` | 获取知乎问题及其回答 | `--url` | 可选 |
| `answer` | 回答知乎问题（支持外链） | `--url`、`--content` | 可选 |
| `publish` | 发布知乎专栏文章 — 导航到写文章页，填标题/正文并点击发布 | `--title` | 需要 |
| `article` | 在知乎发布文章（含外链） | `--title`、`--content` | 可选 |
| `chat` | 知乎知答 AI 搜索 — 支持思考模式选择和知识来源过滤，返回 AI 回复及引用来源 | `--query` | 需要 |
| `draft` | 保存文章草稿到知乎专栏（键盘流通路，强受控编辑器安全） | `--title` | 未单独声明 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema zhihu --json
xbrowser zhihu search --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

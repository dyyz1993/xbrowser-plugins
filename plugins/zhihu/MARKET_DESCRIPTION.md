# 知乎

> 知乎 - 知识问答与内容采集 (DA 93)

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-read`、`network`。

## 命令

- `search` 搜索知乎问题、回答、文章。必填参数为 `--query`
- `trending` 获取知乎热榜
- `question` 获取知乎问题及其回答。必填参数为 `--url`
- `answer` 回答知乎问题（支持外链）。必填参数为 `--url`、`--content`
- `publish` 发布知乎专栏文章 — 导航到写文章页，填标题/正文并点击发布。必填参数为 `--title`
- `article` 在知乎发布文章（含外链）。必填参数为 `--title`、`--content`
- `chat` 知乎知答 AI 搜索 — 支持思考模式选择和知识来源过滤，返回 AI 回复及引用来源。必填参数为 `--query`
- `draft` 保存文章草稿到知乎专栏（键盘流通路，强受控编辑器安全）。必填参数为 `--title`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema zhihu --json
xbrowser zhihu search --help
```
<!-- /xbrowser:commands -->

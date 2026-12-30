# 录制知识库

把会话录制整理成可复用的操作流程，查看、重建或重建索引。

## 使用示例

示例需要已有的 `mywork` 录制，关闭模型调用并预览结果。录制可能含个人信息，写入知识库前请检查内容。

```sh
xbrowser summarize summarize --session mywork --no-llm --dry-run
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `env-secrets`、`filesystem-write`、`filesystem-read`、`clipboard`。

## 命令

- `summarize` 读取一段录制，跑完整管线（切分→规则→渲染），沉淀/更新知识库。必填参数为 `--session`
- `list` 列出某站点知识库里已有的 flows。必填参数为 `--site`
- `show` 查看某站点某个 flow 的内容。必填参数为 `--site`、`--flow`
- `rebuild` 重新生成 INDEX/OUTLINE（flows 改了之后）。必填参数为 `--site`
- `reindex` 改版重建：二次录制对齐旧 flow，定位变化并就地标注。必填参数为 `--session`、`--site`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema summarize --json
xbrowser summarize summarize --help
```
<!-- /xbrowser:commands -->

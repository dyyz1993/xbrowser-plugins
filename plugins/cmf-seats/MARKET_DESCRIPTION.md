# CMF Seats

> 座椅CMF评论查询（颜色/材质/触感）

<!-- xbrowser:commands -->
插件未声明登录要求，使用前请确认各命令是否依赖登录状态。
作者声明的权限包括 `filesystem-read`。

## 命令

- `query` 查询指定车型的座椅CMF评论。必填参数为 `--car`
- `list` 列出所有支持的车型
- `stats` 统计CMF关键词频率

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema cmf-seats --json
xbrowser cmf-seats query --help
```
<!-- /xbrowser:commands -->

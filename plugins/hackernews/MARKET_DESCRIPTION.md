# Hacker News

浏览热门、新帖和问答，按关键词搜索，或按帖子编号阅读讨论。

## 使用示例

榜单持续变化，需要复查帖子时请保存编号并使用 `read` 命令。

```sh
xbrowser hackernews top --limit 5
```

## 如何判断站点变化

榜单和搜索接口的返回格式发生变化时，插件会报告 `RESPONSE_SCHEMA_MISMATCH`。正常的空结果和服务拒绝单独处理。用 `xbrowser plugin check hackernews --offline` 查看本机记录。

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `top` Hacker News top stories
- `new` Hacker News new stories
- `best` Hacker News best stories
- `ask` Hacker News Ask HN stories
- `show` Hacker News Show HN stories
- `jobs` Hacker News job stories
- `search` Search Hacker News stories by keyword (via Algolia)。必填参数为 `--query`
- `read` Read a Hacker News story/item by ID。必填参数为 `--id`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema hackernews --json
xbrowser hackernews top --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

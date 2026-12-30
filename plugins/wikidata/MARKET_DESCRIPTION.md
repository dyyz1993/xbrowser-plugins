# Wikidata 实体

按名称搜索结构化知识条目，再用实体编号读取详情。

## 使用示例

同名条目请按描述和 Q 编号区分，使用数据前请核查引用来源。

```sh
xbrowser wikidata search --query "Hangzhou" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `search` Search Wikidata entities。必填参数为 `--query`
- `entity` Get Wikidata entity details。必填参数为 `--id`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema wikidata --json
xbrowser wikidata search --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

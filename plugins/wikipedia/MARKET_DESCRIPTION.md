# 维基百科

搜索百科条目，按标题读取摘要或正文，也可浏览热门和随机条目。

## 使用示例

条目内容会随编辑变化，重要事实请回到引用来源核实。

```sh
xbrowser wikipedia search --query "solar eclipse" --limit 5
```

## 如何判断站点变化

搜索接口的返回格式发生变化时，插件会报告 `RESPONSE_SCHEMA_MISMATCH`。正常的空结果和服务拒绝单独处理。用 `xbrowser plugin check wikipedia --offline` 查看本机记录。

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `search` Search Wikipedia articles。必填参数为 `--query`
- `summary` Get Wikipedia article summary。必填参数为 `--title`
- `page` Get full Wikipedia page content。必填参数为 `--title`
- `random` Get random Wikipedia article summary
- `trending` Get most viewed Wikipedia articles for a given day

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema wikipedia --json
xbrowser wikipedia search --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

# arXiv 论文

按关键词搜索预印本，随后用论文编号查看详情，或按分类浏览最近更新。

## 使用示例

引用时请核对论文编号与修订版本。预印本可能尚未完成同行评议。

```sh
xbrowser arxiv search --query "graph neural networks" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `search` Search arXiv papers by keyword。必填参数为 `--query`
- `paper` Get arXiv paper details by ID。必填参数为 `--id`
- `recent` Get recent arXiv papers by category

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema arxiv --json
xbrowser arxiv search --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

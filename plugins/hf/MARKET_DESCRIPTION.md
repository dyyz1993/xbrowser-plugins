# Hugging Face

按任务或名称在 Hugging Face 查找模型与数据集。

## 使用示例

搜索结果仅用于选型。使用前请检查模型卡、数据来源、授权及访问条件。

```sh
xbrowser hf models --query "sentence-transformers" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `models` Search Hugging Face models。必填参数为 `--query`
- `datasets` Search Hugging Face datasets。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema hf --json
xbrowser hf models --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

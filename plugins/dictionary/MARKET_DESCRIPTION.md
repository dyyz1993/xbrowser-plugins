# 英语词典

查询英文单词的释义、近义词和例句，可将三种结果组合成学习笔记。

## 使用示例

例句和近义词取决于词典收录情况，遇到多义词请按语境挑选词义。

```sh
xbrowser dictionary search --word resilient
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `search` Look up a word definition。必填参数为 `--word`
- `synonyms` Get synonyms for a word。必填参数为 `--word`
- `examples` Get example sentences for a word。必填参数为 `--word`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema dictionary --json
xbrowser dictionary search --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

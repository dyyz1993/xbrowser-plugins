# 豆瓣条目

按片名、书名或音乐关键词查找豆瓣条目，查看评分和详情链接。

## 使用示例

同名条目可能对应不同版本，可用 `movie`、`book` 或 `music` 选择分类。

```sh
xbrowser douban search --type book --keyword "城南旧事" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search` 搜索豆瓣电影、图书或音乐。必填参数为 `--keyword`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema douban --json
xbrowser douban search --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

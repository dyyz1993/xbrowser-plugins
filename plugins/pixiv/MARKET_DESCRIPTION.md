# pixiv 作品

按关键词查找插画和漫画，或查看站内趋势，整理作者与作品信息。

## 使用示例

站点可能要求登录。请按作品页说明获取许可并保留作者署名。

```sh
xbrowser pixiv search --query "水彩風景" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search` 搜索 Pixiv 插画/漫画，返回标题、作者、点赞数。必填参数为 `--query`
- `trending` 获取 Pixiv 每日/每周/每月排行榜

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema pixiv --json
xbrowser pixiv search --help
```
<!-- /xbrowser:commands -->

## 代码来源

[OpenCLI](https://github.com/jackwener/OpenCLI) 迁移提交 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 只创建了站点框架。首批命令在 [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) 中加入。保留上游 Apache-2.0 许可和署名，XBrowser 自有部分采用 MIT。详见包内 `NOTICE` 和 `LICENSE`。

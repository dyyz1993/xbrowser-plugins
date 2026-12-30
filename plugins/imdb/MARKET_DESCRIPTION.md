# IMDb 影视资料

搜索电影、剧集或按条目链接查看详情，整理片名、年份和评分。

## 使用示例

同名作品可按年份和详情链接区分。评分来自页面当时的展示值。

```sh
xbrowser imdb search --query "Inception" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search` 搜索 IMDb 电影/电视剧，返回标题、年份、评分、简介。必填参数为 `--query`
- `detail` 获取 IMDb 电影/电视剧详细信息 — 评分、剧情、演员表。必填参数为 `--url`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema imdb --json
xbrowser imdb search --help
```
<!-- /xbrowser:commands -->

## 代码来源

[OpenCLI](https://github.com/jackwener/OpenCLI) 迁移提交 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 只创建了站点框架。首批命令在 [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) 中加入。保留上游 Apache-2.0 许可和署名，XBrowser 自有部分采用 MIT。详见包内 `NOTICE` 和 `LICENSE`。

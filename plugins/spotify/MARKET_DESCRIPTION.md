# Spotify 音乐检索

按名称查找曲目、艺术家和专辑，整理音乐目录信息。

## 使用示例

目录会因地区和账号而变化，播放权限以 Spotify 页面为准。

```sh
xbrowser spotify search --query "jazz" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search` 搜索 Spotify 音乐，返回歌曲、艺术家、专辑信息。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema spotify --json
xbrowser spotify search --help
```
<!-- /xbrowser:commands -->

## 代码来源

[OpenCLI](https://github.com/jackwener/OpenCLI) 迁移提交 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 只创建了站点框架。首批命令在 [94be56b](https://github.com/dyyz1993/xbrowser-plugins/commit/94be56baa8ff82945610672643e7b6eaad75b109) 中加入。保留上游 Apache-2.0 许可和署名，XBrowser 自有部分采用 MIT。详见包内 `NOTICE` 和 `LICENSE`。

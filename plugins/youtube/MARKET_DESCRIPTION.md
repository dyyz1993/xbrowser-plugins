# YouTube 视频

按主题搜索视频，整理标题、频道、时长和观看链接。

## 使用示例

搜索范围会受地区和登录状态影响。播放和引用视频时请遵守原作者的授权要求。

```sh
xbrowser youtube search --query "urban gardening" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search` 搜索 YouTube 视频，返回标题/链接/频道/时长。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema youtube --json
xbrowser youtube search --help
```
<!-- /xbrowser:commands -->

## 代码来源

[OpenCLI](https://github.com/jackwener/OpenCLI) 迁移提交 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 只创建了站点框架。首批命令在 [b802e42](https://github.com/dyyz1993/xbrowser-plugins/commit/b802e425d322a331a28d9a084837eca9ab022474) 中加入。保留上游 Apache-2.0 许可和署名，XBrowser 自有部分采用 MIT。详见包内 `NOTICE` 和 `LICENSE`。

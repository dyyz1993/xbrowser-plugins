# 百度贴吧

浏览热帖榜，也可以指定吧名查看感兴趣社区的帖子。

## 使用示例

使用 `--name` 时请核对目标贴吧。帖子可能被编辑或删除，引用前请查看原帖。

```sh
xbrowser tieba hot --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `hot` 获取贴吧热帖

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema tieba --json
xbrowser tieba hot --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

# 页面截图对比

将当前页面截图与本地基准图比对，输出差异比例与阈值判断。

## 使用示例

先准备可信的 PNG 基准图，固定浏览器尺寸和缩放。请同时检查 `passed` 和返回提示，缺少基准图也会导致对比失败。

```sh
xbrowser diff diff --baseline ./baseline.png
```

## 访问说明

<!-- xbrowser:commands -->
插件未声明登录要求，使用前请确认各命令是否依赖登录状态。
作者声明的权限包括 `filesystem-write`、`filesystem-read`。

## 命令

- `diff` Compare current page screenshot against a baseline image for visual regression。必填参数为 `--baseline`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema diff --json
xbrowser diff diff --help
```
<!-- /xbrowser:commands -->

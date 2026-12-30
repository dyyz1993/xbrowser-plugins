# 页面断言

在当前页面检查标题、文本、元素数量或可见性，可在操作后验证页面状态。

## 使用示例

先在同一会话打开待测页。读取结果时检查 `passed` 和实际值，命令运行完成不代表断言通过。

```sh
xbrowser assert assert --type title --value "XBrowser"
```

## 访问说明

<!-- xbrowser:commands -->
插件未声明登录要求，使用前请确认各命令是否依赖登录状态。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `assert` Assert page state — check text, visibility, URL, title, element count。必填参数为 `--type`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema assert --json
xbrowser assert assert --help
```
<!-- /xbrowser:commands -->

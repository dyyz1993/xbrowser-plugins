# 页面测试步骤

在浏览器里顺序运行导航、交互和断言步骤，按步骤查看耗时及失败信息。

## 使用示例

示例只查看参数格式。执行 `--steps` 前请审阅每一步，测试可点击按钮、提交表单或执行脚本，建议使用隔离的测试账号。

```sh
xbrowser testsuite testsuite --help
```

## 访问说明

<!-- xbrowser:commands -->
插件未声明登录要求，使用前请确认各命令是否依赖登录状态。
作者声明的权限包括 `filesystem-write`。

## 命令

- `testsuite` Run a sequence of test steps (navigate + interact + assert) and report results。必填参数为 `--steps`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema testsuite --json
xbrowser testsuite testsuite --help
```
<!-- /xbrowser:commands -->

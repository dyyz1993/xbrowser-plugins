# Google 学术

查找特定课题的学术文献，帮助整理候选阅读清单。

## 使用示例

站点可能要求人工验证。引用前请通过出版方核实作者、年份和最终版本。

```sh
xbrowser google-scholar search --query "urban ecology" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `search` Search Google Scholar articles。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema google-scholar --json
xbrowser google-scholar search --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

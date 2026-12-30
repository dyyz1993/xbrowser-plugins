# Homebrew 软件包

在 Homebrew 目录中查找命令行工具和桌面应用，分别使用 `formula` 与 `cask`。

## 使用示例

示例只查询目录。安装前请核对包名、来源和系统版本要求。

```sh
xbrowser homebrew formula --query ripgrep --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `formula` Search Homebrew formulae
- `cask` Search Homebrew casks (GUI apps)

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema homebrew --json
xbrowser homebrew formula --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

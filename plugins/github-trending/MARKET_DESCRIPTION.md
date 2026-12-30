# GitHub 趋势

按编程语言和时间窗口浏览热门仓库，发现近期活跃的开源项目。

## 使用示例

切换 `daily`、`weekly`、`monthly` 可比较不同周期。选用项目时请另行核对许可证与维护状态。

```sh
xbrowser github-trending repos --language typescript --since weekly --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `repos` Get trending repositories on GitHub

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema github-trending --json
xbrowser github-trending repos --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

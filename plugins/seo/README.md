# XBrowser SEO 插件

## 插件简介

XBrowser SEO插件用于搜索引擎提交工具 — 通知搜索引擎收录你的 URL。

## 安装

使用 Node.js 20.18.1 及以上版本和 [xbrowser CLI](https://docs.xbrowser.dev/guide/getting-started)。网页操作还需要 Chrome 或 Chromium。在本仓库安装工作区依赖后，进入 `plugins/seo` 目录检查源码和访问权限。

```sh
xbrowser plugin validate . --publish --json
xbrowser plugin inspect . --json
```

确认来源与依赖可信后，运行 `xbrowser plugin install .`。安装会加载代码。也可[从市场安装已审核的版本](https://docs.xbrowser.dev/plugins/using-plugins)。

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `shell`、`filesystem-write`、`filesystem-read`、`network`。

## 命令

| 名称 | 作用 | 必填参数 | 登录 |
| --- | --- | --- | --- |
| `ping` | 通过 sitemap ping 通知搜索引擎抓取站点地图 | `--sitemap` | 未单独声明 |
| `submit` | 通过 IndexNow 协议提交 URL 给搜索引擎（Bing/Yandex/Seznam 等） | `--url`、`--key` | 未单独声明 |
| `bulk-submit` | 批量提交多个 URL 到 IndexNow（最多 10000 条） | `--urls`、`--key` | 未单独声明 |
| `setup-indexnow` | 生成 IndexNow key — 配置后 xbrowser seo submit 才能工作 | `--domain` | 未单独声明 |
| `check` | 检查域名的 IndexNow / robots.txt / sitemap 等 SEO 基础配置 | `--domain` | 未单独声明 |
| `analyze` | 分析页面 SEO 因素，给出评分和优化建议 | `--url` | 未单独声明 |
| `setup-guide` | 输出完整的搜索引擎收录配置指南 | `--domain` | 未单独声明 |
| `backlinks` | 列出外链提交平台及精确入口 URL（57 个平台，11 个类别） | — | 未单独声明 |
| `submit-backlink` | 在浏览器中打开外链平台的外链提交入口页面，可选自动填写 URL | `--platform` | 未单独声明 |
| `login` | 在浏览器中登录外链平台，保存登录状态 | `--platform` | 需要 |
| `logout` | 清除平台的登录状态 | — | 未单独声明 |
| `submit-guest-post` | 在浏览器中提交客座文章到支持 Guest Post 的平台 | `--platform`、`--name`、`--email`、`--topic` | 未单独声明 |
| `setup-email` | 配置邮箱 IMAP 授权（用于自动获取验证码，支持 QQ 邮箱等） | `--user`、`--pass` | 未单独声明 |
| `verify-email` | 从 Gmail 获取最新的验证邮件，提取验证码或验证链接 | `--from` | 未单独声明 |
| `register` | 在浏览器中自动注册外链平台账号 | `--platform`、`--email` | 未单独声明 |
| `batch-submit` | 批量提交网站 URL 到多个外链平台（自动填写并保存） | `--url` | 未单独声明 |

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema seo --json
xbrowser seo ping --help
```
<!-- /xbrowser:commands -->

## 注意事项

1. 遵守站点规则、授权范围与请求频率限制
2. 仅用于学习研究，不得用于商业用途

## 许可证

MIT License

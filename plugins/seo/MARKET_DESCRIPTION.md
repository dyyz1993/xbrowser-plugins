# SEO

> 搜索引擎提交工具 — 通知搜索引擎收录你的 URL

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `shell`、`filesystem-write`、`filesystem-read`、`network`。

## 命令

- `ping` 通过 sitemap ping 通知搜索引擎抓取站点地图。必填参数为 `--sitemap`
- `submit` 通过 IndexNow 协议提交 URL 给搜索引擎（Bing/Yandex/Seznam 等）。必填参数为 `--url`、`--key`
- `bulk-submit` 批量提交多个 URL 到 IndexNow（最多 10000 条）。必填参数为 `--urls`、`--key`
- `setup-indexnow` 生成 IndexNow key — 配置后 xbrowser seo submit 才能工作。必填参数为 `--domain`
- `check` 检查域名的 IndexNow / robots.txt / sitemap 等 SEO 基础配置。必填参数为 `--domain`
- `analyze` 分析页面 SEO 因素，给出评分和优化建议。必填参数为 `--url`
- `setup-guide` 输出完整的搜索引擎收录配置指南。必填参数为 `--domain`
- `backlinks` 列出外链提交平台及精确入口 URL（57 个平台，11 个类别）
- `submit-backlink` 在浏览器中打开外链平台的外链提交入口页面，可选自动填写 URL。必填参数为 `--platform`
- `login` 在浏览器中登录外链平台，保存登录状态。必填参数为 `--platform`
- `logout` 清除平台的登录状态
- `submit-guest-post` 在浏览器中提交客座文章到支持 Guest Post 的平台。必填参数为 `--platform`、`--name`、`--email`、`--topic`
- `setup-email` 配置邮箱 IMAP 授权（用于自动获取验证码，支持 QQ 邮箱等）。必填参数为 `--user`、`--pass`
- `verify-email` 从 Gmail 获取最新的验证邮件，提取验证码或验证链接。必填参数为 `--from`
- `register` 在浏览器中自动注册外链平台账号。必填参数为 `--platform`、`--email`
- `batch-submit` 批量提交网站 URL 到多个外链平台（自动填写并保存）。必填参数为 `--url`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema seo --json
xbrowser seo ping --help
```
<!-- /xbrowser:commands -->

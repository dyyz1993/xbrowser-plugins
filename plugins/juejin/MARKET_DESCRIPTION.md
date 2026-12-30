# 掘金

> 掘金 SEO 外链 - 中文技术社区 (DA 70+, 百度收录好)

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-read`、`network`、`cookies`。

## 命令

- `login` 登录掘金（GitHub OAuth / 手机号）
- `publish` 在掘金发布文章（Markdown，含外链）。必填参数为 `--title`
- `draft` 在掘金保存草稿（自动上传 Markdown 中的本地图片到掘金 CDN）。必填参数为 `--title`
- `update-profile` 更新掘金个人资料（添加外链）。必填参数为 `--url`
- `fetch-articles` 通过掘金内容接口（content_api article/query_list）读取当前登录用户的文章列表
- `upload-image` 上传图片到掘金 CDN（返回 CDN URL；一次一张，暂不支持多张）

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema juejin --json
xbrowser juejin login --help
```
<!-- /xbrowser:commands -->

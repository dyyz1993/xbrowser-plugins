# Product Hunt

> Product Hunt SEO 外链 - 产品发布平台 (DA 91, dofollow, 高权重)

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `login` 登录 Product Hunt（Google OAuth）
- `submit-product` 提交新产品（含 dofollow 外链）。必填参数为 `--name`、`--tagline`、`--url`、`--description`
- `comment` 在产品页面评论（含外链）。必填参数为 `--product-url`、`--content`
- `update-profile` 更新 Product Hunt 个人资料（添加外链）。必填参数为 `--url`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema producthunt --json
xbrowser producthunt login --help
```
<!-- /xbrowser:commands -->

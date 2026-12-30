# npm — registry 查询 + 访问令牌管理

一个插件两类能力：公开 registry API（search / package / downloads，无需登录），
与 npmjs.com 访问令牌全生命周期管理（create-token / list-tokens / delete-token）。

令牌命令走 chrome-bridge 通道在用户真实 Chrome 里执行：账密走 trusted fill 管线，
关键按钮用真实鼠标事件（isTrusted=true），邮箱 OTP 支持 `--otp` 直传或 viewer 人工接管，
创建后立即提取 npm 仅展示一次的 `npm_` 令牌值。适合 CI 发布令牌的发放与轮换自动化。

## 来源与许可

`search`、`package` 和 `downloads` 在 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 中从 [OpenCLI](https://github.com/jackwener/OpenCLI) 适配到 XBrowser。另三条令牌管理命令在 [da9298d](https://github.com/dyyz1993/xbrowser-plugins/commit/da9298dca56de06350b8fbe9f30d6088211bb3ee) 中加入。上游部分沿用 Apache-2.0，XBrowser 自有部分采用 MIT。详见包内 `NOTICE` 和 `LICENSE`。

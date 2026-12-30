# Marketplace 投稿插件

用 `xbrowser marketplace` 检查市场登录状态并提交插件目录。它是可选插件，未安装时可以用 [网站投稿页](https://xbrowser.dev/zh/publish) 上传 `npm pack` 生成的压缩包。

## 检查并安装

在本仓库根目录安装工作区依赖后运行以下命令。前两条是静态检查。确认来源、文件和权限后再安装，这会加载插件代码。若之前装过市场仓库中的同名管理插件，请先确认要保留哪一个，两者共享 `marketplace` 命令名。

```sh
xbrowser plugin validate ./plugins/marketplace --publish --json
xbrowser plugin inspect ./plugins/marketplace --json
xbrowser plugin install ./plugins/marketplace
xbrowser plugin schema marketplace --json
xbrowser marketplace status
```

## 登录

- 有市场令牌时，用终端的密钥管理工具提供 `XBROWSER_MARKETPLACE_TOKEN`。直接执行 `status` 或 `publish` 会读取环境变量，适合 CI。执行 `xbrowser marketplace login` 会先验证令牌，再把它保存到插件存储中。
- 使用邮箱时，先通过密钥管理工具提供 `XBROWSER_MARKETPLACE_PASSWORD`，然后运行 `xbrowser marketplace login --email you@example.com`。登录成功后清除临时环境变量。登录接口使用密码，注册验证码不能用来登录。
- 默认目标为 `https://xbrowser.dev`。使用自建市场时，明确设置 `XBROWSER_MARKETPLACE_URL`。环境中的凭据仅用于这个地址，存储的令牌只会发回对应的市场。请勿在仓库或命令示例中写入真实凭据。

## 提交目录

在待提交插件的父目录运行以下命令，以 `demo-hello` 为例。

```sh
xbrowser plugin validate ./demo-hello --publish --json
xbrowser marketplace publish --directory ./demo-hello
```

插件会读取 `package.json`，按 `xbrowser-commands.json` 或 `xbrowser.commandsDocs` 检查命令说明，调用系统 `tar`，计算校验和并上传单个压缩包。**上传前检查整个目录。** 此方式包含目录中的源码和其他文件，会排除依赖、版本库、常见凭据、覆盖率目录和旧压缩包。要精确控制分发清单，可改用 `npm pack --dry-run` 和网站投稿页。

结果中的 `pending` 表示等待审核。更新版本时，同步提高 `version` 和 `xbrowser.version`，并用 `--changelog` 说明变更。已通过的版本在审核期间仍然可用。详见[投稿说明](https://docs.xbrowser.dev/plugins/publish-guide)。

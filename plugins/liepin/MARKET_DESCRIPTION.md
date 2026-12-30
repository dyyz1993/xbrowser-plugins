# 猎聘求职助手

查看当前账号登录状态、投递记录和简历入口，也可进入职位沟通流程。

## 使用示例

需要先连接 `chrome-bridge` 扩展，会使用已有浏览器会话。账号概览属于个人信息，分享前请脱敏，投递前请确认职位。

```sh
xbrowser liepin status
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `network`。

## 命令

- `status` 检查猎聘登录态与账号概览（用户名/投递数/被查看数）
- `apply-list` 列出投递记录（职位/薪资/公司/状态/时间/链接）
- `deliver` 打开职位页并检查沟通状态（聊一聊=可新投递 / 继续聊=已沟通过）。必填参数为 `--url`
- `resume-open` 打开简历中心（中文/英文简历、附件简历上传、刷新简历、预览下载）

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema liepin --json
xbrowser liepin status --help
```
<!-- /xbrowser:commands -->

# 通义万相

> 万相(Wanx) AI 视频生成 — 文生视频、图生视频、签到、积分查询

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-write`、`filesystem-read`、`network`。

## 命令

- `sign` 万相签到；只调用已知的安全签到接口，不消费创作次数
- `balance` 查询万相剩余创作次数/积分
- `video` 生成万相视频，支持文生视频和图生视频（首帧/尾帧）。必填参数为 `--prompt`
- `result` 查询万相视频生成结果。必填参数为 `--task-id`
- `image` 生成万相 2.7 Pro 图片；提交前检查灵感值。必填参数为 `--prompt`
- `image-result` 查询万相图片任务并下载结果。必填参数为 `--task-id`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema wanx --json
xbrowser wanx sign --help
```
<!-- /xbrowser:commands -->

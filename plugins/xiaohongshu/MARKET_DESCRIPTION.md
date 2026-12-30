# 小红书

> 小红书数据采集

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `detail` 获取笔记详情（API 拦截）。必填参数为 `--note-id`
- `notes` 采集用户笔记列表（API 拦截）。必填参数为 `--user-id`
- `profile` 获取用户资料（API 拦截 + DOM 兜底）。必填参数为 `--user-id`
- `search` 搜索笔记（API 拦截）。必填参数为 `--keyword`
- `comments` 获取笔记评论（API 拦截）。必填参数为 `--note-id`
- `feed` 获取首页推荐（API 拦截）
- `resolve-url` 解析小红书短链。必填参数为 `--url`
- `search-image` 小红书图片搜索。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema xiaohongshu --json
xbrowser xiaohongshu detail --help
```
<!-- /xbrowser:commands -->

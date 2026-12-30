# SegmentFault 创作

通过浏览器完成登录，准备文章草稿，确认内容后再发布。

## 使用示例

示例只查看登录帮助。实际登录需要本人操作，`publish` 会提交文章，请核对当前账号、标题和正文。

```sh
xbrowser segmentfault login --help
```

## 访问说明

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-read`。

## 命令

- `login` 登录 SegmentFault（打开登录页等待人工完成）
- `draft` 在 SegmentFault 保存文章草稿。必填参数为 `--title`
- `publish` 在 SegmentFault 发布文章（自动上传 Markdown 中的本地图片）。必填参数为 `--title`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema segmentfault --json
xbrowser segmentfault login --help
```
<!-- /xbrowser:commands -->

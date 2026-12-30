# Pinterest图片搜索

从 Pinterest 搜索图片收藏，为工作室陈设或产品风格寻找参考。

## 使用示例

收藏链接可能指向第三方网页，请确认原始出处和许可。

```sh
xbrowser pinterest search-image --query "ceramic studio" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Pinterest image search (requires login via --cdp)。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema pinterest --json
xbrowser pinterest search-image --help
```
<!-- /xbrowser:commands -->

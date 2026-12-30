# Instagram图片搜索

按 Instagram 标签查找图片，浏览同一主题下的公开视觉内容。

## 使用示例

关键词可直接用标签名。账号状态和可见范围会影响结果，请尊重发布者的隐私。

```sh
xbrowser instagram search-image --query "streetphotography" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Instagram 标签图片搜索 - 搜索 #tag 下的图片。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema instagram --json
xbrowser instagram search-image --help
```
<!-- /xbrowser:commands -->

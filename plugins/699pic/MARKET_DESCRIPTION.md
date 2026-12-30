# 摄图网图片搜索

检索摄图网的摄影和设计素材，比较同一主题下的构图与取景。

## 使用示例

不同尺寸和用途的授权可能不同，交付前请回到素材详情页核对。

```sh
xbrowser 699pic search-image --query "城市夜景" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` 摄图网图片搜索。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema 699pic --json
xbrowser 699pic search-image --help
```
<!-- /xbrowser:commands -->

# 500px图片搜索

在 500px 摄影社区查找风光作品，按主题选择构图参考。

## 使用示例

摄影师保留的权利因作品而异，使用前请核对作者和授权方式。

```sh
xbrowser p500px search-image --query "alpine lake" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` Search images on 500px。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema p500px --json
xbrowser p500px search-image --help
```
<!-- /xbrowser:commands -->

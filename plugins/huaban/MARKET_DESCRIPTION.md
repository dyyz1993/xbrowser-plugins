# 花瓣网图片搜索

查找花瓣网上按主题采集的图片，建立空间或风格参考清单。

## 使用示例

采集者可能不是原作者，请在使用前核实原始来源。

```sh
xbrowser huaban search-image --query "中式庭院" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search-image` 花瓣网图片搜索。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema huaban --json
xbrowser huaban search-image --help
```
<!-- /xbrowser:commands -->

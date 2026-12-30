# 多站图片搜索

用统一的查询在多个图片站点查找素材，比较来源、尺寸和预览图。

## 使用示例

示例只检索一个来源。开启 `--download` 会写入本地文件，请先核实来源、许可和下载目录。

```sh
xbrowser image image --query "海边日出" --engine unsplash --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件未声明登录要求，使用前请确认各命令是否依赖登录状态。
作者声明的权限包括 `filesystem-write`、`network`。

## 命令

- `image` Search images across multiple sites with unified result format。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema image --json
xbrowser image image --help
```
<!-- /xbrowser:commands -->

# 大众点评商户

按商户名或品类搜索门店，初选餐厅、咖啡馆和本地服务。

## 使用示例

查找特定地区时请带上对应的 `--city-id`。同名门店需按地址区分。

```sh
xbrowser dianping search --keyword "咖啡" --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `search` 搜索大众点评商户。必填参数为 `--keyword`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema dianping --json
xbrowser dianping search --help
```
<!-- /xbrowser:commands -->

## 代码来源

本插件从 [OpenCLI](https://github.com/jackwener/OpenCLI) 迁移并适配 XBrowser。上游代码按 Apache-2.0 授权，XBrowser 自有部分按 MIT 授权。详见包内 `NOTICE` 和 `LICENSE`。

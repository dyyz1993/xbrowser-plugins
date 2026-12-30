# 国家统计局

> 国家统计局 - 分省年度经济数据

<!-- xbrowser:commands -->
插件默认无需登录，具体功能仍可能依赖站点授权。
作者声明的权限包括 `filesystem-write`、`network`。

## 命令

- `indicators` 列出分省年度数据所有可用指标
- `gdp` 获取各省地区生产总值（GDP）
- `retail` 获取各省社会消费品零售总额
- `query` 通用指标查询（输入指标名称查询各省数据）。必填参数为 `--indicator`
- `report` 生成 HTML 可视化报告
- `export` 导出缓存数据为 JSON/CSV

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema stats --json
xbrowser stats indicators --help
```
<!-- /xbrowser:commands -->

# GEO Analysis

> GEO 外链排名分析 - 多引擎数据采集、域名排名、企业排名、趋势分析

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-write`、`filesystem-read`。

## 命令

- `collect` 从单个 AI 搜索引擎采集数据（SSE 拦截 + DOM 提取），提取外链域名排名。必填参数为 `--keyword`
- `batch` 批量从多个 AI 搜索引擎采集数据（SSE + DOM 提取），汇总域名排名。必填参数为 `--keyword`
- `rank` 基于历史采集数据生成域名排名和平台排名（去噪后统计）
- `all` 一键搜索所有 AI 引擎（SSE 拦截 + DOM 提取 + 去噪过滤），自动聚合排名。必填参数为 `--keyword`
- `company` 基于历史采集数据生成企业排名，按跨引擎出现频次评分
- `trend` 基于历史采集数据分析域名出现趋势，识别上升/下降/稳定域名
- `report` 基于历史数据生成完整的 GEO 分析报告，包含域名排名、企业排名和趋势分析
- `history` 查看历史采集记录，按时间倒序排列
- `status` 查看 GEO 分析系统状态，包括数据量、引擎分布、存储占用

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema geo-analysis --json
xbrowser geo-analysis collect --help
```
<!-- /xbrowser:commands -->

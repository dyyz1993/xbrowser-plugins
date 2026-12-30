# BBC 新闻更新记录

## [1.0.0]

- 通过 NewsAPI 读取 BBC News 头条，返回标题、摘要、日期和原文链接。
- 通过请求头发送 NewsAPI 密钥，缺少密钥时直接提示配置。
- 区分正常的空列表和响应字段变化，用 `RESPONSE_SCHEMA_MISMATCH` 报告结构异常。
- 补充市场使用示例、访问说明和命令清单。
- 标注 OpenCLI 代码来源，保留 Apache-2.0 授权与署名，说明 MIT 适用范围。

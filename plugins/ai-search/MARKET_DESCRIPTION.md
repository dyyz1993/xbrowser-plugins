# AI 联合搜索

将同一问题交给指定的 AI 服务，整理回答和来源，便于交叉核对。

## 使用示例

运行会把问题发给所选服务，可能需要登录并消耗额度。使用 `--all` 前请确认可向各服务分享提问内容。

```sh
xbrowser ai-search ai-search --query "如何区分日食与月食" --engine deepseek
```

## 访问说明

<!-- xbrowser:commands -->
插件未声明登录要求，使用前请确认各命令是否依赖登录状态。
插件没有列出额外权限，安装前仍需检查源码和本地访问报告。

## 命令

- `ai-search` Search via AI engines (14 engines: DeepSeek/Doubao/ChatGPT/Claude/Kimi/通义千问/元宝/智谱/文心/秘塔/天工/星火/海螺/纳米AI) with structured results。必填参数为 `--query`

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema ai-search --json
xbrowser ai-search ai-search --help
```
<!-- /xbrowser:commands -->

# BOSS 直聘

从职位搜索进入详情，也可查看公司、推荐、简历和会话。

## 使用示例

求职信息和私信含个人数据。回复和投递会联系招聘方，请先确认账号、目标职位与内容。

```sh
xbrowser boss search --query "前端开发" --city 101010100 --limit 5
```

## 访问说明

<!-- xbrowser:commands -->
部分操作需要登录或服务凭据。请先核对目标账号与每条命令的要求。
作者声明的权限包括 `filesystem-write`。

## 命令

- `search` 搜索 Boss直聘 职位。必填参数为 `--query`
- `detail` 打开 Boss直聘 职位详情页。必填参数为 `--job-id`
- `companies` 搜索 Boss直聘 公司
- `recommend` 获取推荐职位和谁看过我
- `chat` 获取沟通消息列表
- `chat-reply` 在独立 Chromium 采集器中回复指定对话；--dry-run 只完成选会和输入校验，不发送。必填参数为 `--keyword`、`--message`
- `resume` 获取在线简历信息
- `apply` 筛选并投递 Boss 职位；默认 dry-run，仅输出可投递清单，不点击沟通/投递
- `smart-reply` 根据会话消息与职位信息生成确定性回复；默认 draft 不发送，--send true 才真实发送

## 查看用法

安装后可查看参数和返回字段。以下命令只显示说明。

```sh
xbrowser plugin schema boss --json
xbrowser boss search --help
```
<!-- /xbrowser:commands -->

## 代码来源

[OpenCLI](https://github.com/jackwener/OpenCLI) 迁移提交 [897eb4e](https://github.com/dyyz1993/xbrowser-plugins/commit/897eb4e526d30f4367130f0536f4dc4ad7adf037) 只创建了站点框架。首批命令在 [3947dab](https://github.com/dyyz1993/xbrowser-plugins/commit/3947dab5f364e39317d670b5c7fb1e2f4073a873) 中加入。保留上游 Apache-2.0 许可和署名，XBrowser 自有部分采用 MIT。详见包内 `NOTICE` 和 `LICENSE`。

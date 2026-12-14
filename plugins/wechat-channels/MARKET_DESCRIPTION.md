# wechat-channels

> 微信视频号助手 - 上传视频保存为草稿

## 命令

- `status` — 登录态 + 视频号名称 / ID
- `drafts` — 草稿箱列表（只读）
- `draft` — 上传视频并保存为草稿（不发表；保存后自动到草稿箱核对）

## 用法

走 chrome-bridge 扩展通道（复用你正在使用的 Chrome 登录态），任务页开在后台标签页里。

```bash
xbrowser wechat-channels draft --video /abs/a.mp4 --desc "第1集｜机器人逃跑了
#少儿英语 #原创动画" --title "机器人逃跑了"
```

短标题里视频号不认的符号会自动换成空格；保存是静默的，命令会去草稿箱核对确实多了一条才报成功。

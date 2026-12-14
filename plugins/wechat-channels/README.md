# wechat-channels

微信视频号助手插件：把本机视频上传到视频号并**保存为草稿**（不发表）。

- 走 chrome-bridge 扩展通道，复用你正在用的 Chrome 的登录态；任务页开在后台任务组标签页里，不抢前台。
- 保存后自动去草稿箱核对确实多了一条，才报成功（视频号的「保存草稿」是静默保存，没有提示也不跳转）。

## 命令

```bash
xbrowser wechat-channels status --json                            # 登录态 + 视频号名称 / ID
xbrowser wechat-channels drafts --json                            # 草稿箱列表
xbrowser wechat-channels draft --json --video /abs/a.mp4 \
  --desc "第1集｜机器人逃跑了
本集英语单词：box / candy / robot
#小雅和泓泓 #少儿英语" \
  --title "机器人逃跑了 小雅和泓泓" \
  --cover cover_3x4.jpg --coverShare cover_4x3.jpg \
  --markTag "含AI生成内容" --collection "小学英语一年级"
```

> 建议始终带 `--json`：CLI 默认格式对部分失败只打印 `✅ (empty)`，带上 `--json` 才能拿到完整 `success / data / error`。

| 参数 | 说明 |
| --- | --- |
| `--video` | 视频文件路径（mp4 / m4v / mov），相对路径按当前目录解析 |
| `--desc` | 视频描述，可换行；话题建议 2–3 个（如 `#小雅和泓泓 #少儿英语`），过多关键词反而稀释推荐 |
| `--title` | 短标题，可省略（默认取描述第一行）。视频号只认书名号、引号、冒号、加号、问号、百分号、摄氏度，其它符号自动换成空格 |
| `--cover` | 主页封面（个人主页卡片 3:4，建议 900×1200 jpg / png）；不填用视频自动帧 |
| `--coverShare` | 分享卡片封面（4:3，建议 1200×900）；不填跟随主页封面 |
| `--markTag` | 视频标注：`含AI生成内容` / `内容为虚构剧情，仅供娱乐` / `内容为自行拍摄` / `内容为转载` 等 7 种。**AI 生成的视频必须标「含AI生成内容」** |
| `--collection` | 加入的合集名称（须先在助手「内容管理 → 视频 → 合集」创建；不存在时命令会列出全部现有合集名） |
| `--timeout` | 等视频上传处理的最长秒数，默认 300，大文件调大 |
| `--task` | 浏览器里的任务组名，默认 `wechat-channels` |

## 前提

自己的 Chrome 已登录[视频号助手](https://channels.weixin.qq.com/platform)，并且装着 chrome-bridge 扩展（`xbrowser chrome-bridge status` 里 `clients` 不为 0）。服务没起会自动起。

## 这个站点的几个坑（维护时先看）

1. **表单在 shadow DOM 里**。发表页和草稿箱都是 wujie 微前端，整个表单挂在 `wujie-app` 的 `shadowRoot` 下，`document.querySelector` 穿不进去；桥接的 `setFiles` / `click` 用普通选择器会报 `selector matched no element`。传文件走原始 CDP（`Runtime.evaluate` 拿 objectId → `DOM.setFileInputFiles`），填文字走 `evaluate`。
2. **后台标签页不渲染，上传会卡死**。Chrome 把后台页的 `requestAnimationFrame` 节流到约 2 帧/秒，文件写进去后页面毫无反应。开 `Emulation.setFocusEmulationEnabled` 后同一个后台标签页恢复 58 帧/秒，上传立刻启动，无需切到前台。
3. **后台标签页首屏常常只有侧边栏**，主区域弹一个空的「暂时无法使用该功能」占位层。那不是没权限，刷新一次表单就出来了。
4. **描述框是 `contenteditable=""`**（属性值是空串，按 `[contenteditable=true]` 找不到）。用 `document.execCommand('insertText')` 写入，后台标签页也生效。
5. **点「保存草稿」不能用 `smart-click`，也不能只看点完返回 ok**。这个表单滚动后布局会抖，`smart-click` 实测落在按钮上方 88px 空点；而且保存是静默的、没有提示也不跳转。本插件改为滚到视口中央、等布局稳住、用 `shadowRoot.elementFromPoint` 核对无遮挡后再发 `Input.dispatchMouseEvent`，同时在主页和子应用 iframe 装 XHR 钩子等 `/post/post_draft` 返回 `errCode=0`（没发请求最多重试 3 次），最后再去草稿箱核对条数确实增加且新条目带这段描述。
6. **任务组空闲 10 分钟会被回收**。上传等待每 30 秒更新任务组标题续命；遇到旧会话 `No tab with id` 会自动清会话重开。
7. **封面编辑弹窗有两种形态**：视频抽好候选帧时先弹「直接编辑 / 使用素材」选择条，要点「直接编辑」才出现上传框；上传后按「确认」，并核对弹窗标题消失才算设置完。3:4 与 4:3 两个封面位各自独立编辑。
8. **桥接 CLI 对 `setFiles` 和部分插件失败只打印 `✅ (empty)`**，真实报错只在原始 HTTP 接口和 `--json` 输出里。本插件统一走原始 HTTP（尊重 `XBROWSER_BRIDGE_HTTP`）。

## 测试

```bash
npx vitest run tests/plugins/wechat-channels.test.ts --no-file-parallelism
```

测试不碰浏览器：mock 桥接 HTTP 与 CLI 调用，覆盖纯函数（标题清洗、响应解析、登录态判断、多重集合 diff）及 `status / drafts / draft` 正常与失败路径（含焦点仿真、占位层刷新、过期会话重开、假成功拦截、重试保存）。

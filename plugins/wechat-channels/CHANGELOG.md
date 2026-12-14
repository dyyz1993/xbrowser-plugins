# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-14

### Added

- `draft --cover` — 上传 3:4 主页封面图（个人主页卡片），弹窗「直接编辑 → 上传封面 → 确认」全链路自动走完并核对弹窗关闭
- `draft --coverShare` — 上传 4:3 分享卡片封面；两处都缺省时沿用视频自动帧
- `draft --markTag` — 视频标注下拉自动选「含AI生成内容」等 7 种官方标注（AI 内容按平台要求必须标注）
- `draft --collection` — 「添加到合集」下拉自动选中指定合集；合集不存在时列出全部现有名称帮助排查

## [1.0.0] - 2026-12-14

### Added

- `status` — 登录态 + 视频号名称 / ID
- `drafts` — 草稿箱列表（只读）
- `draft` — 后台标签页上传视频、填描述和短标题、保存为草稿；支持 `Emulation.setFocusEmulationEnabled` 解除后台渲染节流、精准坐标点击 + `/post/post_draft` 响应钩子确认、草稿箱条数增长与内容双校验、首屏占位层自动刷新与过期会话自动恢复

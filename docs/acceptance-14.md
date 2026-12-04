# 章节草稿对照验收

范围为 [R32](admin-prd.md) 与 [US-30](backlog.md)，基线 v0.12.0 `72432c4`，交付版本 v0.13.0。

1. 打开现有章节草稿，用键盘切换至「对照已发布」。首次打开时，标题和正文均与发布内容一致。
2. 仅更改标题和段落间空白时，提示标题有改动且正文一致。修改正文后提示正文有改动，原文和当前输入分区显示。
3. 当前输入未保存时显示提示。切回编辑保留输入，刷新后以已保存草稿或发布版本为准。
4. 在 320px 视口检查布局、可访问名称和 axe 结果。核对 `/aitxt/` 深链接、原文和草稿保存的既有回归。

## 验收证据

- 本地 Chromium 桌面、手机视口及 Firefox 共通过 105 项全量回归，包含 9 项草稿专项验证。
- `/aitxt/` 生产构建通过直接访问及切换验证，确认发布原文与草稿在桌面并排、320px 下纵向排列。
- 四浏览器配置在 [开发分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Adevelop) 和 [测试分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Atest) 按同一提交核对。

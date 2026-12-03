# 按类别恢复备份验收

| 项目 | 记录 |
| --- | --- |
| 版本 | v0.7.0 |
| 基线 | v0.6.1，`576b8ce` |
| 范围 | [R18](prd.md) · [US-15](backlog.md) · T30、T31 |

## 验收范围

1. 选择备份时，恢复收藏、恢复章节进度和使用备份中的阅读设置默认勾选。重新选择文件后恢复默认勾选状态。
2. 仅勾选收藏时，预览与完成提示只计入新增收藏。仅勾选章节进度时，恢复后可以从备份中的章节继续阅读，原有书架收藏保留。
3. 全部取消勾选后停用确认按钮。可用键盘重新选中类别，预览随之更新。
4. 回归已有版本导出的 JSON 文件、保留较新进度、读写失败保护、跨标签页并发恢复和移动视口。

## 验收证据

- 修正测试中的「我的收藏」导航定位后，Chromium 桌面、手机视口与 Firefox 共通过 18 项备份检查。
- `npm run build -- --base=/aitxt/` 通过。完整浏览器回归按同一提交分别运行于 [开发分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Adevelop) 和 [测试分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Atest)。

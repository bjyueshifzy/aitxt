# 章末续读验收

| 项目 | 记录 |
| --- | --- |
| 版本 | 卷间 v0.4.0 |
| 基线 | v0.3.0，`24c743b` |
| 范围 | [US-10](backlog.md) 与 [R13](prd.md)，以及原有续读、备份、离线和导航回归 |

## 验收记录

- 真实滚动到章末后，首页精选、最近阅读、作品详情、收藏和阅读历史均指向下一章。进入下一章时恢复该章已有的位置，首次打开从章首开始。
- 接近章末时继续打开原章。显示进度向下取整，使 100% 与抵达章末的操作一致。末章显示「回到末章」，目录仍可直接打开任一章节。
- Chromium 桌面、手机视口和 Firefox 执行 12 项 R9 和 R13 定向回归并通过。最终候选见 [测试分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Atest)。
- 需求、任务、检查点和夜间收尾范围见 [夜间迭代计划](iteration-03.md)。

## v0.4.1 窗口重排验收

- v0.4.0 在 Chromium 将窗口从 390px 拉宽至 1024px 时，原读点偏离阅读锚点约 406px。
- R14 的回归检查覆盖拉宽、还原窗口宽度和离开阅读页。修复后读点与锚点偏差小于 4px，原章节记录保持一致。Chromium 桌面、手机视口和 Firefox 共通过 12 项定向检查。 [测试分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Atest)
